"""Thin wrapper around the AI provider. Never raises the provider's own errors past this module:
every failure (not configured, network, timeout, bad response) becomes AIUnavailable, so callers
never leak provider details to the client."""

import httpx

from app.config import ai_api_key

MODEL = "claude-haiku-5-5"
TIMEOUT_SECONDS = 20.0
MAX_TOKENS = 600


class AIUnavailable(Exception):
    pass


def configured() -> bool:
    return ai_api_key() is not None


def complete(system: str, user: str) -> str:
    """One-turn call to the model. Raises AIUnavailable on any failure."""
    key = ai_api_key()
    if key is None:
        raise AIUnavailable
    try:
        response = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": MODEL,
                "max_tokens": MAX_TOKENS,
                "system": system,
                "messages": [{"role": "user", "content": user}],
            },
            timeout=TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        data = response.json()
    except (httpx.HTTPError, ValueError):
        raise AIUnavailable from None
    text = "".join(block.get("text", "") for block in data.get("content", []) if block.get("type") == "text").strip()
    if not text:
        raise AIUnavailable
    return text
