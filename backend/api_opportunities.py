from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional

from api_shared import vtstorage, vtlog, get_current_user

router = APIRouter(prefix="/opportunities", tags=["opportunities"])
COLLECTION = "opportunities"
PROJECTS_COLLECTION = "projects"


class StatusUpdate(BaseModel):
    status: str


@router.get("")
async def list_opportunities(
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    intent_strength: Optional[str] = None,
    subreddit: Optional[str] = None,
    group_by: Optional[str] = None,
    limit: int = 20,
    skip: int = 0,
    user: dict = Depends(get_current_user),
):
    query: dict = {"userId": user["_id"]}
    if project_id:
        # Verify access
        project = vtstorage.get_one(collection=PROJECTS_COLLECTION, query={"_id": project_id, "userId": user["_id"]})
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        query["projectId"] = project_id
    if status:
        query["status"] = status
    if intent_strength:
        query["intentStrength"] = intent_strength
    if subreddit:
        query["subreddit"] = subreddit

    total = vtstorage.count(collection=COLLECTION, query=query) or 0
    opportunities = vtstorage.get_many(
        collection=COLLECTION,
        query=query,
        limit=min(limit, 100),
        start=skip,
        sort=[("score", -1), ("createdAt", -1)],
    )

    return {"opportunities": opportunities, "total": total}


@router.get("/communities/list")
async def list_communities(
    project_id: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    """Return unique subreddits found in opportunities, with counts."""
    query: dict = {"userId": user["_id"]}
    if project_id:
        query["projectId"] = project_id

    pipeline = [
        {"$match": query},
        {"$group": {"_id": "$subreddit", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    try:
        database = vtstorage.return_db(None)
        mongo = vtstorage.mongo_command._mongo
        results = list(mongo[database][COLLECTION].aggregate(pipeline))
        communities = [{"subreddit": r["_id"], "count": r["count"]} for r in results if r["_id"]]
    except Exception:
        communities = []

    return {"communities": communities}


@router.get("/{opportunity_id}")
async def get_opportunity(opportunity_id: str, user: dict = Depends(get_current_user)):
    opp = vtstorage.get_one(collection=COLLECTION, query={"_id": opportunity_id, "userId": user["_id"]})
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return opp


@router.put("/{opportunity_id}/status")
async def update_status(opportunity_id: str, body: StatusUpdate, user: dict = Depends(get_current_user)):
    valid_statuses = {"pending", "relevant", "ignored", "saved", "replied"}
    if body.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")

    opp = vtstorage.get_one(collection=COLLECTION, query={"_id": opportunity_id, "userId": user["_id"]})
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")

    vtstorage.update_one(
        collection=COLLECTION,
        query={"_id": opportunity_id},
        set_object={"$set": {"status": body.status}}
    )
    vtlog.info("opportunity_status_updated", opportunity_id=opportunity_id, status=body.status)
    opp["status"] = body.status
    return opp
