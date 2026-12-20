import { createPrivateKey, createSign, type KeyObject } from "node:crypto";
import http2 from "node:http2";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { db } from "@/lib/db";

export type PushPayload = {
  title: string;
  body: string;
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

function readApnsConfig(): {
  keyId: string;
  teamId: string;
  privateKey: string;
  production: boolean;
} | null {
  const keyId = process.env.APNS_KEY_ID?.trim();
  const teamId = process.env.APNS_TEAM_ID?.trim();
  const privateKey = process.env.APNS_PRIVATE_KEY?.trim() || process.env.APNS_PRIVATE_KEY_BASE64?.trim();
  if (!keyId || !teamId || !privateKey) return null;

  const productionEnv = process.env.APNS_PRODUCTION?.trim().toLowerCase();
  const production =
    productionEnv === "true" ||
    (productionEnv !== "false" && process.env.NODE_ENV === "production");

  return {
    keyId,
    teamId,
    privateKey: normalizePrivateKey(privateKey),
    production,
  };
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

function sendApnsNotificationToHost(
  token: string,
  payload: PushPayload,
  config: NonNullable<ReturnType<typeof readApnsConfig>>,
  production: boolean
): Promise<{ ok: boolean; invalidToken: boolean; badEnvironment: boolean }> {
  const host = production ? "api.push.apple.com" : "api.sandbox.push.apple.com";
  const jwt = createApnsJwt(config);
  const body = JSON.stringify({
    aps: {
      alert: {
        title: payload.title,
        body: payload.body,
      },
      sound: "default",
    },
  });

  return new Promise((resolve) => {
    const client = http2.connect(`https://${host}`);
    const finish = (result: { ok: boolean; invalidToken: boolean; badEnvironment: boolean }) => {
      client.close();
      resolve(result);
    };

    client.on("error", () => finish({ ok: false, invalidToken: false, badEnvironment: false }));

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
    request.on("error", () => finish({ ok: false, invalidToken: false, badEnvironment: false }));
    request.on("end", () => {
      if (status === 200) {
        finish({ ok: true, invalidToken: false, badEnvironment: false });
        return;
      }

      const badEnvironment = responseBody.includes("BadDeviceToken");
      const invalidToken =
        status === 410 ||
        responseBody.includes("Unregistered") ||
        responseBody.includes("DeviceTokenNotForTopic");
      finish({ ok: false, invalidToken, badEnvironment });
    });

    request.end(body);
  });
}

async function sendApnsNotification(
  token: string,
  payload: PushPayload,
  config: NonNullable<ReturnType<typeof readApnsConfig>>
): Promise<{ ok: boolean; invalidToken: boolean }> {
  const first = await sendApnsNotificationToHost(token, payload, config, config.production);
  if (first.ok || !first.badEnvironment) {
    return { ok: first.ok, invalidToken: first.invalidToken };
  }

  const fallback = await sendApnsNotificationToHost(token, payload, config, !config.production);
  return { ok: fallback.ok, invalidToken: fallback.invalidToken };
}

async function sendAndroidNotification(
  token: string,
  payload: PushPayload
): Promise<{ ok: boolean; invalidToken: boolean }> {
  try {
    await getFirebaseMessaging().send({
      token,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      android: {
        priority: "high",
        notification: {
          channelId: ANDROID_CHANNEL_ID,
          sound: "default",
        },
      },
    });
    return { ok: true, invalidToken: false };
  } catch (error) {
    const code =
      typeof error === "object" && error && "code" in error
        ? String((error as { code?: string }).code)
        : "";
    const invalidToken =
      code.includes("registration-token-not-registered") ||
      code.includes("invalid-registration-token") ||
      code.includes("invalid-argument");
    return { ok: false, invalidToken };
  }
}

async function sendToDevice(
  device: PushDeviceRecord,
  payload: PushPayload
): Promise<{ ok: boolean; invalidToken: boolean; skipped: boolean }> {
  if (device.platform === "ANDROID") {
    if (!isAndroidPushConfigured()) {
      return { ok: false, invalidToken: false, skipped: true };
    }
    const result = await sendAndroidNotification(device.token, payload);
    return { ...result, skipped: false };
  }

  const apns = readApnsConfig();
  if (!apns) {
    return { ok: false, invalidToken: false, skipped: true };
  }
  const result = await sendApnsNotification(device.token, payload, apns);
  return { ...result, skipped: false };
}

export async function sendPushToUsers(
  userIds: string[],
  payload: PushPayload
): Promise<{
  sent: number;
  failed: string[];
  skipped: string[];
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
  const invalidDeviceIds: string[] = [];

  for (const user of users) {
    if (user.pushDevices.length === 0) {
      skipped.push(user.email);
      continue;
    }

    let delivered = false;
    let attempted = false;

    for (const device of user.pushDevices) {
      const result = await sendToDevice(device, payload);
      if (result.skipped) continue;
      attempted = true;
      if (result.ok) delivered = true;
      if (result.invalidToken) invalidDeviceIds.push(device.id);
    }

    if (delivered) {
      sent += 1;
    } else if (!attempted) {
      skipped.push(user.email);
    } else {
      failed.push(user.email);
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
    total: users.length,
  };
}
