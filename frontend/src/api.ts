export type User = { name: string; email: string; role: "student" | "admin" };

type Member = { id: number; name: string; email: string; group_id: number | null };
export type Group = { id: number; name: string; members: Member[] };
export type GroupsPage = { groups: Group[]; students: Member[] };

export type Lesson = {
  id: number;
  group_id: number;
  level: string;
  language: "tg" | "ru";
  video_url: string;
  presentation_url: string;
  vocabulary: string;
  comment: string;
  live_at: string | null;
  created_at: string;
  viewed: boolean | null;
};

export type LessonInput = {
  group_id: number;
  level: string;
  language: "tg" | "ru";
  video_url: string;
  presentation_url: string;
  vocabulary: string;
  comment: string;
  live_at?: string | null;
};

export type Stats = {
  groups_count: number;
  students_count: number;
  recent_activity: { student_name: string; level: string; viewed_at: string }[];
};

export type LeaderboardEntry = { name: string; lessons_viewed: number };

export type AssistantReply = { reply: string };

export type LevelTestQuestion = { id: string; prompt: string; choices: string[] };
export type LevelTestStart = { test_id: string; questions: LevelTestQuestion[] };
export type LevelTestAnswer = { id: string; choice: number };
export type LevelTestResult = { level: string };

export type LessonDraft = { kind: "lesson"; vocabulary: string; comment: string };
export type GroupDraftSuggestion = { name: string; student_ids: number[] };
export type GroupsDraft = { kind: "groups"; groups: GroupDraftSuggestion[] };

const ERROR_CODES = [
  "email_taken",
  "invalid_credentials",
  "too_many_attempts",
  "invalid_input",
  "forbidden",
  "not_signed_in",
  "group_not_found",
  "student_not_found",
  "lesson_not_found",
  "ai_unavailable",
  "ai_limit_reached",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number] | "unknown";

export class ApiError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

async function call(path: string, body?: object, method = body ? "POST" : "GET"): Promise<Response> {
  return fetch(`/api/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function dataFrom<T>(response: Response): Promise<T> {
  if (response.ok) return response.json();
  if (response.status === 422) throw new ApiError("invalid_input");
  const data = await response.json().catch(() => null);
  throw new ApiError(ERROR_CODES.find((code) => code === data?.detail) ?? "unknown");
}

export async function register(name: string, email: string, password: string): Promise<User> {
  return dataFrom(await call("auth/register", { name, email, password }));
}

export async function login(email: string, password: string): Promise<User> {
  return dataFrom(await call("auth/login", { email, password }));
}

export async function logout(): Promise<void> {
  const response = await call("auth/logout", undefined, "POST");
  if (!response.ok) throw new ApiError("unknown");
}

export async function currentUser(): Promise<User | null> {
  const response = await call("auth/me");
  return response.status === 401 ? null : dataFrom(response);
}

export async function fetchGroups(): Promise<GroupsPage> {
  return dataFrom(await call("groups"));
}

export async function createGroup(name: string, studentIds: number[]): Promise<Group> {
  return dataFrom(await call("groups", { name, student_ids: studentIds }));
}

export async function patchGroup(id: number, changes: { name?: string; student_ids?: number[] }): Promise<Group> {
  return dataFrom(await call(`groups/${id}`, changes, "PATCH"));
}

export async function fetchLessons(): Promise<Lesson[]> {
  return dataFrom(await call("lessons"));
}

export async function createLesson(data: LessonInput): Promise<Lesson> {
  return dataFrom(await call("lessons", data));
}

export async function fetchLesson(id: number): Promise<Lesson> {
  return dataFrom(await call(`lessons/${id}`));
}

export async function patchLesson(id: number, changes: Partial<LessonInput>): Promise<Lesson> {
  return dataFrom(await call(`lessons/${id}`, changes, "PATCH"));
}

export async function fetchStats(): Promise<Stats> {
  return dataFrom(await call("admin/stats"));
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  return dataFrom(await call("leaderboard"));
}

export async function askAssistant(message: string): Promise<AssistantReply> {
  return dataFrom(await call("ai/assistant", { message }));
}

export async function startLevelTest(language: "tg" | "ru"): Promise<LevelTestStart> {
  return dataFrom(await call("ai/level-test", { language }));
}

export async function submitLevelTest(testId: string, answers: LevelTestAnswer[]): Promise<LevelTestResult> {
  return dataFrom(await call("ai/level-test/submit", { test_id: testId, answers }));
}

export async function draftLesson(prompt: string): Promise<LessonDraft> {
  return dataFrom(await call("ai/admin-draft", { kind: "lesson", prompt }));
}

export async function draftGroups(): Promise<GroupsDraft> {
  return dataFrom(await call("ai/admin-draft", { kind: "groups" }));
}
