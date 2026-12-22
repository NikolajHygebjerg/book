import { createPrivateKey, createSign, type KeyObject } from "node:crypto";
import http2 from "node:http2";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { db } from "@/lib/db";

export type PushPayload = {
  title: string;
  body: string;
  data?: Record<string, string>;
};

type PushDeviceRecord = {
  id: string;
  token: string;
  platform: "IOS" | "ANDROID";
};

type ServiceAccount = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
};

const APNS_BUNDLE_ID = process.env.APNS_BUNDLE_ID?.trim() || "dk.begejstring.book";
const ANDROID_CHANNEL_ID = "begejstring";

function normalizePrivateKey(value: string): string {
  let key = value.trim();

  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
  }

  key = key.replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();

  if (!key.includes("BEGIN") && /^[A-Za-z0-9+/=\s]+$/.test(key)) {
    const compact = key.replace(/\s+/g, "");
    try {
      const decoded = Buffer.from(compact, "base64").toString("utf8").trim();
      if (decoded.includes("BEGIN")) {
        key = decoded.replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();
      } else {
        // Vercel often gets only the base64 body from the .p8 file.
        key = compact;
      }
    } catch {
      key = compact;
    }
  }

  if (!key.includes("BEGIN") && /^[A-Za-z0-9+/=]+$/.test(key)) {
    key = `-----BEGIN PRIVATE KEY-----\n${key}\n-----END PRIVATE KEY-----`;
  }

  const pem = key.match(/-----BEGIN ([^-]+)-----([\s\S]*?)-----END \1-----/);
  if (!pem) return key;

  const label = pem[1].trim();
  const body = pem[2].replace(/\s+/g, "");
  const lines = body.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`;
}

function loadPrivateKey(privateKey: string): KeyObject {
  try {
    return createPrivateKey(privateKey);
  } catch {
    const body = privateKey.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
    const der = Buffer.from(body, "base64");
    try {
      return createPrivateKey({ key: der, format: "der", type: "pkcs8" });
    } catch {
      return createPrivateKey({ key: der, format: "der", type: "sec1" });
    }
  }
}

function assertPrivateKey(privateKey: string, label: string): void {
  try {
    loadPrivateKey(privateKey);
  } catch {
    throw new Error(
      `${label} kunne ikke læses. Indsæt koden fra .p8-filen, gerne sammen med BEGIN- og END-linjerne.`
    );
  }
}

function readFirebaseServiceAccount(): ServiceAccount | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: normalizePrivateKey(parsed.private_key),
        };
      }
    } catch {
      return null;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  if (!projectId || !clientEmail || !privateKey) return null;

  return {
    projectId,
    clientEmail,
    privateKey: normalizePrivateKey(privateKey),
  };
}

type ApnsCredentials = {
  keyId: string;
  privateKey: string;
};

function readApnsCredentials(
  keyIdValue: string | undefined,
  privateKeyValue: string | undefined
): ApnsCredentials | null {
  const keyId = keyIdValue?.trim();
  const privateKey = privateKeyValue?.trim();
  if (!keyId || !privateKey) return null;
  return {
    keyId,
    privateKey: normalizePrivateKey(privateKey),
  };
}

function readApnsConfig(): {
  teamId: string;
  production: boolean;
  productionCredentials: ApnsCredentials | null;
  sandboxCredentials: ApnsCredentials | null;
} | null {
  const teamId = process.env.APNS_TEAM_ID?.trim();
  if (!teamId) return null;

  const sharedKey = process.env.APNS_PRIVATE_KEY?.trim() || process.env.APNS_PRIVATE_KEY_BASE64?.trim();
  const productionCredentials = readApnsCredentials(process.env.APNS_KEY_ID, sharedKey);
  const sandboxCredentials =
    readApnsCredentials(
      process.env.APNS_SANDBOX_KEY_ID,
      process.env.APNS_SANDBOX_PRIVATE_KEY?.trim() ||
        process.env.APNS_SANDBOX_PRIVATE_KEY_BASE64?.trim()
    ) ?? productionCredentials;

  if (!productionCredentials && !sandboxCredentials) return null;

  const productionEnv = process.env.APNS_PRODUCTION?.trim().toLowerCase();
  const production =
    productionEnv === "true" ||
    (productionEnv !== "false" && process.env.NODE_ENV === "production");

  return {
    teamId,
    production,
    productionCredentials: productionCredentials ?? sandboxCredentials,
    sandboxCredentials,
  };
}

function credentialsForApnsHost(
  config: NonNullable<ReturnType<typeof readApnsConfig>>,
  production: boolean
): ApnsCredentials | null {
  return production
    ? config.productionCredentials ?? config.sandboxCredentials
    : config.sandboxCredentials ?? config.productionCredentials;
}

export function isAndroidPushConfigured(): boolean {
  return Boolean(readFirebaseServiceAccount());
}

export function isIosPushConfigured(): boolean {
  return Boolean(readApnsConfig());
}

export function isPushConfigured(): boolean {
  return isAndroidPushConfigured() || isIosPushConfigured();
}

function getFirebaseMessaging() {
  const account = readFirebaseServiceAccount();
  if (!account) {
    throw new Error("Firebase er ikke konfigureret til Android-push");
  }

  assertPrivateKey(account.privateKey, "Firebase-nøglen");

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        projectId: account.projectId,
        clientEmail: account.clientEmail,
        privateKey: account.privateKey,
      }),
    });
  }

  return getMessaging();
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function createApnsJwt(config: { keyId: string; teamId: string; privateKey: string }): string {
  const header = base64Url(JSON.stringify({ alg: "ES256", kid: config.keyId }));
  const payload = base64Url(
    JSON.stringify({
      iss: config.teamId,
      iat: Math.floor(Date.now() / 1000),
    })
  );
  const unsigned = `${header}.${payload}`;
  assertPrivateKey(config.privateKey, "APNs-nøglen");
  const key = loadPrivateKey(config.privateKey);
  const signature = createSign("SHA256").update(unsigned).sign({
    key,
    dsaEncoding: "ieee-p1363",
  });
  return `${unsigned}.${base64Url(signature)}`;
}

type DeviceSendResult = {
  ok: boolean;
  invalidToken: boolean;
  skipped: boolean;
  reason?: string;
};

function normalizeDeviceToken(token: string, platform: "IOS" | "ANDROID"): string {
  const compact = token.trim().replace(/[<>\s]/g, "");
  return platform === "IOS" ? compact.toLowerCase() : compact;
}

function parseApnsReason(status: number, body: string, fallback: string): string {
  try {
    const parsed = JSON.parse(body) as { reason?: string };
    if (parsed.reason) return parsed.reason;
  } catch {
    // Keep the fallback when Apple did not return JSON.
  }
  if (body.trim()) return body.trim();
  return fallback || (status ? `http-${status}` : "connection-error");
}

function danishPushReason(reason: string): string {
  switch (reason) {
    case "InvalidProviderToken":
    case "MissingProviderToken":
    case "ExpiredProviderToken":
      return "Apple afviste APNs-nøglen. Tjek Key ID, Team ID og .p8-nøglen på Vercel.";
    case "BadEnvironmentKeyIdInToken":
    case "BadEnvironmentKeyInToken":
      return "APNs-nøglen passer ikke til Apples miljø. Nøglen skal kunne bruges til både sandbox og production.";
    case "BadDeviceToken":
      return "Enhedens push-token blev afvist af Apple.";
    case "DeviceTokenNotForTopic":
    case "BadTopic":
    case "TopicDisallowed":
      return "Push-tokenet hører ikke til app-id'et dk.begejstring.book.";
    case "Unregistered":
    case "ExpiredToken":
      return "Enheden er ikke længere registreret til push. Åbn appen igen, mens du er logget ind.";
    default:
      return reason;
  }
}

function sendApnsNotificationToHost(
  token: string,
  payload: PushPayload,
  config: NonNullable<ReturnType<typeof readApnsConfig>>,
  production: boolean
): Promise<DeviceSendResult & { host: string; status: number }> {
  const host = production ? "api.push.apple.com" : "api.sandbox.push.apple.com";
  const credentials = credentialsForApnsHost(config, production);
  if (!credentials) {
    return Promise.resolve({
      ok: false,
      invalidToken: false,
      skipped: false,
      reason: "missing-apns-key",
      host,
      status: 0,
    });
  }
  const jwt = createApnsJwt({
    keyId: credentials.keyId,
    teamId: config.teamId,
    privateKey: credentials.privateKey,
  });
  const body = JSON.stringify({
    aps: {
      alert: {
        title: payload.title,
        body: payload.body,
      },
      sound: "default",
    },
    ...(payload.data ?? {}),
  });

  return new Promise((resolve) => {
    const client = http2.connect(`https://${host}`);
    let settled = false;
    const finish = (result: DeviceSendResult & { host: string; status: number }) => {
      if (settled) return;
      settled = true;
      client.close();
      resolve(result);
    };

    const timeout = setTimeout(() => {
      finish({
        ok: false,
        invalidToken: false,
        skipped: false,
        reason: "timeout",
        host,
        status: 0,
      });
    }, 10000);

    client.on("error", (error) => {
      clearTimeout(timeout);
      finish({
        ok: false,
        invalidToken: false,
        skipped: false,
        reason: error.message || "connection-error",
        host,
        status: 0,
      });
    });

    const request = client.request({
      ":method": "POST",
      ":path": `/3/device/${token}`,
      authorization: `bearer ${jwt}`,
      "apns-topic": APNS_BUNDLE_ID,
      "apns-push-type": "alert",
      "apns-priority": "10",
      "content-type": "application/json",
    });

    let status = 0;
    let responseBody = "";

    request.setEncoding("utf8");
    request.on("response", (headers) => {
      status = Number(headers[":status"] ?? 0);
    });
    request.on("data", (chunk) => {
      responseBody += chunk;
    });
    request.on("error", (error) => {
      clearTimeout(timeout);
      finish({
        ok: false,
        invalidToken: false,
        skipped: false,
        reason: error.message || "connection-error",
        host,
        status,
      });
    });
    request.on("end", () => {
      clearTimeout(timeout);
      if (status === 200) {
        finish({ ok: true, invalidToken: false, skipped: false, host, status });
        return;
      }

      const reason = parseApnsReason(status, responseBody, `http-${status}`);
      const invalidToken = status === 410 || reason === "Unregistered" || reason === "ExpiredToken";
      finish({ ok: false, invalidToken, skipped: false, reason, host, status });
    });

    request.end(body);
  });
}

