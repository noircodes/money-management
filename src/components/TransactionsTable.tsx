"use client";

import React, { useMemo, useState } from "react";
import { PlusGlyph } from "@/components/Icons";
import { formatDateId, formatRupiah } from "@/lib/format";
import { filterTransactionsByPeriod, filterTransactionsByScope } from "@/lib/reports";
import type {
  Account,
  Category,
  PeriodFilter,
  Transaction,
  TransactionType,
} from "@/types/finance";

interface TransactionsTableProps {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  selectedAccountId: string | "all";
  onSelectAccountId: (id: string | "all") => void;
  period: PeriodFilter;
  onSelectPeriod: (period: PeriodFilter) => void;
  onOpenNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => Promise<void>;
}

export function TransactionsTable({
  accounts,
  categories,
  transactions,
  selectedAccountId,
  onSelectAccountId,
  period,
  onSelectPeriod,
  onOpenNewTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: TransactionsTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    const byPeriod = filterTransactionsByPeriod(transactions, period);
    const byScope = filterTransactionsByScope(byPeriod, selectedAccountId);
    const query = searchQuery.trim().toLowerCase();

    return byScope.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (!query) return true;
      const acc = accountMap.get(tx.accountId);
      const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : null;
      const haystack = `${tx.description} ${acc?.institution ?? ""} ${acc?.name ?? ""} ${cat?.name ?? ""}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [transactions, period, selectedAccountId, typeFilter, searchQuery, accountMap, categoryMap]);

  async function handleConfirmDelete(id: string) {
    setDeletingId(id);
    try {
      await onDeleteTransaction(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="ledger-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-2xl font-semibold">Riwayat Transaksi</h2>
            <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
              Telusuri catatan pemasukan dan pengeluaran berdasarkan rekening, tipe, atau kata kunci.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="min-h-[44px] px-4 rounded-md text-sm font-semibold inline-flex items-center gap-2"
            style={{
              backgroundColor: "var(--accent)",
              color: "var(--accent-ink)",
            }}
          >
            <PlusGlyph />
            <span>Catat Transaksi</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari catatan, bank, kategori..."
            aria-label="Cari transaksi"
            className="control-input px-3 text-sm"
          />

          <select
            value={selectedAccountId}
            onChange={(e) => onSelectAccountId(e.target.value)}
            aria-label="Filter sumber rekening"
            className="control-input px-3 text-sm"
          >
            <option value="all">Semua Akun (Overall)</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.institution} · {acc.name}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | TransactionType)}
            aria-label="Filter jenis transaksi"
            className="control-input px-3 text-sm"
          >
            <option value="all">Semua Jenis</option>
            <option value="income">Hanya Pemasukan</option>
            <option value="expense">Hanya Pengeluaran</option>
          </select>

          <select
            value={period}
            onChange={(e) => onSelectPeriod(e.target.value as PeriodFilter)}
            aria-label="Filter periode"
            className="control-input px-3 text-sm"
          >
            <option value="this_month">Bulan Ini</option>
            <option value="last_month">Bulan Lalu</option>
            <option value="last_3_months">3 Bulan Terakhir</option>
            <option value="all">Semua Waktu</option>
          </select>
        </div>
      </section>

      {filtered.length === 0 ? (
        <section className="ledger-card p-6 sm:p-10 text-center space-y-3">
          <p className="font-semibold">Tidak ada transaksi yang cocok dengan filter ini</p>
          <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
            Ubah kata kunci pencarian, periode, atau tambahkan catatan baru.
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-2.5">
            {(searchQuery || typeFilter !== "all" || selectedAccountId !== "all" || period !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setTypeFilter("all");
                  onSelectAccountId("all");
                  onSelectPeriod("all");
                }}
                className="min-h-[44px] px-4 rounded-md border text-sm font-semibold"
                style={{ borderColor: "var(--border-control)" }}
              >
                Reset Filter
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="min-h-[44px] px-4 rounded-md text-sm font-semibold"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              Catat Transaksi Baru
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Mobile stacked cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((tx) => {
              const acc = accountMap.get(tx.accountId);
              const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : null;
              return (
                <article key={tx.id} className="ledger-card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold break-words">{tx.description}</p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--ink-muted)" }}>
                        {formatDateId(tx.transactionDate)} · {acc ? `${acc.institution} (${acc.name})` : "Akun dihapus"}
                      </p>
                    </div>
                    <span
                      className="font-mono-num font-semibold text-sm shrink-0"
                      style={{
                        color: tx.type === "income" ? "var(--income)" : "var(--expense)",
                      }}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: "var(--divider)" }}>
                    <span
                      className="text-xs px-2.5 py-1 rounded border"
                      style={{
                        borderColor: "var(--divider)",
                        backgroundColor: "var(--muted-surface)",
                      }}
                    >
                      {cat ? cat.name : "Tanpa Kategori"}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        className="min-h-[44px] px-3 rounded-md border text-xs font-semibold"
                        style={{ borderColor: "var(--border-control)" }}
                      >
                        Ubah
                      </button>
                      {confirmDeleteId === tx.id ? (
                        <button
                          type="button"
                          disabled={deletingId === tx.id}
                          onClick={() => handleConfirmDelete(tx.id)}
                          className="min-h-[44px] px-3 rounded-md text-xs font-semibold"
                          style={{
                            backgroundColor: "var(--expense-bg)",
                            color: "var(--expense)",
                            border: "1px solid var(--expense)",
                          }}
                        >
                          {deletingId === tx.id ? "Menghapus..." : "Konfirmasi Hapus"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(tx.id)}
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
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop ledger table */}
          <div className="hidden md:block ledger-card overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="border-b text-xs font-semibold uppercase tracking-wider"
                  style={{
                    backgroundColor: "var(--muted-surface)",
                    borderColor: "var(--divider)",
                    color: "var(--ink-muted)",
                  }}
                >
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Catatan & Kategori</th>
                  <th className="py-3.5 px-4">Sumber Bank / Akun</th>
                  <th className="py-3.5 px-4 text-right">Nominal</th>
                  <th className="py-3.5 px-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm" style={{ borderColor: "var(--divider)" }}>
                {filtered.map((tx) => {
                  const acc = accountMap.get(tx.accountId);
                  const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : null;
                  return (
                    <tr key={tx.id}>
                      <td className="py-3.5 px-4 whitespace-nowrap" style={{ color: "var(--ink-muted)" }}>
                        {formatDateId(tx.transactionDate)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium">{tx.description}</p>
                        <p className="text-xs" style={{ color: "var(--ink-muted)" }}>
                          {cat ? cat.name : "Tanpa Kategori"} ·{" "}
                          {tx.type === "income" ? "Pemasukan" : "Pengeluaran"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        {acc ? `${acc.institution} (${acc.name})` : "Akun dihapus"}
                      </td>
                      <td
                        className="py-3.5 px-4 text-right font-mono-num font-semibold whitespace-nowrap"
                        style={{
                          color: tx.type === "income" ? "var(--income)" : "var(--expense)",
                        }}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatRupiah(tx.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            className="min-h-[44px] px-3 rounded-md border text-xs font-semibold"
                            style={{ borderColor: "var(--border-control)" }}
                          >
                            Ubah
                          </button>
                          {confirmDeleteId === tx.id ? (
                            <button
                              type="button"
                              disabled={deletingId === tx.id}
                              onClick={() => handleConfirmDelete(tx.id)}
                              className="min-h-[44px] px-3 rounded-md text-xs font-semibold"
                              style={{
                                backgroundColor: "var(--expense-bg)",
                                color: "var(--expense)",
                                border: "1px solid var(--expense)",
                              }}
                            >
                              {deletingId === tx.id ? "Menghapus..." : "Yakin Hapus?"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
