"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import { da } from "date-fns/locale";
import { formatDKK } from "@/lib/config";
import { NotifyUsersModal } from "@/components/admin/admin-users-manager";

type UserDetail = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isAdmin: boolean;
  createdAt: string;
  isActive: boolean;
  activePlan: string | null;
  stats: {
    confirmedBookings: number;
    confirmedHours: number;
    confirmedBookingsLastYear: number;
    confirmedHoursLastYear: number;
    cancelledBookings: number;
    totalPaidOre: number;
    lastBookingAt: string | null;
    upcomingBookings: number;
  };
  bookings: Array<{
    id: string;
    startTime: string;
    endTime: string;
    hours: number;
    persons: number;
    status: string;
    totalPriceOre: number;
  }>;
};

export function AdminUserDetail({ user }: { user: UserDetail }) {
  const router = useRouter();
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Slet ${user.name} (${user.email})? Bookinger og abonnement slettes også.`)) {
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(user.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke slette bruger");
        return;
      }
      router.push("/admin/brugere");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const toggleAdmin = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, isAdmin: !user.isAdmin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke opdatere bruger");
        return;
      }
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/brugere" className="text-sm text-brand hover:underline">
          Tilbage til brugere
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-stone-900">{user.name}</h1>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              user.isActive ? "bg-green-50 text-green-800" : "bg-stone-100 text-stone-600"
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
        <p className="mt-1 text-stone-500">{user.email}</p>
        {user.phone && <p className="text-sm text-stone-500">{user.phone}</p>}
      </div>

      {message && (
        <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setNotifyOpen(true)}
          className="rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
        >
          Skriv til bruger
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={toggleAdmin}
          className="rounded-xl border border-stone-200 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        >
          {user.isAdmin ? "Fjern admin" : "Gør til admin"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleDelete}
          className="rounded-xl border border-red-200 px-4 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Slet bruger
        </button>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Bookinger i alt" value={String(user.stats.confirmedBookings)} />
        <StatCard label="Timer i alt" value={String(user.stats.confirmedHours)} />
        <StatCard label="Bookinger seneste år" value={String(user.stats.confirmedBookingsLastYear)} />
        <StatCard label="Timer seneste år" value={String(user.stats.confirmedHoursLastYear)} />
        <StatCard label="Kommende bookinger" value={String(user.stats.upcomingBookings)} />
        <StatCard label="Aflyste bookinger" value={String(user.stats.cancelledBookings)} />
        <StatCard label="Betalt for bookinger" value={formatDKK(user.stats.totalPaidOre)} />
        <StatCard
          label="Seneste booking"
          value={
            user.stats.lastBookingAt
              ? format(parseISO(user.stats.lastBookingAt), "d. MMM yyyy", { locale: da })
              : "Ingen"
          }
        />
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-stone-900">Bookinger</h2>
        {user.bookings.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">Ingen bookinger.</p>
        ) : (
          <ul className="mt-4 divide-y divide-stone-100">
            {user.bookings.map((booking) => (
              <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-medium text-stone-900">
                    {format(parseISO(booking.startTime), "d. MMM yyyy HH:mm", { locale: da })}
                    {" – "}
                    {format(parseISO(booking.endTime), "HH:mm", { locale: da })}
                  </p>
                  <p className="text-stone-500">
                    {booking.hours} {booking.hours === 1 ? "time" : "timer"} ·{" "}
                    {booking.persons} {booking.persons === 1 ? "person" : "personer"} ·{" "}
                    {bookingStatusLabel(booking.status)}
                  </p>
                </div>
                <p className="text-stone-700">{formatDKK(booking.totalPriceOre)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <NotifyUsersModal
        open={notifyOpen}
        user={user}
        onClose={() => setNotifyOpen(false)}
        onSent={(text) => {
          setNotifyOpen(false);
          setMessage(text);
        }}
      />
    </div>
  );
}

function bookingStatusLabel(status: string): string {
  if (status === "CONFIRMED") return "Bekræftet";
  if (status === "PENDING") return "Afventer";
  if (status === "CANCELLED") return "Aflyst";
  return status;
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-stone-900">{value}</p>
    </div>
  );
}
