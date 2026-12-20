export const NATIVE_APP_USER_AGENT = "BegejstringNative";

export function isNativeAppUserAgent(userAgent = ""): boolean {
  return userAgent.includes(NATIVE_APP_USER_AGENT);
}

export function isNativeApp(): boolean {
  if (typeof navigator === "undefined") return false;
  if (isNativeAppUserAgent(navigator.userAgent)) return true;

  const capacitor = (
    window as Window & {
      Capacitor?: { isNativePlatform?: () => boolean };
    }
  ).Capacitor;

  return Boolean(capacitor?.isNativePlatform?.());
}
