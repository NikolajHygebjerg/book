import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin-access";

export * from "@/lib/admin-access";

export async function requireAdminSession() {
  const session = await auth();
  if (!isAdminSession(session)) return null;
  return session;
}
