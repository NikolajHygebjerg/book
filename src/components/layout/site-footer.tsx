"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/chat")) return null;

  return (
    <footer className="border-t border-stone-100 bg-white py-10 text-center text-sm text-stone-500">
      <div className="mx-auto max-w-5xl px-4">
        <p>Ravnen 5, 8410 Rønde</p>
        <p className="mt-2">
          <Link href="/privatlivspolitik" className="hover:text-stone-700 transition-colors">
            Privatlivspolitik
          </Link>
          <span className="mx-2 text-stone-300">·</span>
          <Link href="/medlemsvilkaar" className="hover:text-stone-700 transition-colors">
            Medlemsvilkår
          </Link>
        </p>
        <p className="mt-2">
          Har du problemer skriv til Nikolaj på{" "}
          <a
            href="mailto:nikolaj@idevaerket.dk"
            className="hover:text-stone-700 transition-colors underline-offset-2 hover:underline"
          >
            nikolaj@idevaerket.dk
          </a>
        </p>
      </div>
    </footer>
  );
}
