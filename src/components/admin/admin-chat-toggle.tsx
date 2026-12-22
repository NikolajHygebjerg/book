"use client";

import { useState } from "react";

export function AdminChatToggle({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleToggle = async () => {
    const next = !enabled;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/admin/chat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatEnabled: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke gemme");
        return;
      }
      setEnabled(Boolean(data.chatEnabled));
      setMessage(data.chatEnabled ? "Chat er slået til for alle brugere." : "Chat er slået fra for alle brugere.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">Chat</h2>
      <p className="mt-1 text-sm text-stone-500">
        Slå chatten til eller fra for alle brugere. Trådene Brændinger, Generel snak og Skriv til værkstedet følger samme kontakt.
      </p>
      <button
        type="button"
        onClick={() => {
          void handleToggle();
        }}
        disabled={saving}
        className={`mt-4 rounded-xl px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
          enabled ? "bg-brand hover:bg-brand-dark" : "bg-stone-700 hover:bg-stone-800"
        }`}
      >
        {saving ? "Gemmer…" : enabled ? "Slå chat fra" : "Slå chat til"}
      </button>
      <p className="mt-3 text-sm text-stone-600">
        Status: {enabled ? "Chat er slået til" : "Chat er slået fra"}
      </p>
      {message && <p className="mt-2 text-sm text-stone-600">{message}</p>}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  );
}
