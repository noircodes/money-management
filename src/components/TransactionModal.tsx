"use client";

import React, { useEffect, useState } from "react";
import { AlertGlyph, CloseGlyph, PlusGlyph } from "@/components/Icons";
import { ACCOUNT_TYPE_LABELS, INSTITUTION_PRESETS } from "@/lib/defaults";
import { formatRupiah, getTodayIso } from "@/lib/format";
import type {
  CreateAccountInput,
  CreateCategoryInput,
  CreateTransactionInput,
} from "@/lib/store/financeStore";
import type {
  Account,
  AccountType,
  Category,
  CategoryColorToken,
  Transaction,
  TransactionType,
} from "@/types/finance";

interface TransactionModalProps {
  onClose: () => void;
  accounts: Account[];
  categories: Category[];
  editingTransaction: Transaction | null;
  defaultAccountId: string | "all";
  onSaveTransaction: (input: CreateTransactionInput, editingId?: string) => Promise<void>;
  onQuickCreateAccount: (input: CreateAccountInput) => Promise<Account>;
  onQuickCreateCategory: (input: CreateCategoryInput) => Promise<Category>;
}

export function TransactionModal({
  onClose,
  accounts,
  categories,
  editingTransaction,
  defaultAccountId,
  onSaveTransaction,
  onQuickCreateAccount,
  onQuickCreateCategory,
}: TransactionModalProps) {
  const initialType: TransactionType = editingTransaction?.type ?? "expense";
  const initialAccountId =
    editingTransaction?.accountId ??
    (defaultAccountId !== "all" && accounts.some((a) => a.id === defaultAccountId)
      ? defaultAccountId
      : accounts[0]?.id ?? "");
  const initialCategoryId =
    editingTransaction !== null
      ? editingTransaction.categoryId ?? ""
      : categories.find((c) => c.type === initialType)?.id ?? "";

  const [type, setType] = useState<TransactionType>(initialType);
  const [amountInput, setAmountInput] = useState(
    editingTransaction ? String(editingTransaction.amount) : ""
  );
  const [accountId, setAccountId] = useState(initialAccountId);
  const [categoryId, setCategoryId] = useState<string>(initialCategoryId);
  const [transactionDate, setTransactionDate] = useState(
    editingTransaction?.transactionDate ?? getTodayIso()
  );
  const [description, setDescription] = useState(editingTransaction?.description ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showNewAccount, setShowNewAccount] = useState(accounts.length === 0);
  const [newInstitution, setNewInstitution] = useState("");
  const [newAccountName, setNewAccountName] = useState("");
  const [newAccountType, setNewAccountType] = useState<AccountType>("bank");
  const [newInitialBalance, setNewInitialBalance] = useState("0");

  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryColor, setNewCategoryColor] = useState<CategoryColorToken>("indigo");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const filteredCategories = categories.filter((c) => c.type === type);
  const parsedAmount = Number(amountInput.replace(/[^0-9.]/g, ""));

  function handleTypeSwitch(nextType: TransactionType) {
    setType(nextType);
    const matching = categories.filter((c) => c.type === nextType);
    if (!matching.some((c) => c.id === categoryId)) {
      setCategoryId(matching[0]?.id ?? "");
    }
  }

  async function handleQuickAccountAdd() {
    if (!newInstitution.trim()) {
      setErrorMsg("Isi nama bank atau sumber dana terlebih dahulu.");
      return;
    }
    setErrorMsg(null);
    try {
      const created = await onQuickCreateAccount({
        institution: newInstitution.trim(),
        name: newAccountName.trim() || `Rekening ${newInstitution.trim()}`,
        accountType: newAccountType,
        initialBalance: Number(newInitialBalance) || 0,
      });
      setAccountId(created.id);
      setNewInstitution("");
      setNewAccountName("");
      setNewInitialBalance("0");
      setShowNewAccount(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menambah akun baru.");
    }
  }

  async function handleQuickCategoryAdd() {
    if (!newCategoryName.trim()) {
      setErrorMsg("Masukkan nama kategori baru.");
      return;
    }
    setErrorMsg(null);
    try {
      const created = await onQuickCreateCategory({
        name: newCategoryName.trim(),
        type,
        colorToken: newCategoryColor,
      });
      setCategoryId(created.id);
      setNewCategoryName("");
      setShowNewCategory(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menambah kategori baru.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!accountId) {
      setErrorMsg("Pilih atau tambahkan sumber akun bank terlebih dahulu.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg("Masukkan nominal lebih dari Rp 0.");
      return;
    }
    if (!transactionDate) {
      setErrorMsg("Pilih tanggal transaksi.");
      return;
    }

    setSubmitting(true);
    try {
      await onSaveTransaction(
        {
          accountId,
          categoryId: categoryId || null,
          type,
          amount: parsedAmount,
          description: description.trim() || (type === "income" ? "Pemasukan" : "Pengeluaran"),
          transactionDate,
        },
        editingTransaction?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 pt-[var(--safe-top)] sm:p-4 bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-xl sm:rounded-lg border p-5 pb-[calc(1.25rem+var(--safe-bottom))] sm:p-6 shadow-xl space-y-5"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--divider)",
          color: "var(--ink)",
        }}
      >
        <div
          className="flex items-center justify-between border-b pb-3"
          style={{ borderColor: "var(--divider)" }}
        >
          <h2 id="tx-modal-title" className="font-serif-display text-xl font-semibold">
            {editingTransaction ? "Ubah Catatan Transaksi" : "Catat Transaksi Baru"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md border"
            style={{ borderColor: "var(--divider)" }}
            aria-label="Tutup dialog"
          >
            <CloseGlyph />
          </button>
        </div>

        {errorMsg && (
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
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            className="grid grid-cols-2 gap-2 p-1 rounded-md"
            style={{ backgroundColor: "var(--muted-surface)" }}
          >
            <button
              type="button"
              onClick={() => handleTypeSwitch("expense")}
              className="min-h-[44px] rounded-md text-sm font-semibold transition-colors"
              style={
                type === "expense"
                  ? {
                      backgroundColor: "var(--expense-bg)",
                      color: "var(--expense)",
                      border: "1px solid var(--expense)",
                    }
                  : { color: "var(--ink-muted)" }
              }
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch("income")}
              className="min-h-[44px] rounded-md text-sm font-semibold transition-colors"
              style={
                type === "income"
                  ? {
                      backgroundColor: "var(--income-bg)",
                      color: "var(--income)",
                      border: "1px solid var(--income)",
                    }
                  : { color: "var(--ink-muted)" }
              }
            >
              Pemasukan
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tx-amount" className="block text-sm font-medium">
              Nominal (Rupiah)
            </label>
            <input
              id="tx-amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              required
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="Contoh: 150000"
              className="control-input w-full px-3.5 font-mono-num text-base"
            />
            {parsedAmount > 0 && (
              <p className="text-xs font-mono-num" style={{ color: "var(--ink-muted)" }}>
                Terbaca: {formatRupiah(parsedAmount)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tx-account" className="block text-sm font-medium">
                Sumber Akun (Bank / E-Wallet / Tunai)
              </label>
              <button
                type="button"
                onClick={() => setShowNewAccount((v) => !v)}
                className="text-xs font-semibold min-h-[32px] px-2 underline"
                style={{ color: "var(--accent)" }}
              >
                {showNewAccount ? "Batal tambah akun" : "+ Tambah akun baru"}
              </button>
            </div>

            {accounts.length > 0 && (
              <select
                id="tx-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="control-input w-full px-3 text-sm"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.institution} ({acc.name})
                  </option>
                ))}
              </select>
            )}

            {showNewAccount && (
              <div
                className="rounded-md border p-3.5 space-y-3"
                style={{
                  backgroundColor: "var(--muted-surface)",
                  borderColor: "var(--divider)",
                }}
              >
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--ink-muted)" }}>
                  Tambah Sumber Bank atau Dompet Baru
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {INSTITUTION_PRESETS.slice(0, 7).map((preset) => (
                    <button
                      key={preset.institution}
                      type="button"
                      onClick={() => {
                        setNewInstitution(preset.institution);
                        setNewAccountType(preset.accountType);
                      }}
                      className="px-2.5 py-1.5 rounded border text-xs font-medium"
                      style={{
                        borderColor: "var(--border-control)",
                        backgroundColor: "var(--surface)",
                      }}
                    >
                      {preset.institution}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newInstitution}
                    onChange={(e) => setNewInstitution(e.target.value)}
                    placeholder="Nama Bank / Sumber (bebas)"
                    className="control-input w-full px-3 text-sm"
                  />
                  <input
                    type="text"
                    value={newAccountName}
                    onChange={(e) => setNewAccountName(e.target.value)}
                    placeholder="Label rekening (mis. Utama)"
                    className="control-input w-full px-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={newAccountType}
                    onChange={(e) => setNewAccountType(e.target.value as AccountType)}
                    className="control-input w-full px-3 text-sm"
                    aria-label="Jenis akun"
                  >
                    {Object.entries(ACCOUNT_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={newInitialBalance}
                    onChange={(e) => setNewInitialBalance(e.target.value)}
                    placeholder="Saldo awal (Rp)"
                    className="control-input w-full px-3 text-sm font-mono-num"
                    aria-label="Saldo awal"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleQuickAccountAdd}
                  className="min-h-[44px] px-4 rounded-md text-sm font-semibold inline-flex items-center gap-1.5"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-ink)",
                  }}
                >
                  <PlusGlyph />
                  <span>Simpan & Pilih Akun Ini</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tx-category" className="block text-sm font-medium">
                Kategori ({type === "income" ? "Pemasukan" : "Pengeluaran"})
              </label>
              <button
                type="button"
                onClick={() => setShowNewCategory((v) => !v)}
                className="text-xs font-semibold min-h-[32px] px-2 underline"
                style={{ color: "var(--accent)" }}
              >
                {showNewCategory ? "Batal tambah kategori" : "+ Tambah kategori bebas"}
              </button>
            </div>

            <select
              id="tx-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="control-input w-full px-3 text-sm"
            >
              <option value="">Tanpa Kategori</option>
              {filteredCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            {showNewCategory && (
              <div
                className="rounded-md border p-3.5 space-y-2.5"
                style={{
                  backgroundColor: "var(--muted-surface)",
                  borderColor: "var(--divider)",
                }}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Nama kategori baru"
                    className="control-input w-full px-3 text-sm"
                  />
                  <select
                    value={newCategoryColor}
                    onChange={(e) => setNewCategoryColor(e.target.value as CategoryColorToken)}
                    className="control-input w-full px-3 text-sm"
                    aria-label="Warna penanda kategori"
                  >
                    <option value="pine">Hijau Hutan</option>
                    <option value="terracotta">Merah Bata</option>
                    <option value="indigo">Biru Tinta</option>
                    <option value="ochre">Kuning Okra</option>
                    <option value="slate">Abu Batu</option>
                    <option value="plum">Ungu Plum</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleQuickCategoryAdd}
                  className="min-h-[44px] px-4 rounded-md text-sm font-semibold inline-flex items-center gap-1.5"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-ink)",
                  }}
                >
                  <PlusGlyph />
                  <span>Tambahkan Kategori</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tx-date" className="block text-sm font-medium">
                Tanggal
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="control-input w-full px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tx-desc" className="block text-sm font-medium">
                Catatan
              </label>
              <input
                id="tx-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mis. Makan siang, gaji, listrik"
                className="control-input w-full px-3 text-sm"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-md border text-sm font-semibold"
              style={{ borderColor: "var(--border-control)" }}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 rounded-md text-sm font-semibold disabled:opacity-60"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              {submitting
                ? "Menyimpan..."
                : editingTransaction
                ? "Simpan Perubahan"
                : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
