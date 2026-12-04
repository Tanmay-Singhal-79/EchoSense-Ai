import os
import sys
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

PROJECT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = PROJECT_DIR / "backend"

sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("HOME", tempfile.gettempdir())
os.environ.setdefault(
    "ECHOSENSE_DB_PATH",
    str(Path(tempfile.gettempdir()) / "echosense.db"),
)

from main import app as backend_app


@asynccontextmanager
async def lifespan(app):
    async with backend_app.router.lifespan_context(backend_app):
        yield


app = FastAPI(
    lifespan=lifespan,
    telemetry={"tracing": False, "metrics": False, "logs": False},
)
app.mount("/api", backend_app)
app.frontend(
    "/",
    directory=str(PROJECT_DIR / "frontend" / "dist"),
    fallback="index.html",
    check_dir=False,
)
