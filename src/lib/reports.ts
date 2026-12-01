import { getMonthKey, getMonthLabel } from "@/lib/format";
import type {
  Account,
  AccountSummary,
  Category,
  CategoryBreakdownItem,
  MonthlyCashflowPoint,
  PeriodFilter,
  Transaction,
  TransactionType,
} from "@/types/finance";

export function filterTransactionsByPeriod(
  transactions: Transaction[],
  period: PeriodFilter,
  referenceDate: Date = new Date()
): Transaction[] {
  if (period === "all") return transactions;

  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  if (period === "this_month") {
    const key = `${year}-${String(month + 1).padStart(2, "0")}`;
    return transactions.filter((tx) => tx.transactionDate.startsWith(key));
  }

  if (period === "last_month") {
    const prev = new Date(year, month - 1, 1);
    const key = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
    return transactions.filter((tx) => tx.transactionDate.startsWith(key));
  }

  // last_3_months includes current month and two preceding calendar months
  const start = new Date(year, month - 2, 1);
  const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-01`;
  return transactions.filter((tx) => tx.transactionDate >= startKey);
}

export function filterTransactionsByScope(
  transactions: Transaction[],
  accountId: string | "all"
): Transaction[] {
  if (accountId === "all") return transactions;
  return transactions.filter((tx) => tx.accountId === accountId);
}

export function computeBalanceForAccount(
  account: Account,
  allTransactions: Transaction[]
): number {
  let balance = account.initialBalance;
  for (const tx of allTransactions) {
    if (tx.accountId !== account.id) continue;
    balance += tx.type === "income" ? tx.amount : -tx.amount;
  }
  return balance;
}

export function computeAccountSummaries(
  accounts: Account[],
  allTransactions: Transaction[],
  periodTransactions: Transaction[]
): AccountSummary[] {
  return accounts.map((account) => {
    let income = 0;
    let expense = 0;
    let transactionCount = 0;

    for (const tx of periodTransactions) {
      if (tx.accountId !== account.id) continue;
      transactionCount += 1;
      if (tx.type === "income") {
        income += tx.amount;
      } else {
        expense += tx.amount;
      }
    }

    return {
      account,
      income,
      expense,
      currentBalance: computeBalanceForAccount(account, allTransactions),
      transactionCount,
    };
  });
}

export function computeTotals(transactions: Transaction[]) {
  let totalIncome = 0;
  let totalExpense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
    }
  }
  return {
    totalIncome,
    totalExpense,
    netCashflow: totalIncome - totalExpense,
    count: transactions.length,
  };
}

export function computeCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  type: TransactionType
): CategoryBreakdownItem[] {
  const categoryMap = new Map<string, Category>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat);
  }

  const totals = new Map<string, { name: string; colorToken: Category["colorToken"]; total: number; count: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== type) continue;
    grandTotal += tx.amount;
    const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined;
    const key = cat ? cat.id : "uncategorized";
    const existing = totals.get(key);
    if (existing) {
      existing.total += tx.amount;
      existing.count += 1;
    } else {
      totals.set(key, {
        name: cat ? cat.name : "Tanpa Kategori",
        colorToken: cat ? cat.colorToken : "slate",
        total: tx.amount,
        count: 1,
      });
    }
  }

  return Array.from(totals.entries())
    .map(([categoryId, item]) => ({
      categoryId,
      categoryName: item.name,
      colorToken: item.colorToken,
      total: item.total,
      percentage: grandTotal > 0 ? (item.total / grandTotal) * 100 : 0,
      count: item.count,
    }))
    .sort((a, b) => b.total - a.total);
}

export function computeMonthlyCashflow(
  transactions: Transaction[],
  maxMonths = 6
): MonthlyCashflowPoint[] {
  const buckets = new Map<string, { income: number; expense: number }>();

  for (const tx of transactions) {
    const key = getMonthKey(tx.transactionDate);
    const current = buckets.get(key) ?? { income: 0, expense: 0 };
    if (tx.type === "income") {
      current.income += tx.amount;
    } else {
      current.expense += tx.amount;
    }
    buckets.set(key, current);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxMonths)
    .map(([monthKey, val]) => ({
      monthKey,
      label: getMonthLabel(monthKey),
      income: val.income,
      expense: val.expense,
      net: val.income - val.expense,
    }));
}
