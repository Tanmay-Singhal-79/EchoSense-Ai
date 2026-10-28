"""
EchoSense AI — SQLite persistence layer.

Stores every analysis session (audio, face, multimodal) with timestamps and
full prediction results so the frontend can display history, statistics, and
dashboard metrics.
"""

import json
import os
import sqlite3
import threading
from datetime import datetime, timezone
from typing import Any, Optional


DB_PATH = os.getenv(
    "ECHOSENSE_DB_PATH",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "echosense.db"),
)

_local = threading.local()


def _get_conn() -> sqlite3.Connection:
    """Return a thread-local SQLite connection."""
    if not hasattr(_local, "conn") or _local.conn is None:
        _local.conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        _local.conn.row_factory = sqlite3.Row
        _local.conn.execute("PRAGMA journal_mode=WAL")
        _local.conn.execute("PRAGMA foreign_keys=ON")
    return _local.conn


def init_db() -> None:
    """Create tables if they don't exist."""
    conn = _get_conn()
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS analysis_sessions (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            session_type  TEXT NOT NULL CHECK(session_type IN ('audio','face','multimodal')),
            created_at    TEXT NOT NULL DEFAULT (datetime('now')),
            audio_emotion TEXT,
            audio_confidence REAL,
            audio_scores  TEXT,
            face_emotion  TEXT,
            face_scores   TEXT,
            face_region   TEXT,
            fusion_emotion TEXT,
            fusion_scores  TEXT,
            fusion_method  TEXT,
            duration_seconds REAL,
            metadata      TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_sessions_type ON analysis_sessions(session_type);
        CREATE INDEX IF NOT EXISTS idx_sessions_date ON analysis_sessions(created_at);
        """
    )
    conn.commit()


def save_session(
    session_type: str,
    audio_result: Optional[dict] = None,
    face_result: Optional[dict] = None,
    fusion_result: Optional[dict] = None,
    metadata: Optional[dict] = None,
) -> int:
    """Persist an analysis session and return its row ID."""
    conn = _get_conn()
    now = datetime.now(timezone.utc).isoformat()

    audio_emotion = audio_confidence = audio_scores = duration = None
    if audio_result:
        audio_emotion = audio_result.get("emotion")
        audio_confidence = audio_result.get("confidence")
        audio_scores = json.dumps(audio_result.get("probabilities", {}))
        duration = audio_result.get("duration_seconds")

    face_emotion = face_scores_json = face_region_json = None
    if face_result:
        face_emotion = face_result.get("emotion")
        face_scores_json = json.dumps(face_result.get("scores", {}))
        face_region_json = json.dumps(face_result.get("face_region", {}))

    fusion_emotion = fusion_scores_json = fusion_method = None
    if fusion_result:
        fusion_emotion = fusion_result.get("emotion")
        fusion_scores_json = json.dumps(fusion_result.get("scores", {}))
        fusion_method = fusion_result.get("method")

    cur = conn.execute(
        """
        INSERT INTO analysis_sessions
            (session_type, created_at, audio_emotion, audio_confidence,
             audio_scores, face_emotion, face_scores, face_region,
             fusion_emotion, fusion_scores, fusion_method,
             duration_seconds, metadata)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
        """,
        (
            session_type, now, audio_emotion, audio_confidence,
            audio_scores, face_emotion, face_scores_json, face_region_json,
            fusion_emotion, fusion_scores_json, fusion_method,
            duration, json.dumps(metadata or {}),
        ),
    )
    conn.commit()
    return cur.lastrowid


def get_history(
    limit: int = 50,
    offset: int = 0,
    session_type: Optional[str] = None,
    emotion: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> list[dict[str, Any]]:
    """Fetch analysis history with optional filters."""
    conn = _get_conn()
    clauses: list[str] = []
    params: list[Any] = []

    if session_type:
        clauses.append("session_type = ?")
        params.append(session_type)
    if emotion:
        clauses.append(
            "(audio_emotion = ? OR face_emotion = ? OR fusion_emotion = ?)"
        )
        params.extend([emotion, emotion, emotion])
    if date_from:
        clauses.append("created_at >= ?")
        params.append(date_from)
    if date_to:
        clauses.append("created_at <= ?")
        params.append(date_to)

    where = ""
    if clauses:
        where = "WHERE " + " AND ".join(clauses)

    rows = conn.execute(
        f"SELECT * FROM analysis_sessions {where} ORDER BY id DESC LIMIT ? OFFSET ?",
        (*params, limit, offset),
    ).fetchall()

    total = conn.execute(
        f"SELECT COUNT(*) FROM analysis_sessions {where}", params
    ).fetchone()[0]

    return {
        "sessions": [_row_to_dict(r) for r in rows],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


def get_statistics() -> dict[str, Any]:
    """Aggregate statistics for the dashboard."""
    conn = _get_conn()

    total = conn.execute("SELECT COUNT(*) FROM analysis_sessions").fetchone()[0]

    type_counts = {}
    for row in conn.execute(
        "SELECT session_type, COUNT(*) as cnt FROM analysis_sessions GROUP BY session_type"
    ):
        type_counts[row["session_type"]] = row["cnt"]

    # Most frequent detected emotion (considering all types)
    emotion_freq: dict[str, int] = {}
    for row in conn.execute("SELECT audio_emotion, face_emotion, fusion_emotion FROM analysis_sessions"):
        for emo in [row["audio_emotion"], row["face_emotion"], row["fusion_emotion"]]:
            if emo:
                emotion_freq[emo] = emotion_freq.get(emo, 0) + 1

    most_frequent = max(emotion_freq, key=emotion_freq.get) if emotion_freq else None

    # Audio emotion distribution
    audio_dist: dict[str, int] = {}
    for row in conn.execute(
        "SELECT audio_emotion, COUNT(*) as cnt FROM analysis_sessions WHERE audio_emotion IS NOT NULL GROUP BY audio_emotion"
    ):
        audio_dist[row["audio_emotion"]] = row["cnt"]

    # Face emotion distribution
    face_dist: dict[str, int] = {}
    for row in conn.execute(
        "SELECT face_emotion, COUNT(*) as cnt FROM analysis_sessions WHERE face_emotion IS NOT NULL GROUP BY face_emotion"
    ):
        face_dist[row["face_emotion"]] = row["cnt"]

    # Fusion emotion distribution
    fusion_dist: dict[str, int] = {}
    for row in conn.execute(
        "SELECT fusion_emotion, COUNT(*) as cnt FROM analysis_sessions WHERE fusion_emotion IS NOT NULL GROUP BY fusion_emotion"
    ):
        fusion_dist[row["fusion_emotion"]] = row["cnt"]

    # Recent 10 sessions
    recent_rows = conn.execute(
        "SELECT * FROM analysis_sessions ORDER BY id DESC LIMIT 10"
    ).fetchall()

    return {
        "total_sessions": total,
        "sessions_by_type": type_counts,
        "most_frequent_emotion": most_frequent,
        "emotion_frequency": emotion_freq,
        "audio_emotion_distribution": audio_dist,
        "face_emotion_distribution": face_dist,
        "fusion_emotion_distribution": fusion_dist,
        "recent_sessions": [_row_to_dict(r) for r in recent_rows],
    }


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    d = dict(row)
    for key in ("audio_scores", "face_scores", "face_region", "fusion_scores", "metadata"):
        if d.get(key):
            try:
                d[key] = json.loads(d[key])
            except (json.JSONDecodeError, TypeError):
                pass

    # Normalized fields and aliases for frontend components
    d["dominant_emotion"] = (
        d.get("fusion_emotion")
        or d.get("face_emotion")
        or d.get("audio_emotion")
        or "Neutral"
    )
    d["timestamp"] = d.get("created_at")

    if d.get("face_scores") and isinstance(d["face_scores"], dict) and d.get("face_emotion"):
        face_key = str(d["face_emotion"]).lower()
        if face_key in d["face_scores"]:
            d["face_confidence"] = round(float(d["face_scores"][face_key]), 1)
        else:
            d["face_confidence"] = 0.0
    elif "face_confidence" not in d:
        d["face_confidence"] = 0.0

    return d
