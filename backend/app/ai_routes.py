"""The four endpoints of piece 004: the student assistant, the level test, and the admin's AI
drafts. A fresh router/file, not content.py or auth.py, so this piece's diff never touches an
existing route handler's body (CLAUDE.md: that falsely trips the CTO check's SIZE rule)."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import admin_draft, ai, ai_usage, level_test
from app.auth import get_current_user, require_admin
from app.db import Db
from app.models import Lesson, LessonView, User

router = APIRouter(prefix="/api/ai")

CurrentUser = Annotated[User, Depends(get_current_user)]
Admin = Annotated[User, Depends(require_admin)]

ASSISTANT_SYSTEM_PROMPT = (
    "You are a friendly assistant inside an English-learning app for Tajik and Russian speakers. "
    "Answer briefly and warmly, in the language the student writes in. Encourage them using their "
    "own real progress when you are given it; never invent numbers you weren't given."
)


def spend_or_429(db: Session, user_id: int) -> None:
    if not ai_usage.check_and_count(db, user_id):
        raise HTTPException(429, "ai_limit_reached")


def student_progress(db: Session, user: User) -> str:
    if user.role != "student" or user.group_id is None:
        return ""
    total = db.scalar(select(func.count()).select_from(Lesson).where(Lesson.group_id == user.group_id)) or 0
    seen = db.scalar(
        select(func.count(func.distinct(LessonView.lesson_id))).where(LessonView.user_id == user.id)
    ) or 0
    return f" The student has viewed {seen} of {total} lessons in their group so far."


class AssistantIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


class AssistantOut(BaseModel):
    reply: str


@router.post("/assistant")
def assistant(data: AssistantIn, db: Db, user: CurrentUser) -> AssistantOut:
    if not ai.configured():
        raise HTTPException(503, "ai_unavailable")
    spend_or_429(db, user.id)
    try:
        reply = ai.complete(system=ASSISTANT_SYSTEM_PROMPT + student_progress(db, user), user=data.message)
    except ai.AIUnavailable:
        raise HTTPException(503, "ai_unavailable") from None
    return AssistantOut(reply=reply)


class LevelTestIn(BaseModel):
    language: Literal["tg", "ru"]


@router.post("/level-test")
def start_level_test(data: LevelTestIn, db: Db, user: CurrentUser) -> level_test.TestStart:
    if not ai.configured():
        raise HTTPException(503, "ai_unavailable")
    spend_or_429(db, user.id)
    try:
        return level_test.start(data.language)
    except ai.AIUnavailable:
        raise HTTPException(503, "ai_unavailable") from None


class Answer(BaseModel):
    id: str
    choice: int = Field(ge=0, le=3)


class LevelTestSubmit(BaseModel):
    test_id: str
    answers: list[Answer] = Field(min_length=1, max_length=level_test.QUESTION_COUNT)


class LevelTestResult(BaseModel):
    level: str


@router.post("/level-test/submit")
def submit_level_test(data: LevelTestSubmit, user: CurrentUser) -> LevelTestResult:
    level = level_test.grade(data.test_id, [(a.id, a.choice) for a in data.answers])
    if level is None:
        raise HTTPException(422, "invalid_input")
    return LevelTestResult(level=level)


class DraftIn(BaseModel):
    kind: Literal["lesson", "groups"]
    prompt: str = Field(default="", max_length=1000)


class LessonDraftOut(BaseModel):
    kind: Literal["lesson"] = "lesson"
    vocabulary: str
    comment: str


class GroupSuggestionOut(BaseModel):
    name: str
    student_ids: list[int]


class GroupsDraftOut(BaseModel):
    kind: Literal["groups"] = "groups"
    groups: list[GroupSuggestionOut]


@router.post("/admin-draft")
def admin_draft_route(data: DraftIn, db: Db, admin: Admin) -> LessonDraftOut | GroupsDraftOut:
    if not ai.configured():
        raise HTTPException(503, "ai_unavailable")
    spend_or_429(db, admin.id)
    try:
        if data.kind == "lesson":
            draft = admin_draft.draft_lesson(data.prompt)
            return LessonDraftOut(vocabulary=draft.vocabulary, comment=draft.comment)
        groups = admin_draft.draft_groups(db)
        return GroupsDraftOut(
            groups=[GroupSuggestionOut(name=g.name, student_ids=g.student_ids) for g in groups.groups]
        )
    except ai.AIUnavailable:
        raise HTTPException(503, "ai_unavailable") from None
