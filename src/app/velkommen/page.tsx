import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireSessionUserId } from "@/lib/session-user";
import { FirstLoginWelcome } from "@/components/auth/first-login-welcome";
import { Logo } from "@/components/layout/logo";

export default async function VelkommenPage() {
  const session = await auth();
  if (!session) redirect("/");

  const userId = await requireSessionUserId(session);
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { welcomeSeenAt: true },
  });

  if (!user) redirect("/");
  if (user.welcomeSeenAt) redirect("/book");

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Logo size="lg" href={null} priority className="mb-8" />
      <FirstLoginWelcome />
    </div>
  );
}