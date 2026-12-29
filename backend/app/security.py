from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.config import jwt_secret

SESSION_DAYS = 7
# Checked when the email is unknown, so both wrong cases take about the same time.
DUMMY_HASH = bcrypt.hashpw(b"no-such-user", bcrypt.gensalt()).decode()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def check_password(password: str, password_hash: str) -> bool:
    data = password.encode()
    # bcrypt reads at most 72 bytes; registration never accepts a longer password.
    return len(data) <= 72 and bcrypt.checkpw(data, password_hash.encode())


def create_token(user_id: int) -> str:
    expires = datetime.now(UTC) + timedelta(days=SESSION_DAYS)
    return jwt.encode({"sub": str(user_id), "exp": expires}, jwt_secret(), algorithm="HS256")


def read_token(token: str) -> int | None:
    try:
        payload = jwt.decode(token, jwt_secret(), algorithms=["HS256"], options={"require": ["sub", "exp"]})
        return int(payload["sub"])
    except (jwt.InvalidTokenError, ValueError):
        return None
