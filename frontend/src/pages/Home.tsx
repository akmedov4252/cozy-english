import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { fetchLessons, logout, type Lesson, type User } from "../api";

export default function Home({ user, onSignedOut }: { user: User; onSignedOut: () => void }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const [lessons, setLessons] = useState<Lesson[] | null>(null);

  useEffect(() => {
    if (user.role !== "student") return;
    fetchLessons()
      .then(setLessons)
      .catch(() => setLessons([]));
  }, [user.role]);

  async function signOut() {
    setFailed(false);
    try {
      await logout();
      onSignedOut();
    } catch {
      setFailed(true);
    }
  }

  const viewedCount = lessons?.filter((l) => l.viewed).length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold break-words">{t("welcome", { name: user.name })}</h1>
      <p className="text-cozy-text/70">{user.email}</p>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {t("error.unknown")}
        </p>
      )}

      {user.role === "student" && (
        <section className="flex flex-col gap-2">
          <h2 className="font-heading text-lg font-semibold">{t("myLessons")}</h2>
          {lessons === null && <p role="status">{t("loading")}</p>}
          {lessons && lessons.length === 0 && <p className="text-sm text-cozy-text/70">{t("noLessonsYet")}</p>}
          {lessons && lessons.length > 0 && (
            <>
              <p className="text-sm text-cozy-text/70">{t("progress", { seen: viewedCount, total: lessons.length })}</p>
              <ul className="flex flex-col gap-2">
                {lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      to={`/app/lessons/${lesson.id}`}
                      className="flex items-center justify-between rounded-lg bg-cozy-card px-3 py-2 text-sm"
                    >
                      <span>{t("lessonLevel", { level: lesson.level })}</span>
                      {lesson.viewed && <span className="text-cozy-primary">{t("viewed")}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <Link to="/app/leaderboard" className="text-sm font-medium text-cozy-primary underline">
        {t("leaderboardTitle")}
      </Link>

      {user.role === "student" && (
        <div className="flex gap-4">
          <Link to="/app/assistant" className="text-sm font-medium text-cozy-primary underline">
            {t("assistantTitle")}
          </Link>
          <Link to="/app/level-test" className="text-sm font-medium text-cozy-primary underline">
            {t("levelTestTitle")}
          </Link>
        </div>
      )}

      <button type="button" onClick={signOut} className="rounded-full border border-cozy-primary px-4 py-2 text-cozy-primary">
        {t("logout")}
      </button>
    </div>
  );
}
