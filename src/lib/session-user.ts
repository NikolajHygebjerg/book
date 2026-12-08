import type { Session } from "next-auth";
import { redirect } from "next/navigation";
import { signOut } from "@/lib/auth";
import { db } from "@/lib/db";

/** Resolve a DB user id from session (JWT id or email fallback). */
export async function resolveSessionUserId(
  session: Session
): Promise<string | null> {
  const id = session.user?.id?.trim();
  if (id) {
    const byId = await db.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (byId) return byId.id;
  }

  const email = session.user?.email?.trim();
  if (!email) return null;

  const byEmail = await db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  return byEmail?.id ?? null;
}

/** Clear invalid sessions and send the user to the login screen. */
export async function requireSessionUserId(session: Session): Promise<string> {
  const id = await resolveSessionUserId(session);
  if (!id) {
    await signOut({ redirectTo: "/" });
    redirect("/");
  }
  return id;
}