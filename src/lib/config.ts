export const WORKSHOP_CONFIG = {
  maxCapacity: 10,
  minHours: 1,
  maxHours: 12,
  /** Tilladte bookingvarigheder i timer */
  bookingHourOptions: [1, 2, 3, 4, 5, 6, 12] as const,
  minPersons: 1,
  maxPersons: 10,
  /** Faste drejeskiver i værkstedet (nr. 1–7) */
  totalPotteryWheels: 7,
  openHour: 0,
  closeHour: 24,
} as const;

export type BookingHourOption = (typeof WORKSHOP_CONFIG.bookingHourOptions)[number];

export function formatBookingHours(hours: number): string {
  if (hours === 24) return "1 døgn";
  return `${hours} timer`;
}

export function formatBookingHoursShort(hours: number): string {
  if (hours === 24) return "Døgn";
  return `${hours}t`;
}

export function isValidBookingHours(hours: number): hours is BookingHourOption {
  return (WORKSHOP_CONFIG.bookingHourOptions as readonly number[]).includes(hours);
}

/** Priser i øre (1 DKK = 100 øre) */
export const PRICING = {
  hourlyRateOre: 3000, // 30 kr/time
  potteryWheelPerHourOre: 1000, // 10 kr/time pr. reserveret drejeskive
  subscriptions: {
    BASIS: {
      name: "Basis",
      hoursPerMonth: 5,
      monthlyPriceOre: 9900, // 99 kr/måned
      monthlyListPriceOre: 15000, // normalpris ved fuld timepris
      description: "5 timer om måneden i værkstedet (Normalpris 150 kr)",
    },
    PLUS: {
      name: "Plus",
      hoursPerMonth: 15,
      monthlyPriceOre: 28000, // 280 kr/måned
      monthlyListPriceOre: 45000,
      description: "15 timer om måneden i værkstedet (Normalpris 450 kr)",
    },
    UNLIMITED: {
      name: "Max",
      hoursPerMonth: 60,
      monthlyPriceOre: 99900, // 999 kr/måned
      monthlyListPriceOre: 180000,
      description: "60 timer om måneden i værkstedet (Normalpris 1800 kr)",
    },
  },
} as const;

/** Vises på alle abonnementsplaner i intro-perioden */
export const SUBSCRIPTION_INTRO_OFFER_LABEL = "Introduktionstilbud";

export const SUBSCRIPTION_INTRO_OFFER_NOTICE =
  "Introduktionstilbud — Vi evaluerer løsningen i marts 2027 og vurderer om priserne fungerer. Hvis priserne stiger får alle abonnenter selvfølgeligt besked og mulighed for at opsige abonnementet inden vi opkræver højere beløb.";

export type SubscriptionPlanKey = keyof typeof PRICING.subscriptions;

const SUBSCRIPTION_PLAN_ORDER: SubscriptionPlanKey[] = ["BASIS", "PLUS", "UNLIMITED"];

export function getNextUpgradePlan(
  currentPlan: SubscriptionPlanKey
): SubscriptionPlanKey | null {
  const index = SUBSCRIPTION_PLAN_ORDER.indexOf(currentPlan);
  if (index === -1 || index >= SUBSCRIPTION_PLAN_ORDER.length - 1) return null;
  return SUBSCRIPTION_PLAN_ORDER[index + 1];
}

export function formatDKK(ore: number): string {
  return `${(ore / 100).toFixed(0)} kr`;
}
