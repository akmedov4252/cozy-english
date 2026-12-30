import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import {
  ApiError,
  createLesson,
  draftLesson,
  fetchGroups,
  fetchLessons,
  patchLesson,
  type ErrorCode,
  type Group,
  type Lesson,
  type LessonDraft,
} from "../api";

const EMPTY = {
  group_id: "",
  level: "",
  language: "tg" as "tg" | "ru",
  video_url: "",
  presentation_url: "",
  vocabulary: "",
  comment: "",
};

export default function AdminLessons() {
  const { t } = useTranslation();
  const [groups, setGroups] = useState<Group[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [liveAt, setLiveAt] = useState<Record<number, string>>({});
  const [error, setError] = useState<ErrorCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<LessonDraft | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiDisabled, setAiDisabled] = useState(false);

  function load() {
    fetchGroups().then((page) => setGroups(page.groups));
    fetchLessons()
      .then(setLessons)
      .catch(() => setError("unknown"));
  }

  useEffect(load, []);

  function groupName(id: number): string {
    return groups.find((g) => g.id === id)?.name ?? `#${id}`;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await createLesson({ ...form, group_id: Number(form.group_id) });
      setForm(EMPTY);
      load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.code : "unknown");
    } finally {
      setBusy(false);
    }
  }

  async function askAiForLesson() {
    setError(null);
    setAiBusy(true);
    try {
      setDraft(await draftLesson(`Level ${form.level || "A1"}, language ${form.language}.`));
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : "unknown";
      if (code === "ai_unavailable" || code === "ai_limit_reached") setAiDisabled(true);
      setError(code);
    } finally {
      setAiBusy(false);
    }
  }

  function useDraft() {
    if (!draft) return;
    setForm({ ...form, vocabulary: draft.vocabulary, comment: draft.comment });
    setDraft(null);
  }

  async function saveLiveAt(lessonId: number) {
    const value = liveAt[lessonId];
    if (!value) return;
    setError(null);
    try {
      await patchLesson(lessonId, { live_at: new Date(value).toISOString() });
      load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.code : "unknown");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold">{t("lessonsTitle")}</h1>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`error.${error}`)}
        </p>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-stone-300 p-4">
        <h2 className="font-heading text-lg font-semibold">{t("newLesson")}</h2>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("groupLabel")}
          <select
            required
            value={form.group_id}
            onChange={(e) => setForm({ ...form, group_id: e.target.value })}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          >
            <option value="" disabled>
              {t("pickGroup")}
            </option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("level")}
          <input
            required
            maxLength={20}
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value })}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("language")}
          <select
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value as "tg" | "ru" })}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          >
            <option value="tg">Тоҷикӣ</option>
            <option value="ru">Русский</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("videoUrl")}
          <input
            required
            type="url"
            maxLength={500}
            value={form.video_url}
            onChange={(e) => setForm({ ...form, video_url: e.target.value })}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("presentationUrl")}
          <input
            required
            type="url"
            maxLength={500}
            value={form.presentation_url}
            onChange={(e) => setForm({ ...form, presentation_url: e.target.value })}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          />
        </label>
        {!aiDisabled && (
          <button
            type="button"
            onClick={askAiForLesson}
            disabled={aiBusy}
            className="self-start rounded-full border border-cozy-primary px-4 py-2 text-sm text-cozy-primary disabled:opacity-50"
          >
            {aiBusy ? (
              <span className="inline-block size-4 animate-spin rounded-full border-2 border-cozy-primary/30 border-t-cozy-primary" />
            ) : (
              t("aiHelp")
            )}
          </button>
        )}
        {aiDisabled && <p className="text-sm text-cozy-text/70">{t("aiHelpUnavailable")}</p>}

        {draft && (
          <div className="flex flex-col gap-2 rounded-xl border border-cozy-primary/40 bg-cozy-card p-3 text-sm transition-opacity duration-150">
            <p className="font-medium">{t("aiDraftLesson")}</p>
            <p className="whitespace-pre-wrap">{draft.vocabulary}</p>
            <p className="whitespace-pre-wrap">{draft.comment}</p>
            <div className="flex gap-3">
              <button type="button" onClick={useDraft} className="rounded-full bg-cozy-primary px-3 py-1 text-xs font-medium text-white">
                {t("useDraft")}
              </button>
              <button type="button" onClick={() => setDraft(null)} className="text-xs text-cozy-text/70 underline">
                {t("dismiss")}
              </button>
            </div>
          </div>
        )}

        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("vocabulary")}
          <textarea
            rows={3}
            maxLength={5000}
            value={form.vocabulary}
            onChange={(e) => setForm({ ...form, vocabulary: e.target.value })}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("comment")}
          <textarea
            rows={3}
            maxLength={5000}
            value={form.comment}
            onChange={(e) => setForm({ ...form, comment: e.target.value })}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          />
        </label>
        <button disabled={busy || groups.length === 0} className="rounded-full bg-cozy-primary px-4 py-2 font-medium text-white disabled:opacity-50">
          {t("createLesson")}
        </button>
        {groups.length === 0 && <p className="text-sm text-cozy-text/70">{t("needGroupFirst")}</p>}
      </form>

      <div className="flex flex-col gap-4">
        {lessons.map((lesson) => (
          <div key={lesson.id} className="rounded-xl border border-stone-300 p-4">
            <h3 className="font-heading text-lg font-semibold">
              {lesson.level} · {groupName(lesson.group_id)}
            </h3>
            <p className="text-sm text-cozy-text/70">
              {lesson.live_at ? t("liveAt", { time: new Date(lesson.live_at).toLocaleString() }) : t("noLiveTime")}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <input
                type="datetime-local"
                value={liveAt[lesson.id] ?? ""}
                onChange={(e) => setLiveAt({ ...liveAt, [lesson.id]: e.target.value })}
                className="rounded-lg border border-stone-300 px-2 py-1 text-sm focus:border-cozy-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => saveLiveAt(lesson.id)}
                className="rounded-full border border-cozy-primary px-3 py-1 text-xs text-cozy-primary"
              >
                {t("setLiveTime")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
