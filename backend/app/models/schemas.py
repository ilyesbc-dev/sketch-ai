from pydantic import BaseModel, Field, model_validator, field_validator
from typing import Optional, Literal


class ScoreCreate(BaseModel):
    player_name: str = Field(..., min_length=1, max_length=24)
    score: int = Field(..., ge=0, le=100_000)
    success_count: int = Field(default=0, ge=0, le=100)
    attempts: int = Field(default=1, ge=1, le=100)
    mode: Literal["classic", "battle"] = "classic"
    best_time_sec: Optional[float] = Field(default=None, ge=0, le=30, allow_inf_nan=False)
    top_challenge: Optional[str] = Field(default=None, max_length=40)

    @field_validator("player_name")
    @classmethod
    def clean_name(cls, name: str) -> str:
        name = name.strip()
        if not name or any(ord(ch) < 32 for ch in name):
            raise ValueError("Invalid player name")
        return name

    @model_validator(mode="after")
    def plausible_score(self):
        if self.success_count > self.attempts or self.score > self.success_count * 1000:
            raise ValueError("Inconsistent score or attempt count")
        return self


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
