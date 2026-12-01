"use client";

import React, { useMemo, useState } from "react";
import { AlertGlyph, PlusGlyph } from "@/components/Icons";
import { useTheme } from "@/components/ThemeProvider";
import {
  ACCOUNT_TYPE_LABELS,
  CATEGORY_COLOR_META,
  INSTITUTION_PRESETS,
} from "@/lib/defaults";
import { formatRupiah } from "@/lib/format";
import { computeBalanceForAccount } from "@/lib/reports";
import type { CreateAccountInput, CreateCategoryInput } from "@/lib/store/financeStore";
import type {
  Account,
  AccountType,
  Category,
  CategoryColorToken,
  Transaction,
  TransactionType,
} from "@/types/finance";

interface ManageAccountsCategoriesProps {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  onCreateAccount: (input: CreateAccountInput) => Promise<Account>;
  onDeleteAccount: (accountId: string) => Promise<void>;
  onCreateCategory: (input: CreateCategoryInput) => Promise<Category>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
}

export function ManageAccountsCategories({
  accounts,
  categories,
  transactions,
  onCreateAccount,
  onDeleteAccount,
  onCreateCategory,
  onDeleteCategory,
}: ManageAccountsCategoriesProps) {
  const { theme } = useTheme();

  const [institution, setInstitution] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("bank");
  const [initialBalance, setInitialBalance] = useState("0");
  const [accSubmitting, setAccSubmitting] = useState(false);
  const [accError, setAccError] = useState<string | null>(null);
  const [confirmDeleteAcc, setConfirmDeleteAcc] = useState<string | null>(null);

  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<TransactionType>("expense");
  const [catColor, setCatColor] = useState<CategoryColorToken>("terracotta");
  const [catSubmitting, setCatSubmitting] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === "income"),
    [categories]
  );
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories]
  );

  async function handleAccountSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAccError(null);
    if (!institution.trim()) {
      setAccError("Masukkan nama bank, e-wallet, atau sumber dana.");
      return;
    }
    setAccSubmitting(true);
    try {
      await onCreateAccount({
        institution: institution.trim(),
        name: accountName.trim() || `Rekening ${institution.trim()}`,
        accountType,
        initialBalance: Number(initialBalance) || 0,
      });
      setInstitution("");
      setAccountName("");
      setInitialBalance("0");
    } catch (err) {
      setAccError(err instanceof Error ? err.message : "Gagal menyimpan sumber akun.");
    } finally {
      setAccSubmitting(false);
    }
  }

  async function handleCategorySubmit(e: React.FormEvent) {
    e.preventDefault();
    setCatError(null);
    if (!catName.trim()) {
      setCatError("Masukkan nama kategori baru.");
      return;
    }
    if (
      categories.some(
        (c) =>
          c.type === catType && c.name.trim().toLowerCase() === catName.trim().toLowerCase()
      )
    ) {
      setCatError("Kategori dengan nama dan jenis tersebut sudah ada.");
      return;
    }
    setCatSubmitting(true);
    try {
      await onCreateCategory({
        name: catName.trim(),
        type: catType,
        colorToken: catColor,
      });
      setCatName("");
    } catch (err) {
      setCatError(err instanceof Error ? err.message : "Gagal menambah kategori.");
    } finally {
      setCatSubmitting(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Section 1: Bank & Wallet Sources */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 ledger-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold">
              Tambah Sumber Bank & Akun
            </h2>
            <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>
              Pilih salah satu bank/e-wallet populer atau ketik sendiri nama bank mana saja.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {INSTITUTION_PRESETS.map((preset) => (
              <button
                key={preset.institution}
                type="button"
                onClick={() => {
                  setInstitution(preset.institution);
                  setAccountType(preset.accountType);
                }}
                className="min-h-[36px] px-2.5 rounded border text-xs font-medium transition-colors"
                style={{
                  borderColor:
                    institution === preset.institution
                      ? "var(--accent)"
                      : "var(--border-control)",
                  backgroundColor:
                    institution === preset.institution ? "var(--muted-surface)" : "var(--surface)",
                }}
              >
                {preset.institution}
              </button>
            ))}
          </div>

          {accError && (
            <div
              role="alert"
              className="rounded-md border p-3 text-sm flex items-start gap-2"
              style={{
                backgroundColor: "var(--expense-bg)",
                borderColor: "var(--expense)",
                color: "var(--expense)",
              }}
            >
              <AlertGlyph className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{accError}</span>
            </div>
          )}

          <form onSubmit={handleAccountSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="acc-institution" className="block text-sm font-medium">
                Nama Bank / Sumber Dana
              </label>
              <input
                id="acc-institution"
                type="text"
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="Contoh: BCA, Mandiri, Bank Daerah, PayPal"
                className="control-input w-full px-3 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="acc-label" className="block text-sm font-medium">
                Label Rekening
              </label>
              <input
                id="acc-label"
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Mis. Tabungan Gaji, Operasional"
                className="control-input w-full px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="acc-type" className="block text-sm font-medium">
                  Jenis Akun
                </label>
                <select
                  id="acc-type"
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value as AccountType)}
                  className="control-input w-full px-3 text-sm"
                >
                  {Object.entries(ACCOUNT_TYPE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="acc-initial" className="block text-sm font-medium">
                  Saldo Awal (Rp)
                </label>
                <input
                  id="acc-initial"
                  type="number"
                  value={initialBalance}
                  onChange={(e) => setInitialBalance(e.target.value)}
                  className="control-input w-full px-3 text-sm font-mono-num"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={accSubmitting}
              className="w-full min-h-[44px] rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              <PlusGlyph />
              <span>{accSubmitting ? "Menyimpan..." : "Tambahkan Sumber Akun"}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 ledger-card p-5 sm:p-6 space-y-4">
          <h3 className="font-serif-display text-xl font-semibold">
            Daftar Sumber Akun Anda ({accounts.length})
          </h3>
          {accounts.length === 0 ? (
            <div
              className="rounded-md border p-5 text-sm"
              style={{
                backgroundColor: "var(--muted-surface)",
                borderColor: "var(--divider)",
                color: "var(--ink-muted)",
              }}
            >
              Belum ada sumber rekening atau dompet. Gunakan formulir di samping untuk menambahkan
              rekening bank pertama Anda.
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: "var(--divider)" }}>
              {accounts.map((acc) => {
                const balance = computeBalanceForAccount(acc, transactions);
                const txCount = transactions.filter((t) => t.accountId === acc.id).length;
                return (
                  <li
                    key={acc.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold">
                        {acc.institution} · {acc.name}
                      </p>
                      <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                        {ACCOUNT_TYPE_LABELS[acc.accountType]} · Saldo awal{" "}
                        {formatRupiah(acc.initialBalance)} · {txCount} transaksi
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span className="font-mono-num font-semibold">{formatRupiah(balance)}</span>
                      {confirmDeleteAcc === acc.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteAccount(acc.id);
                              setConfirmDeleteAcc(null);
                            }}
                            className="min-h-[44px] px-3 rounded-md text-xs font-semibold"
                            style={{
                              backgroundColor: "var(--expense-bg)",
                              color: "var(--expense)",
                              border: "1px solid var(--expense)",
                            }}
                          >
                            Hapus Akun & Mutasinya
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAcc(null)}
                            className="min-h-[44px] px-2.5 rounded-md border text-xs font-medium"
                            style={{ borderColor: "var(--border-control)" }}
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAcc(acc.id)}
                          className="min-h-[44px] px-3 rounded-md border text-xs font-semibold"
                          style={{
                            borderColor: "var(--border-control)",
                            color: "var(--expense)",
                          }}
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Section 2: Custom Categories */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 ledger-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold">
              Tambah Kategori Bebas
            </h2>
            <p className="text-sm mt-1" style={{ color: "var(--ink-muted)" }}>
              Buat kategori apa saja sesuai kebutuhan pencatatan pemasukan atau pengeluaran Anda.
            </p>
          </div>

          {catError && (
            <div
              role="alert"
              className="rounded-md border p-3 text-sm flex items-start gap-2"
              style={{
                backgroundColor: "var(--expense-bg)",
                borderColor: "var(--expense)",
                color: "var(--expense)",
              }}
            >
              <AlertGlyph className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{catError}</span>
            </div>
          )}

          <form onSubmit={handleCategorySubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label htmlFor="cat-name" className="block text-sm font-medium">
                Nama Kategori
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Mis. Cicilan, Dividen, Hobi, Donasi"
                className="control-input w-full px-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="cat-type" className="block text-sm font-medium">
                  Jenis Arus Kas
                </label>
                <select
                  id="cat-type"
                  value={catType}
                  onChange={(e) => setCatType(e.target.value as TransactionType)}
                  className="control-input w-full px-3 text-sm"
                >
                  <option value="expense">Pengeluaran</option>
                  <option value="income">Pemasukan</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cat-color" className="block text-sm font-medium">
                  Penanda Warna Grafik
                </label>
                <select
                  id="cat-color"
                  value={catColor}
                  onChange={(e) => setCatColor(e.target.value as CategoryColorToken)}
                  className="control-input w-full px-3 text-sm"
                >
                  {Object.entries(CATEGORY_COLOR_META).map(([token, meta]) => (
                    <option key={token} value={token}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={catSubmitting}
              className="w-full min-h-[44px] rounded-md text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              <PlusGlyph />
              <span>{catSubmitting ? "Menambahkan..." : "Tambahkan Kategori"}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { title: "Kategori Pengeluaran", items: expenseCategories },
            { title: "Kategori Pemasukan", items: incomeCategories },
          ].map((group) => (
            <div key={group.title} className="ledger-card p-5 space-y-3">
              <h3 className="font-serif-display text-lg font-semibold">
                {group.title} ({group.items.length})
              </h3>
              {group.items.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
                  Belum ada kategori pada kelompok ini.
                </p>
              ) : (
                <ul className="divide-y" style={{ borderColor: "var(--divider)" }}>
                  {group.items.map((cat) => {
                    const meta = CATEGORY_COLOR_META[cat.colorToken] ?? CATEGORY_COLOR_META.slate;
                    const dotColor = theme === "dark" ? meta.darkHex : meta.lightHex;
                    return (
                      <li key={cat.id} className="py-2.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-medium min-w-0 truncate">
                          <span
                            className="h-2.5 w-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: dotColor }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{cat.name}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat.id)}
                          className="min-h-[40px] px-2.5 rounded border text-xs font-medium shrink-0"
                          style={{
                            borderColor: "var(--border-control)",
                            color: "var(--expense)",
                          }}
                        >
                          Hapus
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
