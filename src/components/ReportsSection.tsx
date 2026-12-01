"use client";

import React, { useMemo, useState } from "react";
import { ArrowInGlyph, ArrowOutGlyph, PlusGlyph } from "@/components/Icons";
import { useTheme } from "@/components/ThemeProvider";
import { ACCOUNT_TYPE_LABELS, CATEGORY_COLOR_META } from "@/lib/defaults";
import { formatCompactRupiah, formatDateId, formatRupiah } from "@/lib/format";
import {
  computeAccountSummaries,
  computeCategoryBreakdown,
  computeMonthlyCashflow,
  computeTotals,
  filterTransactionsByPeriod,
  filterTransactionsByScope,
} from "@/lib/reports";
import type {
  Account,
  Category,
  PeriodFilter,
  Transaction,
  TransactionType,
} from "@/types/finance";

interface ReportsSectionProps {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  selectedAccountId: string | "all";
  onSelectAccountId: (id: string | "all") => void;
  period: PeriodFilter;
  onSelectPeriod: (period: PeriodFilter) => void;
  onOpenNewTransaction: () => void;
  onOpenManageAccounts: () => void;
  onOpenAllTransactions: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onLoadSampleData: () => Promise<void>;
  sampleLoading: boolean;
}

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  this_month: "Bulan Ini",
  last_month: "Bulan Lalu",
  last_3_months: "3 Bulan Terakhir",
  all: "Semua Waktu",
};

