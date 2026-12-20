import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Medlemsvilkår — Kreativt håndværk",
  description: "Medlemsvilkår for foreningen Kreativt håndværk.",
};

export default function MedlemsvilkaarPage() {
  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold text-stone-900">
          Medlemsvilkår for Kreativt håndværk
        </h1>

        <div className="mt-8 space-y-8 text-stone-700">
          <section>
            <h2 className="text-lg font-semibold text-stone-900">1. Foreningens formål</h2>
            <p className="mt-2 leading-relaxed">
              Kreativt håndværk er en forening på Djursland, der arbejder for at skabe og drive
              åbne kreative værksteder til glæde for lokalområdets beboere.
            </p>
            <p className="mt-2 leading-relaxed">
              Foreningen ønsker at fremme kreativitet, håndværk, læring og fællesskab gennem
              adgang til værkstedsfaciliteter og støtte til lokale kunsthåndværkere.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">2. Gratis medlemskab</h2>
            <p className="mt-2 leading-relaxed">
              Det er gratis at være medlem af Kreativt håndværk.
            </p>
            <p className="mt-2 leading-relaxed">
              Alle, der benytter foreningens tilbud eller ønsker at støtte dens formål, kan melde
              sig ind.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">3. Indmeldelse</h2>
            <p className="mt-2 leading-relaxed">
              Du bliver medlem ved at udfylde foreningens indmeldelsesformular og acceptere
              vedtægterne og medlemsvilkårene.
            </p>
            <p className="mt-2 leading-relaxed">
              Ved indmeldelse registreres dit navn, din e-mailadresse og din indmeldelsesdato.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">4. Dine rettigheder</h2>
            <p className="mt-2 leading-relaxed">Som medlem kan du</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
              <li>Deltage i foreningens generalforsamlinger.</li>
              <li>Stemme på generalforsamlingen.</li>
              <li>Stille forslag til foreningens aktiviteter og udvikling.</li>
              <li>Stille op til bestyrelsen efter vedtægternes regler.</li>
              <li>Deltage i foreningens fællesskab og arrangementer.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">5. Brug af keramikværkstedet</h2>
            <p className="mt-2 leading-relaxed">Medlemskab af Kreativt håndværk er gratis.</p>
            <p className="mt-2 leading-relaxed">
              Brug af keramikværkstedet på Ravnen 5, 8410 Rønde, sker efter værkstedets gældende
              booking- og adgangsregler.
            </p>
            <p className="mt-2 leading-relaxed">
              Ifølge værkstedets hjemmeside kræver selvstændig brug en introduktion gennem
              introkursus eller et relevant kursus.
            </p>
            <p className="mt-2 leading-relaxed">
              Værkstedstid, materialer og eventuelle kurser betales efter de gældende priser på{" "}
              <a
                href="https://www.begejstring.dk"
                className="text-brand hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                begejstring.dk
              </a>
              .
            </p>
            <p className="mt-2 leading-relaxed">
              Medlemskab af foreningen giver ikke i sig selv gratis adgang til værkstedet.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">6. Fælles ansvar</h2>
            <p className="mt-2 leading-relaxed">
              Vi ønsker et åbent og respektfuldt kreativt fællesskab.
            </p>
            <p className="mt-2 leading-relaxed">
              Som medlem forventes du at respektere andre brugere og behandle værkstedets
              faciliteter og udstyr ordentligt.
            </p>
            <p className="mt-2 leading-relaxed">
              Ved brug af værkstedet skal du følge de gældende regler om booking, materialer,
              rengøring og sikkerhed.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">7. Udmeldelse</h2>
            <p className="mt-2 leading-relaxed">
              Du kan til enhver tid melde dig ud af foreningen ved at skrive til bestyrelsen.
            </p>
            <p className="mt-2 leading-relaxed">Udmeldelse er gratis.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">8. Personoplysninger</h2>
            <p className="mt-2 leading-relaxed">
              Foreningen bruger dine medlemsoplysninger til at administrere medlemskabet, sende
              indkaldelser til generalforsamlinger og kommunikere om forhold vedrørende
              foreningen.
            </p>
            <p className="mt-2 leading-relaxed">
              Oplysningerne behandles i overensstemmelse med databeskyttelsesreglerne.
            </p>
            <p className="mt-2 leading-relaxed">
              Ved fondsansøgninger anvender foreningen som udgangspunkt samlede medlemstal uden
              navne og kontaktoplysninger.
            </p>
          </section>
        </div>

        <p className="mt-10">
          <Link href="/register" className="text-sm text-brand hover:underline">
            Tilbage til opret bruger
          </Link>
        </p>
      </div>
    </div>
  );
}
