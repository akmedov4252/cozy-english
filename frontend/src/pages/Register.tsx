import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { register, type User } from "../api";
import AuthForm from "../components/AuthForm";

export default function Register({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <AuthForm
        title={t("register")}
        fields={[
          { name: "name", label: t("name"), autoComplete: "name", maxLength: 100 },
          { name: "email", label: t("email"), type: "email", autoComplete: "email", maxLength: 254 },
          {
            name: "password",
            label: t("password"),
            hint: t("passwordHint"),
            type: "password",
            autoComplete: "new-password",
            minLength: 8,
            maxLength: 72,
          },
        ]}
        onSubmit={async (v) => onSignedIn(await register(v.name, v.email, v.password))}
      />
      <p className="mt-4 text-center text-sm">
        {t("haveAccount")}{" "}
        <Link to="/login" className="font-medium text-cozy-primary underline">
          {t("login")}
        </Link>
      </p>
    </>
  );
}
