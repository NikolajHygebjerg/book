import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { resolveSessionUserId } from "@/lib/session-user";

export default async function LoginPage() {
  const session = await auth();
  if (session) {
    const userId = await resolveSessionUserId(session);
    if (!userId) {
      await signOut({ redirectTo: "/" });
    }
    redirect("/book");
  }
  redirect("/");
}
