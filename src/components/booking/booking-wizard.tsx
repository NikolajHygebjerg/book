"use client";

import { useState, useCallback, useEffect } from "react";
import { format, addHours } from "date-fns";
import { da } from "date-fns/locale";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { WORKSHOP_CONFIG, formatDKK, formatBookingHours, formatBookingHoursShort, SubscriptionPlanKey, getNextUpgradePlan } from "@/lib/config";
import { calculateBookingPrice } from "@/lib/pricing";
import { PricingSettings } from "@/lib/pricing-settings";
import { PotteryWheelStep } from "@/components/booking/pottery-wheel-step";
import {
  draftToInput,
  PotteryWheelReservationDraft,
  validatePotteryWheelDrafts,
} from "@/lib/pottery-wheels";
import {
  getSelectableBookingHours,
  getTodayDateInputValue,
  parseBookingDateTime,
} from "@/lib/booking-slots";

type OccupancySlot = {
  hour: string;
  occupied: number;
  available: number;
  isFull: boolean;
};

type StartTimeAvailability = {
  time: string;
  occupied: number;
  available: number;
  isFull: boolean;
  canBook: boolean;
};

type Step = 1 | 2 | 3 | 4 | 5 | 6;

const STEPS = ["Timer", "Personer", "Dato", "Tilvalg", "Oversigt"] as const;

const basisPlan = (pricing: PricingSettings) => pricing.subscriptions.BASIS;

function formatUpgradePlanBenefit(hoursPerMonth: number | "unlimited"): string {
  if (hoursPerMonth === "unlimited") {
    return "ubegrænset timer om måneden";
  }
  return `${hoursPerMonth} timer om måneden`;
}

