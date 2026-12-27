from pydantic import BaseModel, Field
from typing import Optional


class ScoreCreate(BaseModel):
    player_name: str = Field(..., min_length=1, max_length=24)
    score: int = Field(..., ge=0)
    success_count: int = Field(default=0, ge=0)
    attempts: int = Field(default=1, ge=1)
    mode: str = Field(default="classic")
    best_time_sec: Optional[float] = Field(default=None, ge=0)
    top_challenge: Optional[str] = Field(default=None, max_length=40)


class ScoreEntry(BaseModel):
    id: int
    player_name: str
    score: int
    success_count: int
    attempts: int
    mode: str
    best_time_sec: Optional[float]
    top_challenge: Optional[str]
    created_at: str


class StatsResponse(BaseModel):
    total_games: int
    total_sketches: int
    total_recognized: int
    recognition_rate: float
    top_score: int
    unique_players: int
