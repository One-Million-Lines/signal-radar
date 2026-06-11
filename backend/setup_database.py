"""
Setup script for SignalRadar MongoDB database.
Creates indices and seeds an initial admin user.

Usage:
    source .venv/bin/activate
    python setup_database.py
"""
import os
import sys
from vtutils.misc import get_project_root
import uuid
from datetime import datetime, timezone

ROOT_DIR = get_project_root()
sys.path.append(ROOT_DIR)

from vtutils.confparser import env_config, parse_config
from vtutils.vtlogger import initLog
from vtstorage.perm_storage import VTPermStorage
from api_shared import hash_password

package_name = "setup_database"
vtlog = initLog(package_name)

config = env_config(f"{ROOT_DIR}/.env")
configuration = parse_config("all.ini", config)

vtstorage = VTPermStorage(
    configuration["env_config"]["PERMANENT_STORAGE"],
    configuration["mongodb"],
    params={"database": configuration["env_config"]["PERMANENT_DB"]},
)


def create_indices():
    # users: unique email
    vtstorage.ensure_index(collection="users", index_options={"fields": "email", "unique": True, "name": "idx_users_email"})
    vtlog.info("index_created", collection="users", index="idx_users_email")

    # projects: by userId + updatedAt (dashboard listing)
    vtstorage.ensure_index(collection="projects", index_options={"fields": [("userId", 1), ("updatedAt", -1)], "name": "idx_projects_user_updated"})
    vtlog.info("index_created", collection="projects", index="idx_projects_user_updated")

    # signals: by projectId
    vtstorage.ensure_index(collection="signals", index_options={"fields": "projectId", "name": "idx_signals_project"})
    vtlog.info("index_created", collection="signals", index="idx_signals_project")

    # runs: by projectId + status
    vtstorage.ensure_index(collection="runs", index_options={"fields": [("projectId", 1), ("status", 1)], "name": "idx_runs_project_status"})
    vtlog.info("index_created", collection="runs", index="idx_runs_project_status")

    # opportunities: composite for feed queries
    vtstorage.ensure_index(collection="opportunities", index_options={"fields": [("projectId", 1), ("status", 1), ("score", -1)], "name": "idx_opps_project_status_score"})
    vtstorage.ensure_index(collection="opportunities", index_options={"fields": [("userId", 1), ("status", 1)], "name": "idx_opps_user_status"})
    vtstorage.ensure_index(collection="opportunities", index_options={"fields": [("projectId", 1), ("postId", 1)], "unique": True, "name": "idx_opps_project_post_unique"})
    vtlog.info("index_created", collection="opportunities", index="idx_opps_*")


def seed_user(email: str | None = None, password: str | None = None):
    email = email or os.environ.get("SEED_ADMIN_EMAIL", "admin@signalradar.local")
    password = password or os.environ.get("SEED_ADMIN_PASSWORD", "change-me-before-use")
    existing = vtstorage.get_one(collection="users", query={"email": email})
    if existing:
        vtlog.info("seed_user_exists", email=email)
        return

    user_doc = {
        "_id": str(uuid.uuid4()),
        "email": email,
        "password": hash_password(password),
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    vtstorage.insert_one(collection="users", set_object=user_doc)
    vtlog.info("seed_user_created", email=email, id=user_doc["_id"])
    print(f"\n  Seed user created: {email} / {password}\n")


if __name__ == "__main__":
    print("Creating indices...")
    create_indices()
    print("Seeding admin user...")
    seed_user()
    print("Done.")
