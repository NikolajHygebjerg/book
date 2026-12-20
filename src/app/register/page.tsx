import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Logo } from "@/components/layout/logo";
import { RegisterForm } from "@/components/auth/register-form";

export default async function RegisterPage() {
  const session = await auth();
  if (session) redirect("/book");

  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex justify-center">
          <Logo size="lg" href="/" priority />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Opret bruger</h1>
        <p className="mt-4 leading-relaxed text-stone-700">
          For at kunne booke tid hos værkstedet for kreativ begejstring er der to krav:
        </p>
        <ol className="mt-4 list-decimal space-y-3 pl-5 leading-relaxed text-stone-700">
          <li>
            Du skal have taget et kursus (
            <a
              href="https://www.begejstring.dk/vare/introkursus/"
              className="text-brand underline underline-offset-2"
              target="_blank"
              rel="noopener noreferrer"
            >
              Værkstedskørekort
            </a>{" "}
            eller et andet{" "}
            <a
              href="https://www.begejstring.dk/kurser/"
              className="text-brand underline underline-offset-2"
              target="_blank"
              rel="noopener noreferrer"
            >
              keramikkursus
            </a>
            )
          </li>
          <li>
            Du skal være gratis medlem af foreningen &quot;Kreativt håndværk&quot; som ejer
            bygningen. Det bliver du automatisk når du opretter din bruger.
          </li>
        </ol>

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-stone-900">
            Bliv gratis medlem af foreningen Kreativt håndværk
          </h2>
          <p className="mt-3 leading-relaxed text-stone-700">
            Kreativt håndværk står bag rammerne for keramikværkstedet på Ravnen 5. Ved at blive
            gratis medlem støtter du arbejdet med at udvikle kreative værksteder og fællesskaber
            på Djursland.
          </p>
          <p className="mt-3 leading-relaxed text-stone-700">
            Det koster 0 kr. at være medlem. Betaling for værkstedsbrug og kurser følger de
            almindelige priser på{" "}
            <a
              href="https://www.begejstring.dk"
              className="text-brand underline underline-offset-2"
              target="_blank"
              rel="noopener noreferrer"
            >
              begejstring.dk
            </a>
            .
          </p>
        </section>

        <RegisterForm />
      </div>
    </div>
  );
}
