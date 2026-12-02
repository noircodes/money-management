"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { AlertGlyph, MoonIcon, PlusGlyph, SunIcon } from "@/components/Icons";
import { ManageAccountsCategories } from "@/components/ManageAccountsCategories";
import { ReportsSection } from "@/components/ReportsSection";
import { useTheme } from "@/components/ThemeProvider";
import { TransactionModal } from "@/components/TransactionModal";
import { TransactionsTable } from "@/components/TransactionsTable";
import {
  exitNativeApp,
  hideNativeSplash,
  isNativePlatform,
  setupNativeAppListeners,
} from "@/lib/mobile/capacitorBridge";
import {
  createAccountRecord,
  createCategoryRecord,
  createTransactionRecord,
  deleteAccountRecord,
  deleteCategoryRecord,
  deleteTransactionRecord,
  exchangeOAuthCode,
  getActiveSession,
  isCloudMode,
  loadUserLedger,
  populateSampleLedger,
  signOutSession,
  updateTransactionRecord,
  type CreateAccountInput,
  type CreateCategoryInput,
  type CreateTransactionInput,
} from "@/lib/store/financeStore";
import type {
  Account,
  Category,
  PeriodFilter,
  Transaction,
  UserSession,
} from "@/types/finance";

type ActiveTab = "reports" | "transactions" | "manage";

