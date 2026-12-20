"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDays,
  addWeeks,
  format,
  parseISO,
  startOfWeek,
  subWeeks,
} from "date-fns";
import { da } from "date-fns/locale";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { CreateCourseForm } from "@/components/admin/create-course-form";
import { Modal } from "@/components/ui/modal";
import { TZDate } from "@date-fns/tz";
import { WORKSHOP_CONFIG } from "@/lib/config";
import { toDateInputValue, WORKSHOP_TIMEZONE } from "@/lib/booking-slots";
import {
  CALENDAR_DISPLAY_HOUR_END,
  CALENDAR_DISPLAY_HOUR_START,
} from "@/lib/calendar/build-grid";
import type { CalendarDay, CalendarGrid } from "@/lib/calendar/types";

function getWeekRange(anchor: Date): { from: string; to: string } {
  const weekStart = startOfWeek(new TZDate(anchor, WORKSHOP_TIMEZONE), {
    weekStartsOn: 1,
    locale: da,
  });
  return {
    from: toDateInputValue(new Date(weekStart.getTime())),
    to: toDateInputValue(addDays(weekStart, 6)),
  };
}

function slotTone(occupied: number): string {
  if (occupied === 0) return "bg-white text-stone-400";
  if (occupied >= WORKSHOP_CONFIG.maxCapacity) return "bg-red-50 text-red-900";
  if (occupied >= WORKSHOP_CONFIG.maxCapacity - 2) return "bg-amber-50 text-amber-900";
  return "bg-brand-light/60 text-stone-800";
}

function slotTimeRangeLabel(hour: number): string {
  const start = `${hour.toString().padStart(2, "0")}:00`;
  const end = `${(hour + 1).toString().padStart(2, "0")}:00`;
  return `${start}–${end}`;
}

function attendeeLabel(attendee: CalendarDay["hours"][number]["attendees"][number]): string {
  if (attendee.source === "course") return `Kursus: ${attendee.firstName}`;
  return attendee.persons > 1 ? `${attendee.firstName} ×${attendee.persons}` : attendee.firstName;
}

