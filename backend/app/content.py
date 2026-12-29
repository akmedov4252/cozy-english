from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_admin
from app.db import Db
from app.models import Group, Lesson, LessonView, User

router = APIRouter(prefix="/api")

CurrentUser = Annotated[User, Depends(get_current_user)]
Admin = Annotated[User, Depends(require_admin)]


class MemberOut(BaseModel):
    id: int
    name: str
    email: str
    group_id: int | None


class GroupOut(BaseModel):
    id: int
    name: str
    members: list[MemberOut]


class GroupsPage(BaseModel):
    groups: list[GroupOut]
    students: list[MemberOut]


class GroupCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    student_ids: list[int] = Field(default_factory=list)


class GroupPatch(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=100)
    student_ids: list[int] | None = None


class LessonOut(BaseModel):
    id: int
    group_id: int
    level: str
    language: str
    video_url: str
    presentation_url: str
    vocabulary: str
    comment: str
    live_at: datetime | None
    created_at: datetime
    # Whether the current student has opened it. None when the viewer isn't a student.
    viewed: bool | None


class LessonCreate(BaseModel):
    group_id: int
    level: str = Field(min_length=1, max_length=20)
    language: Literal["tg", "ru"]
    video_url: str = Field(min_length=1, max_length=500)
    presentation_url: str = Field(min_length=1, max_length=500)
    vocabulary: str = Field(default="", max_length=5000)
    comment: str = Field(default="", max_length=5000)
    live_at: datetime | None = None


class LessonPatch(BaseModel):
    group_id: int | None = None
    level: str | None = Field(default=None, min_length=1, max_length=20)
    language: Literal["tg", "ru"] | None = None
    video_url: str | None = Field(default=None, min_length=1, max_length=500)
    presentation_url: str | None = Field(default=None, min_length=1, max_length=500)
    vocabulary: str | None = Field(default=None, max_length=5000)
    comment: str | None = Field(default=None, max_length=5000)
    live_at: datetime | None = None


class ActivityOut(BaseModel):
    student_name: str
    level: str
    viewed_at: datetime


class StatsOut(BaseModel):
    groups_count: int
    students_count: int
    recent_activity: list[ActivityOut]


class LeaderboardEntry(BaseModel):
    name: str
    lessons_viewed: int


def member_out(user: User) -> MemberOut:
    return MemberOut(id=user.id, name=user.name, email=user.email, group_id=user.group_id)


def lesson_out(lesson: Lesson, viewed: bool | None) -> LessonOut:
    return LessonOut(
        id=lesson.id,
        group_id=lesson.group_id,
        level=lesson.level,
        language=lesson.language,
        video_url=lesson.video_url,
        presentation_url=lesson.presentation_url,
        vocabulary=lesson.vocabulary,
        comment=lesson.comment,
        live_at=lesson.live_at,
        created_at=lesson.created_at,
        viewed=viewed,
    )


def assign_students(db: Session, student_ids: list[int], group_id: int) -> None:
    if not student_ids:
        return
    students = db.scalars(select(User).where(User.id.in_(student_ids), User.role == "student")).all()
    if {s.id for s in students} != set(student_ids):
        raise HTTPException(404, "student_not_found")
    for student in students:
        student.group_id = group_id


def group_out(db: Session, group: Group) -> GroupOut:
    members = db.scalars(select(User).where(User.group_id == group.id).order_by(User.name)).all()
    return GroupOut(id=group.id, name=group.name, members=[member_out(m) for m in members])


@router.get("/groups")
def list_groups(db: Db, admin: Admin) -> GroupsPage:
    groups = db.scalars(select(Group).order_by(Group.id)).all()
    students = db.scalars(select(User).where(User.role == "student").order_by(User.name)).all()
    return GroupsPage(groups=[group_out(db, g) for g in groups], students=[member_out(s) for s in students])


@router.post("/groups", status_code=201)
def create_group(data: GroupCreate, db: Db, admin: Admin) -> GroupOut:
    group = Group(name=data.name)
    db.add(group)
    db.flush()
    assign_students(db, data.student_ids, group.id)
    db.commit()
    return group_out(db, group)


