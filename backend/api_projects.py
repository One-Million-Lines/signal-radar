from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import uuid

from api_shared import vtstorage, vtlog, get_current_user
from vtutils.datamodels import RadarProject

router = APIRouter(prefix="/projects", tags=["projects"])
COLLECTION = "projects"


@router.post("")
async def create_project(project: RadarProject, user: dict = Depends(get_current_user)):
    project_id = str(uuid.uuid4())
    project.createdAt = datetime.now()
    project.updatedAt = datetime.now()
    doc = project.model_dump()
    doc["_id"] = project_id
    doc["userId"] = user["_id"]
    result = vtstorage.insert_one(collection=COLLECTION, set_object=doc)
    if not result:
        raise HTTPException(status_code=500, detail="Failed to create project")
    return {"_id": project_id, **project.model_dump()}


@router.get("")
async def list_projects(limit: int = 50, start: int = 0, user: dict = Depends(get_current_user)):
    projects = vtstorage.get_many(
        collection=COLLECTION,
        query={"userId": user["_id"]},
        limit=limit,
        start=start,
        sort=[("updatedAt", -1)],
    )

    # Attach stats to each project
    result = []
    for p in projects:
        stats = _get_project_stats(p["_id"])
        p["stats"] = stats
        result.append(p)

    return {"projects": result}


@router.get("/{project_id}")
async def get_project(project_id: str, user: dict = Depends(get_current_user)):
    project = vtstorage.get_one(collection=COLLECTION, query={"_id": project_id, "userId": user["_id"]})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    project["stats"] = _get_project_stats(project_id)
    return project


@router.put("/{project_id}")
async def update_project(project_id: str, project: RadarProject, user: dict = Depends(get_current_user)):
    project.updatedAt = datetime.now()
    data = project.model_dump()
    result = vtstorage.update_one(
        collection=COLLECTION,
        query={"_id": project_id, "userId": user["_id"]},
        set_object={"$set": data}
    )
    if not result or result.get("matched_count", 0) == 0:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"_id": project_id, **data}


@router.delete("/{project_id}")
async def delete_project(project_id: str, user: dict = Depends(get_current_user)):
    vtstorage.delete_one(collection=COLLECTION, query={"_id": project_id, "userId": user["_id"]})
    return {"deleted": True}


def _get_project_stats(project_id: str) -> dict:
    try:
        total = vtstorage.count(collection="opportunities", query={"projectId": project_id}) or 0
        high = vtstorage.count(collection="opportunities", query={"projectId": project_id, "intentStrength": "high"}) or 0
        pending = vtstorage.count(collection="opportunities", query={"projectId": project_id, "status": "pending"}) or 0
        return {"totalOpportunities": total, "highIntent": high, "pending": pending}
    except Exception:
        return {"totalOpportunities": 0, "highIntent": 0, "pending": 0}
