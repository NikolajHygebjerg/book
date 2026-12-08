import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Logo } from "@/components/layout/logo";
import { AuthScreen } from "@/components/auth/auth-screen";
import { HomeWelcomeIntro } from "@/components/auth/home-welcome-intro";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const session = await auth();
  if (session) redirect("/velkommen");

  const { reset } = await searchParams;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Logo size="lg" href={null} priority className="mb-6" />
      <HomeWelcomeIntro />
      {reset === "1" && (
        <p className="mb-6 max-w-sm rounded-xl bg-green-50 px-4 py-3 text-center text-sm text-green-800">
          Adgangskode opdateret. Log ind med din nye adgangskode.
        </p>
      )}
      <AuthScreen />
    </div>
  );
}
