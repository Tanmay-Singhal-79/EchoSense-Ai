"""Firebase ID-token verification for HTTP and WebSocket requests."""

from typing import Any, Optional

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth as firebase_auth
from firebase_admin.exceptions import FirebaseError

from firebase_service import get_firebase_app, is_vercel


_bearer_scheme = HTTPBearer(auto_error=False)


class FirebaseAuthUnavailable(Exception):
    """Raised when Firebase Admin credentials are not configured."""


class InvalidFirebaseToken(Exception):
    """Raised when a Firebase ID token is missing or invalid."""


def verify_id_token(token: Optional[str]) -> dict[str, Any]:
    if token is not None and not isinstance(token, str):
        raise InvalidFirebaseToken("The Firebase ID token must be a string.")

    try:
        app = get_firebase_app()
    except (ValueError, TypeError) as exc:
        raise FirebaseAuthUnavailable("Firebase Admin credentials are invalid.") from exc

    if app is None:
        if is_vercel():
            raise FirebaseAuthUnavailable("Firebase Admin credentials are not configured.")
        if token:
            raise FirebaseAuthUnavailable(
                "Set FIREBASE_SERVICE_ACCOUNT_JSON to validate Firebase tokens locally."
            )
        return {"uid": "local"}

    if not token:
        raise InvalidFirebaseToken("A Firebase ID token is required.")

    try:
        claims = firebase_auth.verify_id_token(token, app=app)
    except (ValueError, FirebaseError) as exc:
        raise InvalidFirebaseToken("The Firebase ID token is invalid or expired.") from exc

    if not claims.get("uid"):
        raise InvalidFirebaseToken("The Firebase ID token does not contain a user ID.")
    return claims


def require_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(_bearer_scheme),
) -> dict[str, Any]:
    token = credentials.credentials if credentials else None
    try:
        return verify_id_token(token)
    except FirebaseAuthUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except InvalidFirebaseToken as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
