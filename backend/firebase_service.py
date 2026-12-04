"""Firebase Admin SDK initialization shared by authentication and storage."""

import json
import os
import threading
from typing import Any, Optional

import firebase_admin
from firebase_admin import credentials, firestore


_app_lock = threading.Lock()


def is_vercel() -> bool:
    return os.getenv("VERCEL") == "1"


def get_firebase_app() -> Optional[Any]:
    service_account_json = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON")
    if not service_account_json:
        return None

    with _app_lock:
        try:
            return firebase_admin.get_app()
        except ValueError:
            pass

        service_account = json.loads(service_account_json)
        credential = credentials.Certificate(service_account)
        return firebase_admin.initialize_app(credential)


def get_firestore_client():
    app = get_firebase_app()
    return firestore.client(app=app) if app else None
