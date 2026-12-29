import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { login, type User } from "../api";
import AuthForm from "../components/AuthForm";

export default function Login({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <AuthForm
        title={t("login")}
        fields={[
          { name: "email", label: t("email"), type: "email", autoComplete: "email", maxLength: 254 },
          { name: "password", label: t("password"), type: "password", autoComplete: "current-password", maxLength: 200 },
        ]}
        onSubmit={async (v) => onSignedIn(await login(v.email, v.password))}
      />
      <p className="mt-4 text-center text-sm">
        {t("noAccount")}{" "}
        <Link to="/register" className="font-medium text-cozy-primary underline">
          {t("register")}
        </Link>
      </p>
    </>
  );
}