export function ReportsSection({
  accounts,
  categories,
  transactions,
  selectedAccountId,
  onSelectAccountId,
  period,
  onSelectPeriod,
  onOpenNewTransaction,
  onOpenManageAccounts,
  onOpenAllTransactions,
  onEditTransaction,
  onLoadSampleData,
  sampleLoading,
}: ReportsSectionProps) {
  const { theme } = useTheme();
  const [breakdownType, setBreakdownType] = useState<TransactionType>("expense");
  const [activeMonthKey, setActiveMonthKey] = useState<string | null>(null);

  const periodFiltered = useMemo(
    () => filterTransactionsByPeriod(transactions, period),
    [transactions, period]
  );

  const scopedPeriodTransactions = useMemo(
    () => filterTransactionsByScope(periodFiltered, selectedAccountId),
    [periodFiltered, selectedAccountId]
  );

  const scopedAllTimeTransactions = useMemo(
    () => filterTransactionsByScope(transactions, selectedAccountId),
    [transactions, selectedAccountId]
  );

  const totals = useMemo(
    () => computeTotals(scopedPeriodTransactions),
    [scopedPeriodTransactions]
  );

  const accountSummaries = useMemo(
    () => computeAccountSummaries(accounts, transactions, periodFiltered),
    [accounts, transactions, periodFiltered]
  );

  const activeBalance = useMemo(() => {
    if (selectedAccountId === "all") {
      return accountSummaries.reduce((acc, item) => acc + item.currentBalance, 0);
    }
    const found = accountSummaries.find((a) => a.account.id === selectedAccountId);
    return found ? found.currentBalance : 0;
  }, [accountSummaries, selectedAccountId]);

  const monthlySeries = useMemo(
    () => computeMonthlyCashflow(scopedAllTimeTransactions, 6),
    [scopedAllTimeTransactions]
  );

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(scopedPeriodTransactions, categories, breakdownType),
    [scopedPeriodTransactions, categories, breakdownType]
  );

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) ?? null;
  const maxMonthlyValue = Math.max(
    1,
    ...monthlySeries.flatMap((m) => [m.income, m.expense])
  );

  const highlightedMonth =
    monthlySeries.find((m) => m.monthKey === activeMonthKey) ??
    monthlySeries[monthlySeries.length - 1] ??
    null;

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const recentTransactions = scopedPeriodTransactions.slice(0, 5);

  if (accounts.length === 0 && transactions.length === 0) {
    return (
      <section className="ledger-card p-6 sm:p-10 space-y-5">
        <div className="max-w-xl space-y-2">
          <h2 className="font-serif-display text-2xl font-semibold">
            Buku kas Anda masih kosong
          </h2>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--ink-muted)" }}>
            Tambahkan minimal satu sumber dana (misalnya rekening BCA, Mandiri, e-wallet, atau
            uang tunai) untuk mulai mencatat pemasukan, pengeluaran, dan melihat ringkasan laporan.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onOpenManageAccounts}
            className="min-h-[44px] px-5 rounded-md text-sm font-semibold inline-flex items-center gap-2"
            style={{
              backgroundColor: "var(--accent)",
              color: "var(--accent-ink)",
            }}
          >
            <PlusGlyph />
            <span>Tambah Sumber Akun Bank</span>
          </button>
          <button
            type="button"
            onClick={onLoadSampleData}
            disabled={sampleLoading}
            className="min-h-[44px] px-4 rounded-md border text-sm font-semibold disabled:opacity-60"
            style={{
              borderColor: "var(--border-control)",
              backgroundColor: "var(--surface)",
            }}
          >
            {sampleLoading ? "Memuat contoh..." : "Muat Contoh Catatan [Contoh]"}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {/* Scope & Period Control Bar */}
      <section className="ledger-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
              Cakupan Rekening / Sumber Dana
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onSelectAccountId("all")}
                className="min-h-[44px] px-3.5 rounded-md border text-sm font-semibold transition-colors"
                style={
                  selectedAccountId === "all"
                    ? {
                        backgroundColor: "var(--accent)",
                        color: "var(--accent-ink)",
                        borderColor: "var(--accent)",
                      }
                    : {
                        backgroundColor: "var(--surface)",
                        color: "var(--ink)",
                        borderColor: "var(--border-control)",
                      }
                }
              >
                Semua Akun (Overall)
              </button>
              {accounts.map((acc) => {
                const active = selectedAccountId === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onSelectAccountId(acc.id)}
                    className="min-h-[44px] px-3.5 rounded-md border text-sm font-medium transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: "var(--accent)",
                            color: "var(--accent-ink)",
                            borderColor: "var(--accent)",
                          }
                        : {
                            backgroundColor: "var(--surface)",
                            color: "var(--ink)",
                            borderColor: "var(--border-control)",
                          }
                    }
                  >
                    {acc.institution} · {acc.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 shrink-0">
            <label
              htmlFor="period-select"
              className="block text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--ink-muted)" }}
            >
              Periode Laporan
            </label>
            <select
              id="period-select"
              value={period}
              onChange={(e) => onSelectPeriod(e.target.value as PeriodFilter)}
              className="control-input px-3.5 text-sm font-medium w-full sm:w-52"
            >
              {Object.entries(PERIOD_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Focal Point Summary Ledger */}
      <section className="ledger-card p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div
          className="lg:col-span-6 space-y-2 pb-5 lg:pb-0 lg:pr-6 border-b lg:border-b-0 lg:border-r"
          style={{ borderColor: "var(--divider)" }}
        >
          <p className="text-sm font-medium" style={{ color: "var(--ink-muted)" }}>
            {selectedAccount
              ? `Saldo ${selectedAccount.institution} (${selectedAccount.name})`
              : `Total Saldo Gabungan (${accounts.length} Sumber Akun)`}
          </p>
          <p
            className="font-mono-num font-semibold tracking-tight break-words"
            style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.5rem)" }}
          >
            {formatRupiah(activeBalance)}
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-2 text-sm">
            <span style={{ color: "var(--ink-muted)" }}>
              Arus kas bersih ({PERIOD_LABELS[period]}):
            </span>
            <span
              className="font-mono-num font-semibold px-2.5 py-0.5 rounded"
              style={{
                backgroundColor:
                  totals.netCashflow >= 0 ? "var(--income-bg)" : "var(--expense-bg)",
                color: totals.netCashflow >= 0 ? "var(--income)" : "var(--expense)",
              }}
            >
              {totals.netCashflow >= 0 ? "Surplus +" : "Defisit "}
              {formatRupiah(totals.netCashflow)}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            className="rounded-md p-4 border space-y-1.5"
            style={{
              backgroundColor: "var(--income-bg)",
              borderColor: "var(--divider)",
            }}
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--income)" }}>
              <ArrowInGlyph />
              <span>Total Pemasukan</span>
            </div>
            <p className="font-mono-num text-xl sm:text-2xl font-semibold" style={{ color: "var(--income)" }}>
              {formatRupiah(totals.totalIncome)}
            </p>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              {PERIOD_LABELS[period]} · {selectedAccount ? selectedAccount.institution : "Semua Akun"}
            </p>
          </div>

          <div
            className="rounded-md p-4 border space-y-1.5"
            style={{
              backgroundColor: "var(--expense-bg)",
              borderColor: "var(--divider)",
            }}
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--expense)" }}>
              <ArrowOutGlyph />
              <span>Total Pengeluaran</span>
            </div>
            <p className="font-mono-num text-xl sm:text-2xl font-semibold" style={{ color: "var(--expense)" }}>
              {formatRupiah(totals.totalExpense)}
            </p>
            <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
              {PERIOD_LABELS[period]} · {totals.count} total mutasi
            </p>
          </div>
        </div>
      </section>

      {/* Report 1: Per-Account / Bank Comparison */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold">
              Ringkasan Saldo per Sumber Bank & Akun
            </h2>
            <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
              Pilih salah satu akun untuk melihat laporan khusus bank tersebut, atau kembali ke Semua Akun.
            </p>
          </div>
          {selectedAccountId !== "all" && (
            <button
              type="button"
              onClick={() => onSelectAccountId("all")}
              className="min-h-[44px] px-3 text-sm font-semibold underline"
              style={{ color: "var(--accent)" }}
            >
              Lihat Overall Semua Akun
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {accountSummaries.map(({ account, income, expense, currentBalance, transactionCount }) => {
            const isSelected = selectedAccountId === account.id;
            return (
              <button
                key={account.id}
                type="button"
                onClick={() => onSelectAccountId(isSelected ? "all" : account.id)}
                className="ledger-card p-4 text-left transition-colors space-y-3"
                style={
                  isSelected
                    ? { borderColor: "var(--accent)", borderWidth: "2px" }
                    : undefined
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-base">{account.institution}</p>
                    <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      {account.name} · {ACCOUNT_TYPE_LABELS[account.accountType]}
                    </p>
                  </div>
                  <span
                    className="text-xs px-2 py-0.5 rounded border"
                    style={{
                      borderColor: "var(--divider)",
                      backgroundColor: "var(--muted-surface)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {transactionCount} mutasi
                  </span>
                </div>

                <p className="font-mono-num text-xl font-semibold">
                  {formatRupiah(currentBalance)}
                </p>

                <div
                  className="pt-2 border-t grid grid-cols-2 gap-2 text-xs"
                  style={{ borderColor: "var(--divider)" }}
                >
                  <div>
                    <span style={{ color: "var(--ink-muted)" }}>Masuk ({PERIOD_LABELS[period]}):</span>
                    <p className="font-mono-num font-semibold" style={{ color: "var(--income)" }}>
                      +{formatRupiah(income)}
                    </p>
                  </div>
                  <div>
                    <span style={{ color: "var(--ink-muted)" }}>Keluar ({PERIOD_LABELS[period]}):</span>
                    <p className="font-mono-num font-semibold" style={{ color: "var(--expense)" }}>
                      -{formatRupiah(expense)}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Report 2 & 3: Monthly Cashflow & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 ledger-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-xl font-semibold">
                Bagaimana arus kas masuk dan keluar tiap bulan?
              </h2>
              <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
                Perbandingan 6 bulan terakhir untuk{" "}
                {selectedAccount ? `${selectedAccount.institution} (${selectedAccount.name})` : "semua akun"}.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: "var(--income)" }}
                />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: "var(--expense)" }}
                />
                Pengeluaran
              </span>
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <div
              className="rounded-md border p-6 text-center space-y-3"
              style={{
                backgroundColor: "var(--muted-surface)",
                borderColor: "var(--divider)",
              }}
            >
              <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
                Belum ada transaksi pada cakupan rekening ini untuk digambar ke grafik bulanan.
              </p>
              <button
                type="button"
                onClick={onOpenNewTransaction}
                className="min-h-[44px] px-4 rounded-md text-sm font-semibold"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-ink)",
                }}
              >
                Catat Transaksi Pertama
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 items-end pt-2">
                {monthlySeries.map((point) => {
                  const incHeight = Math.max(4, Math.round((point.income / maxMonthlyValue) * 140));
                  const expHeight = Math.max(4, Math.round((point.expense / maxMonthlyValue) * 140));
                  const isFocused = highlightedMonth?.monthKey === point.monthKey;
                  return (
                    <button
                      key={point.monthKey}
                      type="button"
                      onClick={() => setActiveMonthKey(point.monthKey)}
                      onMouseEnter={() => setActiveMonthKey(point.monthKey)}
                      className="p-2 rounded-md border text-center space-y-2 transition-colors min-h-[44px]"
                      style={{
                        borderColor: isFocused ? "var(--accent)" : "var(--divider)",
                        backgroundColor: isFocused ? "var(--muted-surface)" : "transparent",
                      }}
                    >
                      <div className="h-[148px] flex items-end justify-center gap-2">
                        <div
                          className="w-5 rounded-t"
                          style={{
                            height: `${point.income > 0 ? incHeight : 2}px`,
                            backgroundColor: "var(--income)",
                          }}
                          title={`Pemasukan ${point.label}: ${formatRupiah(point.income)}`}
                        />
                        <div
                          className="w-5 rounded-t"
                          style={{
                            height: `${point.expense > 0 ? expHeight : 2}px`,
                            backgroundColor: "var(--expense)",
                          }}
                          title={`Pengeluaran ${point.label}: ${formatRupiah(point.expense)}`}
                        />
                      </div>
                      <span className="block text-xs font-medium">{point.label}</span>
                    </button>
                  );
                })}
              </div>

              {highlightedMonth && (
                <div
                  className="rounded-md border p-3.5 flex flex-wrap items-center justify-between gap-3 text-sm"
                  style={{
                    backgroundColor: "var(--muted-surface)",
                    borderColor: "var(--divider)",
                  }}
                >
                  <span className="font-semibold">Detail {highlightedMonth.label}:</span>
                  <div className="flex flex-wrap gap-4 font-mono-num text-xs sm:text-sm">
                    <span style={{ color: "var(--income)" }}>
                      Masuk: {formatCompactRupiah(highlightedMonth.income)}
                    </span>
                    <span style={{ color: "var(--expense)" }}>
                      Keluar: {formatCompactRupiah(highlightedMonth.expense)}
                    </span>
                    <span className="font-semibold">
                      Bersih: {formatRupiah(highlightedMonth.net)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 ledger-card p-5 sm:p-6 space-y-4">
          <div className="space-y-3">
            <h2 className="font-serif-display text-xl font-semibold">
              {breakdownType === "expense"
                ? "Ke kategori mana pengeluaran terbesar?"
                : "Dari kategori mana pemasukan terbesar?"}
            </h2>
            <div
              className="grid grid-cols-2 gap-1.5 p-1 rounded-md"
              style={{ backgroundColor: "var(--muted-surface)" }}
            >
              <button
                type="button"
                onClick={() => setBreakdownType("expense")}
                className="min-h-[44px] rounded-md text-xs sm:text-sm font-semibold"
                style={
                  breakdownType === "expense"
                    ? {
                        backgroundColor: "var(--surface)",
                        color: "var(--ink)",
                        border: "1px solid var(--divider)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setBreakdownType("income")}
                className="min-h-[44px] rounded-md text-xs sm:text-sm font-semibold"
                style={
                  breakdownType === "income"
                    ? {
                        backgroundColor: "var(--surface)",
                        color: "var(--ink)",
                        border: "1px solid var(--divider)",
                      }
                    : { color: "var(--ink-muted)" }
                }
              >
                Pemasukan
              </button>
            </div>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div
              className="rounded-md border p-5 text-sm space-y-2"
              style={{
                backgroundColor: "var(--muted-surface)",
                borderColor: "var(--divider)",
              }}
            >
              <p style={{ color: "var(--ink-muted)" }}>
                Tidak ada {breakdownType === "expense" ? "pengeluaran" : "pemasukan"} pada{" "}
                {PERIOD_LABELS[period].toLowerCase()}.
              </p>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {categoryBreakdown.map((item) => {
                const colorMeta = CATEGORY_COLOR_META[item.colorToken] ?? CATEGORY_COLOR_META.slate;
                const barColor = theme === "dark" ? colorMeta.darkHex : colorMeta.lightHex;
                return (
                  <li key={item.categoryId} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium truncate">
                        {item.categoryName}{" "}
                        <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                          ({item.count}x)
                        </span>
                      </span>
                      <span className="font-mono-num font-semibold shrink-0">
                        {formatRupiah(item.total)}{" "}
                        <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                          ({item.percentage.toFixed(0)}%)
                        </span>
                      </span>
                    </div>
                    <div
                      className="h-2.5 w-full rounded-sm overflow-hidden"
                      style={{ backgroundColor: "var(--muted-surface)" }}
                    >
                      <div
                        className="h-full rounded-sm"
                        style={{
                          width: `${Math.max(4, Math.round(item.percentage))}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Transactions Preview */}
      <section className="ledger-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-xl font-semibold">
              Mutasi Terbaru ({PERIOD_LABELS[period]})
            </h2>
            <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
              Menampilkan maksimal 5 catatan terakhir pada filter aktif.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAllTransactions}
            className="min-h-[44px] px-4 rounded-md border text-sm font-semibold"
            style={{ borderColor: "var(--border-control)" }}
          >
            Lihat Semua Mutasi
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div
            className="rounded-md border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: "var(--muted-surface)",
              borderColor: "var(--divider)",
            }}
          >
            <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
              Belum ada transaksi pada periode dan sumber akun ini.
            </p>
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="min-h-[44px] px-4 rounded-md text-sm font-semibold shrink-0"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              Catat Transaksi
            </button>
          </div>
        ) : (
          <ul className="divide-y" style={{ borderColor: "var(--divider)" }}>
            {recentTransactions.map((tx) => {
              const acc = accountMap.get(tx.accountId);
              const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : null;
              return (
                <li
                  key={tx.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium truncate">{tx.description}</p>
                    <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                      {formatDateId(tx.transactionDate)} · {acc ? acc.institution : "Akun dihapus"} ·{" "}
                      {cat ? cat.name : "Tanpa Kategori"}
                    </p>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <span
                      className="font-mono-num font-semibold text-sm sm:text-base"
                      style={{
                        color: tx.type === "income" ? "var(--income)" : "var(--expense)",
                      }}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      className="min-h-[44px] px-3 rounded-md border text-xs font-semibold"
                      style={{ borderColor: "var(--border-control)" }}
                    >
                      Ubah
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
