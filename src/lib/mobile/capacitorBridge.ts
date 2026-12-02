"use client";

import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";

export const ANDROID_APP_ID = "com.cashflow.app";
export const ANDROID_OAUTH_REDIRECT = `${ANDROID_APP_ID}://auth/callback`;

export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export async function syncStatusBarWithTheme(theme: "light" | "dark"): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({
      style: theme === "dark" ? Style.Dark : Style.Light,
    });
  } catch {
    // Ignore when StatusBar plugin is unavailable in browser previews
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore if already hidden
  }
}

export async function openOAuthInSystemBrowser(url: string): Promise<void> {
  await Browser.open({ url, presentationStyle: "popover" });
}

export async function closeSystemBrowser(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await Browser.close();
  } catch {
    // Ignore if browser tab is already closed
  }
}

export async function exitNativeApp(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await App.exitApp();
  } catch {
    // Ignore
  }
}

interface NativeListenersOptions {
  onOAuthCallback: (code: string | null, errorMsg: string | null) => void;
  onBackButton: () => void;
}

export function setupNativeAppListeners({
  onOAuthCallback,
  onBackButton,
}: NativeListenersOptions): () => void {
  if (!isNativePlatform()) {
    return () => {};
  }

  let disposed = false;
  const handles: Array<{ remove: () => Promise<void> }> = [];

  App.addListener("appUrlOpen", async ({ url }) => {
    if (!url || !url.startsWith(`${ANDROID_APP_ID}://`)) return;
    await closeSystemBrowser();
    try {
      const parsed = new URL(url);
      const code = parsed.searchParams.get("code");
      const errorDesc =
        parsed.searchParams.get("error_description") ?? parsed.searchParams.get("error");
      if (errorDesc) {
        onOAuthCallback(null, errorDesc);
        return;
      }
      onOAuthCallback(code, code ? null : "Kode autentikasi tidak ditemukan.");
    } catch {
      onOAuthCallback(null, "Gagal membaca tautan balik autentikasi Google.");
    }
  }).then((handle) => {
    if (disposed) {
      handle.remove().catch(() => {});
    } else {
      handles.push(handle);
    }
  });

  if (isNativeAndroid()) {
    App.addListener("backButton", () => {
      onBackButton();
    }).then((handle) => {
      if (disposed) {
        handle.remove().catch(() => {});
      } else {
        handles.push(handle);
      }
    });
  }

  return () => {
    disposed = true;
    for (const handle of handles) {
      handle.remove().catch(() => {});
    }
  };
}
