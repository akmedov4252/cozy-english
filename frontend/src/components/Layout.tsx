import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { User } from "../api";

const LANGUAGES = [
  { code: "tg", label: "Тоҷикӣ" },
  { code: "ru", label: "Русский" },
];

export default function Layout({ children, user }: { children: ReactNode; user?: User | null }) {
  const { t, i18n } = useTranslation();
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between">
        <span className="font-heading text-lg font-bold text-cozy-primary">cozy english</span>
        <nav className="flex items-center gap-3">
          {user?.role === "admin" && (
            <>
              <Link to="/admin" className="text-sm font-medium text-cozy-primary underline">
                {t("admin")}
              </Link>
              <Link to="/admin/groups" className="text-sm font-medium text-cozy-primary underline">
                {t("groupsTitle")}
              </Link>
              <Link to="/admin/lessons" className="text-sm font-medium text-cozy-primary underline">
                {t("lessonsTitle")}
              </Link>
            </>
          )}
          <div role="group" aria-label={t("language")} className="flex gap-1">
            {LANGUAGES.map(({ code, label }) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={i18n.language === code}
                onClick={() => i18n.changeLanguage(code)}
                className="rounded-full px-3 py-1 text-sm aria-pressed:bg-cozy-primary aria-pressed:text-white"
              >
                {label}
              </button>
            ))}
          </div>
        </nav>
      </header>
      <main className="rounded-2xl bg-cozy-card p-6 shadow-sm">{children}</main>
    </div>
  );
}
