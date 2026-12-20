"use client";

import { useState } from "react";
import Link from "next/link";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error ?? "Noget gik galt");
      setLoading(false);
      return;
    }

    setMessage(data.message);
    setLoading(false);
  };

  return (
    <div className="w-full max-w-sm">
      <h1 className="mb-2 text-center text-xl font-semibold text-stone-900">
        Glemt adgangskode
      </h1>
      <p className="mb-6 text-center text-sm text-stone-600">
        Indtast din email, så sender vi et link til at nulstille adgangskoden.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        {message && (
          <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-brand py-3 font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
        >
          {loading ? "Sender..." : "Send nulstillingslink"}
        </button>
      </form>

      <Link
        href="/login"
        className="mt-6 block w-full text-center text-sm text-brand hover:underline"
      >
        Tilbage til login
      </Link>
    </div>
  );
}
