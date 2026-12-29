import { useState, type FormEvent, type InputHTMLAttributes } from "react";
import { useTranslation } from "react-i18next";

import { ApiError, type ErrorCode } from "../api";

type Field = InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; hint?: string };

type Props = {
  title: string;
  fields: Field[];
  onSubmit: (values: Record<string, string>) => Promise<void>;
};

export default function AuthForm({ title, fields, onSubmit }: Props) {
  const { t } = useTranslation();
  const [error, setError] = useState<ErrorCode | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setError(null);
    setBusy(true);
    try {
      await onSubmit(values);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.code : "unknown");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-semibold">{title}</h1>
      {fields.map(({ label, hint, ...input }) => (
        <label key={input.name} className="flex flex-col gap-1 text-sm font-medium">
          {label}
          <input
            {...input}
            required
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          />
          {hint && <span className="font-normal text-cozy-text/70">{hint}</span>}
        </label>
      ))}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`error.${error}`)}
        </p>
      )}
      <button disabled={busy} className="rounded-full bg-cozy-primary px-4 py-2 font-medium text-white disabled:opacity-50">
        {title}
      </button>
    </form>
  );
}
