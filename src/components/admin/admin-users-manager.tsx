"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Plus, Search, Send } from "lucide-react";
import { Modal } from "@/components/ui/modal";

type UserFilter = "all" | "active" | "passive";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isAdmin: boolean;
  createdAt: string;
  isActive: boolean;
  confirmedBookings: number;
  confirmedHours: number;
  lastBookingAt: string | null;
};

export function AdminUsersManager() {
  const [filter, setFilter] = useState<UserFilter>("all");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [notifyUser, setNotifyUser] = useState<AdminUser | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ status: filter });
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke hente brugere");
        return;
      }
      setUsers(data.users ?? []);
    } catch {
      setError("Kunne ikke hente brugere");
    } finally {
      setLoading(false);
    }
  }, [filter, query]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadUsers();
    }, 200);
    return () => clearTimeout(timeout);
  }, [loadUsers]);

  const exportUsers = (status: UserFilter) => {
    window.location.href = `/api/admin/users/export?status=${status}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Brugere</h1>
          <p className="mt-1 text-sm text-stone-500">
            Aktive brugere har en bekræftet booking inden for det seneste år. Passive har ikke.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Opret bruger
          </button>
          <button
            type="button"
            onClick={() => {
              setNotifyUser(null);
              setNotifyOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            <Send className="h-4 w-4" />
            Skriv til alle
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "Alle"],
              ["active", "Aktive"],
              ["passive", "Passive"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                filter === value
                  ? "bg-brand text-white"
                  : "border border-stone-200 text-stone-700 hover:bg-stone-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportUsers("all")}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            <Download className="h-4 w-4" />
            Eksporter alle
          </button>
          <button
            type="button"
            onClick={() => exportUsers("active")}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            <Download className="h-4 w-4" />
            Eksporter aktive
          </button>
          <button
            type="button"
            onClick={() => exportUsers("passive")}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
          >
            <Download className="h-4 w-4" />
            Eksporter passive
          </button>
        </div>
      </div>

      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Søg navn eller e-mail"
          className="w-full rounded-xl border border-stone-200 py-3 pl-10 pr-4 text-stone-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
        />
      </label>

      {message && (
        <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {loading ? (
          <p className="px-4 py-6 text-sm text-stone-500">Henter brugere…</p>
        ) : users.length === 0 ? (
          <p className="px-4 py-6 text-sm text-stone-500">Ingen brugere i denne visning.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {users.map((user) => (
              <li key={user.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <Link href={`/admin/brugere/${user.id}`} className="min-w-0 flex-1 hover:opacity-80">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-stone-900">{user.name}</p>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        user.isActive
                          ? "bg-green-50 text-green-800"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {user.isActive ? "Aktiv" : "Passiv"}
                    </span>
                    {user.isAdmin && (
                      <span className="rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-medium text-brand">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-stone-500">{user.email}</p>
                  <p className="mt-1 text-xs text-stone-400">
                    {user.confirmedBookings} bookinger · {user.confirmedHours} timer
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setNotifyUser(user);
                    setNotifyOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm text-stone-700 hover:bg-stone-50"
                >
                  <Send className="h-4 w-4" />
                  Skriv
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={async () => {
          setCreateOpen(false);
          setMessage("Bruger oprettet.");
          await loadUsers();
        }}
      />
      <NotifyUsersModal
        open={notifyOpen}
        user={notifyUser}
        onClose={() => setNotifyOpen(false)}
        onSent={(text) => {
          setNotifyOpen(false);
          setMessage(text);
        }}
      />
    </div>
  );
}

function CreateUserModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, isAdmin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke oprette bruger");
        return;
      }
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setIsAdmin(false);
      await onCreated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Opret bruger">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm">
          <span className="text-stone-600">Navn</span>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-stone-600">E-mail</span>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-stone-600">Telefon (valgfrit)</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-stone-600">Adgangskode</span>
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={isAdmin}
            onChange={(e) => setIsAdmin(e.target.checked)}
          />
          Gør til administrator
        </label>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-brand py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50"
        >
          {saving ? "Opretter..." : "Opret bruger"}
        </button>
      </form>
    </Modal>
  );
}

export function NotifyUsersModal({
  open,
  user,
  onClose,
  onSent,
}: {
  open: boolean;
  user: { id: string; name: string; email: string } | null;
  onClose: () => void;
  onSent: (message: string) => void;
}) {
  const [channel, setChannel] = useState<"email" | "push">("email");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const confirmText =
      channel === "push"
        ? user
          ? `Send pushbesked til ${user.name}?`
          : "Send pushbesked til alle brugere med appen?"
        : user
          ? `Send mail til ${user.name}?`
          : "Send mail til alle brugere?";
    if (!confirm(confirmText)) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          allUsers: !user,
          channel,
          subject,
          message: body,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke sende besked");
        return;
      }
      setSubject("");
      setBody("");
      const failed = Array.isArray(data.failed) ? data.failed.length : 0;
      const skipped = Array.isArray(data.skipped) ? data.skipped.length : 0;
      const pushErrors = Array.isArray(data.errors)
        ? data.errors.filter((value: unknown): value is string => typeof value === "string" && value.length > 0)
        : [];
      const channelLabel = channel === "push" ? "Pushbesked" : "Mail";
      const parts = [
        failed > 0
          ? `${channelLabel} sendt til ${data.sent} af ${data.total}. ${failed} fejlede.`
          : `${channelLabel} sendt til ${data.sent} ${data.sent === 1 ? "bruger" : "brugere"}.`,
      ];
      if (pushErrors.length > 0) {
        parts.push(pushErrors[0]);
      }
      if (skipped > 0) {
        parts.push(
          `${skipped} ${skipped === 1 ? "bruger har" : "brugere har"} ikke appen med push slået til.`
        );
      }
      onSent(parts.join(" "));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? `Skriv til ${user.name}` : "Skriv til alle brugere"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {user && <p className="text-sm text-stone-500">{user.email}</p>}
        <fieldset className="space-y-2">
          <legend className="text-sm text-stone-600">Send som</legend>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm">
              <input
                type="radio"
                name="notify-channel"
                checked={channel === "email"}
                onChange={() => setChannel("email")}
              />
              Mail
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm">
              <input
                type="radio"
                name="notify-channel"
                checked={channel === "push"}
                onChange={() => setChannel("push")}
              />
              Pushbesked
            </label>
          </div>
          {channel === "push" && (
            <p className="text-xs text-stone-500">
              Push virker kun for brugere, der har installeret appen og tilladt notifikationer.
            </p>
          )}
        </fieldset>
        <label className="block text-sm">
          <span className="text-stone-600">{channel === "push" ? "Titel" : "Emne"}</span>
          <input
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-stone-600">Besked</span>
          <textarea
            required
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2"
          />
        </label>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-brand py-2.5 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50"
        >
          {saving ? "Sender..." : channel === "push" ? "Send pushbesked" : "Send mail"}
        </button>
      </form>
    </Modal>
  );
}
