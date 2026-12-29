"""Run from backend/: python -m unittest discover -s tests

Uses TEST_DATABASE_URL (an empty throwaway database) when set, otherwise a temporary SQLite file.
"""

import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

_tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{Path(_tmp.name, 'test.db')}"
os.environ["JWT_SECRET"] = "test-only-" + "x" * 40
os.environ["COOKIE_SECURE"] = "false"

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import ratelimit  # noqa: E402
from app.db import engine  # noqa: E402
from app.main import app  # noqa: E402

ALEMBIC = Config(str(Path(__file__).resolve().parent.parent / "alembic.ini"))
NEW_USER = {"name": "Test User", "email": "test@example.com", "password": "test-password-1"}
LOGIN = {"email": NEW_USER["email"], "password": NEW_USER["password"]}
WRONG = {"email": NEW_USER["email"], "password": "wrong-password"}


class AuthTest(unittest.TestCase):
    def setUp(self) -> None:
        command.upgrade(ALEMBIC, "head")
        ratelimit._attempts.clear()
        self.client = TestClient(app)

    def tearDown(self) -> None:
        command.downgrade(ALEMBIC, "base")
        engine().dispose()

    def register(self, **changes):
        return self.client.post("/api/auth/register", json={**NEW_USER, **changes})

    def test_register_signs_in(self) -> None:
        response = self.register()
        self.assertEqual(response.status_code, 201)
        self.assertIn("HttpOnly", response.headers["set-cookie"])
        self.assertEqual(
            self.client.get("/api/auth/me").json(),
            {"name": "Test User", "email": "test@example.com", "role": "student"},
        )

    def test_taken_email_in_any_case_is_refused(self) -> None:
        self.register()
        response = self.register(email=" TEST@Example.com ")
        self.assertEqual((response.status_code, response.json()["detail"]), (409, "email_taken"))

    def test_bad_input_is_refused(self) -> None:
        for changes in ({"password": "short"}, {"email": "no-at"}, {"name": "  "}, {"password": "я" * 40}):
            with self.subTest(changes=changes):
                self.assertEqual(self.register(**changes).status_code, 422)

    def test_logout_then_login(self) -> None:
        self.register()
        self.assertEqual(self.client.post("/api/auth/logout").status_code, 204)
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)
        self.assertEqual(self.client.post("/api/auth/login", json=LOGIN).status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me").status_code, 200)

    def test_wrong_password_and_unknown_email_look_the_same(self) -> None:
        self.register()
        self.client.cookies.clear()
        for body in (WRONG, {"email": "nobody@example.com", "password": "wrong-password"}):
            response = self.client.post("/api/auth/login", json=body)
            self.assertEqual((response.status_code, response.json()["detail"]), (401, "invalid_credentials"))
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)

    def test_fifth_wrong_password_asks_to_wait(self) -> None:
        self.register()
        with mock.patch("app.ratelimit.time.monotonic", return_value=1000.0):
            codes = [self.client.post("/api/auth/login", json=WRONG).status_code for _ in range(5)]
            self.assertEqual(codes, [401, 401, 401, 401, 429])
            self.assertEqual(self.client.post("/api/auth/login", json=LOGIN).status_code, 429)
        with mock.patch("app.ratelimit.time.monotonic", return_value=1061.0):
            self.assertEqual(self.client.post("/api/auth/login", json=LOGIN).status_code, 200)

    def test_forged_cookie_is_refused(self) -> None:
        self.client.cookies.set("session", "not-a-token")
        self.assertEqual(self.client.get("/api/auth/me").status_code, 401)


if __name__ == "__main__":
    unittest.main()
