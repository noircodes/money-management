import type { AccountType, CategoryColorToken, TransactionType } from "@/types/finance";

export interface StarterCategory {
  name: string;
  type: TransactionType;
  colorToken: CategoryColorToken;
}

export const STARTER_CATEGORIES: StarterCategory[] = [
  { name: "Gaji Utama", type: "income", colorToken: "pine" },
  { name: "Proyek & Freelance", type: "income", colorToken: "indigo" },
  { name: "Bonus & Lainnya", type: "income", colorToken: "ochre" },
  { name: "Makan & Minum", type: "expense", colorToken: "terracotta" },
  { name: "Transportasi", type: "expense", colorToken: "slate" },
  { name: "Tagihan & Utilitas", type: "expense", colorToken: "indigo" },
  { name: "Belanja Kebutuhan", type: "expense", colorToken: "ochre" },
  { name: "Kesehatan", type: "expense", colorToken: "plum" },
];

export interface InstitutionPreset {
  institution: string;
  accountType: AccountType;
}

export const INSTITUTION_PRESETS: InstitutionPreset[] = [
  { institution: "BCA", accountType: "bank" },
  { institution: "Mandiri", accountType: "bank" },
  { institution: "BNI", accountType: "bank" },
  { institution: "BRI", accountType: "bank" },
  { institution: "BSI", accountType: "bank" },
  { institution: "CIMB Niaga", accountType: "bank" },
  { institution: "Bank Jago", accountType: "bank" },
  { institution: "SeaBank", accountType: "bank" },
  { institution: "Jenius (BTPN)", accountType: "bank" },
  { institution: "GoPay", accountType: "ewallet" },
  { institution: "OVO", accountType: "ewallet" },
  { institution: "DANA", accountType: "ewallet" },
  { institution: "ShopeePay", accountType: "ewallet" },
  { institution: "Dompet Tunai", accountType: "cash" },
];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  bank: "Rekening Bank",
  ewallet: "E-Wallet",
  cash: "Uang Tunai",
  other: "Sumber Lainnya",
};

export const CATEGORY_COLOR_META: Record<
  CategoryColorToken,
  { label: string; lightHex: string; darkHex: string }
> = {
  pine: { label: "Hijau Hutan", lightHex: "#166534", darkHex: "#4ADE80" },
  terracotta: { label: "Merah Bata", lightHex: "#B42318", darkHex: "#FCA5A5" },
  indigo: { label: "Biru Tinta", lightHex: "#1E40AF", darkHex: "#93C5FD" },
  ochre: { label: "Kuning Okra", lightHex: "#92400E", darkHex: "#FCD34D" },
  slate: { label: "Abu Batu", lightHex: "#475569", darkHex: "#CBD5E1" },
  plum: { label: "Ungu Plum", lightHex: "#6B21A8", darkHex: "#D8B4FE" },
};
