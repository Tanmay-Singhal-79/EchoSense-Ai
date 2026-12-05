"""
Facial Emotion Recognition — DeepFace wrapper module.

Uses the pretrained DeepFace emotion model with locally bundled weights
(facial_expression_model_weights.h5) to avoid downloads at runtime.
"""

import os
import shutil
from typing import Any

import cv2
import numpy as np
from deepface import DeepFace


FACE_LABELS = ["angry", "disgust", "fear", "happy", "sad", "surprise", "neutral"]


class FaceEmotionPredictor:
    """Wraps DeepFace face-emotion analysis.  Instantiated once at startup."""

    def __init__(self, weights_path: str):
        if not os.path.isfile(weights_path):
            raise RuntimeError(
                f"DeepFace weights not found: {weights_path}. "
                "Place facial_expression_model_weights.h5 in backend/models/."
            )
        self.weights_path = weights_path
        self._install_weights()

    def _install_weights(self) -> str:
        """Copy bundled weights into DeepFace's cache so it doesn't download."""
        cache_dir = os.path.join(os.path.expanduser("~"), ".deepface", "weights")
        os.makedirs(cache_dir, exist_ok=True)
        target = os.path.join(cache_dir, "facial_expression_model_weights.h5")
        if not os.path.isfile(target) or os.path.getsize(target) != os.path.getsize(
            self.weights_path
        ):
            shutil.copy2(self.weights_path, target)
        self.cached_weights = target
        return target

    def predict(self, image_bytes: bytes) -> dict[str, Any]:
        """Run DeepFace emotion analysis on raw image bytes."""
        image = cv2.imdecode(
            np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR
        )
        if image is None:
            raise ValueError("Could not decode image. Use JPG or PNG format.")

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

    def predict_no_enforce(self, image_bytes: bytes) -> dict[str, Any]:
        """Predict with enforce_detection=False for live streaming frames
        that may momentarily have no face."""
        image = cv2.imdecode(
            np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR
        )
        if image is None:
            raise ValueError("Could not decode image.")

        try:
            result = DeepFace.analyze(
                img_path=image,
                actions=["emotion"],
                detector_backend="opencv",
                enforce_detection=False,
            )
            face = result[0]
            region = face.get("region", {})
            face_detected = (
                float(face.get("face_confidence", 0)) > 0
                and int(region.get("w", 0)) > 0
                and int(region.get("h", 0)) > 0
            )
            if not face_detected:
                return {
                    "emotion": "unknown",
                    "scores": {label: 0.0 for label in FACE_LABELS},
                    "face_region": {},
                    "face_detected": False,
                }

            scores = face["emotion"]
            return {
                "emotion": str(face["dominant_emotion"]),
                "scores": {k: round(float(v), 2) for k, v in scores.items()},
                "face_region": region,
                "face_detected": face_detected,
            }
        except Exception:
            return {
                "emotion": "unknown",
                "scores": {label: 0.0 for label in FACE_LABELS},
                "face_region": {},
                "face_detected": False,
            }
