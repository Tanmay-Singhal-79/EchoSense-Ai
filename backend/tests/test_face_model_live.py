import unittest
from unittest.mock import patch

import numpy as np
import soundfile

from audio_model import AudioEmotionPredictor
from face_model import FACE_LABELS, FaceEmotionPredictor


class LiveFaceDetectionTests(unittest.TestCase):
    def setUp(self):
        self.predictor = FaceEmotionPredictor.__new__(FaceEmotionPredictor)
        self.image = np.zeros((48, 48, 3), dtype=np.uint8)

    def predict_with_face_result(self, face_result):
        with (
            patch("face_model.cv2.imdecode", return_value=self.image),
            patch("face_model.DeepFace.analyze", return_value=[face_result]),
        ):
            return self.predictor.predict_no_enforce(b"image")

    def test_zero_confidence_fallback_is_not_reported_as_a_face(self):
        result = self.predict_with_face_result(
            {
                "region": {"x": 0, "y": 0, "w": 48, "h": 48},
                "face_confidence": 0,
                "dominant_emotion": "happy",
                "emotion": {"happy": 90.0},
            }
        )

        self.assertFalse(result["face_detected"])
        self.assertEqual(result["emotion"], "unknown")
        self.assertEqual(set(result["scores"]), set(FACE_LABELS))
        self.assertTrue(all(score == 0 for score in result["scores"].values()))

    def test_positive_confidence_keeps_face_prediction(self):
        result = self.predict_with_face_result(
            {
                "region": {"x": 4, "y": 6, "w": 30, "h": 32},
                "face_confidence": 3.5,
                "dominant_emotion": "happy",
                "emotion": {"happy": 90.123, "neutral": 9.877},
            }
        )

        self.assertTrue(result["face_detected"])
        self.assertEqual(result["emotion"], "happy")
        self.assertEqual(result["scores"]["happy"], 90.12)


class SilentAudioTests(unittest.TestCase):
    def test_silence_has_no_emotion_or_confidence_fallback(self):
        predictor = AudioEmotionPredictor.__new__(AudioEmotionPredictor)
        silence = np.zeros(16000, dtype=np.float32)
        with patch("soundfile.read", return_value=(silence, 16000)):
            result = predictor.predict(b"audio")

        self.assertFalse(result["speech_detected"])
        self.assertIsNone(result["emotion"])
        self.assertEqual(result["probabilities"], {})
        self.assertNotIn("confidence", result)


if __name__ == "__main__":
    unittest.main()
