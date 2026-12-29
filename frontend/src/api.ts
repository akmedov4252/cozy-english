export type User = { name: string; email: string; role: "student" | "admin" };

const ERROR_CODES = ["email_taken", "invalid_credentials", "too_many_attempts", "invalid_input"] as const;
export type ErrorCode = (typeof ERROR_CODES)[number] | "unknown";

export class ApiError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

async function call(path: string, body?: object, method = body ? "POST" : "GET"): Promise<Response> {
  return fetch(`/api/auth/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function userFrom(response: Response): Promise<User> {
  if (response.ok) return response.json();
  if (response.status === 422) throw new ApiError("invalid_input");
  const data = await response.json().catch(() => null);
  throw new ApiError(ERROR_CODES.find((code) => code === data?.detail) ?? "unknown");
}

export async function register(name: string, email: string, password: string): Promise<User> {
  return userFrom(await call("register", { name, email, password }));
}

export async function login(email: string, password: string): Promise<User> {
  return userFrom(await call("login", { email, password }));
}

export async function logout(): Promise<void> {
  const response = await call("logout", undefined, "POST");
  if (!response.ok) throw new ApiError("unknown");
}

export async function currentUser(): Promise<User | null> {
  const response = await call("me");
  return response.status === 401 ? null : userFrom(response);
}
