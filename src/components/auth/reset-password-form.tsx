"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Adgangskoderne matcher ikke");
      return;
    }

    setLoading(true);

    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Noget gik galt");
      setLoading(false);
      return;
    }

    router.push("/login?reset=1");
    router.refresh();
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="mb-2 text-center text-xl font-semibold text-stone-900">
        Ny adgangskode
      </h1>
      <p className="mb-6 text-center text-sm text-stone-600">
        Vælg en ny adgangskode til din konto.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">
            Ny adgangskode
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">
            Gentag adgangskode
          </label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-brand py-3 font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
        >
          {loading ? "Gemmer..." : "Gem ny adgangskode"}
        </button>
      </form>

      <Link
        href="/glemt-adgangskode"
        className="mt-6 block w-full text-center text-sm text-brand hover:underline"
      >
        Anmod om nyt link
      </Link>
    </div>
  );
}
