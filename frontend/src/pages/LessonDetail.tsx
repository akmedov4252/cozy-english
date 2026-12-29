import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";

import { ApiError, fetchLesson, type ErrorCode, type Lesson } from "../api";

export default function LessonDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);

  useEffect(() => {
    setLesson(null);
    setError(null);
    fetchLesson(Number(id))
      .then(setLesson)
      .catch((caught) => setError(caught instanceof ApiError ? caught.code : "unknown"));
  }, [id]);

  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`error.${error}`)}
        </p>
        <Link to="/app" className="text-sm font-medium text-cozy-primary underline">
          {t("backToApp")}
        </Link>
      </div>
    );
  }

  if (!lesson) return <p role="status">{t("loading")}</p>;

  return (
    <div className="flex flex-col gap-4">
      <Link to="/app" className="text-sm font-medium text-cozy-primary underline">
        {t("backToApp")}
      </Link>
      <h1 className="font-heading text-2xl font-semibold">{t("lessonLevel", { level: lesson.level })}</h1>
      {lesson.live_at && (
        <p className="rounded-lg bg-cozy-card px-3 py-2 text-sm font-medium text-cozy-primary">
          {t("liveAt", { time: new Date(lesson.live_at).toLocaleString() })}
        </p>
      )}
      <section className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-semibold">{t("video")}</h2>
        <a href={lesson.video_url} target="_blank" rel="noreferrer" className="break-words text-cozy-primary underline">
          {lesson.video_url}
        </a>
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-semibold">{t("presentation")}</h2>
        <a href={lesson.presentation_url} target="_blank" rel="noreferrer" className="break-words text-cozy-primary underline">
          {lesson.presentation_url}
        </a>
      </section>
      {lesson.vocabulary && (
        <section className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-semibold">{t("vocabulary")}</h2>
          <p className="whitespace-pre-wrap text-cozy-text/90">{lesson.vocabulary}</p>
        </section>
      )}
      {lesson.comment && (
        <section className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-semibold">{t("comment")}</h2>
          <p className="whitespace-pre-wrap text-cozy-text/90">{lesson.comment}</p>
        </section>
      )}
    </div>
  );
}
