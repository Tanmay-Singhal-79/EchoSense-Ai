import io
import os
import shutil
from typing import Any

import cv2
import librosa
import numpy as np
import torch
import torch.nn as nn
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from deepface import DeepFace

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CHECKPOINT_PATH = os.getenv(
    "ECHOSENSE_AUDIO_CHECKPOINT",
    os.path.join(BASE_DIR, "models", "logmel_cnn_v2_best.pth"),
)
FACE_WEIGHTS_PATH = os.path.join(
    BASE_DIR, "models", "facial_expression_model_weights.h5"
)
DEEPFACE_WEIGHTS_DIR = os.path.join(os.path.expanduser("~"), ".deepface", "weights")

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


def install_deepface_weights():
    """Copy bundled pretrained facial-expression weights into DeepFace's cache."""
    if not os.path.isfile(FACE_WEIGHTS_PATH):
        raise RuntimeError(
            f"DeepFace weights not found: {FACE_WEIGHTS_PATH}. "
            "Place facial_expression_model_weights.h5 in backend/models/."
        )
    os.makedirs(DEEPFACE_WEIGHTS_DIR, exist_ok=True)
    target = os.path.join(
        DEEPFACE_WEIGHTS_DIR, "facial_expression_model_weights.h5"
    )
    if not os.path.isfile(target) or os.path.getsize(target) != os.path.getsize(FACE_WEIGHTS_PATH):
        shutil.copy2(FACE_WEIGHTS_PATH, target)
    return target

AUDIO_LABELS = [
    "Neutral", "Calm", "Happy", "Sad",
    "Angry", "Fearful", "Disgust", "Surprised"
]
FACE_LABELS = ["angry", "disgust", "fear", "happy", "sad", "surprise", "neutral"]


class LogMelCNN(nn.Module):
    def __init__(self, num_classes: int = 8):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv2d(1, 32, kernel_size=3, padding=1),
            nn.BatchNorm2d(32),
            nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Dropout2d(0.15),
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.BatchNorm2d(64),
            nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Dropout2d(0.20),
            nn.Conv2d(64, 128, kernel_size=3, padding=1),
            nn.BatchNorm2d(128),
            nn.ReLU(),
            nn.AdaptiveAvgPool2d((4, 8)),
        )
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(128 * 4 * 8, 128),
            nn.ReLU(),
            nn.Dropout(0.4),
            nn.Linear(128, num_classes),
        )

    def forward(self, x):
        return self.classifier(self.features(x.unsqueeze(1)))


def load_audio_model():
    if not os.path.isfile(CHECKPOINT_PATH):
        raise RuntimeError(
            f"Audio checkpoint not found: {CHECKPOINT_PATH}. "
            "Place logmel_cnn_v2_best.pth in backend/models/."
        )
    checkpoint = torch.load(
        CHECKPOINT_PATH, map_location=DEVICE, weights_only=False
    )
    model = LogMelCNN(num_classes=8).to(DEVICE)
    model.load_state_dict(checkpoint["model"])
    model.eval()

    mean = np.asarray(checkpoint["mel_mean"], dtype=np.float32).reshape(64, 1)
    std = np.asarray(checkpoint["mel_std"], dtype=np.float32).reshape(64, 1)
    std = np.maximum(std, 1e-5)
    labels = checkpoint.get("labels", AUDIO_LABELS)
    return model, mean, std, labels, checkpoint


