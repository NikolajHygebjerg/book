"use client";

import { useEffect } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";
import { isNativeApp } from "@/lib/native-app";

export function NativeAppShell() {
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

  return null;
}
