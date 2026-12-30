"""Run from backend/: python -m unittest discover -s tests"""

import os
import tempfile
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path

_tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{Path(_tmp.name, 'test_ai.db')}"
os.environ["JWT_SECRET"] = "test-only-" + "x" * 40
os.environ["COOKIE_SECURE"] = "false"
os.environ.pop("AI_API_KEY", None)  # these tests exercise the no-key (ai_unavailable) path on purpose

import jwt  # noqa: E402
from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app import ai_usage, level_test, ratelimit  # noqa: E402
from app.config import jwt_secret  # noqa: E402
from app.db import engine  # noqa: E402
from app.level_test import _digest  # noqa: E402
from app.main import app  # noqa: E402
from app.models import AIUsage, User  # noqa: E402

ALEMBIC = Config(str(Path(__file__).resolve().parent.parent / "alembic.ini"))


def sign(questions: dict[str, int]) -> str:
    """A test-only stand-in for level_test.start's token, without calling the AI."""
    return jwt.encode(
        {"q": [{"id": qid, "d": _digest(qid, choice)} for qid, choice in questions.items()],
         "exp": datetime.now(UTC) + timedelta(minutes=5)},
        jwt_secret(),
        algorithm="HS256",
    )


class AITest(unittest.TestCase):
    def setUp(self) -> None:
        command.upgrade(ALEMBIC, "head")
        ratelimit._attempts.clear()
        self.client = TestClient(app)
        self.admin_id = self.signed_up("Admin", "admin@example.com", role="admin")
        self.student_id = self.signed_up("Alice", "alice@example.com")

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

    def test_assistant_requires_sign_in(self) -> None:
        response = TestClient(app).post("/api/ai/assistant", json={"message": "hi"})
        self.assertEqual(response.status_code, 401)

    def test_admin_draft_forbidden_to_student(self) -> None:
        student = self.as_user("alice@example.com")
        response = student.post("/api/ai/admin-draft", json={"kind": "lesson", "prompt": ""})
        self.assertEqual(response.status_code, 403)

    def test_assistant_is_ai_unavailable_without_a_key(self) -> None:
        student = self.as_user("alice@example.com")
        response = student.post("/api/ai/assistant", json={"message": "hi"})
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"], "ai_unavailable")

    def test_level_test_is_ai_unavailable_without_a_key(self) -> None:
        student = self.as_user("alice@example.com")
        response = student.post("/api/ai/level-test", json={"language": "tg"})
        self.assertEqual(response.status_code, 503)

    def test_admin_draft_is_ai_unavailable_without_a_key(self) -> None:
        admin = self.as_user("admin@example.com")
        response = admin.post("/api/ai/admin-draft", json={"kind": "groups", "prompt": ""})
        self.assertEqual(response.status_code, 503)

    def test_daily_limit_blocks_the_next_call(self) -> None:
        with Session(engine()) as db:
            for _ in range(ai_usage.DAILY_LIMIT):
                self.assertTrue(ai_usage.check_and_count(db, self.student_id))
            self.assertFalse(ai_usage.check_and_count(db, self.student_id))
            row = db.scalar(select(AIUsage).where(AIUsage.user_id == self.student_id))
            self.assertEqual(row.count, ai_usage.DAILY_LIMIT)

    def test_level_test_grades_from_a_signed_token(self) -> None:
        token = sign({"q0": 2, "q1": 0})
        self.assertEqual(level_test.grade(token, [("q0", 2), ("q1", 0)]), "C1")
        self.assertEqual(level_test.grade(token, [("q0", 1), ("q1", 3)]), "A1")

    def test_level_test_rejects_a_tampered_token(self) -> None:
        self.assertIsNone(level_test.grade("not-a-real-token", [("q0", 0)]))

    def test_level_test_rejects_a_missing_answer(self) -> None:
        token = sign({"q0": 1, "q1": 1})
        self.assertIsNone(level_test.grade(token, [("q0", 1)]))

    def test_submit_level_test_endpoint_rejects_an_invalid_token(self) -> None:
        student = self.as_user("alice@example.com")
        response = student.post(
            "/api/ai/level-test/submit", json={"test_id": "not-a-real-token", "answers": [{"id": "q0", "choice": 0}]}
        )
        self.assertEqual(response.status_code, 422)

    def test_submit_level_test_endpoint_grades_a_real_token(self) -> None:
        student = self.as_user("alice@example.com")
        token = sign({"q0": 3})
        response = student.post(
            "/api/ai/level-test/submit", json={"test_id": token, "answers": [{"id": "q0", "choice": 3}]}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["level"], "C1")


if __name__ == "__main__":
    unittest.main()
