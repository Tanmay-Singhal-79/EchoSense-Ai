"""
Pydantic response schemas for the EchoSense AI API.
"""

from typing import Any, Optional
from pydantic import BaseModel, Field


class AudioPrediction(BaseModel):
    modality: str = "audio"
    emotion: str
    confidence: float
    probabilities: dict[str, float]
    duration_seconds: float


class FacePrediction(BaseModel):
    modality: str = "face"
    emotion: str
    scores: dict[str, float]
    face_region: dict[str, Any] = Field(default_factory=dict)


class FusionResult(BaseModel):
    method: str
    warning: str
    emotion: str
    scores: dict[str, float]


class MultimodalPrediction(BaseModel):
    audio: dict[str, Any]
    face: dict[str, Any]
    fusion: FusionResult


class HealthResponse(BaseModel):
    status: str
    audio_model_loaded: bool
    deepface_available: bool
    checkpoint: dict[str, Any]


class HistoryQuery(BaseModel):
    limit: int = Field(50, ge=1, le=200)
    offset: int = Field(0, ge=0)
    session_type: Optional[str] = None
    emotion: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None


class SessionResponse(BaseModel):
    id: int
    session_type: str
    created_at: str
    audio_emotion: Optional[str] = None
    audio_confidence: Optional[float] = None
    audio_scores: Optional[dict[str, float]] = None
    face_emotion: Optional[str] = None
    face_scores: Optional[dict[str, float]] = None
    face_region: Optional[dict[str, Any]] = None
    fusion_emotion: Optional[str] = None
    fusion_scores: Optional[dict[str, float]] = None
    fusion_method: Optional[str] = None
    duration_seconds: Optional[float] = None
    metadata: Optional[dict[str, Any]] = None


class HistoryResponse(BaseModel):
    sessions: list[SessionResponse]
    total: int
    limit: int
    offset: int


class StatsResponse(BaseModel):
    total_sessions: int
    sessions_by_type: dict[str, int]
    most_frequent_emotion: Optional[str]
    emotion_frequency: dict[str, int]
    audio_emotion_distribution: dict[str, int]
    face_emotion_distribution: dict[str, int]
    fusion_emotion_distribution: dict[str, int]
    recent_sessions: list[dict[str, Any]]
