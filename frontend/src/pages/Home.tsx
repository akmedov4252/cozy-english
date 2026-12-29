import { useState } from "react";
import { useTranslation } from "react-i18next";

import { logout, type User } from "../api";

export default function Home({ user, onSignedOut }: { user: User; onSignedOut: () => void }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setFailed(false);
    try {
      await logout();
      onSignedOut();
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold break-words">{t("welcome", { name: user.name })}</h1>
      <p className="text-cozy-text/70">{user.email}</p>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {t("error.unknown")}
        </p>
      )}
      <button type="button" onClick={signOut} className="rounded-full border border-cozy-primary px-4 py-2 text-cozy-primary">
        {t("logout")}
      </button>
    </div>
  );
}
