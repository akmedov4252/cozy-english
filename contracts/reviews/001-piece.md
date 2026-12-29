# Security review: 001-piece
<!-- Written by the Ship kit (review-write, review-skip, review-waive). Don't edit it by hand. -->
Contract: 001-piece
Stamp: a758cc503b6d18c1
Scope: reviewed
Spend: standard (reviewer ?, checker ?)
Date: 2026-12-29

## Findings
None.

## Manual review notes

- Passwords are hashed with bcrypt before storage; the raw password is never persisted ([backend/app/security.py](../../backend/app/security.py)).
- The server refuses to start unless `JWT_SECRET` is set and at least 32 characters ([backend/app/config.py](../../backend/app/config.py)).
- The session cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` by default (configurable only for local http dev) ([backend/app/auth.py](../../backend/app/auth.py)).
- `.env` holds the real secrets and is excluded by `.gitignore`; only `.env.example` (no real values) is tracked.
- Login attempts are rate-limited (5 wrong tries → 60s wait) in-process memory; this is a known limit for a single-instance deploy and would need a shared store (e.g. Redis) if the app scales to multiple instances ([backend/app/ratelimit.py](../../backend/app/ratelimit.py)).
- Login responds with the same `invalid_credentials` error for an unknown email and a wrong password, so an attacker can't tell which is true.
