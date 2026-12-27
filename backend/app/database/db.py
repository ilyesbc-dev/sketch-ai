import os
import sqlite3
import sys
from contextlib import contextmanager
from pathlib import Path


def _get_db_path() -> Path:
    if path := os.environ.get("ARENA_DB_PATH"):
        return Path(path).expanduser().resolve()
    if getattr(sys, "frozen", False):
        # Persist SQLite database next to SketchAIArena.exe
        return Path(sys.executable).resolve().parent / "arena_leaderboard.db"
    return Path(__file__).resolve().parent.parent.parent / "arena_leaderboard.db"


DB_PATH = _get_db_path()


@contextmanager
def get_connection():
    conn = sqlite3.connect(str(DB_PATH), timeout=10)
    conn.row_factory = sqlite3.Row
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with get_connection() as conn:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS scores (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                player_name TEXT NOT NULL,
                score INTEGER NOT NULL DEFAULT 0,
                success_count INTEGER NOT NULL DEFAULT 0,
                attempts INTEGER NOT NULL DEFAULT 1,
                mode TEXT NOT NULL DEFAULT 'classic',
                best_time_sec REAL,
                top_challenge TEXT,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS game_stats (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                total_games INTEGER NOT NULL DEFAULT 0,
                total_sketches INTEGER NOT NULL DEFAULT 0,
                total_recognized INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO game_stats (id, total_games, total_sketches, total_recognized)
            VALUES (1, 0, 0, 0)
            """
        )
        conn.commit()