async function sendApnsNotification(
  token: string,
  payload: PushPayload,
  config: NonNullable<ReturnType<typeof readApnsConfig>>
): Promise<DeviceSendResult> {
  const first = await sendApnsNotificationToHost(token, payload, config, config.production);
  if (first.ok) {
    return { ok: true, invalidToken: false, skipped: false };
  }

  const fallback = await sendApnsNotificationToHost(token, payload, config, !config.production);
  if (fallback.ok) {
    return { ok: true, invalidToken: false, skipped: false };
  }

  const reason =
    first.reason === "BadDeviceToken" ||
    first.reason === "BadEnvironmentKeyIdInToken" ||
    first.reason === "BadEnvironmentKeyInToken"
      ? fallback.reason || first.reason || "ukendt fejl"
      : first.reason || fallback.reason || "ukendt fejl";
  console.error("APNs push failed", {
    firstHost: first.host,
    firstStatus: first.status,
    firstReason: first.reason,
    fallbackHost: fallback.host,
    fallbackStatus: fallback.status,
    fallbackReason: fallback.reason,
    tokenLength: token.length,
  });

  return {
    ok: false,
    invalidToken: first.invalidToken || fallback.invalidToken,
    skipped: false,
    reason: danishPushReason(reason),
  };
}

async function sendAndroidNotification(
  token: string,
  payload: PushPayload
): Promise<DeviceSendResult> {
  try {
    await getFirebaseMessaging().send({
      token,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: payload.data,
      android: {
        priority: "high",
        notification: {
          channelId: ANDROID_CHANNEL_ID,
          sound: "default",
        },
      },
    });
    return { ok: true, invalidToken: false, skipped: false };
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code?: string }).code)
        : "";
    const message = error instanceof Error ? error.message : "Android-push fejlede";
    console.error("Android push failed", { code, message });
    const invalidToken =
      code.includes("registration-token-not-registered") ||
      code.includes("invalid-registration-token") ||
      code.includes("invalid-argument");
    return {
      ok: false,
      invalidToken,
      skipped: false,
      reason: code || message,
    };
  }
}

