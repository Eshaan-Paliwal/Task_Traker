// src/lib/httpClient.ts
// Single shared fetch wrapper used by both auth.ts and api.ts.
// Previously api.ts and auth.ts each had their own near-identical copy of
// this logic (headers, token injection, error unwrapping) — consolidated
// here so there's one place to change auth headers, error handling, etc.

const TOKEN_KEY = "auth-token";
export const API_BASE = import.meta.env.VITE_API_URL ?? "";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  errors?: unknown;

  constructor(message: string, status: number, errors?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Shared request helper: injects the JWT (if present), sends JSON,
 * clears the token on 401, and normalizes error responses.
 */
export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    clearToken();
    throw new ApiError("Unauthorized", 401);
  }

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = json?.message ?? `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, json?.errors);
  }

  return json;
}
