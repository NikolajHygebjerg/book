export type AddToHomeGuideKey =
  | "ios-safari"
  | "ios-other"
  | "android-chrome"
  | "android-samsung"
  | "android-other"
  | "desktop-safari"
  | "desktop-chrome"
  | "desktop-other";

export type AddToHomeGuide = {
  key: AddToHomeGuideKey;
  deviceLabel: string;
  steps: string[];
};

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent);
}

function isSamsungBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /SamsungBrowser/i.test(navigator.userAgent);
}

function isSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /Safari/i.test(ua) && !/Chrome|CriOS|Chromium|Edg/i.test(ua);
}

function isChromeFamily(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Chrome|CriOS|Chromium|Edg/i.test(navigator.userAgent);
}

/** Heuristik fra user agent — kun i browseren på kundens enhed. */
export function detectAddToHomeGuide(): AddToHomeGuide {
  if (isIos()) {
    if (isSafari() || !isChromeFamily()) {
      return {
        key: "ios-safari",
        deviceLabel: "iPhone eller iPad (Safari)",
        steps: [
          "Åbn book.begejstring.dk i Safari.",
          "Tryk på Del-ikonet (firkant med pil opad) nederst på skærmen.",
          "Rul ned og vælg «Føj til hjemmeskærm».",
          "Tryk «Tilføj» — appen ligger nu på din hjemmeskærm.",
          "Åbn appen derfra og log ind én gang; sessionen huskes derefter i appen.",
        ],
      };
    }
    return {
      key: "ios-other",
      deviceLabel: "iPhone eller iPad",
      steps: [
        "På iPhone/iPad virker «Føj til hjemmeskærm» bedst i Safari.",
        "Åbn siden i Safari (kopier adressen fra Chrome m.fl. og indsæt i Safari).",
        "Tryk Del → «Føj til hjemmeskærm» → «Tilføj».",
        "Åbn ikonet på hjemmeskærmen og log ind én gang.",
      ],
    };
  }

  if (isAndroid()) {
    if (isSamsungBrowser()) {
      return {
        key: "android-samsung",
        deviceLabel: "Android (Samsung Internet)",
        steps: [
          "Åbn book.begejstring.dk i Samsung Internet.",
          "Tryk på menuen (tre streger) nederst eller øverst.",
          "Vælg «Føj til» eller «Installer app» / «Føj til hjemmeskærm».",
          "Bekræft — ikonet kommer på hjemmeskærmen.",
          "Åbn appen derfra og log ind én gang.",
        ],
      };
    }
    if (isChromeFamily()) {
      return {
        key: "android-chrome",
        deviceLabel: "Android (Chrome)",
        steps: [
          "Åbn book.begejstring.dk i Chrome.",
          "Tryk på menuen (tre prikker øverst til højre).",
          "Vælg «Installer app» eller «Føj til startskærm» (ordlyden kan variere).",
          "Bekræft installationen — ikonet ligger på startskærmen.",
          "Åbn appen derfra og log ind én gang.",
        ],
      };
    }
    return {
      key: "android-other",
      deviceLabel: "Android",
      steps: [
        "Åbn book.begejstring.dk i Chrome eller Samsung Internet hvis muligt.",
        "Find menuen i browseren og vælg «Installer app» eller «Føj til startskærm».",
        "Åbn appen fra hjemmeskærmen og log ind én gang.",
      ],
    };
  }

  if (isSafari() && /Macintosh|Mac OS X/i.test(navigator.userAgent)) {
    return {
      key: "desktop-safari",
      deviceLabel: "Mac (Safari)",
      steps: [
        "I Safari på Mac: vælg Fil → «Føj til Dock» (eller Del → «Føj til Dock» afhængigt af macOS-version).",
        "Du kan også gemme et bogmærke til hurtig adgang.",
        "Log ind én gang — browseren husker din session.",
      ],
    };
  }

  if (isChromeFamily()) {
    return {
      key: "desktop-chrome",
      deviceLabel: "Computer (Chrome eller Edge)",
      steps: [
        "Klik på installér-ikonet (⊕) i adresselinjen, eller brug menuen → «Installer Begejstring booking».",
        "Åbn appen fra programlisten eller dock.",
        "På telefon: åbn siden i mobilbrowseren og brug «Føj til hjemmeskærm» der.",
        "Log ind én gang efter installation.",
      ],
    };
  }

  return {
    key: "desktop-other",
    deviceLabel: "Din enhed",
    steps: [
      "På iPhone/iPad: brug Safari → Del → «Føj til hjemmeskærm».",
      "På Android: brug Chrome → menu → «Installer app» / «Føj til startskærm».",
      "Log ind én gang i den gemte webapp — sessionen huskes typisk bagefter.",
    ],
  };
}