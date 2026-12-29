import { useTranslation } from "react-i18next";

export default function Admin() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold">{t("adminTitle")}</h1>
      <p className="text-cozy-text/70">{t("adminPlaceholder")}</p>
    </div>
  );
}
