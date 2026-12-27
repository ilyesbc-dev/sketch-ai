import mimetypes
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .database.db import init_db
from .routes.leaderboard import router as leaderboard_router

# Ensure .wasm and .task files serve with proper MIME types offline
mimetypes.add_type("application/wasm", ".wasm")
mimetypes.add_type("application/octet-stream", ".task")
mimetypes.add_type("application/octet-stream", ".bin")


def _get_frontend_dist() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS) / "frontend_dist"
    return Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SKETCH AI ARENA API",
    description="Leaderboard and statistics backend for the Skikda I-Tech Club air-drawing exhibition.",
    version="1.0.0",
    lifespan=lifespan,
)

# Frontend and API share an origin; do not enable wildcard cross-origin access.
if os.environ.get("ARENA_ALLOWED_ORIGINS"):
    from fastapi.middleware.cors import CORSMiddleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in os.environ["ARENA_ALLOWED_ORIGINS"].split(",") if o.strip()],
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

app.include_router(leaderboard_router)

DIST_DIR = _get_frontend_dist()

if DIST_DIR.exists():
    # Mount static assets (JS/CSS, WASM, models)
    for subdir in ("assets", "models", "wasm"):
        p = DIST_DIR / subdir
        if p.exists():
            app.mount(f"/{subdir}", StaticFiles(directory=str(p)), name=subdir)

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = (DIST_DIR / full_path).resolve()
        if not candidate.is_relative_to(DIST_DIR.resolve()):
            raise HTTPException(status_code=404)
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404)
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        index_file = DIST_DIR / "index.html"
        if index_file.exists():
            return FileResponse(str(index_file), headers={"Cache-Control": "no-cache"})
        return {"error": "Frontend build not found"}
