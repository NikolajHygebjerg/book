import Link from "next/link";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { Logo } from "./logo";
import { HeaderAccountMenu } from "./header-account-menu";

export async function Header() {
  const session = await auth();
  const isAdmin = isAdminSession(session);

  return (
    <header className="border-b border-stone-100 bg-white sticky top-0 z-50">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Logo size="sm" priority href={session ? "/book" : "/"} />

        <nav className="flex items-center gap-4 text-sm">
          <Link
            href="/book"
            className="text-stone-600 hover:text-stone-900 transition-colors font-medium"
          >
            Book
          </Link>
          <Link
            href="/abonnement"
            className="text-stone-600 hover:text-stone-900 transition-colors font-medium"
          >
            Abonnement
          </Link>
          {isAdmin && (
            <>
              <Link
                href="/admin"
                className="text-stone-500 hover:text-stone-900 transition-colors"
              >
                Admin
              </Link>
              <Link
                href="/admin/brugere"
                className="text-stone-500 hover:text-stone-900 transition-colors"
              >
                Brugere
              </Link>
            </>
          )}
          {session?.user && <HeaderAccountMenu />}
        </nav>
      </div>
    </header>
  );
}