export function BookingWizard({
  subscriptionHoursAvailable = 0,
  hasActiveSubscription = false,
  hasUnlimitedSubscription = false,
  currentSubscriptionPlan,
  pricingSettings,
  onStepChange,
}: {
  subscriptionHoursAvailable?: number;
  hasActiveSubscription?: boolean;
  hasUnlimitedSubscription?: boolean;
  currentSubscriptionPlan?: SubscriptionPlanKey | null;
  pricingSettings: PricingSettings;
  onStepChange?: (step: Step) => void;
}) {
  const [step, setStep] = useState<Step>(1);
  const [hours, setHours] = useState(2);
  const [persons, setPersons] = useState(1);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [potteryWheelReservations, setPotteryWheelReservations] = useState<
    PotteryWheelReservationDraft[]
  >([]);
  const [potteryWheelError, setPotteryWheelError] = useState("");
  const [occupancy, setOccupancy] = useState<OccupancySlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [error, setError] = useState("");
  const [canBook, setCanBook] = useState(true);
  const [startTimeOptions, setStartTimeOptions] = useState<StartTimeAvailability[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [potteryStepSkipped, setPotteryStepSkipped] = useState(false);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  const selectableHours = date ? getSelectableBookingHours(date) : [];

  useEffect(() => {
    if (!date) {
      setStartTimeOptions([]);
      return;
    }

    let cancelled = false;
    setAvailabilityLoading(true);
    setStartTimeOptions([]);

    (async () => {
      try {
        const params = new URLSearchParams({
          date,
          hours: String(hours),
          persons: String(persons),
        });
        const res = await fetch(`/api/bookings?${params}`);
        const data = await res.json();
        if (!cancelled) {
          setStartTimeOptions(data.startTimes ?? []);
        }
      } catch {
        if (!cancelled) setStartTimeOptions([]);
      } finally {
        if (!cancelled) setAvailabilityLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [date, hours, persons]);

  useEffect(() => {
    if (!date || startTimeOptions.length === 0) return;
    const current = startTimeOptions.find((slot) => slot.time === time);
    if (!time || !current) {
      const firstBookable = startTimeOptions.find((slot) => slot.canBook);
      setTime((firstBookable ?? startTimeOptions[0])!.time);
      return;
    }
    if (!current.canBook) {
      const firstBookable = startTimeOptions.find((slot) => slot.canBook);
      if (firstBookable) setTime(firstBookable.time);
    }
  }, [date, startTimeOptions, time]);

  const startTime = date && time ? parseBookingDateTime(date, time) : null;
  const endTime = startTime ? addHours(startTime, hours) : null;

  useEffect(() => {
    setPotteryWheelReservations((prev) => prev.slice(0, persons));
  }, [persons]);

  const potteryWheelInputs =
    startTime && date
      ? potteryWheelReservations.map((r) => draftToInput(r, date))
      : [];

  const pricing = calculateBookingPrice(
    {
      hours,
      persons,
      potteryWheelReservations: potteryWheelInputs,
      subscriptionHoursAvailable,
    },
    pricingSettings
  );

  const totalPriceOre = pricing.totalPriceOre;
  const subscriptionHoursRemainingAfterBooking = Math.max(
    0,
    subscriptionHoursAvailable - pricing.subscriptionHoursUsed
  );
  const upgradePlan = currentSubscriptionPlan
    ? getNextUpgradePlan(currentSubscriptionPlan)
    : null;
  const upgradePlanPricing = upgradePlan ? pricingSettings.subscriptions[upgradePlan] : null;
  const needsMoreSubscriptionHours =
    hasActiveSubscription && !hasUnlimitedSubscription && pricing.extraHours > 0;
  const showUpgradeOption = needsMoreSubscriptionHours && !!upgradePlan;
  const showSubscriptionHoursInfo =
    hasActiveSubscription && !hasUnlimitedSubscription;
  const showSubscriptionPromo = !hasActiveSubscription || needsMoreSubscriptionHours;

  const fetchOccupancy = useCallback(async () => {
    if (!startTime) return;
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        startTime: startTime.toISOString(),
        hours: String(hours),
        persons: String(persons),
      });
      const res = await fetch(`/api/bookings?${params}`);
      const data = await res.json();

      setOccupancy(data.occupancy ?? []);
      setCanBook(data.canBook ?? false);
      if (!data.canBook) setError(data.reason ?? "Ikke nok plads");
    } catch {
      setError("Kunne ikke hente belægning");
    } finally {
      setLoading(false);
    }
  }, [startTime, hours, persons]);

  const handleNext = async () => {
    if (step === 4 && startTime && endTime) {
      const validationError = validatePotteryWheelDrafts(
        potteryWheelReservations,
        date,
        startTime,
        endTime,
        persons
      );
      if (validationError) {
        setPotteryWheelError(validationError);
        return;
      }
      setPotteryWheelError("");
      await fetchOccupancy();
    }
    if (step < 6) setStep((s) => (s + 1) as Step);
  };

  const handleBookTime = async () => {
    if (!startTime) return;
    setPotteryStepSkipped(true);
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        startTime: startTime.toISOString(),
        hours: String(hours),
        persons: String(persons),
      });
      const res = await fetch(`/api/bookings?${params}`);
      const data = await res.json();

      setOccupancy(data.occupancy ?? []);
      const ok = data.canBook ?? false;
      setCanBook(ok);

      if (!ok) {
        setError(data.reason ?? "Ikke nok plads");
        return;
      }

      setStep(5);
    } catch {
      setError("Kunne ikke hente belægning");
    } finally {
      setLoading(false);
    }
  };

  const handleReservePotteryWheel = () => {
    if (!date || !time) return;
    setPotteryStepSkipped(false);
    setPotteryWheelError("");
    setStep(4);
  };

  const handleBack = () => {
    if (step === 5 && potteryStepSkipped) {
      setStep(3);
      return;
    }
    if (step > 1) setStep((s) => (s - 1) as Step);
  };

  const handleUpgradeFromBooking = async () => {
    if (!startTime || !upgradePlan) return;
    setUpgradeLoading(true);
    setError("");

    try {
      const res = await fetch("/api/subscriptions/upgrade-from-booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hours,
          persons,
          startTime: startTime.toISOString(),
          potteryWheelReservations: potteryWheelInputs,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Noget gik galt");
        return;
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch {
      setError("Kunne ikke starte opgradering");
    } finally {
      setUpgradeLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!startTime) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hours,
          persons,
          startTime: startTime.toISOString(),
          potteryWheelReservations: potteryWheelInputs,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Noget gik galt");
        return;
      }

      if (data.requiresPayment && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else if (data.confirmed) {
        window.location.href = `/booking/bekraeftelse?booking=${data.bookingId}`;
      }
    } catch {
      setError("Kunne ikke oprette booking");
    } finally {
      setLoading(false);
    }
  };

  const maxOccupied = occupancy.reduce((max, slot) => Math.max(max, slot.occupied), 0);
  const hasSpace = occupancy.every((slot) => !slot.isFull && slot.occupied + persons <= WORKSHOP_CONFIG.maxCapacity);

  return (
    <div className="mx-auto max-w-2xl">
      {step < 5 && (
        <div className="mb-6 flex items-center gap-1">
          {STEPS.slice(0, 4).map((label, i) => {
            const num = (i + 1) as Step;
            return (
              <div key={label} className="flex flex-1 items-center gap-1">
                <div
                  className={`h-1.5 flex-1 rounded-full ${
                    step >= num ? "bg-brand" : "bg-stone-200"
                  }`}
                />
              </div>
            );
          })}
        </div>
      )}

      <div className={`rounded-2xl border border-stone-200 bg-white shadow-sm ${step === 5 ? "p-4" : "p-6"}`}>
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-stone-900">Hvor mange timer vil du booke?</h2>
            <p className="text-stone-500 text-sm">
              Vælg 1–6 timer, 12 timer eller et helt døgn.
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-4 gap-2">
              {WORKSHOP_CONFIG.bookingHourOptions.map((h) => (
                <button
                  key={h}
                  onClick={() => setHours(h)}
                  className={`rounded-xl py-3 text-sm font-medium transition-colors ${
                    hours === h
                      ? "bg-brand text-white"
                      : "bg-stone-50 text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {formatBookingHoursShort(h)}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-stone-900">Hvor mange personer?</h2>
            <p className="text-stone-500 text-sm">
              Max {WORKSHOP_CONFIG.maxCapacity} personer i værkstedet ad gangen.
            </p>
            {persons > 1 && (
              <p className="text-sm text-amber-800 bg-amber-50 rounded-xl px-4 py-3">
                Abonnement gælder kun dig. Ekstra personer betaler fuld timepris og kan ikke
                bruge abonnement.
              </p>
            )}
            <div className="flex gap-3 flex-wrap">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPersons(p)}
                  className={`flex h-14 w-14 items-center justify-center rounded-xl text-lg font-medium transition-colors ${
                    persons === p
                      ? "bg-brand text-white"
                      : "bg-stone-50 text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-stone-900">Vælg dato og tid</h2>
            <p className="text-sm text-stone-500">Kun hele timer — fx kl. 10:00, 11:00, 12:00.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Dato</label>
                <input
                  type="date"
                  value={date}
                  min={getTodayDateInputValue()}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-4 py-3 text-stone-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-light"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">Starttid</label>
                {!date ? (
                  <p className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-500">
                    Vælg dato først
                  </p>
                ) : selectableHours.length === 0 ? (
                  <p className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-500">
                    Ingen ledige timer i dag
                  </p>
                ) : (
                  <div
                    className="max-h-56 overflow-y-auto rounded-xl border border-stone-200 divide-y divide-stone-100"
                    aria-busy={availabilityLoading}
                  >
                    {availabilityLoading && startTimeOptions.length === 0 && (
                      <p className="px-4 py-3 text-sm text-stone-500">Henter ledige tider…</p>
                    )}
                    {startTimeOptions.map((slot) => {
                      const unavailable = !slot.canBook;
                      const selected = time === slot.time;

                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={unavailable}
                          onClick={() => setTime(slot.time)}
                          className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition-colors ${
                            selected ? "bg-brand-light/50" : "hover:bg-stone-50"
                          } disabled:cursor-not-allowed disabled:hover:bg-transparent`}
                        >
                          <span
                            className={`font-medium tabular-nums ${
                              unavailable ? "text-red-600" : "text-stone-900"
                            }`}
                          >
                            kl. {slot.time}
                          </span>
                          <span
                            className={`shrink-0 text-xs tabular-nums ${
                              unavailable ? "text-red-500" : "text-stone-400"
                            }`}
                          >
                            {slot.isFull ? "Optaget" : `${slot.available} ledige`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            {startTime && endTime && (
              <p className="text-sm text-stone-600 bg-stone-50 rounded-xl px-4 py-3">
                {format(startTime, "EEEE d. MMMM yyyy 'kl.' HH:mm", { locale: da })} —{" "}
                {format(endTime, "HH:mm", { locale: da })} ({formatBookingHours(hours)})
              </p>
            )}
          </div>
        )}

        {step === 4 && startTime && endTime && (
          <PotteryWheelStep
            bookingStart={startTime}
            bookingEnd={endTime}
            persons={persons}
            pricePerHourOre={pricingSettings.potteryWheelPerHourOre}
            reservations={potteryWheelReservations}
            onChange={(next) => {
              setPotteryWheelReservations(next);
              setPotteryWheelError("");
            }}
            error={potteryWheelError}
          />
        )}

        {step === 4 && (!startTime || !endTime) && (
          <p className="text-sm text-stone-500">Vælg dato og tid først.</p>
        )}

        {step === 5 && (
          <div className="space-y-3">
            <div className="space-y-2 rounded-xl bg-stone-50 p-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-stone-500 shrink-0">Dato & tid</span>
                <span className="font-medium text-stone-900 text-right">
                  {startTime &&
                    format(startTime, "d. MMM yyyy 'kl.' HH:mm", { locale: da })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Varighed</span>
                <span className="font-medium text-stone-900">{formatBookingHours(hours)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Personer</span>
                <span className="font-medium text-stone-900">{persons}</span>
              </div>
              {potteryWheelReservations.length > 0 && (
                <div className="space-y-1">
                  <span className="text-stone-500">Drejeskiver</span>
                  {potteryWheelReservations.map((reservation) => (
                    <div
                      key={reservation.clientId}
                      className="flex justify-between text-stone-900"
                    >
                      <span className="font-medium">Drejeskive {reservation.wheelNumber}</span>
                      <span>
                        {reservation.fromTime}–{reservation.toTime}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {occupancy.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-stone-500">Belægning</span>
                  <span className={`font-medium text-right ${hasSpace ? "text-green-700" : "text-red-700"}`}>
                    {maxOccupied}/{WORKSHOP_CONFIG.maxCapacity} personer
                    {hasSpace ? " — plads til jer" : ""}
                  </span>
                </div>
              )}
            </div>

            {pricing.breakdown.length > 0 && (
              <ul className="space-y-1 rounded-xl bg-stone-50 p-3 text-sm text-stone-600">
                {pricing.breakdown.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}

            <div className="flex justify-between text-lg font-semibold text-stone-900 px-1">
              <span>Total</span>
              <span>{formatDKK(totalPriceOre)}</span>
            </div>

            {showSubscriptionHoursInfo && (
              <div className="rounded-xl border border-brand-light bg-brand-light p-4">
                <p className="text-sm font-medium text-brand-dark">
                  Abonnementstimer tilbage efter booking
                </p>
                <p className="mt-1 text-2xl font-bold text-brand-dark">
                  {hasUnlimitedSubscription
                    ? "Ubegrænset"
                    : `${subscriptionHoursRemainingAfterBooking} ${
                        subscriptionHoursRemainingAfterBooking === 1 ? "time" : "timer"
                      }`}
                </p>
                {!hasUnlimitedSubscription && pricing.subscriptionHoursUsed > 0 && (
                  <p className="mt-1 text-sm text-brand">
                    {pricing.subscriptionHoursUsed}{" "}
                    {pricing.subscriptionHoursUsed === 1 ? "time" : "timer"} bruges på denne
                    booking
                  </p>
                )}
                {!hasUnlimitedSubscription && pricing.subscriptionHoursUsed === 0 && (
                  <p className="mt-1 text-sm text-brand">
                    Denne booking bruger ingen abonnementstimer
                  </p>
                )}
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading || !canBook}
              className="w-full rounded-xl bg-brand py-3 font-medium text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
            >
              {loading
                ? "Behandler..."
                : totalPriceOre === 0
                  ? "Bekræft booking"
                  : `Betal ${formatDKK(totalPriceOre)}`}
            </button>

            {showSubscriptionPromo && (
              <div className="rounded-xl border border-brand-light bg-brand-light p-3 text-center">
                {showUpgradeOption && upgradePlanPricing ? (
                  <>
                    <p className="text-sm text-stone-700">
                      {subscriptionHoursAvailable > 0
                        ? `Du har kun ${subscriptionHoursAvailable} ${
                            subscriptionHoursAvailable === 1 ? "time" : "timer"
                          } tilbage, men booker ${hours} ${
                            hours === 1 ? "time" : "timer"
                          }. Opgrader til ${upgradePlanPricing.name} som giver ${formatUpgradePlanBenefit(upgradePlanPricing.hoursPerMonth)} (${formatDKK(upgradePlanPricing.monthlyPriceOre)}/md) og gennemfør bookingen uden at betale for de ekstra timer. Du kan altid nedgradere igen.`
                        : `Du har brugt alle dine abonnementstimer denne måned. Opgrader til ${upgradePlanPricing.name} som giver ${formatUpgradePlanBenefit(upgradePlanPricing.hoursPerMonth)} (${formatDKK(upgradePlanPricing.monthlyPriceOre)}/md) og gennemfør bookingen uden at betale for timerne. Du kan altid nedgradere igen.`}
                    </p>
                    <button
                      type="button"
                      onClick={handleUpgradeFromBooking}
                      disabled={upgradeLoading || loading || !canBook}
                      className="mt-2 inline-block w-full rounded-xl bg-white border border-brand px-4 py-2 text-sm font-medium text-brand hover:bg-brand-light disabled:opacity-50 transition-colors"
                    >
                      {upgradeLoading
                        ? "Starter opgradering..."
                        : `Opgrader til ${upgradePlanPricing.name} og book`}
                    </button>
                  </>
                ) : needsMoreSubscriptionHours ? (
                  <p className="text-sm text-stone-700">
                    Du har brugt alle dine abonnementstimer denne måned og er på det højeste
                    abonnement. Betal for bookingen ovenfor, eller skift abonnement under min side.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-stone-700">
                      Køb abonnement fra {formatDKK(basisPlan(pricingSettings).monthlyPriceOre)}/md for{" "}
                      {basisPlan(pricingSettings).hoursPerMonth === "unlimited"
                        ? "ubegrænset"
                        : `${basisPlan(pricingSettings).hoursPerMonth} timer om måneden`}{" "}
                      — tryk her
                    </p>
                    <Link
                      href="/abonnement"
                      className="mt-2 inline-block w-full rounded-xl bg-white border border-brand px-4 py-2 text-sm font-medium text-brand hover:bg-brand-light transition-colors"
                    >
                      Se abonnement
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {error && step !== 5 && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        {step !== 5 && step === 3 && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={handleBack}
              className="flex items-center gap-1 rounded-xl px-4 py-2 text-stone-600 hover:bg-stone-50 transition-colors self-start"
            >
              <ChevronLeft className="h-4 w-4" />
              Tilbage
            </button>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleReservePotteryWheel}
                disabled={!date || !time || loading}
                className="rounded-xl border border-stone-200 px-5 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors"
              >
                Reservér drejeskive
              </button>
              <button
                type="button"
                onClick={handleBookTime}
                disabled={!date || !time || loading}
                className="flex items-center justify-center gap-1 rounded-xl bg-brand px-6 py-2 font-medium text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
              >
                {loading ? "Tjekker plads…" : "Book tid"}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step !== 5 && step !== 3 && (
          <div className="mt-6 flex justify-between">
            {step > 1 ? (
              <button
                onClick={handleBack}
                className="flex items-center gap-1 rounded-xl px-4 py-2 text-stone-600 hover:bg-stone-50 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                Tilbage
              </button>
            ) : (
              <div />
            )}

            <button
              onClick={handleNext}
              className="flex items-center gap-1 rounded-xl bg-brand px-6 py-2 font-medium text-white hover:bg-brand-dark disabled:opacity-50 transition-colors"
            >
              Næste
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 5 && (
          <button
            onClick={handleBack}
            className="mt-3 flex items-center gap-1 rounded-xl px-2 py-1 text-sm text-stone-500 hover:text-stone-800 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Tilbage
          </button>
        )}
      </div>
    </div>
  );
}