app = FastAPI(title="EchoSense AI API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

audio_model = None
mel_mean = None
mel_std = None
audio_labels = AUDIO_LABELS
checkpoint_info = {}


@app.on_event("startup")
def startup():
    global audio_model, mel_mean, mel_std, audio_labels, checkpoint_info
    audio_model, mel_mean, mel_std, audio_labels, ckpt = load_audio_model()
    face_weights_path = install_deepface_weights()
    checkpoint_info = {
        "epoch": int(ckpt.get("epoch", -1)),
        "validation_accuracy": float(ckpt.get("val_accuracy", 0.0)),
        "validation_macro_f1": float(ckpt.get("val_macro_f1", 0.0)),
        "device": str(DEVICE),
        "deepface_weights_installed": os.path.isfile(face_weights_path),
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "audio_model_loaded": audio_model is not None,
        "deepface_available": True,
        "checkpoint": checkpoint_info,
    }


async def read_upload(upload: UploadFile) -> bytes:
    data = await upload.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(data) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds 25 MB limit.")
    return data


def predict_audio_bytes(data: bytes) -> dict[str, Any]:
    try:
        audio, sr = librosa.load(io.BytesIO(data), sr=16000, mono=True)
        if audio.size == 0:
            raise ValueError("No audio samples found.")
        mel = librosa.feature.melspectrogram(
            y=audio, sr=sr, n_fft=1024, hop_length=256,
            n_mels=64, fmin=20, fmax=8000
        )
        log_mel = librosa.power_to_db(mel, ref=np.max)
        if log_mel.shape[1] < 256:
            log_mel = np.pad(
                log_mel, ((0, 0), (0, 256 - log_mel.shape[1]))
            )
        else:
            log_mel = log_mel[:, :256]

        normalized = (log_mel - mel_mean) / mel_std
        x = torch.from_numpy(normalized.astype(np.float32)).unsqueeze(0).to(DEVICE)
        with torch.no_grad():
            probs = torch.softmax(audio_model(x), dim=1)[0].cpu().numpy()
        idx = int(np.argmax(probs))
        return {
            "emotion": str(audio_labels[idx]),
            "confidence": round(float(probs[idx]) * 100, 2),
            "probabilities": {
                str(audio_labels[i]): round(float(probs[i]) * 100, 2)
                for i in range(len(audio_labels))
            },
            "duration_seconds": round(len(audio) / sr, 2),
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Audio prediction failed: {exc}")


def predict_face_bytes(data: bytes) -> dict[str, Any]:
    image = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(status_code=400, detail="Could not read image. Use JPG or PNG.")
    try:
        result = DeepFace.analyze(
            img_path=image,
            actions=["emotion"],
            detector_backend="opencv",
            enforce_detection=True,
        )
        face = result[0]
        scores = face["emotion"]
        return {
            "emotion": str(face["dominant_emotion"]),
            "scores": {k: round(float(v), 2) for k, v in scores.items()},
            "face_region": face.get("region", {}),
        }
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Face detection/emotion analysis failed. Use a clear, front-facing image. Details: {exc}",
        )


@app.post("/predict/audio")
async def predict_audio(file: UploadFile = File(...)):
    data = await read_upload(file)
    return {"modality": "audio", **predict_audio_bytes(data)}


@app.post("/predict/face")
async def predict_face(file: UploadFile = File(...)):
    data = await read_upload(file)
    return {"modality": "face", **predict_face_bytes(data)}


@app.post("/predict/multimodal")
async def predict_multimodal(
    audio: UploadFile = File(...),
    image: UploadFile = File(...),
):
    audio_result = predict_audio_bytes(await read_upload(audio))
    face_result = predict_face_bytes(await read_upload(image))

    # Map DeepFace's 7 labels to the audio model's 8 labels.
    # DeepFace has no Calm class; Calm receives no direct face probability.
    face_scores = face_result["scores"]
    mapped_face = {
        "Neutral": face_scores.get("neutral", 0.0),
        "Calm": 0.0,
        "Happy": face_scores.get("happy", 0.0),
        "Sad": face_scores.get("sad", 0.0),
        "Angry": face_scores.get("angry", 0.0),
        "Fearful": face_scores.get("fear", 0.0),
        "Disgust": face_scores.get("disgust", 0.0),
        "Surprised": face_scores.get("surprise", 0.0),
    }
    # Simple baseline score averaging, not a trained fusion model.
    audio_scores = audio_result["probabilities"]
    fused = {
        label: (float(audio_scores.get(label, 0.0)) + float(mapped_face[label])) / 2.0
        for label in AUDIO_LABELS
    }
    total = sum(fused.values())
    if total > 0:
        fused = {k: v * 100.0 / total for k, v in fused.items()}
    final_label = max(fused, key=fused.get)
    return {
        "audio": audio_result,
        "face": face_result,
        "fusion": {
            "method": "simple_average_baseline",
            "warning": "This fusion is an untrained heuristic; it is not validated to improve accuracy.",
            "emotion": final_label,
            "scores": {k: round(v, 2) for k, v in fused.items()},
        },
    }
