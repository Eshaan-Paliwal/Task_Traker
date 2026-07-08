// src/lib/auth.ts
// Auth client functions: register, login, logout, fetch current user
// JWT tokens stored in localStorage (see httpClient.ts for storage helpers)

import { request, getToken, setToken, clearToken } from "./httpClient";
import type { User } from "../types";

export type { User };
export { getToken, clearToken };

export interface AuthResponse {
  success: boolean;
  data?: {
    user: User;
    token: string;
  };
  message?: string;
}

export async function register(
  name: string,
  email: string,
  password: string
): Promise<{ user: User; token: string }> {
  const res = await request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });

  if (!res.data) throw new Error("Invalid response");

  setToken(res.data.token);
  return { user: res.data.user, token: res.data.token };
}

export async function login(
  email: string,
  password: string
): Promise<{ user: User; token: string }> {
  const res = await request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  if (!res.data) throw new Error("Invalid response");

  setToken(res.data.token);
  return { user: res.data.user, token: res.data.token };
}

export async function fetchCurrentUser(): Promise<User | null> {
  if (!getToken()) return null;

  try {
    const res = await request<{ success: boolean; data: User }>("/auth/me");
    return res.data;
  } catch {
    clearToken();
    return null;
  }
}

export function logout(): void {
  clearToken();
}
