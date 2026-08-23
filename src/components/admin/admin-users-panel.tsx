"use client";

import { useState } from "react";
import { Search, Shield, ShieldOff } from "lucide-react";

type AdminUser = {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  createdAt: string;
};

export function AdminUsersPanel() {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    setUsers([]);

    try {
      const res = await fetch(`/api/admin/users?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke søge");
        return;
      }
      setUsers(data.users ?? []);
      if ((data.users ?? []).length === 0) {
        setMessage("Ingen brugere fundet.");
      }
    } catch {
      setError("Kunne ikke søge");
    } finally {
      setLoading(false);
    }
  };

  const setAdminStatus = async (user: AdminUser, isAdmin: boolean) => {
    setSavingId(user.id);
    setMessage("");
    setError("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, isAdmin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke opdatere bruger");
        return;
      }

      setUsers((current) =>
        current.map((entry) => (entry.id === user.id ? { ...entry, isAdmin: data.isAdmin } : entry))
      );
      setMessage(
        isAdmin
          ? `${user.email} er nu administrator. Brugeren får adgang ved næste sidevisning.`
          : `${user.email} er ikke længere administrator.`
      );
    } catch {
      setError("Kunne ikke opdatere bruger");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-start gap-3">
        <div className="rounded-xl bg-brand-light p-2 text-brand">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Administratorer</h2>
          <p className="mt-1 text-sm text-stone-500">
            Søg på e-mail og giv andre brugere adgang til admin-panelet.
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <label className="flex-1">
          <span className="sr-only">Søg e-mail</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Søg e-mail, fx laila@..."
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
          />
        </label>
        <button
          type="submit"
          disabled={loading || query.trim().length < 2}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50"
        >
          <Search className="h-4 w-4" />
          {loading ? "Søger..." : "Søg"}
        </button>
      </form>

      {users.length > 0 && (
        <ul className="mt-6 divide-y divide-stone-100 rounded-xl border border-stone-100">
          {users.map((user) => (
            <li
              key={user.id}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium text-stone-900">{user.name}</p>
                <p className="text-sm text-stone-500">{user.email}</p>
                {user.isAdmin && (
                  <span className="mt-2 inline-flex rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-medium text-brand">
                    Administrator
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={savingId === user.id}
                onClick={() => setAdminStatus(user, !user.isAdmin)}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                  user.isAdmin
                    ? "border border-stone-200 text-stone-700 hover:border-stone-300 hover:bg-stone-50"
                    : "bg-brand text-white hover:bg-brand-dark"
                }`}
              >
                {user.isAdmin ? (
                  <>
                    <ShieldOff className="h-4 w-4" />
                    Fjern admin
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4" />
                    Gør til admin
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>
      )}
      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}
    </section>
  );
}
