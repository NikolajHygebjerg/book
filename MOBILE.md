# Native apps til iPhone og Android

Bookingappen kan pakkes som native apps med [Capacitor](https://capacitorjs.com). Appen åbner `https://book.begejstring.dk` i en native skal, så login, booking og betaling virker som på hjemmesiden.

Bundle ID / application ID: `dk.begejstring.book`

## Krav

- Node.js 22+
- Xcode 26+ til iOS
- Android Studio, Android SDK API 26+ og Java 21 til Android

## Åbn projekterne

```bash
npm install
npm run cap:sync
npm run cap:ios       # åbner Xcode
npm run cap:android   # åbner Android Studio
```

iOS-projektet åbnes via `ios/App/App.xcodeproj`. Android-build kræver Java 21, fx den JDK der følger med Android Studio.

Kør på simulator/emulator:

```bash
npm run cap:run:ios
npm run cap:run:android
```

## Lokal udvikling

Som standard peger appen på produktion. Til lokal Next.js-server:

```bash
CAPACITOR_SERVER_URL="http://DIN_LAN_IP:3001" npm run cap:sync
```

Telefonen/simulatoren skal kunne nå computerens IP. `localhost` virker ikke fra en fysisk telefon.

## Ikoner

Kildeikon og splash ligger i `resources/`. Efter ændring:

```bash
npx capacitor-assets generate --ios --android --assetPath resources
npm run cap:sync
```

## Pushbeskeder

Når en bruger er logget ind i appen, beder den om lov til notifikationer og gemmer enhedens push-token. Administrator kan derefter sende mail eller push fra `/admin/brugere`.

### Android

1. Opret et Firebase-projekt og tilføj Android-appen `dk.begejstring.book`.
2. Download `google-services.json` og læg den i `android/app/google-services.json`.
3. Opret en Firebase service account, og sæt `FIREBASE_SERVICE_ACCOUNT_JSON` (eller `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` og `FIREBASE_PRIVATE_KEY`) på Vercel.

### iPhone

1. Slå Push Notifications til på App ID `dk.begejstring.book` i Apple Developer.
2. Opret en APNs Auth Key (.p8). Apple tillader kun to team-scoped nøgler pr. miljø. Hvis den grænse er nået, så vælg **Topic Specific** og tilføj `dk.begejstring.book`. Til Xcode-debug skal Environment være **Sandbox**. Til TestFlight/App Store skal Environment være **Production**. Sæt production-nøglen som `APNS_KEY_ID` og `APNS_PRIVATE_KEY`, og sandbox-nøglen som `APNS_SANDBOX_KEY_ID` og `APNS_SANDBOX_PRIVATE_KEY`. `APNS_TEAM_ID` er fælles. Du kan indsætte hele filen eller kun koden mellem `BEGIN PRIVATE KEY` og `END PRIVATE KEY`.
3. Brug `APNS_PRODUCTION=false` til development-builds og `true` til App Store/TestFlight. Serveren prøver automatisk det andet Apple-miljø, hvis tokenet hører til det.

Uden `google-services.json` kan Android-appen stadig bygges, men den kan ikke registrere push. Uden server-nøglerne kan admin stadig sende mails, mens push giver en tydelig fejl.

## Butikker

Apple og Google kan kræve, at en butiksapp er mere end en indpakket hjemmeside. Native splash, ikon, statuslinje, Android-tilbageknap og push er sat op. Til App Store og Play skal der bruges jeres egne udviklerkonti, signing og screenshots.
