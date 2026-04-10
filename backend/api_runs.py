from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from datetime import datetime
import uuid

from api_shared import vtstorage, vtlog, get_current_user
from signal_logic import execute_run

router = APIRouter(prefix="/projects/{project_id}/runs", tags=["runs"])
COLLECTION = "runs"
PROJECTS_COLLECTION = "projects"


@router.get("")
async def list_runs(project_id: str, user: dict = Depends(get_current_user)):
    _check_access(project_id, user["_id"])
    runs = vtstorage.get_many(
        collection=COLLECTION,
        query={"projectId": project_id},
        limit=50,
        sort=[("startedAt", -1)],
    )
    return {"runs": runs}


@router.post("")
async def trigger_run(
    project_id: str,
    background_tasks: BackgroundTasks,
    user: dict = Depends(get_current_user),
):
    project = _check_access(project_id, user["_id"])

    # Check no active run
    active = vtstorage.get_one(
        collection=COLLECTION,
        query={"projectId": project_id, "status": {"$in": ["pending", "running"]}}
    )
    if active:
        raise HTTPException(status_code=409, detail="A run is already in progress")

    run_id = str(uuid.uuid4())
    run_doc = {
        "_id": run_id,
        "projectId": project_id,
        "userId": user["_id"],
        "status": "pending",
        "triggeredBy": "manual",
        "startedAt": datetime.now(),
        "completedAt": None,
        "stats": {},
    }
    vtstorage.insert_one(collection=COLLECTION, set_object=run_doc)

    # Execute in background
    background_tasks.add_task(execute_run, run_id, project_id, project, vtstorage, vtlog)

    return run_doc


@router.get("/{run_id}")
async def get_run(project_id: str, run_id: str, user: dict = Depends(get_current_user)):
    _check_access(project_id, user["_id"])
    run = vtstorage.get_one(collection=COLLECTION, query={"_id": run_id, "projectId": project_id})
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


def _check_access(project_id: str, user_id: str) -> dict:
    project = vtstorage.get_one(
        collection=PROJECTS_COLLECTION,
        query={"_id": project_id, "userId": user_id}
    )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