export function MoneyApp({ initialAuthError }: { initialAuthError?: string | null }) {
  const { theme, toggleTheme } = useTheme();
  const cloudEnabled = isCloudMode();
  const nativeApp = typeof window !== "undefined" && isNativePlatform();

  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<UserSession | null>(null);
  const [authError, setAuthError] = useState<string | null>(initialAuthError ?? null);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerError, setLedgerError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>("reports");
  const [selectedAccountId, setSelectedAccountId] = useState<string | "all">("all");
  const [period, setPeriod] = useState<PeriodFilter>("this_month");

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [sampleLoading, setSampleLoading] = useState(false);

  const navStateRef = useRef({
    txModalOpen: false,
    activeTab: "reports" as ActiveTab,
    hasSession: false,
  });

  useEffect(() => {
    navStateRef.current = {
      txModalOpen,
      activeTab,
      hasSession: session !== null,
    };
  }, [txModalOpen, activeTab, session]);

  const refreshLedger = useCallback(async (userId: string) => {
    setLedgerLoading(true);
    setLedgerError(null);
    try {
      const data = await loadUserLedger(userId);
      setAccounts(data.accounts);
      setCategories(data.categories);
      setTransactions(data.transactions);
    } catch (err) {
      setLedgerError(err instanceof Error ? err.message : "Gagal memuat data buku kas.");
    } finally {
      setLedgerLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getActiveSession()
      .then((found) => {
        if (!active) return;
        const params = new URLSearchParams(window.location.search);
        if (params.get("auth_error") === "oauth_failed") {
          setAuthError("Autentikasi Google gagal diselesaikan. Silakan coba masuk kembali.");
          window.history.replaceState({}, "", window.location.pathname);
        }
        setSession(found);
        if (found) {
          return refreshLedger(found.id);
        }
      })
      .finally(() => {
        if (active) {
          setBooting(false);
          hideNativeSplash();
        }
      });
    return () => {
      active = false;
    };
  }, [refreshLedger]);

  const handleAuthenticated = useCallback(
    async (nextSession: UserSession) => {
      setAuthError(null);
      setSession(nextSession);
      setSelectedAccountId("all");
      setActiveTab("reports");
      await refreshLedger(nextSession.id);
    },
    [refreshLedger]
  );

  useEffect(() => {
    return setupNativeAppListeners({
      onOAuthCallback: async (code, errMsg) => {
        if (errMsg) {
          setAuthError(errMsg);
          return;
        }
        if (!code) return;
        try {
          const nextSession = await exchangeOAuthCode(code);
          await handleAuthenticated(nextSession);
        } catch (err) {
          setAuthError(
            err instanceof Error
              ? err.message
              : "Autentikasi Google gagal diselesaikan."
          );
        }
      },
      onBackButton: () => {
        const state = navStateRef.current;
        if (state.txModalOpen) {
          setTxModalOpen(false);
          return;
        }
        if (state.hasSession && state.activeTab !== "reports") {
          setActiveTab("reports");
          return;
        }
        exitNativeApp();
      },
    });
  }, [handleAuthenticated]);

  async function handleSignOut() {
    await signOutSession();
    setSession(null);
    setAccounts([]);
    setCategories([]);
    setTransactions([]);
  }

  async function handleCreateAccount(input: CreateAccountInput): Promise<Account> {
    if (!session) throw new Error("Sesi tidak aktif.");
    const created = await createAccountRecord(session.id, input);
    setAccounts((prev) => [...prev, created]);
    return created;
  }

  async function handleDeleteAccount(accountId: string): Promise<void> {
    if (!session) return;
    await deleteAccountRecord(session.id, accountId);
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    setTransactions((prev) => prev.filter((t) => t.accountId !== accountId));
    if (selectedAccountId === accountId) {
      setSelectedAccountId("all");
    }
  }

  async function handleCreateCategory(input: CreateCategoryInput): Promise<Category> {
    if (!session) throw new Error("Sesi tidak aktif.");
    const created = await createCategoryRecord(session.id, input);
    setCategories((prev) => [...prev, created]);
    return created;
  }

  async function handleDeleteCategory(categoryId: string): Promise<void> {
    if (!session) return;
    await deleteCategoryRecord(session.id, categoryId);
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    setTransactions((prev) =>
      prev.map((t) => (t.categoryId === categoryId ? { ...t, categoryId: null } : t))
    );
  }

  async function handleSaveTransaction(
    input: CreateTransactionInput,
    editingId?: string
  ): Promise<void> {
    if (!session) throw new Error("Sesi tidak aktif.");
    if (editingId) {
      const updated = await updateTransactionRecord(session.id, editingId, input);
      setTransactions((prev) =>
        prev
          .map((t) => (t.id === editingId ? updated : t))
          .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
      );
    } else {
      const created = await createTransactionRecord(session.id, input);
      setTransactions((prev) =>
        [created, ...prev].sort((a, b) =>
          b.transactionDate.localeCompare(a.transactionDate)
        )
      );
    }
  }

  async function handleDeleteTransaction(id: string): Promise<void> {
    if (!session) return;
    await deleteTransactionRecord(session.id, id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }

  async function handleLoadSampleData(): Promise<void> {
    if (!session) return;
    setSampleLoading(true);
    try {
      const next = await populateSampleLedger(session.id);
      setAccounts(next.accounts);
      setCategories(next.categories);
      setTransactions(next.transactions);
      setPeriod("this_month");
    } finally {
      setSampleLoading(false);
    }
  }

  if (booting) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6 pt-[calc(var(--safe-top)+1.5rem)] pb-[calc(var(--safe-bottom)+1.5rem)]">
        <div className="ledger-card px-6 py-5 text-sm font-medium" role="status">
          Memeriksa sesi buku kas...
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthGate
        onAuthenticated={handleAuthenticated}
        initialAuthError={authError}
        onClearInitialError={() => setAuthError(null)}
      />
    );
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Top Header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-sm pt-[var(--safe-top)]"
        style={{
          borderColor: "var(--divider)",
          backgroundColor: theme === "dark" ? "rgba(18, 17, 16, 0.92)" : "rgba(250, 248, 245, 0.92)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="font-serif-display text-xl sm:text-2xl font-semibold tracking-tight block">
              Cash Flow
            </span>
            <span className="text-xs truncate block" style={{ color: "var(--ink-muted)" }}>
              {session.fullName} ({session.provider === "google" ? "Google" : session.provider === "email" ? "Email" : "Lokal"})
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-1.5" aria-label="Navigasi utama">
            {(
              [
                { id: "reports", label: "Ringkasan & Laporan" },
                { id: "transactions", label: "Riwayat Transaksi" },
                { id: "manage", label: "Akun & Kategori" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="min-h-[44px] px-4 rounded-md text-sm font-semibold transition-colors"
                  style={
                    active
                      ? {
                          backgroundColor: "var(--muted-surface)",
                          color: "var(--ink)",
                          border: "1px solid var(--divider)",
                        }
                      : { color: "var(--ink-muted)" }
                  }
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingTransaction(null);
                setTxModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-md text-sm font-semibold"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              <PlusGlyph />
              <span>Catat Transaksi</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[44px] min-w-[44px] px-3 rounded-md border inline-flex items-center justify-center gap-1.5 text-sm font-medium"
              style={{
                borderColor: "var(--border-control)",
                backgroundColor: "var(--surface)",
              }}
              aria-label={theme === "light" ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
            >
              {theme === "light" ? <MoonIcon /> : <SunIcon />}
              <span className="hidden lg:inline">{theme === "light" ? "Gelap" : "Terang"}</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] px-3 rounded-md border text-sm font-medium"
              style={{
                borderColor: "var(--border-control)",
                backgroundColor: "var(--surface)",
              }}
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-[calc(7rem+var(--safe-bottom))] md:pb-12 space-y-6">
        {!cloudEnabled && (
          <div
            className="rounded-md border px-4 py-2.5 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-2"
            style={{
              backgroundColor: "var(--muted-surface)",
              borderColor: "var(--divider)",
              color: "var(--ink-muted)",
            }}
          >
            <span>
              Berjalan dalam <strong>Mode Penyimpanan Lokal</strong> (data tersimpan di{" "}
              {nativeApp ? "perangkat ini" : "browser ini"}).
            </span>
            <span>
              Untuk sinkronisasi cloud & Google Login, isi <code>.env.local</code> dengan URL dan
              Key Supabase.
            </span>
          </div>
        )}

        {ledgerLoading ? (
          <div className="ledger-card p-8 text-center text-sm" role="status">
            Memuat laporan dan catatan transaksi Anda...
          </div>
        ) : ledgerError ? (
          <div
            role="alert"
            className="ledger-card p-6 space-y-3"
            style={{ borderColor: "var(--expense)" }}
          >
            <div className="flex items-center gap-2 font-semibold" style={{ color: "var(--expense)" }}>
              <AlertGlyph />
              <span>Gagal memuat data keuangan</span>
            </div>
            <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
              {ledgerError}
            </p>
            <button
              type="button"
              onClick={() => refreshLedger(session.id)}
              className="min-h-[44px] px-4 rounded-md text-sm font-semibold"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              Muat Ulang Data
            </button>
          </div>
        ) : (
          <>
            {activeTab === "reports" && (
              <ReportsSection
                accounts={accounts}
                categories={categories}
                transactions={transactions}
                selectedAccountId={selectedAccountId}
                onSelectAccountId={setSelectedAccountId}
                period={period}
                onSelectPeriod={setPeriod}
                onOpenNewTransaction={() => {
                  setEditingTransaction(null);
                  setTxModalOpen(true);
                }}
                onOpenManageAccounts={() => setActiveTab("manage")}
                onOpenAllTransactions={() => setActiveTab("transactions")}
                onEditTransaction={(tx) => {
                  setEditingTransaction(tx);
                  setTxModalOpen(true);
                }}
                onLoadSampleData={handleLoadSampleData}
                sampleLoading={sampleLoading}
              />
            )}

            {activeTab === "transactions" && (
              <TransactionsTable
                accounts={accounts}
                categories={categories}
                transactions={transactions}
                selectedAccountId={selectedAccountId}
                onSelectAccountId={setSelectedAccountId}
                period={period}
                onSelectPeriod={setPeriod}
                onOpenNewTransaction={() => {
                  setEditingTransaction(null);
                  setTxModalOpen(true);
                }}
                onEditTransaction={(tx) => {
                  setEditingTransaction(tx);
                  setTxModalOpen(true);
                }}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === "manage" && (
              <ManageAccountsCategories
                accounts={accounts}
                categories={categories}
                transactions={transactions}
                onCreateAccount={handleCreateAccount}
                onDeleteAccount={handleDeleteAccount}
                onCreateCategory={handleCreateCategory}
                onDeleteCategory={handleDeleteCategory}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 pt-1.5 pb-[max(0.5rem,var(--safe-bottom))] grid grid-cols-4 gap-1.5"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--divider)",
        }}
      >
        {(
          [
            { id: "reports", label: "Laporan" },
            { id: "transactions", label: "Mutasi" },
            { id: "manage", label: "Akun" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="min-h-[44px] rounded-md text-xs font-semibold px-1"
              style={
                active
                  ? {
                      backgroundColor: "var(--muted-surface)",
                      color: "var(--ink)",
                      border: "1px solid var(--divider)",
                    }
                  : { color: "var(--ink-muted)" }
              }
            >
              {tab.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setEditingTransaction(null);
            setTxModalOpen(true);
          }}
          className="min-h-[44px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1"
          style={{
            backgroundColor: "var(--accent)",
            color: "var(--accent-ink)",
          }}
        >
          <PlusGlyph className="h-3.5 w-3.5" />
          <span>Catat</span>
        </button>
      </nav>

      {txModalOpen && (
        <TransactionModal
          key={editingTransaction?.id ?? "new"}
          onClose={() => setTxModalOpen(false)}
          accounts={accounts}
          categories={categories}
          editingTransaction={editingTransaction}
          defaultAccountId={selectedAccountId}
          onSaveTransaction={handleSaveTransaction}
          onQuickCreateAccount={handleCreateAccount}
          onQuickCreateCategory={handleCreateCategory}
        />
      )}
    </div>
  );
}
