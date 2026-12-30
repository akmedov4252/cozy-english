import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { ApiError, startLevelTest, submitLevelTest, type ErrorCode, type LevelTestQuestion } from "../api";

export default function LevelTest() {
  const { t, i18n } = useTranslation();
  const [questions, setQuestions] = useState<LevelTestQuestion[] | null>(null);
  const [testId, setTestId] = useState("");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [level, setLevel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<ErrorCode | null>(null);

  useEffect(() => {
    const language = i18n.language === "ru" ? "ru" : "tg";
    startLevelTest(language)
      .then(({ test_id, questions }) => {
        setTestId(test_id);
        setQuestions(questions);
      })
      .catch((caught) => setBlocked(caught instanceof ApiError ? caught.code : "unknown"));
  }, [i18n.language]);

  async function finish(answers: Record<string, number>) {
    setBusy(true);
    try {
      const result = await submitLevelTest(
        testId,
        Object.entries(answers).map(([id, choice]) => ({ id, choice }))
      );
      setLevel(result.level);
    } catch (caught) {
      setBlocked(caught instanceof ApiError ? caught.code : "unknown");
    } finally {
      setBusy(false);
    }
  }

  function choose(choice: number) {
    if (!questions) return;
    const next = { ...picked, [questions[index].id]: choice };
    setPicked(next);
    if (index + 1 < questions.length) setIndex(index + 1);
    else finish(next);
  }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/app" className="text-sm font-medium text-cozy-primary underline">
        {t("backToApp")}
      </Link>
      <h1 className="font-heading text-2xl font-semibold">{t("levelTestTitle")}</h1>

      {blocked && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(blocked === "ai_unavailable" ? "levelTestUnavailable" : `error.${blocked}`)}
        </p>
      )}

      {!blocked && level && <p className="text-base font-medium text-cozy-primary">{t("levelTestResult", { level })}</p>}

      {!blocked && !level && !questions && <p role="status">{t("loading")}</p>}

      {!blocked && !level && questions && (
        <div className="flex flex-col gap-3 transition-opacity duration-150" key={questions[index].id}>
          <p className="text-sm text-cozy-text/70">{t("levelTestQuestionOf", { current: index + 1, total: questions.length })}</p>
          <p className="font-heading text-lg font-semibold">{questions[index].prompt}</p>
          <div className="flex flex-col gap-2">
            {questions[index].choices.map((choice, i) => (
              <button
                key={i}
                type="button"
                disabled={busy}
                onClick={() => choose(i)}
                className="rounded-lg border border-stone-300 px-4 py-2 text-left text-sm transition-colors hover:border-cozy-primary disabled:opacity-50"
              >
                {choice}
              </button>
            ))}
          </div>
          {busy && <p role="status">{t("loading")}</p>}
        </div>
      )}
    </div>
  );
}
