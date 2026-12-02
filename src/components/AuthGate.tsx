"use client";

import Link from "next/link";
import React, { useState } from "react";
import {
  AlertGlyph,
  GoogleLogoIcon,
  MoonIcon,
  SunIcon,
} from "@/components/Icons";
import { useTheme } from "@/components/ThemeProvider";
import { isNativePlatform } from "@/lib/mobile/capacitorBridge";
import {
  isCloudMode,
  signInLocalPreviewAccount,
  signInWithEmailPassword,
  signInWithGoogleOAuth,
  signUpWithEmailPassword,
} from "@/lib/store/financeStore";
import type { UserSession } from "@/types/finance";

interface AuthGateProps {
  onAuthenticated: (session: UserSession) => void;
  initialAuthError?: string | null;
  onClearInitialError?: () => void;
}

export function AuthGate({
  onAuthenticated,
  initialAuthError,
  onClearInitialError,
}: AuthGateProps) {
  const { theme, toggleTheme } = useTheme();
  const cloudEnabled = isCloudMode();
  const nativeApp = typeof window !== "undefined" && isNativePlatform();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showGoogleGuide, setShowGoogleGuide] = useState(false);

  const visibleError = errorMsg ?? initialAuthError ?? null;

  function clearErrors() {
    setErrorMsg(null);
    onClearInitialError?.();
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearErrors();
    setInfoMsg(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const session = await signInWithEmailPassword(email, password);
        onAuthenticated(session);
      } else {
        if (!fullName.trim()) {
          setErrorMsg("Masukkan nama lengkap atau panggilan Anda.");
          setLoading(false);
          return;
        }
        const res = await signUpWithEmailPassword(email, password, fullName);
        if (res.session) {
          onAuthenticated(res.session);
        } else if (res.needsConfirmation) {
          setInfoMsg(
            "Pendaftaran berhasil. Silakan cek kotak masuk email Anda untuk konfirmasi sebelum masuk."
          );
          setMode("login");
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal memproses autentikasi.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    clearErrors();
    setInfoMsg(null);
    setLoading(true);
    try {
      await signInWithGoogleOAuth();
    } catch (err) {
      if (err instanceof Error && err.message === "SUPABASE_NOT_CONFIGURED") {
        setShowGoogleGuide(true);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : "Gagal memulai login dengan Google Account."
        );
      }
      setLoading(false);
    }
  }

  async function handleLocalPreview() {
    clearErrors();
    setLoading(true);
    try {
      const session = await signInLocalPreviewAccount();
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal membuka akun uji lokal.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <header
        className="sticky top-0 z-30 border-b px-4 sm:px-8 pb-3.5 pt-[calc(var(--safe-top)+0.875rem)] flex items-center justify-between"
        style={{
          borderColor: "var(--divider)",
          backgroundColor: "var(--bg)",
        }}
      >
        <span className="font-serif-display text-2xl font-semibold tracking-tight">
          Cash Flow
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 px-3 min-h-[44px] rounded-md border text-sm font-medium transition-colors"
          style={{
            borderColor: "var(--border-control)",
            backgroundColor: "var(--surface)",
            color: "var(--ink)",
          }}
          aria-label={theme === "light" ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
        >
          {theme === "light" ? <MoonIcon /> : <SunIcon />}
          <span>{theme === "light" ? "Mode Gelap" : "Mode Terang"}</span>
        </button>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-8 pt-8 pb-[calc(2rem+var(--safe-bottom))] sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <section className="lg:col-span-6 space-y-6 pt-2">
          <h1
            className="font-serif-display font-semibold leading-tight tracking-tight"
            style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}
          >
            Buku kas harian untuk semua rekening Anda.
          </h1>
          <p className="text-base sm:text-lg leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Catat setiap pemasukan dan pengeluaran, pisahkan saldo menurut bank atau e-wallet,
            serta pantau arus kas keseluruhan dalam satu tempat.
          </p>

          <div
            className="border-t pt-6 space-y-4"
            style={{ borderColor: "var(--divider)" }}
          >
            <h2 className="text-sm font-semibold uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
              Apa yang langsung terlihat setelah masuk
            </h2>
            <ul className="space-y-3 text-sm sm:text-base" style={{ color: "var(--ink)" }}>
              <li className="flex items-start gap-3">
                <span
                  className="mt-2 h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: "var(--income)" }}
                  aria-hidden="true"
                />
                <span>
                  Ringkasan pemasukan, pengeluaran, dan saldo bersih keseluruhan maupun per sumber bank.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="mt-2 h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: "var(--accent)" }}
                  aria-hidden="true"
                />
                <span>
                  Grafik arus kas bulanan dan porsi pengeluaran per kategori yang bisa Anda tambah sendiri.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="mt-2 h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: "var(--expense)" }}
                  aria-hidden="true"
                />
                <span>
                  Pemilihan sumber dana bebas (BCA, Mandiri, BRI, e-wallet, tunai, atau bank lain).
                </span>
              </li>
            </ul>
          </div>
        </section>

        <section className="lg:col-span-6">
          <div className="ledger-card p-5 sm:p-8 space-y-6">
            {!cloudEnabled && (
              <div
                className="rounded-md border p-3.5 text-sm space-y-1"
                style={{
                  backgroundColor: "var(--muted-surface)",
                  borderColor: "var(--divider)",
                }}
              >
                <p className="font-semibold">Mode Penyimpanan Lokal Aktif</p>
                <p style={{ color: "var(--ink-muted)" }}>
                  Kredensial Supabase belum diisi di <code>.env.local</code>. Akun email disimpan di{" "}
                  {nativeApp ? "perangkat ini" : "browser ini"}, dan akun uji lokal tersedia di
                  bawah.
                </p>
              </div>
            )}

            <div
              className="grid grid-cols-2 gap-2 p-1 rounded-md"
              style={{ backgroundColor: "var(--muted-surface)" }}
              role="tablist"
              aria-label="Pilih mode autentikasi"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => {
                  setMode("login");
                  clearErrors();
                }}
                className="min-h-[44px] rounded-md text-sm font-semibold transition-colors"
                style={
                  mode === "login"
                    ? {
                        backgroundColor: "var(--surface)",
                        color: "var(--ink)",
                        border: "1px solid var(--divider)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                onClick={() => {
                  setMode("register");
                  clearErrors();
                }}
                className="min-h-[44px] rounded-md text-sm font-semibold transition-colors"
                style={
                  mode === "register"
                    ? {
                        backgroundColor: "var(--surface)",
                        color: "var(--ink)",
                        border: "1px solid var(--divider)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                Daftar Baru
              </button>
            </div>

            {visibleError && (
              <div
                role="alert"
                className="rounded-md border p-3.5 text-sm flex items-start gap-2.5"
                style={{
                  backgroundColor: "var(--expense-bg)",
                  borderColor: "var(--expense)",
                  color: "var(--expense)",
                }}
              >
                <AlertGlyph className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{visibleError}</span>
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="rounded-md border p-3.5 text-sm"
                style={{
                  backgroundColor: "var(--income-bg)",
                  borderColor: "var(--income)",
                  color: "var(--income)",
                }}
              >
                {infoMsg}
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-4" noValidate>
              {mode === "register" && (
                <div className="space-y-1.5">
                  <label htmlFor="auth-fullname" className="block text-sm font-medium">
                    Nama Lengkap
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama Anda"
                    className="control-input w-full px-3.5 text-sm"
                    autoComplete="name"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-sm font-medium">
                  Alamat Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@contoh.com"
                  className="control-input w-full px-3.5 text-sm"
                  autoComplete="email"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-sm font-medium">
                  Kata Sandi
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="control-input w-full px-3.5 text-sm"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-md text-sm font-semibold transition-opacity disabled:opacity-60"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-ink)",
                }}
              >
                {loading
                  ? "Memproses..."
                  : mode === "login"
                  ? "Masuk ke Buku Kas"
                  : "Buat Akun Buku Kas"}
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t" style={{ borderColor: "var(--divider)" }} />
              <span className="px-3 text-xs font-medium" style={{ color: "var(--ink-muted)" }}>
                atau
              </span>
              <div className="flex-grow border-t" style={{ borderColor: "var(--divider)" }} />
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full min-h-[44px] rounded-md border px-4 flex items-center justify-center gap-3 text-sm font-semibold transition-colors disabled:opacity-60"
                style={{
                  borderColor: "var(--border-control)",
                  backgroundColor: "var(--surface)",
                  color: "var(--ink)",
                }}
              >
                <GoogleLogoIcon />
                <span>Masuk dengan Google Account</span>
              </button>

              {!cloudEnabled && (
                <button
                  type="button"
                  onClick={handleLocalPreview}
                  disabled={loading}
                  className="w-full min-h-[44px] rounded-md border px-4 text-sm font-medium transition-colors disabled:opacity-60"
                  style={{
                    borderColor: "var(--divider)",
                    backgroundColor: "var(--muted-surface)",
                    color: "var(--ink)",
                  }}
                >
                  Coba Langsung dengan Akun Uji Lokal
                </button>
              )}
            </div>

            {showGoogleGuide && (
              <div
                className="rounded-md border p-4 text-sm space-y-2"
                style={{
                  backgroundColor: "var(--muted-surface)",
                  borderColor: "var(--border-control)",
                }}
              >
                <p className="font-semibold">Konfigurasi Google OAuth via Supabase</p>
                <p style={{ color: "var(--ink-muted)" }}>
                  Login Google menggunakan Supabase Auth. Isi <code>NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                  dan <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di <code>.env.local</code>, lalu
                  aktifkan provider Google pada Supabase Dashboard (Authentication &gt; Providers).
                </p>
                <button
                  type="button"
                  onClick={() => setShowGoogleGuide(false)}
                  className="min-h-[44px] px-3 rounded-md border text-xs font-semibold"
                  style={{ borderColor: "var(--border-control)" }}
                >
                  Tutup Info
                </button>
              </div>
            )}

            <div className="pt-2 border-t text-center" style={{ borderColor: "var(--divider)" }}>
              <Link
                href="/privacy"
                className="text-xs underline underline-offset-4"
                style={{ color: "var(--ink-muted)" }}
              >
                Kebijakan Privasi
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
