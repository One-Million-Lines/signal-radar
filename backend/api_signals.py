from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid, json

from api_shared import vtstorage, vtlog, get_current_user, get_llm

router = APIRouter(prefix="/projects/{project_id}/signals", tags=["signals"])
COLLECTION = "signals"
PROJECTS_COLLECTION = "projects"


class SignalCreate(BaseModel):
    phrase: str
    group: str = "problem"
    isActive: bool = True


class SignalUpdate(BaseModel):
    phrase: Optional[str] = None
    group: Optional[str] = None
    isActive: Optional[bool] = None


@router.get("")
async def list_signals(project_id: str, user: dict = Depends(get_current_user)):
    _check_project_access(project_id, user["_id"])
    signals = vtstorage.get_many(
        collection=COLLECTION,
        query={"projectId": project_id},
        limit=200,
        sort=[("group", 1), ("createdAt", 1)],
    )
    return {"signals": signals}


@router.post("")
async def create_signal(project_id: str, signal: SignalCreate, user: dict = Depends(get_current_user)):
    _check_project_access(project_id, user["_id"])
    signal_id = str(uuid.uuid4())
    doc = {
        "_id": signal_id,
        "projectId": project_id,
        "userId": user["_id"],
        "phrase": signal.phrase,
        "group": signal.group,
        "isActive": signal.isActive,
        "createdAt": datetime.now(),
    }
    vtstorage.insert_one(collection=COLLECTION, set_object=doc)
    return doc


@router.put("/{signal_id}")
async def update_signal(project_id: str, signal_id: str, signal: SignalUpdate, user: dict = Depends(get_current_user)):
    _check_project_access(project_id, user["_id"])
    updates = {k: v for k, v in signal.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    vtstorage.update_one(
        collection=COLLECTION,
        query={"_id": signal_id, "projectId": project_id},
        set_object={"$set": updates}
    )
    updated = vtstorage.get_one(collection=COLLECTION, query={"_id": signal_id})
    return updated


@router.delete("/{signal_id}")
async def delete_signal(project_id: str, signal_id: str, user: dict = Depends(get_current_user)):
    _check_project_access(project_id, user["_id"])
    vtstorage.delete_one(collection=COLLECTION, query={"_id": signal_id, "projectId": project_id})
    return {"deleted": True}


@router.post("/generate")
async def generate_signals(project_id: str, user: dict = Depends(get_current_user)):
    project = _check_project_access(project_id, user["_id"])
    llm = get_llm()
    if not llm:
        raise HTTPException(status_code=503, detail="LLM not configured")

    system = (
        "You are a growth intelligence assistant. Generate high-intent search phrases that a product can use "
        "to find relevant Reddit conversations. Return JSON only."
    )

    user_msg = f"""
Product: {project.get('name', '')}
Description: {project.get('description', '')}
Target user: {project.get('targetUser', '')}
Core problem: {project.get('coreProblem', '')}

Generate 30-40 high-intent search phrases grouped into three categories:
- problem: people describing pain points this product solves
- alternative: people asking about alternatives or comparing tools  
- question: people asking for tool recommendations or how-tos

Return JSON: {{ "signals": [ {{ "phrase": "...", "group": "problem|alternative|question" }}, ... ] }}

Focus on natural language people actually use on Reddit. Be specific and varied.
Keep phrases short (2-7 words). No duplicates.
"""

    response, _ = llm.call(
        [{"role": "system", "content": system}, {"role": "user", "content": user_msg}],
        response_format="json",
        temperature=0.7,
    )

    try:
        data = json.loads(response) if isinstance(response, str) else response
        phrases = data.get("signals", [])
    except Exception as e:
        vtlog.error("generate_signals_parse_error", err=str(e))
        raise HTTPException(status_code=500, detail="Failed to parse LLM response")

    # Delete existing AI-generated signals and replace
    created = []
    for item in phrases:
        if not item.get("phrase"):
            continue
        signal_id = str(uuid.uuid4())
        doc = {
            "_id": signal_id,
            "projectId": project_id,
            "userId": user["_id"],
            "phrase": item["phrase"],
            "group": item.get("group", "problem"),
            "isActive": True,
            "createdAt": datetime.now(),
            "source": "ai",
        }
        vtstorage.insert_one(collection=COLLECTION, set_object=doc)
        created.append(doc)

    vtlog.info("signals_generated", project_id=project_id, count=len(created))
    return {"signals": created}


def _check_project_access(project_id: str, user_id: str) -> dict:
    project = vtstorage.get_one(collection=PROJECTS_COLLECTION, query={"_id": project_id, "userId": user_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
