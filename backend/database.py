"""
Per-user analysis history stored in Firestore on Vercel and SQLite locally.

Firestore documents live below users/{uid}/analysis_sessions, so every history
and statistics request is scoped to the authenticated Firebase user.
"""

import json
import os
import sqlite3
import threading
from datetime import datetime, timezone
from typing import Any, Optional

from firebase_service import get_firestore_client, is_vercel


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
    """Initialize Firestore or create the local SQLite tables."""
    firestore_db = get_firestore_client()
    if firestore_db:
        return
    if is_vercel():
        raise RuntimeError(
            "Set FIREBASE_SERVICE_ACCOUNT_JSON to enable authenticated Firestore storage."
        )

    conn = _get_conn()
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS analysis_sessions (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id       TEXT NOT NULL DEFAULT 'local',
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
        """
    )
    columns = {
        row["name"] for row in conn.execute("PRAGMA table_info(analysis_sessions)")
    }
    if "user_id" not in columns:
        conn.execute(
            "ALTER TABLE analysis_sessions ADD COLUMN user_id TEXT NOT NULL DEFAULT 'local'"
        )
    conn.executescript(
        """
        CREATE INDEX IF NOT EXISTS idx_sessions_type ON analysis_sessions(session_type);
        CREATE INDEX IF NOT EXISTS idx_sessions_date ON analysis_sessions(created_at);
        CREATE INDEX IF NOT EXISTS idx_sessions_user_date
            ON analysis_sessions(user_id, created_at);
        """
    )
    conn.commit()


def save_session(
    user_id: str,
    session_type: str,
    audio_result: Optional[dict] = None,
    face_result: Optional[dict] = None,
    fusion_result: Optional[dict] = None,
    metadata: Optional[dict] = None,
) -> str:
    """Persist an analysis session for one user and return its ID."""
    now = datetime.now(timezone.utc)

    audio_emotion = audio_confidence = audio_scores = duration = None
    if audio_result:
        audio_emotion = audio_result.get("emotion")
        audio_confidence = audio_result.get("confidence")
        audio_scores = audio_result.get("probabilities", {})
        duration = audio_result.get("duration_seconds")

    face_emotion = face_scores = face_region = None
    if face_result:
        face_emotion = face_result.get("emotion")
        face_scores = face_result.get("scores", {})
        face_region = face_result.get("face_region", {})

    fusion_emotion = fusion_scores = fusion_method = None
    if fusion_result:
        fusion_emotion = fusion_result.get("emotion")
        fusion_scores = fusion_result.get("scores", {})
        fusion_method = fusion_result.get("method")

    firestore_db = get_firestore_client()
    if firestore_db:
        session_ref = (
            firestore_db.collection("users")
            .document(user_id)
            .collection("analysis_sessions")
            .document()
        )
        session_ref.set(
            {
                "session_type": session_type,
                "created_at": now,
                "audio_emotion": audio_emotion,
                "audio_confidence": audio_confidence,
                "audio_scores": audio_scores,
                "face_emotion": face_emotion,
                "face_scores": face_scores,
                "face_region": face_region,
                "fusion_emotion": fusion_emotion,
                "fusion_scores": fusion_scores,
                "fusion_method": fusion_method,
                "duration_seconds": duration,
                "metadata": metadata or {},
            }
        )
        return session_ref.id
    if is_vercel():
        raise RuntimeError("Firestore is unavailable; analysis history was not saved.")

    conn = _get_conn()
    cursor = conn.execute(
        """
        INSERT INTO analysis_sessions
            (user_id, session_type, created_at, audio_emotion, audio_confidence,
             audio_scores, face_emotion, face_scores, face_region,
             fusion_emotion, fusion_scores, fusion_method,
             duration_seconds, metadata)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """,
        (
            user_id, session_type, now.isoformat(), audio_emotion,
            audio_confidence, json.dumps(audio_scores) if audio_scores is not None else None,
            face_emotion, json.dumps(face_scores) if face_scores is not None else None,
            json.dumps(face_region) if face_region is not None else None,
            fusion_emotion, json.dumps(fusion_scores) if fusion_scores is not None else None,
            fusion_method, duration, json.dumps(metadata or {}),
        ),
    )
    conn.commit()
    return str(cursor.lastrowid)


def get_history(
    user_id: str,
    limit: int = 50,
    offset: int = 0,
    session_type: Optional[str] = None,
    emotion: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> dict[str, Any]:
    """Fetch one user's analysis history with optional filters."""
    firestore_db = get_firestore_client()
    if firestore_db:
        sessions = _get_firestore_sessions(firestore_db, user_id)
        if session_type:
            sessions = [s for s in sessions if s.get("session_type") == session_type]
        if emotion:
            sessions = [
                s for s in sessions
                if emotion in (
                    s.get("audio_emotion"),
                    s.get("face_emotion"),
                    s.get("fusion_emotion"),
                )
            ]
        if date_from:
            sessions = [s for s in sessions if (s.get("timestamp") or "") >= date_from]
        if date_to:
            sessions = [s for s in sessions if (s.get("timestamp") or "") <= date_to]
        sessions.sort(key=lambda s: s.get("timestamp") or "", reverse=True)
        total = len(sessions)
        return {
            "sessions": sessions[offset:offset + limit],
            "total": total,
            "limit": limit,
            "offset": offset,
        }
    if is_vercel():
        raise RuntimeError("Firestore is unavailable; user history cannot be loaded.")

    conn = _get_conn()
    clauses = ["user_id = ?"]
    params: list[Any] = [user_id]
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

    where = "WHERE " + " AND ".join(clauses)
    rows = conn.execute(
        f"SELECT * FROM analysis_sessions {where} ORDER BY id DESC LIMIT ? OFFSET ?",
        (*params, limit, offset),
    ).fetchall()
    total = conn.execute(
        f"SELECT COUNT(*) FROM analysis_sessions {where}", params
    ).fetchone()[0]
    return {
        "sessions": [_row_to_dict(row) for row in rows],
        "total": total,
        "limit": limit,
        "offset": offset,
    }


def get_statistics(user_id: str) -> dict[str, Any]:
    """Aggregate statistics from only the requesting user's sessions."""
    firestore_db = get_firestore_client()
    if firestore_db:
        sessions = _get_firestore_sessions(firestore_db, user_id)
    else:
        if is_vercel():
            raise RuntimeError("Firestore is unavailable; user statistics cannot be loaded.")
        conn = _get_conn()
        sessions = [
            _row_to_dict(row)
            for row in conn.execute(
                "SELECT * FROM analysis_sessions WHERE user_id = ? ORDER BY id DESC",
                (user_id,),
            ).fetchall()
        ]

    sessions.sort(key=lambda session: session.get("timestamp") or "", reverse=True)
    type_counts: dict[str, int] = {}
    emotion_freq: dict[str, int] = {}
    audio_dist: dict[str, int] = {}
    face_dist: dict[str, int] = {}
    fusion_dist: dict[str, int] = {}

    for session in sessions:
        session_type = session.get("session_type")
        if session_type:
            type_counts[session_type] = type_counts.get(session_type, 0) + 1
        for field in ("audio_emotion", "face_emotion", "fusion_emotion"):
            emotion = session.get(field)
            if emotion:
                emotion_freq[emotion] = emotion_freq.get(emotion, 0) + 1
        for field, distribution in (
            ("audio_emotion", audio_dist),
            ("face_emotion", face_dist),
            ("fusion_emotion", fusion_dist),
        ):
            emotion = session.get(field)
            if emotion:
                distribution[emotion] = distribution.get(emotion, 0) + 1

    return {
        "total_sessions": len(sessions),
        "sessions_by_type": type_counts,
        "most_frequent_emotion": max(emotion_freq, key=emotion_freq.get)
        if emotion_freq else None,
        "emotion_frequency": emotion_freq,
        "audio_emotion_distribution": audio_dist,
        "face_emotion_distribution": face_dist,
        "fusion_emotion_distribution": fusion_dist,
        "recent_sessions": sessions[:10],
    }


def _get_firestore_sessions(firestore_db, user_id: str) -> list[dict[str, Any]]:
    documents = (
        firestore_db.collection("users")
        .document(user_id)
        .collection("analysis_sessions")
        .stream()
    )
    sessions = []
    for document in documents:
        session = document.to_dict() or {}
        session["id"] = document.id
        sessions.append(_normalize_record(session))
    return sessions


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    record = dict(row)
    record.pop("user_id", None)
    for key in ("audio_scores", "face_scores", "face_region", "fusion_scores", "metadata"):
        if record.get(key):
            try:
                record[key] = json.loads(record[key])
            except (json.JSONDecodeError, TypeError):
                pass
    return _normalize_record(record)


def _normalize_record(record: dict[str, Any]) -> dict[str, Any]:
    created_at = record.get("created_at")
    if isinstance(created_at, datetime):
        created_at = created_at.isoformat()
    record["created_at"] = created_at
    record["dominant_emotion"] = (
        record.get("fusion_emotion")
        or record.get("face_emotion")
        or record.get("audio_emotion")
        or "Neutral"
    )
    record["timestamp"] = created_at

    face_scores = record.get("face_scores")
    face_emotion = record.get("face_emotion")
    if isinstance(face_scores, dict) and face_emotion:
        face_key = str(face_emotion).lower()
        record["face_confidence"] = round(float(face_scores.get(face_key, 0)), 1)
    else:
        record["face_confidence"] = 0.0
    return record
