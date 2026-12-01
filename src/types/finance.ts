export type AccountType = "bank" | "ewallet" | "cash" | "other";
export type TransactionType = "income" | "expense";
export type PeriodFilter = "this_month" | "last_month" | "last_3_months" | "all";
export type CategoryColorToken = "pine" | "terracotta" | "indigo" | "ochre" | "slate" | "plum";

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  provider: "email" | "google" | "local";
}

export interface Account {
  id: string;
  userId: string;
  name: string;
  institution: string;
  accountType: AccountType;
  initialBalance: number;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  colorToken: CategoryColorToken;
  isDefault: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  transactionDate: string;
  createdAt: string;
}

export interface AccountSummary {
  account: Account;
  income: number;
  expense: number;
  currentBalance: number;
  transactionCount: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  colorToken: CategoryColorToken;
  total: number;
  percentage: number;
  count: number;
}

export interface MonthlyCashflowPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}
