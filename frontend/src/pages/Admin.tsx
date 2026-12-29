import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { fetchStats, type Stats } from "../api";

export default function Admin() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold">{t("adminTitle")}</h1>
      <div className="flex gap-3">
        <Link to="/admin/groups" className="rounded-full border border-cozy-primary px-4 py-2 text-sm text-cozy-primary">
          {t("groupsTitle")}
        </Link>
        <Link to="/admin/lessons" className="rounded-full border border-cozy-primary px-4 py-2 text-sm text-cozy-primary">
          {t("lessonsTitle")}
        </Link>
      </div>

      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {t("error.unknown")}
        </p>
      )}
      {!failed && !stats && <p role="status">{t("loading")}</p>}
      {stats && (
        <div className="flex flex-col gap-3">
          <div className="flex gap-4">
            <div className="rounded-xl bg-cozy-card px-4 py-3">
              <p className="text-2xl font-semibold text-cozy-primary">{stats.groups_count}</p>
              <p className="text-sm text-cozy-text/70">{t("groupsCount")}</p>
            </div>
            <div className="rounded-xl bg-cozy-card px-4 py-3">
              <p className="text-2xl font-semibold text-cozy-primary">{stats.students_count}</p>
              <p className="text-sm text-cozy-text/70">{t("studentsCount")}</p>
            </div>
          </div>
          <h2 className="font-heading text-lg font-semibold">{t("recentActivity")}</h2>
          {stats.recent_activity.length === 0 && <p className="text-sm text-cozy-text/70">{t("noActivityYet")}</p>}
          <ul className="flex flex-col gap-1 text-sm">
            {stats.recent_activity.map((a, i) => (
              <li key={i} className="text-cozy-text/90">
                {t("activityLine", { name: a.student_name, level: a.level, time: new Date(a.viewed_at).toLocaleString() })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
