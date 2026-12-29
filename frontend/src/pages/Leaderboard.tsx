import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { fetchLeaderboard, type LeaderboardEntry, type User } from "../api";

export default function Leaderboard({ user }: { user: User }) {
  const { t } = useTranslation();
  const [board, setBoard] = useState<LeaderboardEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchLeaderboard()
      .then(setBoard)
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <Link to="/app" className="text-sm font-medium text-cozy-primary underline">
        {t("backToApp")}
      </Link>
      <h1 className="font-heading text-2xl font-semibold">{t("leaderboardTitle")}</h1>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {t("error.unknown")}
        </p>
      )}
      {!failed && !board && <p role="status">{t("loading")}</p>}
      {board && (
        <ol className="flex flex-col gap-2">
          {board.map((entry, index) => (
            <li
              key={entry.name + index}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
                entry.name === user.name ? "bg-cozy-primary/10 font-semibold" : "bg-cozy-card"
              }`}
            >
              <span>
                {index + 1}. {entry.name}
              </span>
              <span>{t("lessonsViewed", { count: entry.lessons_viewed })}</span>
            </li>
          ))}
          {board.length === 0 && <li className="text-sm text-cozy-text/70">{t("noStudentsYet")}</li>}
        </ol>
      )}
    </div>
  );
}
