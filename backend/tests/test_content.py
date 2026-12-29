"""Run from backend/: python -m unittest discover -s tests"""

import os
import tempfile
import unittest
from pathlib import Path

_tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{Path(_tmp.name, 'test.db')}"
os.environ["JWT_SECRET"] = "test-only-" + "x" * 40
os.environ["COOKIE_SECURE"] = "false"

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app import ratelimit  # noqa: E402
from app.db import engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402

ALEMBIC = Config(str(Path(__file__).resolve().parent.parent / "alembic.ini"))


class ContentTest(unittest.TestCase):
    def setUp(self) -> None:
        command.upgrade(ALEMBIC, "head")
        ratelimit._attempts.clear()
        self.client = TestClient(app)
        self.admin = self.signed_up("Admin", "admin@example.com", role="admin")
        self.student_a = self.signed_up("Alice", "alice@example.com")
        self.student_b = self.signed_up("Bob", "bob@example.com")

    def tearDown(self) -> None:
        command.downgrade(ALEMBIC, "base")
        engine().dispose()

    def signed_up(self, name: str, email: str, role: str = "student") -> int:
        TestClient(app).post("/api/auth/register", json={"name": name, "email": email, "password": "password-1"})
        with Session(engine()) as db:
            user = db.scalar(select(User).where(User.email == email))
            if role == "admin":
                user.role = "admin"
                db.commit()
            return user.id

    def as_user(self, email: str) -> TestClient:
        client = TestClient(app)
        client.post("/api/auth/login", json={"email": email, "password": "password-1"})
        return client

    def make_group(self, admin: TestClient, name: str, student_ids: list[int]) -> dict:
        response = admin.post("/api/groups", json={"name": name, "student_ids": student_ids})
        self.assertEqual(response.status_code, 201)
        return response.json()

    def make_lesson(self, admin: TestClient, group_id: int, **changes) -> dict:
        body = {
            "group_id": group_id,
            "level": "A1",
            "language": "tg",
            "video_url": "https://example.com/video",
            "presentation_url": "https://example.com/slides",
            "vocabulary": "hello = салом",
            "comment": "Дарси якум",
            **changes,
        }
        response = admin.post("/api/lessons", json=body)
        self.assertEqual(response.status_code, 201)
        return response.json()

    def test_group_creation_adds_students(self) -> None:
        admin = self.as_user("admin@example.com")
        group = self.make_group(admin, "Group A", [self.student_a])
        self.assertEqual([m["name"] for m in group["members"]], ["Alice"])
        listed = admin.get("/api/groups").json()
        self.assertEqual(listed["groups"][0]["name"], "Group A")

    def test_patch_group_adds_more_students(self) -> None:
        admin = self.as_user("admin@example.com")
        group = self.make_group(admin, "Group A", [self.student_a])
        response = admin.patch(f"/api/groups/{group['id']}", json={"student_ids": [self.student_b]})
        self.assertEqual(response.status_code, 200)
        self.assertEqual({m["name"] for m in response.json()["members"]}, {"Alice", "Bob"})

    def test_student_cannot_manage_groups(self) -> None:
        student = self.as_user("alice@example.com")
        self.assertEqual(student.get("/api/groups").status_code, 403)
        self.assertEqual(student.post("/api/groups", json={"name": "X", "student_ids": []}).status_code, 403)

    def test_lesson_appears_for_its_group_only(self) -> None:
        admin = self.as_user("admin@example.com")
        group_a = self.make_group(admin, "Group A", [self.student_a])
        self.make_group(admin, "Group B", [self.student_b])
        self.make_lesson(admin, group_a["id"])

        alice = self.as_user("alice@example.com")
        self.assertEqual(len(alice.get("/api/lessons").json()), 1)

        bob = self.as_user("bob@example.com")
        self.assertEqual(bob.get("/api/lessons").json(), [])

    def test_opening_a_lesson_outside_the_group_is_forbidden(self) -> None:
        admin = self.as_user("admin@example.com")
        group_a = self.make_group(admin, "Group A", [self.student_a])
        self.make_group(admin, "Group B", [self.student_b])
        lesson = self.make_lesson(admin, group_a["id"])

        bob = self.as_user("bob@example.com")
        self.assertEqual(bob.get(f"/api/lessons/{lesson['id']}").status_code, 403)

    def test_opening_a_lesson_records_a_view_and_marks_it_viewed(self) -> None:
        admin = self.as_user("admin@example.com")
        group_a = self.make_group(admin, "Group A", [self.student_a])
        lesson = self.make_lesson(admin, group_a["id"])

        alice = self.as_user("alice@example.com")
        self.assertEqual(alice.get("/api/lessons").json()[0]["viewed"], False)
        detail = alice.get(f"/api/lessons/{lesson['id']}")
        self.assertEqual(detail.status_code, 200)
        self.assertTrue(detail.json()["viewed"])
        self.assertEqual(alice.get("/api/lessons").json()[0]["viewed"], True)

    def test_patch_lesson_adds_live_time(self) -> None:
        admin = self.as_user("admin@example.com")
        group_a = self.make_group(admin, "Group A", [self.student_a])
        lesson = self.make_lesson(admin, group_a["id"])
        response = admin.patch(f"/api/lessons/{lesson['id']}", json={"live_at": "2026-01-15T10:00:00Z"})
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response.json()["live_at"])

    def test_admin_stats_count_groups_students_and_activity(self) -> None:
        admin = self.as_user("admin@example.com")
        group_a = self.make_group(admin, "Group A", [self.student_a, self.student_b])
        lesson = self.make_lesson(admin, group_a["id"])
        alice = self.as_user("alice@example.com")
        alice.get(f"/api/lessons/{lesson['id']}")

        stats = admin.get("/api/admin/stats").json()
        self.assertEqual(stats["groups_count"], 1)
        self.assertEqual(stats["students_count"], 2)
        self.assertEqual(len(stats["recent_activity"]), 1)
        self.assertEqual(stats["recent_activity"][0]["student_name"], "Alice")

    def test_leaderboard_ranks_by_distinct_lessons_viewed(self) -> None:
        admin = self.as_user("admin@example.com")
        group_a = self.make_group(admin, "Group A", [self.student_a, self.student_b])
        lesson_1 = self.make_lesson(admin, group_a["id"])
        lesson_2 = self.make_lesson(admin, group_a["id"])

        alice = self.as_user("alice@example.com")
        alice.get(f"/api/lessons/{lesson_1['id']}")
        alice.get(f"/api/lessons/{lesson_2['id']}")
        alice.get(f"/api/lessons/{lesson_1['id']}")  # reopening must not double-count

        bob = self.as_user("bob@example.com")
        bob.get(f"/api/lessons/{lesson_1['id']}")

        board = bob.get("/api/leaderboard").json()
        self.assertEqual(board[0], {"name": "Alice", "lessons_viewed": 2})
        self.assertEqual(board[1], {"name": "Bob", "lessons_viewed": 1})


if __name__ == "__main__":
    unittest.main()