function HourCell({
  slot,
  hour,
}: {
  slot: CalendarDay["hours"][number];
  hour: number;
}) {
  const rangeLabel = slotTimeRangeLabel(hour);

  if (slot.occupied === 0) {
    return (
      <div
        className="min-h-[3.25rem] px-1 py-1 text-xs text-stone-300"
        title={rangeLabel}
      >
        ·
      </div>
    );
  }

  return (
    <div
      className={`min-h-[3.25rem] px-1.5 py-1 text-xs ${slotTone(slot.occupied)}`}
      title={`${rangeLabel} · ${slot.occupied}/${WORKSHOP_CONFIG.maxCapacity} personer`}
    >
      <div className="font-semibold tabular-nums">{slot.occupied}</div>
      <ul className="mt-0.5 space-y-0.5 leading-tight">
        {slot.attendees.map((attendee) => (
          <li
            key={`${attendee.eventId}-${attendee.firstName}`}
            className={attendee.source === "course" ? "text-violet-800 font-medium" : undefined}
          >
            {attendeeLabel(attendee)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MobileHourRow({
  slot,
  hour,
}: {
  slot: CalendarDay["hours"][number];
  hour: number;
}) {
  const startLabel = `${hour.toString().padStart(2, "0")}:00`;
  const isEmpty = slot.occupied === 0;

  return (
    <div
      className={`flex gap-3 border-t border-stone-100 px-3 py-3 ${
        isEmpty ? "bg-white" : slotTone(slot.occupied)
      }`}
    >
      <div className="w-12 shrink-0 pt-0.5 text-sm font-medium tabular-nums text-stone-500">
        {startLabel}
      </div>
      <div className="min-w-0 flex-1">
        {isEmpty ? (
          <p className="text-sm text-stone-400">Ledigt</p>
        ) : (
          <>
            <p className="text-sm font-semibold tabular-nums">
              {slot.occupied}/{WORKSHOP_CONFIG.maxCapacity} pladser
              {slot.isFull ? " · Fuldt" : ""}
            </p>
            <ul className="mt-1 space-y-0.5 text-sm leading-snug">
              {slot.attendees.map((attendee) => (
                <li
                  key={`${attendee.eventId}-${attendee.firstName}`}
                  className={attendee.source === "course" ? "font-medium text-violet-800" : undefined}
                >
                  {attendeeLabel(attendee)}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

export function WorkshopCalendar() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.isAdmin ?? false;
  const [weekAnchor, setWeekAnchor] = useState(() => new Date());
  const [grid, setGrid] = useState<CalendarGrid | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => toDateInputValue(new Date()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const weekRange = useMemo(() => getWeekRange(weekAnchor), [weekAnchor]);

  const weekTitle = useMemo(() => {
    const from = parseISO(weekRange.from);
    const to = parseISO(weekRange.to);
    return `${format(from, "d. MMM", { locale: da })} – ${format(to, "d. MMM yyyy", { locale: da })}`;
  }, [weekRange]);

  const fetchCalendar = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(weekRange);
      const res = await fetch(`/api/calendar?${params}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Kunne ikke hente kalender");
        return;
      }
      setGrid(data);
    } catch {
      setError("Kunne ikke hente kalender");
    } finally {
      setLoading(false);
    }
  }, [weekRange]);

  useEffect(() => {
    fetchCalendar();
  }, [fetchCalendar]);

  useEffect(() => {
    if (!grid) return;
    if (grid.days.some((day) => day.date === selectedDate)) return;

    const today = toDateInputValue(new Date());
    const todayInWeek = grid.days.find((day) => day.date === today);
    setSelectedDate(todayInWeek?.date ?? grid.days[0]?.date ?? today);
  }, [grid, selectedDate]);

  const displayHours = useMemo(() => {
    const hours: number[] = [];
    for (let h = CALENDAR_DISPLAY_HOUR_START; h < CALENDAR_DISPLAY_HOUR_END; h++) {
      hours.push(h);
    }
    return hours;
  }, []);

  const selectedDay = grid?.days.find((day) => day.date === selectedDate) ?? grid?.days[0] ?? null;
  const today = toDateInputValue(new Date());

  return (
    <section className="mt-8 border-t border-stone-200 pt-8 md:mt-12 md:pt-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 max-w-2xl md:mb-6">
          <h2 className="text-xl font-semibold text-stone-900">Kalender</h2>
          <p className="mt-2 text-sm text-stone-600">
            Her kan du se hvad eller hvem der allerede er i værkstedet — men bare rolig, der er{" "}
            {WORKSHOP_CONFIG.maxCapacity} pladser, så med mindre der er kursus er der sikkert også
            plads til dig.
          </p>
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => subWeeks(d, 1))}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
              aria-label="Forrige uge"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setWeekAnchor(new Date())}
              className="inline-flex h-11 items-center rounded-xl border border-stone-200 px-3 text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              I dag
            </button>
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => addWeeks(d, 1))}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
              aria-label="Næste uge"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="ml-1 text-sm font-medium text-stone-900">{weekTitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-brand-light/60 border border-stone-200" />
              Booking
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-violet-100 border border-violet-200" />
              Kursus (10 pladser)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-red-50 border border-red-200" />
              Fuldt
            </span>
          </div>
        </div>

        {error && (
          <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="Opret kursus"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white shadow-md hover:bg-brand-dark"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}
          {loading && !grid ? (
            <p className="p-8 text-center text-sm text-stone-500">Henter kalender…</p>
          ) : grid ? (
            <>
              <div className="md:hidden">
                <div className={`flex gap-2 overflow-x-auto px-3 py-3 ${isAdmin ? "pr-14" : ""}`}>
                  {grid.days.map((day) => {
                    const isSelected = day.date === selectedDay?.date;
                    const isToday = day.date === today;
                    const dayNumber = format(parseISO(day.date), "d");

                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => setSelectedDate(day.date)}
                        className={`flex min-w-[3.25rem] flex-col items-center rounded-xl px-2 py-2 text-center ${
                          isSelected
                            ? "bg-brand text-white"
                            : "border border-stone-200 text-stone-700"
                        }`}
                      >
                        <span className="text-[11px] uppercase tracking-wide">
                          {day.weekdayLabel}
                        </span>
                        <span className="text-base font-semibold tabular-nums">{dayNumber}</span>
                        {isToday && (
                          <span
                            className={`mt-0.5 text-[10px] ${
                              isSelected ? "text-white/90" : "text-brand"
                            }`}
                          >
                            I dag
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedDay && (
                  <div>
                    <div className="border-t border-stone-200 bg-stone-50 px-3 py-2 text-sm font-medium text-stone-900">
                      {format(parseISO(selectedDay.date), "EEEE d. MMMM", { locale: da })}
                    </div>
                    {displayHours.map((hour) => {
                      const slot = selectedDay.hours[hour - CALENDAR_DISPLAY_HOUR_START];
                      return slot ? <MobileHourRow key={`${selectedDay.date}-${hour}`} slot={slot} hour={hour} /> : null;
                    })}
                  </div>
                )}
              </div>

              <div className="hidden overflow-x-auto md:block">
                <div className="min-w-[720px]">
                  <div
                    className="grid border-b border-stone-200 bg-stone-50"
                    style={{ gridTemplateColumns: `4rem repeat(${grid.days.length}, minmax(6rem, 1fr))` }}
                  >
                    <div className="px-2 py-3 text-xs font-medium text-stone-500">Kl.</div>
                    {grid.days.map((day) => (
                      <div key={day.date} className="px-2 py-3 text-center">
                        <div className="text-xs uppercase text-stone-500">{day.weekdayLabel}</div>
                        <div className="text-sm font-semibold text-stone-900">{day.dayLabel}</div>
                      </div>
                    ))}
                  </div>

                  {displayHours.map((hour) => (
                    <div
                      key={hour}
                      className="grid border-t border-stone-200"
                      style={{
                        gridTemplateColumns: `4rem repeat(${grid.days.length}, minmax(6rem, 1fr))`,
                      }}
                    >
                      <div className="relative min-h-[3.25rem] px-2">
                        <span className="absolute left-2 top-0 -translate-y-1/2 bg-white px-1 text-xs font-medium text-stone-500 tabular-nums">
                          {hour.toString().padStart(2, "0")}:00
                        </span>
                      </div>
                      {grid.days.map((day) => {
                        const slot = day.hours[hour - CALENDAR_DISPLAY_HOUR_START];
                        return (
                          <div key={`${day.date}-${hour}`}>
                            {slot ? <HourCell slot={slot} hour={hour} /> : null}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                  <div
                    className="grid border-t border-stone-200"
                    style={{
                      gridTemplateColumns: `4rem repeat(${grid.days.length}, minmax(6rem, 1fr))`,
                    }}
                  >
                    <div className="relative px-2 pb-1">
                      <span className="absolute left-2 top-0 -translate-y-1/2 bg-white px-1 text-xs font-medium text-stone-500 tabular-nums">
                        {CALENDAR_DISPLAY_HOUR_END.toString().padStart(2, "0")}:00
                      </span>
                    </div>
                    {grid.days.map((day) => (
                      <div key={`${day.date}-end`} className="h-2" aria-hidden />
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>

        <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Opret kursus">
          <p className="mb-4 text-sm text-stone-500">
            Kurset blokerer alle {WORKSHOP_CONFIG.maxCapacity} pladser i værkstedet i det angivne
            tidsrum.
          </p>
          <CreateCourseForm
            showCancel
            onCancel={() => setCreateOpen(false)}
            onSuccess={async () => {
              setCreateOpen(false);
              await fetchCalendar();
            }}
          />
        </Modal>
      </div>
    </section>
  );
}
