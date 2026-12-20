import { isNativeApp } from "@/lib/native-app";

const TOKEN_KEY = "begejstring-push-token";

export function rememberPushToken(token: string) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage failures in private mode.
  }
}

export function readRememberedPushToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function registerPushToken(token: string, platform: "ios" | "android") {
  rememberPushToken(token);
  const response = await fetch("/api/push/register", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, platform }),
  });
  if (!response.ok) {
    await fetch("/api/push/register", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, platform }),
    });
  }
}

export async function unregisterNativePush() {
  if (!isNativeApp()) return;

  const token = readRememberedPushToken();
  if (!token) return;

  try {
    await fetch("/api/push/register", {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
  } catch {
    // Logout should still continue if unregister fails.
  }

  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage failures in private mode.
  }
}