async function sendToDevice(
  device: PushDeviceRecord,
  payload: PushPayload
): Promise<DeviceSendResult> {
  const token = normalizeDeviceToken(device.token, device.platform);

  if (device.platform === "ANDROID") {
    if (!isAndroidPushConfigured()) {
      return { ok: false, invalidToken: false, skipped: true };
    }
    return sendAndroidNotification(token, payload);
  }

  const apns = readApnsConfig();
  if (!apns) {
    return { ok: false, invalidToken: false, skipped: true };
  }
  return sendApnsNotification(token, payload, apns);
}

export async function sendPushToUsers(
  userIds: string[],
  payload: PushPayload
): Promise<{
  sent: number;
  failed: string[];
  skipped: string[];
  errors: string[];
  total: number;
}> {
  if (!isPushConfigured()) {
    throw new Error(
      "Push er ikke konfigureret endnu. Tilføj Firebase- og/eller APNs-nøgler på serveren."
    );
  }

  const users = await db.user.findMany({
    where: { id: { in: userIds } },
    select: {
      id: true,
      email: true,
      pushDevices: {
        select: { id: true, token: true, platform: true },
      },
    },
  });

  let sent = 0;
  const failed: string[] = [];
  const skipped: string[] = [];
  const errors: string[] = [];
  const invalidDeviceIds: string[] = [];

  for (const user of users) {
    if (user.pushDevices.length === 0) {
      skipped.push(user.email);
      continue;
    }

    let delivered = false;
    let attempted = false;
    let lastReason = "";

    for (const device of user.pushDevices) {
      const result = await sendToDevice(device, payload);
      if (result.skipped) continue;
      attempted = true;
      if (result.ok) delivered = true;
      if (result.reason) lastReason = result.reason;
      if (result.invalidToken) invalidDeviceIds.push(device.id);
    }

    if (delivered) {
      sent += 1;
    } else if (!attempted) {
      skipped.push(user.email);
    } else {
      failed.push(user.email);
      if (lastReason) errors.push(lastReason);
    }
  }

  if (invalidDeviceIds.length > 0) {
    await db.pushDevice.deleteMany({
      where: { id: { in: invalidDeviceIds } },
    });
  }

  return {
    sent,
    failed,
    skipped,
    errors,
    total: users.length,
  };
}
