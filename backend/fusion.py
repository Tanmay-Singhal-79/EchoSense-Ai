"""
Multimodal Emotion Fusion module.

Combines audio (LogMelCNN) and facial (DeepFace) emotion predictions using
configurable fusion strategies.

WARNING: All fusion strategies here are untrained heuristics.  They are NOT
validated to improve accuracy over individual modalities.  Do not claim
improved accuracy without experimental evidence.
"""

from typing import Any, Optional

# Audio model labels (8 classes from RAVDESS)
AUDIO_LABELS = [
    "Neutral", "Calm", "Happy", "Sad",
    "Angry", "Fearful", "Disgust", "Surprised",
]

# Mapping from DeepFace's 7 labels to the audio model's 8 labels.
# DeepFace has no "Calm" class, so it receives zero probability.
FACE_TO_AUDIO_MAP = {
    "neutral":  "Neutral",
    "happy":    "Happy",
    "sad":      "Sad",
    "angry":    "Angry",
    "fear":     "Fearful",
    "disgust":  "Disgust",
    "surprise": "Surprised",
}


def _map_face_scores(face_scores: dict[str, float]) -> dict[str, float]:
    """Map DeepFace's 7 emotion scores to the audio model's 8-class space."""
    mapped = {label: 0.0 for label in AUDIO_LABELS}
    for face_label, audio_label in FACE_TO_AUDIO_MAP.items():
        mapped[audio_label] = face_scores.get(face_label, 0.0)
    return mapped


def fuse_predictions(
    audio_result: Optional[dict[str, Any]] = None,
    face_result: Optional[dict[str, Any]] = None,
    method: str = "average",
    audio_weight: float = 0.5,
    face_weight: float = 0.5,
) -> dict[str, Any]:
    """
    Fuse audio and face emotion predictions.

    Supported methods:
    - "average": Simple score averaging (default)
    - "weighted": Weighted average with configurable weights
    - "audio_only": Use audio prediction only
    - "face_only": Use face prediction only
    - "max_confidence": Use the modality with higher top confidence

    Returns a dict with 'emotion', 'scores', 'method', and 'warning'.
    """
    warning = (
        "This fusion is an untrained heuristic; "
        "it is not validated to improve accuracy."
    )

    # --- Single-modality fallbacks ---
    if audio_result and not face_result:
        return {
            "method": "audio_only_fallback",
            "warning": warning,
            "emotion": audio_result["emotion"],
            "scores": audio_result.get("probabilities", {}),
        }

    if face_result and not audio_result:
        mapped = _map_face_scores(face_result.get("scores", {}))
        total = sum(mapped.values())
        if total > 0:
            mapped = {k: v * 100.0 / total for k, v in mapped.items()}
        dominant = max(mapped, key=mapped.get) if mapped else "unknown"
        return {
            "method": "face_only_fallback",
            "warning": warning,
            "emotion": dominant,
            "scores": {k: round(v, 2) for k, v in mapped.items()},
        }

    if not audio_result and not face_result:
        return {
            "method": "none",
            "warning": "No predictions available.",
            "emotion": "unknown",
            "scores": {label: 0.0 for label in AUDIO_LABELS},
        }

    # --- Both modalities available ---
    audio_scores = audio_result.get("probabilities", {})
    mapped_face = _map_face_scores(face_result.get("scores", {}))

    if method == "audio_only":
        return {
            "method": "audio_only",
            "warning": warning,
            "emotion": audio_result["emotion"],
            "scores": audio_scores,
        }

    if method == "face_only":
        total = sum(mapped_face.values())
        if total > 0:
            mapped_face = {k: v * 100.0 / total for k, v in mapped_face.items()}
        dominant = max(mapped_face, key=mapped_face.get)
        return {
            "method": "face_only",
            "warning": warning,
            "emotion": dominant,
            "scores": {k: round(v, 2) for k, v in mapped_face.items()},
        }

    if method == "max_confidence":
        audio_conf = audio_result.get("confidence", 0)
        face_conf = max(face_result.get("scores", {}).values(), default=0)
        if audio_conf >= face_conf:
            return {
                "method": "max_confidence_audio",
                "warning": warning,
                "emotion": audio_result["emotion"],
                "scores": audio_scores,
            }
        else:
            total = sum(mapped_face.values())
            if total > 0:
                mapped_face = {k: v * 100.0 / total for k, v in mapped_face.items()}
            dominant = max(mapped_face, key=mapped_face.get)
            return {
                "method": "max_confidence_face",
                "warning": warning,
                "emotion": dominant,
                "scores": {k: round(v, 2) for k, v in mapped_face.items()},
            }

    # --- Average / Weighted Average ---
    if method == "weighted":
        w_audio, w_face = audio_weight, face_weight
    else:
        w_audio, w_face = 0.5, 0.5

    fused: dict[str, float] = {}
    for label in AUDIO_LABELS:
        a = float(audio_scores.get(label, 0.0))
        f = float(mapped_face.get(label, 0.0))
        fused[label] = a * w_audio + f * w_face

    total = sum(fused.values())
    if total > 0:
        fused = {k: v * 100.0 / total for k, v in fused.items()}

    final_label = max(fused, key=fused.get)
    return {
        "method": method,
        "warning": warning,
        "emotion": final_label,
        "scores": {k: round(v, 2) for k, v in fused.items()},
    }
