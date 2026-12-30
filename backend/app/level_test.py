"""Generates a standardized English level-placement test and grades it, without keeping any
record of the questions or the student's answers: the signed test_id carries everything needed
to grade it later, and it carries a one-way digest of each correct answer, never the answer
itself, so a student reading the token can't read off the correct choice."""

import hashlib
import hmac
import json
from datetime import UTC, datetime, timedelta
from typing import Literal

import jwt
from pydantic import BaseModel, Field, ValidationError

from app import ai
from app.config import jwt_secret

QUESTION_COUNT = 5
TEST_MINUTES = 15
LEVELS = ["A1", "A2", "B1", "B2", "C1"]

SYSTEM_PROMPT = (
    "You write standardized English level-placement questions for Tajik- and Russian-speaking learners. "
    "Reply with nothing but JSON: a list of exactly {n} objects, each {{\"prompt\": string, "
    "\"choices\": [string, string, string, string], \"correct_index\": 0-3}}. Prompts are in English; "
    "test grammar and vocabulary a learner would meet in short lessons, from easy to harder. "
    "No explanations, no markdown, just the JSON list."
)


class _Question(BaseModel):
    prompt: str = Field(min_length=1, max_length=300)
    choices: list[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)


class Question(BaseModel):
    id: str
    prompt: str
    choices: list[str]


class TestStart(BaseModel):
    test_id: str
    questions: list[Question]


def _digest(question_id: str, choice: int) -> str:
    return hmac.new(jwt_secret().encode(), f"{question_id}:{choice}".encode(), hashlib.sha256).hexdigest()


def start(language: Literal["tg", "ru"]) -> TestStart:
    """Raises ai.AIUnavailable when the model is unreachable or answers with something unusable."""
    raw = ai.complete(system=SYSTEM_PROMPT.format(n=QUESTION_COUNT), user=f"Learner's UI language: {language}.")
    try:
        parsed = [_Question(**item) for item in json.loads(raw)]
    except (json.JSONDecodeError, ValidationError, TypeError):
        raise ai.AIUnavailable from None
    if len(parsed) != QUESTION_COUNT:
        raise ai.AIUnavailable
    ids = [f"q{i}" for i in range(len(parsed))]
    token = jwt.encode(
        {
            "q": [{"id": qid, "d": _digest(qid, q.correct_index)} for qid, q in zip(ids, parsed, strict=True)],
            "exp": datetime.now(UTC) + timedelta(minutes=TEST_MINUTES),
        },
        jwt_secret(),
        algorithm="HS256",
    )
    questions = [Question(id=qid, prompt=q.prompt, choices=q.choices) for qid, q in zip(ids, parsed, strict=True)]
    return TestStart(test_id=token, questions=questions)


def grade(test_id: str, answers: list[tuple[str, int]]) -> str | None:
    """None when the token is missing, expired, or tampered with. Otherwise a level from LEVELS."""
    try:
        payload = jwt.decode(test_id, jwt_secret(), algorithms=["HS256"], options={"require": ["q", "exp"]})
    except jwt.InvalidTokenError:
        return None
    digests = {row["id"]: row["d"] for row in payload["q"]}
    given = dict(answers)
    if set(given) != set(digests):
        return None
    correct = sum(1 for qid, choice in given.items() if _digest(qid, choice) == digests[qid])
    total = len(digests) or 1
    index = min(len(LEVELS) - 1, correct * len(LEVELS) // total)
    return LEVELS[index]
