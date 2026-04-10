import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api_shared import vtlog, package_name, config
from api_auth import router as auth_router
from api_projects import router as projects_router
from api_signals import router as signals_router
from api_runs import router as runs_router
from api_opportunities import router as opportunities_router
import signal
import sys

app = FastAPI(
    title="SignalRadar API",
    description="High-intent conversation discovery API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5312",
        "http://127.0.0.1:5312",
        "https://onemillionlines.com",
        "https://www.onemillionlines.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(projects_router)
app.include_router(signals_router)
app.include_router(runs_router)
app.include_router(opportunities_router)


@app.get("/")
async def root():
    return {"service": package_name, "status": "running"}


@app.get("/health")
async def health():
    return {"status": "ok"}


def exit_handler(sig_num, frame):
    vtlog.info("Stopping application: {0}".format(package_name))
    sys.exit()


if __name__ == "__main__":
    signal.signal(signal.SIGTERM, exit_handler)
    signal.signal(signal.SIGINT, exit_handler)

    port = int(config.get("APP_PORT", "5212"))
    host = config.get("APP_HOST", "0.0.0.0")

    vtlog.info("Starting SignalRadar API", port=port, host=host)
    uvicorn.run(app, port=port, host=host, log_level="info")
