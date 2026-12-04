"""
EchoSense AI — FastAPI Backend
Real-Time Multimodal Emotion Recognition System

Endpoints:
  GET  /health           — Server & model status
  POST /predict/audio    — Audio emotion (LogMelCNN)
  POST /predict/face     — Facial emotion (DeepFace)
  POST /predict/multimodal — Combined audio + face
  GET  /history          — Analysis session history
  GET  /statistics       — Dashboard aggregates
  WS   /ws/live          — Real-time live detection stream
"""

import base64
import io
import json
import logging
import os
import tempfile
from contextlib import asynccontextmanager
from typing import Any, Optional

import numpy as np
from fastapi import (
    Depends,
    FastAPI,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
    WebSocket,
    WebSocketDisconnect,
)
from fastapi.middleware.cors import CORSMiddleware

from audio_model import AudioEmotionPredictor
from face_model import FaceEmotionPredictor
from fusion import fuse_predictions, AUDIO_LABELS
from database import init_db, save_session, get_history, get_statistics
from firebase_auth import (
    FirebaseAuthUnavailable,
    InvalidFirebaseToken,
    require_user,
    verify_id_token,
)

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("echosense")

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")
AUDIO_CHECKPOINT = os.getenv(
    "ECHOSENSE_AUDIO_CHECKPOINT",
    os.path.join(MODELS_DIR, "logmel_cnn_v2_best.pth"),
)
FACE_WEIGHTS = os.path.join(MODELS_DIR, "facial_expression_model_weights.h5")

