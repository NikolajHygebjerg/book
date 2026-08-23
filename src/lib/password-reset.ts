import { createHash, randomBytes } from "crypto";
import { addHours } from "date-fns";
import { db } from "./db";

const TOKEN_BYTES = 32;
const TOKEN_TTL_HOURS = 1;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createPasswordResetToken(): string {
  return randomBytes(TOKEN_BYTES).toString("hex");
}

export async function issuePasswordResetToken(userId: string): Promise<string> {
  const token = createPasswordResetToken();
  const tokenHash = hashToken(token);
  const expiresAt = addHours(new Date(), TOKEN_TTL_HOURS);

  await db.passwordResetToken.deleteMany({ where: { userId } });

  await db.passwordResetToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  return token;
}

export async function validatePasswordResetToken(
  token: string
): Promise<{ userId: string } | null> {
  const tokenHash = hashToken(token);

  const record = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { userId: true, expiresAt: true },
  });

  if (!record || record.expiresAt < new Date()) {
    return null;
  }

  return { userId: record.userId };
}

export async function consumePasswordResetToken(token: string): Promise<void> {
  const tokenHash = hashToken(token);
  await db.passwordResetToken.deleteMany({ where: { tokenHash } });
}
