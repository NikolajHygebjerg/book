import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { Logo } from "@/components/layout/logo";
import { HomeWelcomeIntro } from "@/components/auth/home-welcome-intro";

export default async function HomePage() {
  const session = await auth();
  if (session) redirect("/velkommen");

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Logo size="lg" href={null} priority className="mb-6" />
      <HomeWelcomeIntro />
      <div className="flex w-full max-w-sm flex-col gap-3">
        <Link
          href="/register"
          className="w-full rounded-xl bg-brand py-3 text-center font-medium text-white hover:bg-brand-dark transition-colors"
        >
          Opret bruger
        </Link>
        <Link
          href="/login"
          className="w-full rounded-xl border border-stone-200 bg-white py-3 text-center font-medium text-stone-800 hover:bg-stone-50 transition-colors"
        >
          Log ind
        </Link>
      </div>
    </div>
  );
}
