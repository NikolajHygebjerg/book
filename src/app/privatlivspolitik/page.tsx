import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privatlivspolitik — Begejstring",
  description: "Privatlivspolitik for Begejstrings bookingtjeneste.",
};

export default function PrivatlivspolitikPage() {
  return (
    <div className="px-4 py-12">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold text-stone-900">Privatlivspolitik</h1>
        <p className="mt-2 text-sm text-stone-500">Sidst opdateret: 22. december 2026</p>

        <div className="mt-8 space-y-8 text-stone-700">
          <section>
            <h2 className="text-lg font-semibold text-stone-900">Om tjenesten</h2>
            <p className="mt-2 leading-relaxed">
              Begejstring driver et åbent keramikværksted i Rønde. Via{" "}
              <Link href="https://book.begejstring.dk" className="text-brand hover:underline">
                book.begejstring.dk
              </Link>{" "}
              kan brugere oprette konto, booke tid i værkstedet og administrere egne bookinger.
              Værkstedets kursuskalender administreres internt via administratorpanelet (
              <code className="rounded bg-stone-200/80 px-1 py-0.5 text-xs">/admin</code>
              ), hvor kurser oprettes manuelt eller importeres fra CSV-filer — der bruges ikke
              ekstern kalendersynkronisering.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">Hvilke data vi indsamler</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
              <li>Navn, e-mail og telefonnummer ved oprettelse af konto og booking</li>
              <li>Bookingoplysninger (dato, tid, antal personer og betaling)</li>
              <li>Kursusoplysninger (titel og tidspunkter) som administratoren indtaster i systemet</li>
              <li>Tekniske logdata nødvendige for at drive tjenesten</li>
              <li>
                Push-enhedstoken og platform (iPhone eller Android), når du bruger appen og
                tillader notifikationer, så vi kan sende pushbeskeder
              </li>
              <li>
                Chatbeskeder og billeder, som du skriver i de fælles tråde Brændinger og Generel
                snak, samt i den private tråd Skriv til værkstedet. Dit navn vises automatisk
                sammen med beskeden. Beskeder til værkstedet kan læses af værkstedets
                administratorer
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">Opbevaring og databeskyttelse</h2>
            <p className="mt-2 leading-relaxed">
              Data opbevares i en krypteret PostgreSQL-database hos Neon (managed cloud database).
              Databaseforbindelser er krypterede, og data gemmes udelukkende på serversiden — aldrig
              i klienten eller i offentligt tilgængelige filer.
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 leading-relaxed">
              <li>
                Adgangskoder til brugerkonti hashes med moderne, irreversible hash-algoritmer —
                vi gemmer aldrig adgangskoder i klartekst
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">Sikkerhedsforanstaltninger</h2>
            <p className="mt-2 leading-relaxed">
              Vi beskytter alle data med følgende foranstaltninger:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 leading-relaxed">
              <li>
                <strong className="font-medium text-stone-900">HTTPS:</strong> Al trafik mellem
                bruger, server og tredjepartstjenester krypteres via TLS
              </li>
              <li>
                <strong className="font-medium text-stone-900">Hashede adgangskoder:</strong>{" "}
                Brugeradgangskoder hashes før lagring
              </li>
              <li>
                <strong className="font-medium text-stone-900">Sikre miljøvariabler:</strong>{" "}
                API-nøgler og databaselegitimationsoplysninger opbevares i sikre servermiljøer og
                eksponeres aldrig i kildekode eller klienten
              </li>
              <li>
                <strong className="font-medium text-stone-900">Admin-only adgangskontrol:</strong>{" "}
                Kun godkendte administratorer kan tilgå kursus- og prisindstillinger
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">Opbevaring og sletning</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
              <li>
                <strong className="font-medium text-stone-900">Bookingdata:</strong> Booking- og
                kontoinformationer opbevares så længe det er nødvendigt for at administrere
                bookinger, overholde regnskabs- og skattemæssige krav og yde kundesupport.
                Data slettes eller anonymiseres, når de ikke længere er nødvendige
              </li>
              <li>
                <strong className="font-medium text-stone-900">Sletning på anmodning:</strong> Du
                kan til enhver tid anmode om sletning af dine personoplysninger — se afsnittet
                &quot;Dine rettigheder&quot; nedenfor
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">Deling af data</h2>
            <p className="mt-2 leading-relaxed">
              Vi sælger, udlejer eller deler ikke personlige data med tredjeparter til markedsføring
              eller andre formål. Data deles udelukkende med infrastruktur- og tjenesteudbydere, der
              er nødvendige for at drive tjenesten:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 leading-relaxed">
              <li>
                <strong className="font-medium text-stone-900">Vercel</strong> — hosting af
                webapplikationen
              </li>
              <li>
                <strong className="font-medium text-stone-900">Neon</strong> — managed PostgreSQL
                database (krypteret opbevaring)
              </li>
              <li>
                <strong className="font-medium text-stone-900">Stripe</strong> — betalingsbehandling
              </li>
              <li>
                <strong className="font-medium text-stone-900">Apple Push Notification service</strong>{" "}
                og <strong className="font-medium text-stone-900">Firebase Cloud Messaging</strong> —
                levering af pushbeskeder til appen
              </li>
            </ul>
            <p className="mt-3 leading-relaxed">
              Disse udbydere behandler data på vores vegne som databehandlere og er underlagt
              relevante databehandleraftaler og sikkerhedskrav.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">Dine rettigheder</h2>
            <p className="mt-2 leading-relaxed">
              I henhold til GDPR har du ret til indsigt i, rettelse af, begrænsning af og sletning
              af dine personoplysninger samt ret til at gøre indsigelse mod behandling og at
              anmode om dataportabilitet, hvor det er relevant.
            </p>
            <p className="mt-3 leading-relaxed">
              For at udøve dine rettigheder — herunder anmodning om sletning af konto og
              tilknyttede data — kontakt os på{" "}
              <a href="mailto:nikolaj@idevaerket.dk" className="text-brand hover:underline">
                nikolaj@idevaerket.dk
              </a>
              . Vi besvarer henvendelser inden for rimelig tid og senest inden for de frister, der
              følger af gældende lovgivning.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900">Kontakt</h2>
            <p className="mt-2 leading-relaxed">
              Begejstring
              <br />
              Ravnen 5, 8410 Rønde
              <br />
              E-mail:{" "}
              <a href="mailto:nikolaj@idevaerket.dk" className="text-brand hover:underline">
                nikolaj@idevaerket.dk
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
