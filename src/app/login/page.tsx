import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import { resolveSessionUserId } from "@/lib/session-user";
import { Logo } from "@/components/layout/logo";
import { AuthScreen } from "@/components/auth/auth-screen";
import { LoginPageIntro } from "@/components/auth/login-page-intro";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const session = await auth();
  if (session) {
    const userId = await resolveSessionUserId(session);
    if (!userId) {
      await signOut({ redirectTo: "/" });
    }
    redirect("/book");
  }

  const { reset } = await searchParams;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Logo size="lg" href="/" priority className="mb-6" />
      <LoginPageIntro />
      {reset === "1" && (
        <p className="mb-6 max-w-sm rounded-xl bg-green-50 px-4 py-3 text-center text-sm text-green-800">
          Adgangskode opdateret. Log ind med din nye adgangskode.
        </p>
      )}
      <AuthScreen initialMode="login" hideHeading />
    </div>
  );
}
