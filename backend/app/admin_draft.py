"""AI drafts for the admin: a lesson's vocabulary/comment, or a split of unassigned students
into groups. Never writes to the database; the admin reviews the draft and saves it through the
existing groups/lessons endpoints (What's out: "AI худ чизе сабт намекунад")."""

import json

from pydantic import BaseModel, Field, ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import ai
from app.models import User

LESSON_SYSTEM_PROMPT = (
    'You help a teacher draft an English lesson for Tajik/Russian-speaking students. Reply with '
    'nothing but JSON: {"vocabulary": string, "comment": string}, both in the language the '
    "teacher wrote in, vocabulary as short lines of 'word = translation', comment as a short note "
    "for students. No markdown, no explanation."
)

GROUPS_SYSTEM_PROMPT = (
    "You help a teacher split students into study groups. Reply with nothing but JSON: a list of "
    '{"name": string, "student_ids": [int, ...]}. Use only the ids you are given, each id at most '
    "once across all groups, and use every id exactly once. No markdown, no explanation."
)


class LessonDraft(BaseModel):
    vocabulary: str = Field(max_length=5000)
    comment: str = Field(max_length=5000)


class GroupSuggestion(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    student_ids: list[int]


class GroupsDraft(BaseModel):
    groups: list[GroupSuggestion]


def draft_lesson(prompt: str) -> LessonDraft:
    raw = ai.complete(system=LESSON_SYSTEM_PROMPT, user=prompt or "A general-level lesson.")
    try:
        return LessonDraft(**json.loads(raw))
    except (json.JSONDecodeError, ValidationError, TypeError):
        raise ai.AIUnavailable from None


def draft_groups(db: Session) -> GroupsDraft:
    """Suggests a split for students not yet in a group. Never trusts the model's ids: anything
    outside the real unassigned roster is dropped before the admin ever sees it."""
    unassigned = db.scalars(
        select(User).where(User.role == "student", User.group_id.is_(None)).order_by(User.name)
    ).all()
    if not unassigned:
        return GroupsDraft(groups=[])
    roster = ", ".join(f"{u.id}:{u.name}" for u in unassigned)
    raw = ai.complete(system=GROUPS_SYSTEM_PROMPT, user=f"Students (id:name): {roster}")
    try:
        parsed = [GroupSuggestion(**g) for g in json.loads(raw)]
    except (json.JSONDecodeError, ValidationError, TypeError):
        raise ai.AIUnavailable from None
    valid_ids = {u.id for u in unassigned}
    cleaned = [
        GroupSuggestion(name=g.name, student_ids=[sid for sid in g.student_ids if sid in valid_ids]) for g in parsed
    ]
    return GroupsDraft(groups=[g for g in cleaned if g.student_ids])
