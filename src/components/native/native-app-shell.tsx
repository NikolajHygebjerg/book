"use client";

import { useEffect } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { isNativeApp } from "@/lib/native-app";
import { registerPushToken } from "@/lib/native-push";

const ANDROID_CHANNEL_ID = "begejstring";

async function setupPushNotifications() {
  if (!Capacitor.isNativePlatform()) return;

  if (Capacitor.getPlatform() === "android") {
    await PushNotifications.createChannel({
      id: ANDROID_CHANNEL_ID,
      name: "Begejstring",
      description: "Beskeder fra Begejstring",
      importance: 5,
      visibility: 1,
      vibration: true,
    }).catch(() => undefined);
  }

  let permission = await PushNotifications.checkPermissions();
  if (permission.receive === "prompt" || permission.receive === "prompt-with-rationale") {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== "granted") return;

  await PushNotifications.register();
}

export function NativeAppShell() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isNativeApp()) return;

    document.documentElement.classList.add("native-app");

    if (!Capacitor.isNativePlatform()) return;

    void StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);
    void SplashScreen.hide().catch(() => undefined);

    const backListener = App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
        return;
      }
      void App.exitApp();
    });

    return () => {
      document.documentElement.classList.remove("native-app");
      void backListener.then((handle) => handle.remove());
    };
  }, []);

  useEffect(() => {
    if (!isNativeApp() || !Capacitor.isNativePlatform()) return;
    if (status !== "authenticated") return;

    const platform = Capacitor.getPlatform() === "ios" ? "ios" : "android";
    const registration = PushNotifications.addListener("registration", (token) => {
      void registerPushToken(token.value, platform);
    });
    const registrationError = PushNotifications.addListener("registrationError", () => undefined);
    const actionPerformed = PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (event) => {
        const data = event.notification.data ?? {};
        const thread = typeof data.thread === "string" ? data.thread : "";
        const url = typeof data.url === "string" ? data.url : "";
        if (url.startsWith("/chat")) {
          router.push(url);
          return;
        }
        if (thread) {
          router.push(`/chat?thread=${encodeURIComponent(thread)}`);
          return;
        }
        router.push("/min-side");
      }
    );

    void setupPushNotifications().catch(() => undefined);

    return () => {
      void registration.then((handle) => handle.remove());
      void registrationError.then((handle) => handle.remove());
      void actionPerformed.then((handle) => handle.remove());
    };
  }, [router, status]);

  return null;
}
