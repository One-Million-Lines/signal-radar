"""Reddit data fetcher using PRAW."""
import time
from typing import List, Dict, Any, Optional
from vtutils.vtlogger import getLog
import praw

log = getLog("reddit_fetcher")

try:
    PRAW_AVAILABLE = True
except ImportError:
    PRAW_AVAILABLE = False
    log.warning("praw_not_installed", msg="PRAW not installed. Reddit fetching disabled.")


def get_reddit_client(config: dict) -> Optional[Any]:
    if not PRAW_AVAILABLE:
        return None
    client_id = config.get("REDDIT_CLIENT_ID", "")
    client_secret = config.get("REDDIT_CLIENT_SECRET", "")
    user_agent = config.get("REDDIT_USER_AGENT", "SignalRadar/1.0")

    if not client_id or not client_secret:
        
        log.warning("reddit_credentials_missing")
        return None

    try:
        reddit = praw.Reddit(
            client_id=client_id,
            client_secret=client_secret,
            user_agent=user_agent,
        )
        # Verify connection
        reddit.user.me()
    except Exception:
        # Read-only mode
        try:
            reddit = praw.Reddit(
                client_id=client_id,
                client_secret=client_secret,
                user_agent=user_agent,
            )
        except Exception as e:
            log.error("reddit_init_failed", err=str(e))
            return None

    return reddit


def fetch_posts_for_phrase(
    reddit,
    phrase: str,
    subreddits: List[str],
    limit: int = 25,
    time_filter: str = "week",
) -> List[Dict]:
    """Search Reddit for a phrase, optionally scoped to specific subreddits."""
    results = []

    try:
        if subreddits:
            subreddit_str = "+".join(subreddits)
            sub = reddit.subreddit(subreddit_str)
        else:
            sub = reddit.subreddit("all")

        for post in sub.search(phrase, sort="new", time_filter=time_filter, limit=limit):
            results.append(_post_to_dict(post))
            # Also get top comments
            try:
                post.comments.replace_more(limit=0)
                for comment in post.comments.list()[:5]:
                    if hasattr(comment, 'body') and len(comment.body) > 50:
                        results.append(_comment_to_dict(comment, post))
            except Exception:
                pass
            time.sleep(0.1)  # Rate limiting

    except Exception as e:
        log.error("reddit_search_error", phrase=phrase, err=str(e))

    return results


def _post_to_dict(post) -> Dict:
    return {
        "type": "post",
        "postId": post.id,
        "postTitle": post.title,
        "text": post.selftext or post.title,
        "author": str(post.author) if post.author else "[deleted]",
        "subreddit": str(post.subreddit),
        "url": f"https://reddit.com{post.permalink}",
        "created_utc": post.created_utc,
        "upvotes": post.score,
        "num_comments": post.num_comments,
    }


def _comment_to_dict(comment, post) -> Dict:
    return {
        "type": "comment",
        "postId": f"{post.id}_comment_{comment.id}",
        "postTitle": post.title,
        "text": comment.body,
        "author": str(comment.author) if comment.author else "[deleted]",
        "subreddit": str(post.subreddit),
        "url": f"https://reddit.com{post.permalink}?comment={comment.id}",
        "created_utc": comment.created_utc,
        "upvotes": comment.score,
        "num_comments": 0,
    }
