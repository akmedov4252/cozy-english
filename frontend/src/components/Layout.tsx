import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

const LANGUAGES = [
  { code: "tg", label: "Тоҷикӣ" },
  { code: "ru", label: "Русский" },
];

export default function Layout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col gap-6 px-4 py-6">
      <header className="flex items-center justify-between">
        <span className="text-lg font-bold text-amber-800">cozy english</span>
        <div role="group" aria-label={t("language")} className="flex gap-1">
          {LANGUAGES.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={i18n.language === code}
              onClick={() => i18n.changeLanguage(code)}
              className="rounded-full px-3 py-1 text-sm aria-pressed:bg-amber-800 aria-pressed:text-white"
            >
              {label}
            </button>
          ))}
        </div>
      </header>
      <main className="rounded-2xl bg-white p-6 shadow-sm">{children}</main>
    </div>
  );
}
