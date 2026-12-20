"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";

export function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [hasTakenCourse, setHasTakenCourse] = useState(false);
  const [acceptsMembership, setAcceptsMembership] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!hasTakenCourse || !acceptsMembership) {
      setError("Begge afkrydsninger skal være markeret.");
      setLoading(false);
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: normalizedEmail,
          password,
          hasTakenCourse,
          acceptsMembership,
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

    const result = await signIn("credentials", {
      email: normalizedEmail,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Brugeren er oprettet, men login lykkedes ikke. Prøv at logge ind.");
      setLoading(false);
      return;
    }

    window.location.assign("/velkommen");
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="register-name">
          Navn
        </label>
        <input
          id="register-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoComplete="name"
          className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="register-email">
          E-mail
        </label>
        <input
          id="register-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
        />
      </div>

      <div>
        <label
          className="mb-1 block text-sm font-medium text-stone-700"
          htmlFor="register-password"
        >
          Ønsket kode
        </label>
        <input
          id="register-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          autoComplete="new-password"
          className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
        />
      </div>

      <label className="flex items-start gap-3 text-sm leading-relaxed text-stone-700">
        <input
          type="checkbox"
          checked={hasTakenCourse}
          onChange={(e) => setHasTakenCourse(e.target.checked)}
          required
          className="mt-1 h-4 w-4 shrink-0 rounded border-stone-300 text-brand focus:ring-brand"
        />
        <span>
          Jeg har taget værkstedskørekort eller har deltaget i et af værkstedets kurser.
        </span>
      </label>

      <label className="flex items-start gap-3 text-sm leading-relaxed text-stone-700">
        <input
          type="checkbox"
          checked={acceptsMembership}
          onChange={(e) => setAcceptsMembership(e.target.checked)}
          required
          className="mt-1 h-4 w-4 shrink-0 rounded border-stone-300 text-brand focus:ring-brand"
        />
        <span>
          Jeg ønsker at blive medlem af Kreativt håndværk og accepterer{" "}
          <Link href="/medlemsvilkaar" className="text-brand underline underline-offset-2">
            foreningens vedtægter og medlemsvilkår
          </Link>
          .
        </span>
      </label>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading || !hasTakenCourse || !acceptsMembership}
        className="w-full rounded-xl bg-brand px-4 py-3 font-medium text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
      >
        {loading ? "Opretter..." : "Bliv gratis medlem og kom i gang med at booke"}
      </button>

      <p className="text-center text-sm text-stone-500">
        Har du allerede en bruger?{" "}
        <Link href="/login" className="text-brand hover:underline">
          Log ind
        </Link>
      </p>
    </form>
  );
}
