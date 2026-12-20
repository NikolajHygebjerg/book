import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL ?? "https://book.begejstring.dk";
const usesHttp = serverUrl.startsWith("http://");

const config: CapacitorConfig = {
  appId: "dk.begejstring.book",
  appName: "Begejstring",
  webDir: "native/www",
  backgroundColor: "#ffffff",
  appendUserAgent: "BegejstringNative",
  ios: {
    contentInset: "automatic",
    preferredContentMode: "mobile",
  },
  server: {
    url: serverUrl,
    cleartext: usesHttp,
    errorPath: "offline.html",
    allowNavigation: [
      "book.begejstring.dk",
      "begejstring.dk",
      "www.begejstring.dk",
      "*.begejstring.dk",
      "checkout.stripe.com",
      "billing.stripe.com",
      "js.stripe.com",
      "hooks.stripe.com",
      "*.stripe.com",
      "*.stripe.network",
      "onpay.io",
      "*.onpay.io",
      "manage.onpay.io",
    ],
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1200,
      backgroundColor: "#db7126",
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#ffffff",
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert", "banner", "list"],
    },
  },
};

export default config;
