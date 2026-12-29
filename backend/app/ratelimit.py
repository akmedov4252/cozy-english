"""Slows down password guessing. Kept in memory: it assumes one server process."""

import time
from threading import Lock

MAX_ATTEMPTS = 5
WAIT_SECONDS = 60
# Forget idle entries so the table cannot grow without end.
IDLE_SECONDS = 15 * 60
PRUNE_ABOVE = 10_000

_attempts: dict[str, tuple[int, float]] = {}
_lock = Lock()


def take_attempt(key: str) -> int | None:
    """Count a login attempt before the password is checked. None means: wait."""
    now = time.monotonic()
    with _lock:
        if len(_attempts) > PRUNE_ABOVE:
            for old in [k for k, (_, last) in _attempts.items() if now - last > IDLE_SECONDS]:
                del _attempts[old]
        count, last = _attempts.get(key, (0, now))
        if count >= MAX_ATTEMPTS:
            if now - last < WAIT_SECONDS:
                return None
            count = 0
        _attempts[key] = (count + 1, now)
        return count + 1


def reset(key: str) -> None:
    with _lock:
        _attempts.pop(key, None)
