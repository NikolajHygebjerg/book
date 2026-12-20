import { subYears } from "date-fns";
import { db } from "./db";

export type UserActivityFilter = "all" | "active" | "passive";

export type AdminUserListItem = {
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

export type AdminUserBookingStats = {
  confirmedBookings: number;
  confirmedHours: number;
  confirmedBookingsLastYear: number;
  confirmedHoursLastYear: number;
  cancelledBookings: number;
  totalPaidOre: number;
  lastBookingAt: string | null;
  upcomingBookings: number;
};

export function getActivityCutoff(now = new Date()): Date {
  return subYears(now, 1);
}

export function parseActivityFilter(value: string | null): UserActivityFilter {
  if (value === "active" || value === "passive") return value;
  return "all";
}

function isActiveFromLastBooking(lastBookingAt: Date | null, cutoff: Date): boolean {
  return Boolean(lastBookingAt && lastBookingAt >= cutoff);
}

export async function listAdminUsers(options: {
  filter?: UserActivityFilter;
  query?: string;
}): Promise<AdminUserListItem[]> {
  const cutoff = getActivityCutoff();
  const query = options.query?.trim();

  const users = await db.user.findMany({
    where: query
      ? {
          OR: [
            { email: { contains: query, mode: "insensitive" } },
            { name: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      isAdmin: true,
      createdAt: true,
      bookings: {
        where: { status: "CONFIRMED" },
        select: { hours: true, startTime: true },
        orderBy: { startTime: "desc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const items = users.map((user) => {
    const lastBookingAt = user.bookings[0]?.startTime ?? null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      isAdmin: user.isAdmin,
      createdAt: user.createdAt.toISOString(),
      isActive: isActiveFromLastBooking(lastBookingAt, cutoff),
      confirmedBookings: user.bookings.length,
      confirmedHours: user.bookings.reduce((sum, booking) => sum + booking.hours, 0),
      lastBookingAt: lastBookingAt?.toISOString() ?? null,
    };
  });

  if (options.filter === "active") return items.filter((user) => user.isActive);
  if (options.filter === "passive") return items.filter((user) => !user.isActive);
  return items;
}

export async function getAdminUserDetail(userId: string) {
  const cutoff = getActivityCutoff();
  const now = new Date();

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      isAdmin: true,
      createdAt: true,
      membershipAcceptedAt: true,
      bookings: {
        select: {
          id: true,
          startTime: true,
          endTime: true,
          hours: true,
          persons: true,
          status: true,
          totalPriceOre: true,
        },
        orderBy: { startTime: "desc" },
      },
      subscriptions: {
        where: { status: "ACTIVE" },
        select: { plan: true, status: true },
        take: 1,
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) return null;

  const confirmed = user.bookings.filter((booking) => booking.status === "CONFIRMED");
  const confirmedLastYear = confirmed.filter((booking) => booking.startTime >= cutoff);
  const lastBookingAt = confirmed[0]?.startTime ?? null;

  const stats: AdminUserBookingStats = {
    confirmedBookings: confirmed.length,
    confirmedHours: confirmed.reduce((sum, booking) => sum + booking.hours, 0),
    confirmedBookingsLastYear: confirmedLastYear.length,
    confirmedHoursLastYear: confirmedLastYear.reduce((sum, booking) => sum + booking.hours, 0),
    cancelledBookings: user.bookings.filter((booking) => booking.status === "CANCELLED").length,
    totalPaidOre: confirmed.reduce((sum, booking) => sum + booking.totalPriceOre, 0),
    lastBookingAt: lastBookingAt?.toISOString() ?? null,
    upcomingBookings: confirmed.filter((booking) => booking.startTime >= now).length,
  };

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    isAdmin: user.isAdmin,
    createdAt: user.createdAt.toISOString(),
    membershipAcceptedAt: user.membershipAcceptedAt?.toISOString() ?? null,
    isActive: isActiveFromLastBooking(lastBookingAt, cutoff),
    activePlan: user.subscriptions[0]?.plan ?? null,
    stats,
    bookings: user.bookings.map((booking) => ({
      id: booking.id,
      startTime: booking.startTime.toISOString(),
      endTime: booking.endTime.toISOString(),
      hours: booking.hours,
      persons: booking.persons,
      status: booking.status,
      totalPriceOre: booking.totalPriceOre,
    })),
  };
}

export function usersToCsv(users: AdminUserListItem[]): string {
  const header = [
    "Navn",
    "Email",
    "Telefon",
    "Status",
    "Administrator",
    "Oprettet",
    "Bekræftede bookinger",
    "Bekræftede timer",
    "Seneste booking",
  ];

  const rows = users.map((user) => [
    user.name,
    user.email,
    user.phone ?? "",
    user.isActive ? "Aktiv" : "Passiv",
    user.isAdmin ? "Ja" : "Nej",
    user.createdAt.slice(0, 10),
    String(user.confirmedBookings),
    String(user.confirmedHours),
    user.lastBookingAt ? user.lastBookingAt.slice(0, 10) : "",
  ]);

  return [header, ...rows]
    .map((row) => row.map(csvEscape).join(";"))
    .join("\n");
}

function csvEscape(value: string): string {
  if (/[;"\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