# ---------------------------------------------------------------------------
# Global predictor singletons (set at startup)
# ---------------------------------------------------------------------------
audio_predictor: Optional[AudioEmotionPredictor] = None
face_predictor: Optional[FaceEmotionPredictor] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load models once at startup, tear down on shutdown."""
    global audio_predictor, face_predictor

    logger.info("Initialising database …")
    init_db()

    logger.info("Loading audio model from %s …", AUDIO_CHECKPOINT)
    audio_predictor = AudioEmotionPredictor(AUDIO_CHECKPOINT)
    logger.info("Audio model loaded.  Checkpoint info: %s", audio_predictor.checkpoint_info)

    logger.info("Loading face model weights from %s …", FACE_WEIGHTS)
    face_predictor = FaceEmotionPredictor(FACE_WEIGHTS)
    logger.info("Face model ready (weights cached at %s).", face_predictor.cached_weights)

    # Warm up DeepFace so the first request isn't slow
    logger.info("Warming up DeepFace …")
    try:
        dummy = np.zeros((48, 48, 3), dtype=np.uint8)
        import cv2
        _, buf = cv2.imencode(".jpg", dummy)
        face_predictor.predict_no_enforce(buf.tobytes())
    except Exception:
        pass
    logger.info("All models ready ✓")

    yield  # --- application runs here ---

    logger.info("Shutting down.")


# ---------------------------------------------------------------------------
# FastAPI App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="EchoSense AI API",
    description="Real-Time Multimodal Emotion Recognition System",
    version="1.0.0",
    lifespan=lifespan,
    telemetry={"tracing": False, "metrics": False, "logs": False},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
async def read_upload(upload: UploadFile) -> bytes:
    data = await upload.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 25 MB limit.")
    return data


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
@app.get("/health")
def health():
    return {
        "status": "ok",
        "audio_model_loaded": audio_predictor is not None,
        "deepface_available": face_predictor is not None,
        "checkpoint": audio_predictor.checkpoint_info if audio_predictor else {},
    }


# ---------------------------------------------------------------------------
# Audio prediction
# ---------------------------------------------------------------------------
@app.post("/predict/audio")
async def predict_audio(
    file: UploadFile = File(...),
    user: dict[str, Any] = Depends(require_user),
):
    data = await read_upload(file)
    try:
        result = audio_predictor.predict(data)
    except Exception as exc:
        logger.error("Audio prediction failed: %s", exc)
        raise HTTPException(status_code=400, detail=f"Audio prediction failed: {exc}")

    save_session(user["uid"], "audio", audio_result=result)
    return {"modality": "audio", **result}


# ---------------------------------------------------------------------------
# Face prediction
# ---------------------------------------------------------------------------
@app.post("/predict/face")
async def predict_face(
    file: UploadFile = File(...),
    user: dict[str, Any] = Depends(require_user),
):
    data = await read_upload(file)
    try:
        result = face_predictor.predict(data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Face prediction failed: %s", exc)
        raise HTTPException(
            status_code=422,
            detail=f"Face detection/emotion analysis failed. Use a clear, front-facing image. Details: {exc}",
        )

    save_session(user["uid"], "face", face_result=result)
    return {"modality": "face", **result}


# ---------------------------------------------------------------------------
# Multimodal prediction
# ---------------------------------------------------------------------------
@app.post("/predict/multimodal")
async def predict_multimodal(
    audio: UploadFile = File(...),
    image: UploadFile = File(...),
    fusion_method: str = Form("average"),
    audio_weight: float = Form(0.5),
    face_weight: float = Form(0.5),
    user: dict[str, Any] = Depends(require_user),
):
    audio_data = await read_upload(audio)
    image_data = await read_upload(image)

    try:
        audio_result = audio_predictor.predict(audio_data)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Audio prediction failed: {exc}")

    try:
        face_result = face_predictor.predict(image_data)
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Face prediction failed: {exc}",
        )

    fusion_result = fuse_predictions(
        audio_result=audio_result,
        face_result=face_result,
        method=fusion_method,
        audio_weight=audio_weight,
        face_weight=face_weight,
    )

    save_session(user["uid"], "multimodal", audio_result, face_result, fusion_result)

    return {
        "audio": audio_result,
        "face": face_result,
        "fusion": fusion_result,
    }


# ---------------------------------------------------------------------------
# History & Statistics
# ---------------------------------------------------------------------------
@app.get("/history")
def history(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    session_type: Optional[str] = Query(None),
    emotion: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    user: dict[str, Any] = Depends(require_user),
):
    return get_history(
        user_id=user["uid"],
        limit=limit,
        offset=offset,
        session_type=session_type,
        emotion=emotion,
        date_from=date_from,
        date_to=date_to,
    )


@app.get("/statistics")
def statistics(user: dict[str, Any] = Depends(require_user)):
    return get_statistics(user["uid"])


# ---------------------------------------------------------------------------
# WebSocket — Live Detection
# ---------------------------------------------------------------------------
@app.websocket("/ws/live")
async def websocket_live(ws: WebSocket):
    """
    Real-time live emotion detection via WebSocket.

    The client sends JSON messages:
      { "type": "face_frame", "data": "<base64 JPEG>" }
      { "type": "audio_chunk", "data": "<base64 audio bytes>" }

    The server responds with prediction JSON for each received frame/chunk.
    """
    await ws.accept()
    logger.info("WebSocket client connected")
    user_id = None
    latest_audio_result = None
    latest_face_result = None
    try:
        try:
            auth_message = json.loads(await ws.receive_text())
        except json.JSONDecodeError:
            await ws.send_json({"type": "auth_error", "error": "Invalid authentication message"})
            await ws.close(code=1008)
            return
        if not isinstance(auth_message, dict) or auth_message.get("type") != "auth":
            await ws.send_json({"type": "auth_error", "error": "Authentication required"})
            await ws.close(code=1008)
            return
        try:
            user = verify_id_token(auth_message.get("token"))
        except FirebaseAuthUnavailable as exc:
            logger.error("WebSocket Firebase configuration error: %s", exc)
            await ws.send_json({"type": "auth_error", "error": "Authentication is unavailable"})
            await ws.close(code=1011)
            return
        except InvalidFirebaseToken:
            await ws.send_json({"type": "auth_error", "error": "Authentication failed"})
            await ws.close(code=1008)
            return

        user_id = user["uid"]
        await ws.send_json({"type": "auth_ok"})

        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                await ws.send_json({"error": "Invalid JSON"})
                continue

            msg_type = msg.get("type")
            b64data = msg.get("data", "")

            if not b64data:
                await ws.send_json({"error": "No data provided"})
                continue

            try:
                payload = base64.b64decode(b64data)
            except Exception:
                await ws.send_json({"error": "Invalid base64 data"})
                continue

            if msg_type == "face_frame":
                try:
                    result = face_predictor.predict_no_enforce(payload)
                    latest_face_result = result
                    await ws.send_json({"type": "face_result", **result})
                except Exception as exc:
                    await ws.send_json({"type": "face_error", "error": str(exc)})

            elif msg_type == "audio_chunk":
                try:
                    result = audio_predictor.predict(payload)
                    latest_audio_result = result
                    await ws.send_json({"type": "audio_result", **result})
                except Exception as exc:
                    await ws.send_json({"type": "audio_error", "error": str(exc)})

            elif msg_type == "multimodal":
                audio_b64 = msg.get("audio_data", "")
                face_b64 = msg.get("face_data", "")
                audio_res = face_res = None
                if audio_b64:
                    try:
                        audio_bytes = base64.b64decode(audio_b64)
                        audio_res = audio_predictor.predict(audio_bytes)
                    except Exception as exc:
                        audio_res = None
                if face_b64:
                    try:
                        face_bytes = base64.b64decode(face_b64)
                        face_res = face_predictor.predict_no_enforce(face_bytes)
                    except Exception:
                        face_res = None

                fusion_res = fuse_predictions(audio_res, face_res)
                latest_audio_result = audio_res
                latest_face_result = face_res
                await ws.send_json({
                    "type": "multimodal_result",
                    "audio": audio_res,
                    "face": face_res,
                    "fusion": fusion_res,
                })
            else:
                await ws.send_json({"error": f"Unknown message type: {msg_type}"})

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as exc:
        logger.error("WebSocket error: %s", exc)
    finally:
        if user_id and (latest_audio_result or latest_face_result):
            session_type = (
                "multimodal"
                if latest_audio_result and latest_face_result
                else "audio" if latest_audio_result else "face"
            )
            fusion_result = (
                fuse_predictions(latest_audio_result, latest_face_result)
                if latest_audio_result and latest_face_result
                else None
            )
            try:
                save_session(
                    user_id,
                    session_type,
                    latest_audio_result,
                    latest_face_result,
                    fusion_result,
                )
            except Exception as exc:
                logger.error("Could not save completed live analysis: %s", exc)


# ---------------------------------------------------------------------------
# Run with: uvicorn main:app --reload --host 0.0.0.0 --port 8000
# ---------------------------------------------------------------------------
