import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/admin";
import { getPricingSettings } from "@/lib/pricing-settings";
import { getAdminAnalytics } from "@/lib/admin-analytics";
import { getChatSettings } from "@/lib/chat";
import { AdminPricingEditor } from "@/components/admin/admin-pricing-editor";
import { AdminAnalyticsPanel } from "@/components/admin/admin-analytics-panel";
import { AdminCoursesPanel } from "@/components/admin/admin-courses-panel";
import { AdminChatToggle } from "@/components/admin/admin-chat-toggle";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.email) {
    redirect("/");
  }

  if (!isAdminSession(session)) {
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-stone-900">Ingen adgang</h1>
        <p className="mt-2 text-stone-500">
          Du har ikke administrator-adgang til denne side.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-brand px-6 py-2 text-white hover:bg-brand-dark"
        >
          Til forsiden
        </Link>
      </div>
    );
  }

  const [pricing, analytics, chatSettings] = await Promise.all([
    getPricingSettings(),
    getAdminAnalytics(),
    getChatSettings(),
  ]);

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 mb-2">Administration</h1>
          <p className="text-stone-500">Styr priser, kurser, brugere og abonnementer.</p>
        </div>
        <AdminAnalyticsPanel analytics={analytics} pricing={pricing} />
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-stone-900">Brugere</h2>
          <p className="mt-1 text-sm text-stone-500">
            Se aktive og passive brugere, send beskeder, opret eller slet brugere og eksporter lister.
          </p>
          <Link
            href="/admin/brugere"
            className="mt-4 inline-flex rounded-xl bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark"
          >
            Åbn brugere
          </Link>
        </section>
        <AdminChatToggle initialEnabled={chatSettings.chatEnabled} />
        <AdminCoursesPanel />
        <AdminPricingEditor initialPricing={pricing} />
      </div>
    </div>
  );
}
