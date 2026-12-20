"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";

type Mode = "login" | "register";

export function AuthScreen({
  initialMode = "login",
  hideHeading = false,
}: {
  initialMode?: Mode;
  hideHeading?: boolean;
}) {
  const mode = initialMode;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    if (mode === "register") {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: normalizedEmail,
            phone: phone.trim() || undefined,
            password,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error ?? "Noget gik galt");
          setLoading(false);
          return;
        }
      } catch {
        setError("Kunne ikke oprette bruger. Tjek din forbindelse og prøv igen.");
        setLoading(false);
        return;
      }
    }

    const result = await signIn("credentials", {
      email: normalizedEmail,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError(mode === "login" ? "Forkert email eller adgangskode" : "Kunne ikke logge ind efter oprettelse");
      setLoading(false);
      return;
    }

    window.location.assign("/velkommen");
  };

  return (
    <div className="w-full max-w-sm">
      {!hideHeading && (
        <h1 className="mb-6 text-center text-xl font-semibold text-stone-900">
          {mode === "login" ? "Log ind" : "Opret bruger"}
        </h1>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" && (
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Navn</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="name"
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
          />
        </div>

        {mode === "register" && (
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Telefon <span className="text-stone-400">(valgfrit)</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-1">Adgangskode</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={mode === "register" ? 6 : undefined}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
          />
          {mode === "login" && (
            <a
              href="/glemt-adgangskode"
              className="mt-2 inline-block text-sm text-brand hover:underline"
            >
              Glemt adgangskode?
            </a>
          )}
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-brand py-3 font-medium text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
        >
          {loading
            ? mode === "login"
              ? "Logger ind..."
              : "Opretter..."
            : mode === "login"
              ? "Log ind"
              : "Opret bruger"}
        </button>
      </form>

      {mode === "login" ? (
        <Link
          href="/register"
          className="mt-6 block w-full text-center text-sm text-brand hover:underline"
        >
          Opret bruger
        </Link>
      ) : (
        <Link
          href="/login"
          className="mt-6 block w-full text-center text-sm text-brand hover:underline"
        >
          Log ind
        </Link>
      )}
      <Link
        href="/"
        className="mt-3 block w-full text-center text-sm text-stone-500 hover:text-stone-800"
      >
        Tilbage
      </Link>
    </div>
  );
}
