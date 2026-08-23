import type { Session } from "next-auth";
import { db } from "@/lib/db";

export const ADMIN_EMAIL = "nikolaj@idevaerket.dk";

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export async function isAdminUser(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true, email: true },
  });
  if (!user) return false;
  return user.isAdmin || isAdminEmail(user.email);
}

export function isAdminSession(session: Session | null | undefined): boolean {
  if (!session?.user) return false;
  if (session.user.isAdmin) return true;
  return isAdminEmail(session.user.email);
}
