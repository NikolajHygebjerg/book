"use client";

import Link from "next/link";
import { User } from "lucide-react";
import { signOut } from "next-auth/react";
import { unregisterNativePush } from "@/lib/native-push";

export function HeaderAccountMenu() {
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/min-side"
        aria-label="Min side"
        className="flex h-9 w-9 items-center justify-center rounded-full text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
      >
        <User className="h-5 w-5" strokeWidth={1.75} />
      </Link>
      <button
        type="button"
        onClick={() => {
          void unregisterNativePush().finally(() => {
            void signOut({ callbackUrl: "/" });
          });
        }}
        className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
      >
        Log ud
      </button>
    </div>
  );
}