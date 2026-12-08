import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireSessionUserId } from "@/lib/session-user";
import { getSubscriptionOverviewForUser } from "@/lib/subscription-overview-data";
import { getPricingSettings } from "@/lib/pricing-settings";
import { SubscriptionOverview } from "@/components/subscription/subscription-overview";
import { UserDashboard } from "@/components/user/user-dashboard";

export default async function MinSidePage() {
  const session = await auth();
  if (!session) redirect("/");

  const userId = await requireSessionUserId(session);

  const [subscriptionOverview, pricing, user] = await Promise.all([
    getSubscriptionOverviewForUser(userId),
    getPricingSettings(),
    db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      bookings: {
        where: { status: "CONFIRMED" },
        orderBy: { startTime: "desc" },
        take: 50,
        select: {
          id: true,
          startTime: true,
          endTime: true,
          hours: true,
          persons: true,
          potteryWheelReservations: {
            select: {
              wheelNumber: true,
              startTime: true,
              endTime: true,
            },
            orderBy: { wheelNumber: "asc" },
          },
          totalPriceOre: true,
        },
      },
    },
  }),
  ]);

  if (!user) redirect("/");

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-stone-900">Min side</h1>
          <p className="text-stone-500">Abonnement, profil og bookinger</p>
        </div>
        <SubscriptionOverview
          activePlan={subscriptionOverview.activePlan}
          planName={subscriptionOverview.planName}
          hoursUsed={subscriptionOverview.hoursUsed}
          hoursAvailable={subscriptionOverview.hoursAvailable}
          monthlyLimit={subscriptionOverview.monthlyLimit}
          cancelAtPeriodEnd={subscriptionOverview.cancelAtPeriodEnd}
          currentPeriodEnd={subscriptionOverview.currentPeriodEnd}
          pricing={pricing}
        />
        <UserDashboard
          initialUser={{
            ...user,
            bookings: user.bookings.map((b) => ({
              ...b,
              startTime: b.startTime.toISOString(),
              endTime: b.endTime.toISOString(),
              potteryWheelReservations: b.potteryWheelReservations.map((r) => ({
                wheelNumber: r.wheelNumber,
                startTime: r.startTime.toISOString(),
                endTime: r.endTime.toISOString(),
              })),
            })),
          }}
        />
      </div>
    </div>
  );
}
