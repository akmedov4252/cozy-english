import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { ApiError, createGroup, fetchGroups, patchGroup, type ErrorCode, type GroupsPage } from "../api";

export default function AdminGroups() {
  const { t } = useTranslation();
  const [page, setPage] = useState<GroupsPage | null>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);

  function load() {
    fetchGroups()
      .then(setPage)
      .catch(() => setError("unknown"));
  }

  useEffect(load, []);

  function unassigned(): GroupsPage["students"] {
    return page ? page.students.filter((s) => s.group_id === null) : [];
  }

  function toggle(id: number) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function submitNewGroup(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await createGroup(name, [...picked]);
      setName("");
      setPicked(new Set());
      load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.code : "unknown");
    } finally {
      setBusy(false);
    }
  }

  async function addToGroup(groupId: number, studentId: number) {
    setError(null);
    try {
      await patchGroup(groupId, { student_ids: [studentId] });
      load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.code : "unknown");
    }
  }

  if (!page) return <p role="status">{t("loading")}</p>;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold">{t("groupsTitle")}</h1>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`error.${error}`)}
        </p>
      )}

      <form onSubmit={submitNewGroup} className="flex flex-col gap-3 rounded-xl border border-stone-300 p-4">
        <h2 className="font-heading text-lg font-semibold">{t("newGroup")}</h2>
        <label className="flex flex-col gap-1 text-sm font-medium">
          {t("groupName")}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
            className="rounded-lg border border-stone-300 px-3 py-2 text-base font-normal focus:border-cozy-primary focus:outline-none"
          />
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="text-sm font-medium">{t("pickStudents")}</legend>
          {unassigned().length === 0 && <p className="text-sm text-cozy-text/70">{t("noUnassignedStudents")}</p>}
          {unassigned().map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={picked.has(s.id)} onChange={() => toggle(s.id)} />
              {s.name} ({s.email})
            </label>
          ))}
        </fieldset>
        <button disabled={busy} className="rounded-full bg-cozy-primary px-4 py-2 font-medium text-white disabled:opacity-50">
          {t("createGroup")}
        </button>
      </form>

      <div className="flex flex-col gap-4">
        {page.groups.map((group) => (
          <div key={group.id} className="rounded-xl border border-stone-300 p-4">
            <h3 className="font-heading text-lg font-semibold">{group.name}</h3>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {group.members.map((m) => (
                <li key={m.id}>{m.name}</li>
              ))}
              {group.members.length === 0 && <li className="text-cozy-text/70">{t("noMembers")}</li>}
            </ul>
            {unassigned().length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {unassigned().map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addToGroup(group.id, s.id)}
                    className="rounded-full border border-cozy-primary px-3 py-1 text-xs text-cozy-primary"
                  >
                    {t("addStudent", { name: s.name })}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