@router.patch("/groups/{group_id}")
def patch_group(group_id: int, data: GroupPatch, db: Db, admin: Admin) -> GroupOut:
    group = db.get(Group, group_id)
    if not group:
        raise HTTPException(404, "group_not_found")
    if data.name is not None:
        group.name = data.name
    if data.student_ids is not None:
        assign_students(db, data.student_ids, group.id)
    db.commit()
    return group_out(db, group)


def viewed_lesson_ids(db: Session, user_id: int) -> set[int]:
    rows = db.scalars(select(LessonView.lesson_id).where(LessonView.user_id == user_id).distinct())
    return set(rows)


@router.get("/lessons")
def list_lessons(db: Db, user: CurrentUser) -> list[LessonOut]:
    if user.role == "admin":
        lessons = db.scalars(select(Lesson).order_by(Lesson.created_at.desc())).all()
        return [lesson_out(lesson, viewed=None) for lesson in lessons]
    if user.group_id is None:
        return []
    lessons = db.scalars(
        select(Lesson).where(Lesson.group_id == user.group_id).order_by(Lesson.created_at.desc())
    ).all()
    viewed_ids = viewed_lesson_ids(db, user.id)
    return [lesson_out(lesson, viewed=lesson.id in viewed_ids) for lesson in lessons]


@router.post("/lessons", status_code=201)
def create_lesson(data: LessonCreate, db: Db, admin: Admin) -> LessonOut:
    if not db.get(Group, data.group_id):
        raise HTTPException(404, "group_not_found")
    lesson = Lesson(**data.model_dump())
    db.add(lesson)
    db.commit()
    return lesson_out(lesson, viewed=None)


@router.get("/lessons/{lesson_id}")
def get_lesson(lesson_id: int, db: Db, user: CurrentUser) -> LessonOut:
    lesson = db.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(404, "lesson_not_found")
    if user.role != "admin" and lesson.group_id != user.group_id:
        raise HTTPException(403, "forbidden")
    if user.role == "admin":
        return lesson_out(lesson, viewed=None)
    db.add(LessonView(lesson_id=lesson.id, user_id=user.id))
    db.commit()
    return lesson_out(lesson, viewed=True)


@router.patch("/lessons/{lesson_id}")
def patch_lesson(lesson_id: int, data: LessonPatch, db: Db, admin: Admin) -> LessonOut:
    lesson = db.get(Lesson, lesson_id)
    if not lesson:
        raise HTTPException(404, "lesson_not_found")
    changes = data.model_dump(exclude_unset=True)
    if "group_id" in changes and not db.get(Group, changes["group_id"]):
        raise HTTPException(404, "group_not_found")
    for field, value in changes.items():
        setattr(lesson, field, value)
    db.commit()
    return lesson_out(lesson, viewed=None)


@router.get("/admin/stats")
def admin_stats(db: Db, admin: Admin) -> StatsOut:
    groups_count = db.scalar(select(func.count()).select_from(Group)) or 0
    students_count = db.scalar(select(func.count()).select_from(User).where(User.role == "student")) or 0
    rows = db.execute(
        select(User.name, Lesson.level, LessonView.viewed_at)
        .join(User, LessonView.user_id == User.id)
        .join(Lesson, LessonView.lesson_id == Lesson.id)
        .order_by(LessonView.viewed_at.desc())
        .limit(10)
    ).all()
    recent_activity = [ActivityOut(student_name=name, level=level, viewed_at=viewed_at) for name, level, viewed_at in rows]
    return StatsOut(groups_count=groups_count, students_count=students_count, recent_activity=recent_activity)


@router.get("/leaderboard")
def leaderboard(db: Db, user: CurrentUser) -> list[LeaderboardEntry]:
    counts = (
        select(LessonView.user_id, func.count(func.distinct(LessonView.lesson_id)).label("n"))
        .group_by(LessonView.user_id)
        .subquery()
    )
    rows = db.execute(
        select(User.name, func.coalesce(counts.c.n, 0))
        .select_from(User)
        .outerjoin(counts, counts.c.user_id == User.id)
        .where(User.role == "student")
        .order_by(func.coalesce(counts.c.n, 0).desc(), User.name)
    ).all()
    return [LeaderboardEntry(name=name, lessons_viewed=n) for name, n in rows]
