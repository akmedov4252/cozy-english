"""How many AI calls a user has spent today, backed by the ai_usage table (not in-memory,
unlike app.ratelimit: this must stay correct across server restarts and worker processes)."""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AIUsage

DAILY_LIMIT = 20


def check_and_count(db: Session, user_id: int) -> bool:
    """True and counted, or False when today's limit is already spent."""
    today = date.today()
    row = db.scalar(select(AIUsage).where(AIUsage.user_id == user_id, AIUsage.day == today))
    if row is None:
        row = AIUsage(user_id=user_id, day=today, count=0)
        db.add(row)
    if row.count >= DAILY_LIMIT:
        return False
    row.count += 1
    db.commit()
    return True
