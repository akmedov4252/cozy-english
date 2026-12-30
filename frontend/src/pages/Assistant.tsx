import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { ApiError, askAssistant, type ErrorCode } from "../api";

type Message = { from: "me" | "ai"; text: string };

export default function Assistant() {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<ErrorCode | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setMessages((prev) => [...prev, { from: "me", text }]);
    setDraft("");
    setBusy(true);
    try {
      const { reply } = await askAssistant(text);
      setMessages((prev) => [...prev, { from: "ai", text: reply }]);
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : "unknown";
      if (code === "ai_unavailable" || code === "ai_limit_reached") setBlocked(code);
      else setMessages((prev) => [...prev, { from: "ai", text: t("error.unknown") }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/app" className="text-sm font-medium text-cozy-primary underline">
        {t("backToApp")}
      </Link>
      <h1 className="font-heading text-2xl font-semibold">{t("assistantTitle")}</h1>

      <div className="flex flex-col gap-2">
        {messages.length === 0 && !blocked && <p className="text-sm text-cozy-text/70">{t("assistantEmpty")}</p>}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm transition-opacity duration-150 ${
              m.from === "me" ? "self-end bg-cozy-primary text-white" : "self-start bg-cozy-card text-cozy-text"
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>

      {blocked && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`error.${blocked}`)}
        </p>
      )}

      <form onSubmit={submit} className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={busy || !!blocked}
          maxLength={2000}
          placeholder={t("assistantPlaceholder")}
          className="flex-1 rounded-full border border-stone-300 px-4 py-2 text-sm focus:border-cozy-primary focus:outline-none disabled:opacity-50"
        />
        <button
          disabled={busy || !!blocked || !draft.trim()}
          className="rounded-full bg-cozy-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {busy ? (
            <span className="inline-block size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            t("send")
          )}
        </button>
      </form>
    </div>
  );
}
