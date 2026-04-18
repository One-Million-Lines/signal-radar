"""Core logic: run execution, LLM classification, and scoring."""
import json
import uuid
from datetime import datetime
from typing import List, Dict, Any

from vtutils.vtlogger import getLog
from tools.reddit.fetcher import get_reddit_client, fetch_posts_for_phrase

log = getLog("signal_logic")


def calculate_score(item: Dict, classification: Dict) -> int:
    """Simple scoring model."""
    score = 0
    text = (item.get("text", "") + " " + item.get("postTitle", "")).lower()

    # Pain indicators
    pain_words = ["killing me", "frustrated", "annoying", "problem", "issue", "struggle",
                  "terrible", "hate", "can't", "cannot", "broken", "slow", "painful"]
    for word in pain_words:
        if word in text:
            score += 1
            break

    # Explicit strong pain
    strong_pain = ["this is killing", "so frustrated", "driving me crazy", "way too slow"]
    for phrase in strong_pain:
        if phrase in text:
            score += 2
            break

    # Asking for tools / solutions
    tool_words = ["tool", "app", "software", "platform", "solution", "alternative", "recommend",
                  "what do you use", "looking for", "any suggestions", "best way to"]
    for word in tool_words:
        if word in text:
            score += 2
            break

    # Competitor mention
    competitor_signals = ["klaviyo", "mailchimp", "hubspot", "salesforce", "notion",
                          "zapier", "intercom", "competing", "switch from", "migrate"]
    for word in competitor_signals:
        if word in text:
            score += 2
            break

    # Intent from LLM
    intent = classification.get("intentStrength", "low")
    if intent == "high":
        score += 3
    elif intent == "med":
        score += 1

    # Recency bonus (created in last 48h)
    created_utc = item.get("created_utc", 0)
    if created_utc and (datetime.now().timestamp() - created_utc) < 172800:
        score += 1

    # Detailed context
    if len(text) > 300:
        score += 1

    return min(score, 10)


def classify_item(llm, item: Dict, project: Dict) -> Dict:
    """Use LLM to classify relevance and generate insights."""
    if not llm:
        return {
            "isRelevant": True,
            "intentStrength": "low",
            "reasoning": "LLM not available — manual review needed",
            "suggestedAngle": "",
            "matchedSignals": [],
        }

    system = (
        "You are a growth intelligence analyst. Classify Reddit content for product-market fit signals. "
        "Return JSON only."
    )

    prompt = f"""
Product: {project.get('name', '')}
Description: {project.get('description', '')}
Target user: {project.get('targetUser', '')}
Core problem: {project.get('coreProblem', '')}

Reddit post/comment to classify:
Subreddit: r/{item.get('subreddit', '')}
Title: {item.get('postTitle', '')}
Text: {item.get('text', '')[:800]}

Classify this content:
1. isRelevant: Is this person experiencing a pain point or need that this product solves? (true/false)
2. intentStrength: How strong is the buying/solution-seeking intent? (low/med/high)
3. reasoning: 1-2 sentences explaining why this is or isn't relevant
4. suggestedAngle: If relevant, how should we position the product? Be specific, not generic.
5. matchedSignals: list of 1-3 keywords/phrases from the post that triggered relevance

Return: {{"isRelevant": bool, "intentStrength": "low|med|high", "reasoning": "...", "suggestedAngle": "...", "matchedSignals": ["..."]}}
"""

    try:
        response, _ = llm.call(
            [{"role": "system", "content": system}, {"role": "user", "content": prompt}],
            response_format="json",
            temperature=0.1,
            max_tokens=300,
        )
        if isinstance(response, str):
            return json.loads(response)
        return response
    except Exception as e:
        log.error("classify_item_error", err=str(e))
        return {
            "isRelevant": True,
            "intentStrength": "low",
            "reasoning": "Classification failed",
            "suggestedAngle": "",
            "matchedSignals": [],
        }


def execute_run(run_id: str, project_id: str, project: dict, vtstorage, vtlog):
    """Background task: fetch Reddit data, classify, score, and save opportunities."""
    from api_shared import config, get_llm

    vtlog.info("run_started", run_id=run_id, project_id=project_id)

    # Mark as running
    vtstorage.update_one(
        collection="runs",
        query={"_id": run_id},
        set_object={"$set": {"status": "running"}}
    )

    stats = {"fetched": 0, "classified": 0, "saved": 0, "errors": 0}

    try:
        # Get active signals
        signals = list(vtstorage.get_many(
            collection="signals",
            query={"projectId": project_id, "isActive": True},
            limit=200,
        ))

        if not signals:
            vtlog.warning("run_no_signals", run_id=run_id)
            _complete_run(vtstorage, run_id, "done", stats)
            return

        reddit = get_reddit_client(config)
        if not reddit:
            vtlog.warning("run_no_reddit", run_id=run_id)
            _complete_run(vtstorage, run_id, "failed", {"errors": 1, "message": "Reddit not configured. Set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET in .env"})
            return

        llm = get_llm()
        subreddits = project.get("subreddits", [])

        seen_post_ids = set()

        for signal in signals:
            phrase = signal.get("phrase", "")
            if not phrase:
                continue

            try:
                items = fetch_posts_for_phrase(
                    reddit, phrase, subreddits, limit=15, time_filter="week"
                )
                stats["fetched"] += len(items)

                for item in items:
                    post_id = item.get("postId", "")
                    if post_id in seen_post_ids:
                        continue
                    seen_post_ids.add(post_id)

                    # Check if already saved
                    existing = vtstorage.get_one(
                        collection="opportunities",
                        query={"postId": post_id, "projectId": project_id}
                    )
                    if existing:
                        continue

                    # Classify
                    classification = classify_item(llm, item, project)
                    stats["classified"] += 1

                    if not classification.get("isRelevant", False):
                        continue

                    score = calculate_score(item, classification)

                    opp_id = str(uuid.uuid4())
                    opp_doc = {
                        "_id": opp_id,
                        "runId": run_id,
                        "projectId": project_id,
                        "userId": project.get("userId"),
                        "platform": "reddit",
                        "postId": post_id,
                        "postTitle": item.get("postTitle", ""),
                        "text": item.get("text", "")[:2000],
                        "author": item.get("author", ""),
                        "subreddit": item.get("subreddit", ""),
                        "url": item.get("url", ""),
                        "score": score,
                        "intentStrength": classification.get("intentStrength", "low"),
                        "matchedSignals": classification.get("matchedSignals", [phrase]),
                        "reasoning": classification.get("reasoning", ""),
                        "suggestedAngle": classification.get("suggestedAngle", ""),
                        "status": "pending",
                        "createdAt": datetime.now(),
                        "postedAt": datetime.utcfromtimestamp(item.get("created_utc", 0)) if item.get("created_utc") else None,
                    }
                    vtstorage.insert_one(collection="opportunities", set_object=opp_doc)
                    stats["saved"] += 1

            except Exception as e:
                vtlog.error("run_signal_error", signal=phrase, err=str(e))
                stats["errors"] += 1

        _complete_run(vtstorage, run_id, "done", stats)
        vtlog.info("run_completed", run_id=run_id, stats=stats)

    except Exception as e:
        vtlog.error("run_failed", run_id=run_id, err=str(e))
        stats["errors"] += 1
        stats["message"] = str(e)
        _complete_run(vtstorage, run_id, "failed", stats)


def _complete_run(vtstorage, run_id: str, status: str, stats: dict):
    vtstorage.update_one(
        collection="runs",
        query={"_id": run_id},
        set_object={"$set": {"status": status, "completedAt": datetime.now(), "stats": stats}}
    )
