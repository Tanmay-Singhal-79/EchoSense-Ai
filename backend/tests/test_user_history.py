import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

import database
from firebase_auth import FirebaseAuthUnavailable, verify_id_token


class FakeDocument:
    def __init__(self, document_id):
        self.id = document_id
        self.data = {}
        self.collections = {}

    def set(self, data):
        self.data = data

    def to_dict(self):
        return self.data

    def collection(self, name):
        return self.collections.setdefault(name, FakeCollection())


class FakeCollection:
    def __init__(self):
        self.documents = {}

    def document(self, document_id=None):
        if document_id is None:
            document_id = str(len(self.documents) + 1)
        return self.documents.setdefault(document_id, FakeDocument(document_id))

    def stream(self):
        return list(self.documents.values())


class FakeFirestore:
    def __init__(self):
        self.collections = {}

    def collection(self, name):
        return self.collections.setdefault(name, FakeCollection())


class UserHistoryTests(unittest.TestCase):
    def setUp(self):
        self.local_env = patch.dict(
            os.environ,
            {"FIREBASE_SERVICE_ACCOUNT_JSON": "", "VERCEL": ""},
        )
        self.local_env.start()
        self.temp_dir = tempfile.TemporaryDirectory()
        self.previous_db_path = database.DB_PATH
        self.close_connection()
        database.DB_PATH = os.path.join(self.temp_dir.name, "history.sqlite3")
        database.init_db()

    def tearDown(self):
        self.close_connection()
        database.DB_PATH = self.previous_db_path
        self.temp_dir.cleanup()
        self.local_env.stop()

    @staticmethod
    def close_connection():
        connection = getattr(database._local, "conn", None)
        if connection is not None:
            connection.close()
            database._local.conn = None

    def test_history_and_statistics_are_scoped_to_user_id(self):
        database.save_session(
            "user-one",
            "audio",
            audio_result={"emotion": "Happy", "confidence": 92, "probabilities": {"Happy": 92}},
        )
        database.save_session(
            "user-two",
            "face",
            face_result={"emotion": "Sad", "scores": {"sad": 81}},
        )

        first_user_history = database.get_history("user-one")
        second_user_stats = database.get_statistics("user-two")

        self.assertEqual(first_user_history["total"], 1)
        self.assertEqual(first_user_history["sessions"][0]["audio_emotion"], "Happy")
        self.assertEqual(second_user_stats["total_sessions"], 1)
        self.assertEqual(second_user_stats["sessions_by_type"], {"face": 1})
        self.assertEqual(second_user_stats["most_frequent_emotion"], "Sad")

    def test_firestore_sessions_are_nested_under_the_authenticated_uid(self):
        fake_firestore = FakeFirestore()
        with patch.object(database, "get_firestore_client", return_value=fake_firestore):
            database.save_session(
                "user-one",
                "audio",
                audio_result={"emotion": "Happy", "probabilities": {"Happy": 92}},
            )
            database.save_session(
                "user-two",
                "face",
                face_result={"emotion": "Sad", "scores": {"sad": 81}},
            )

            first_user = database.get_history("user-one")
            second_user = database.get_history("user-two")

        self.assertEqual(first_user["total"], 1)
        self.assertEqual(first_user["sessions"][0]["audio_emotion"], "Happy")
        self.assertEqual(second_user["total"], 1)
        self.assertEqual(second_user["sessions"][0]["face_emotion"], "Sad")

    def test_missing_admin_credentials_fail_closed_on_vercel(self):
        with patch.dict(
            os.environ,
            {"FIREBASE_SERVICE_ACCOUNT_JSON": "", "VERCEL": "1"},
        ):
            with self.assertRaises(FirebaseAuthUnavailable):
                verify_id_token(None)

    def test_local_development_uses_local_user_without_firebase_credentials(self):
        with patch.dict(
            os.environ,
            {"FIREBASE_SERVICE_ACCOUNT_JSON": "", "VERCEL": ""},
        ):
            self.assertEqual(verify_id_token(None), {"uid": "local"})


if __name__ == "__main__":
    unittest.main()
