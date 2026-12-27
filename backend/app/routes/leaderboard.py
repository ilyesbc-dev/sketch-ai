import os
from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from ..database.db import get_connection
from ..models.schemas import ScoreCreate, ScoreEntry, StatsResponse

router = APIRouter(prefix="/api", tags=["leaderboard"])


def writes_enabled():
    return os.environ.get("ARENA_SCORE_MODE", "readonly") == "exhibition"


@router.get("/health")
def health():
    return {"status": "ok", "service": "sketch-ai-arena-backend", "score_writes": writes_enabled()}


@router.get("/leaderboard", response_model=List[ScoreEntry])
def get_leaderboard(
    limit: int = Query(default=10, ge=1, le=50),
    mode: Optional[str] = Query(default=None),
):
    with get_connection() as conn:
        if mode is not None and mode not in ("classic", "battle", "free"):
            raise HTTPException(status_code=422, detail="Unknown game mode")
        if mode:
            rows = conn.execute(
                """
                SELECT id, player_name, score, success_count, attempts, mode,
                       best_time_sec, top_challenge, created_at
                FROM scores
                WHERE mode = ?
                ORDER BY score DESC, success_count DESC, created_at ASC
                LIMIT ?
                """,
                (mode, limit),
            ).fetchall()
        else:
            rows = conn.execute(
                """
                SELECT id, player_name, score, success_count, attempts, mode,
                       best_time_sec, top_challenge, created_at
                FROM scores
                ORDER BY score DESC, success_count DESC, created_at ASC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
    return [dict(r) for r in rows]


@router.post("/scores", response_model=ScoreEntry, status_code=201)
def create_score(payload: ScoreCreate):
    if not writes_enabled():
        raise HTTPException(status_code=403, detail="Public scores are stored on the player device")
    clean_name = payload.player_name.strip() or "Anonymous"
    with get_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO scores (player_name, score, success_count, attempts, mode, best_time_sec, top_challenge)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                clean_name,
                payload.score,
                payload.success_count,
                payload.attempts,
                payload.mode,
                payload.best_time_sec,
                payload.top_challenge,
            ),
        )
        conn.execute(
            """
            UPDATE game_stats
            SET total_games = total_games + 1,
                total_sketches = total_sketches + ?,
                total_recognized = total_recognized + ?
            WHERE id = 1
            """,
            (payload.attempts, payload.success_count),
        )
        conn.commit()
        row = conn.execute(
            """
            SELECT id, player_name, score, success_count, attempts, mode,
                   best_time_sec, top_challenge, created_at
            FROM scores WHERE id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()
    return dict(row)


@router.get("/stats", response_model=StatsResponse)
def get_stats():
    with get_connection() as conn:
        stats = conn.execute(
            "SELECT total_games, total_sketches, total_recognized FROM game_stats WHERE id = 1"
        ).fetchone()
        agg = conn.execute(
            "SELECT COALESCE(MAX(score), 0) AS top_score, COUNT(DISTINCT LOWER(player_name)) AS unique_players FROM scores"
        ).fetchone()
    total_sketches = stats["total_sketches"] if stats else 0
    total_recognized = stats["total_recognized"] if stats else 0
    rate = (total_recognized / total_sketches * 100.0) if total_sketches > 0 else 0.0
    return StatsResponse(
        total_games=stats["total_games"] if stats else 0,
        total_sketches=total_sketches,
        total_recognized=total_recognized,
        recognition_rate=round(rate, 1),
        top_score=agg["top_score"] if agg else 0,
        unique_players=agg["unique_players"] if agg else 0,
    )
