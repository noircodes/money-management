import { STARTER_CATEGORIES } from "@/lib/defaults";
import { getTodayIso } from "@/lib/format";
import {
  ANDROID_OAUTH_REDIRECT,
  isNativePlatform,
  openOAuthInSystemBrowser,
} from "@/lib/mobile/capacitorBridge";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type {
  Account,
  AccountType,
  Category,
  CategoryColorToken,
  Transaction,
  TransactionType,
  UserSession,
} from "@/types/finance";

export interface LedgerData {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
}

export interface CreateAccountInput {
  name: string;
  institution: string;
  accountType: AccountType;
  initialBalance: number;
}

export interface CreateCategoryInput {
  name: string;
  type: TransactionType;
  colorToken: CategoryColorToken;
}

export interface CreateTransactionInput {
  accountId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  transactionDate: string;
}

const LOCAL_USERS_KEY = "cashflow_local_users_v1";
const LOCAL_SESSION_KEY = "cashflow_local_session_v1";
const LOCAL_LEDGER_PREFIX = "cashflow_local_ledger_v1_";

interface LocalUserRecord {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return btoa(password);
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function buildStarterCategories(userId: string): Category[] {
  const now = new Date().toISOString();
  return STARTER_CATEGORIES.map((item) => ({
    id: generateId(),
    userId,
    name: item.name,
    type: item.type,
    colorToken: item.colorToken,
    isDefault: true,
    createdAt: now,
  }));
}

function mapSupabaseAccount(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    institution: String(row.institution),
    accountType: row.account_type as AccountType,
    initialBalance: Number(row.initial_balance ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapSupabaseCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    type: row.type as TransactionType,
    colorToken: (row.color_token as CategoryColorToken) ?? "slate",
    isDefault: Boolean(row.is_default),
    createdAt: String(row.created_at),
  };
}

function mapSupabaseTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    accountId: String(row.account_id),
    categoryId: row.category_id ? String(row.category_id) : null,
    type: row.type as TransactionType,
    amount: Number(row.amount ?? 0),
    description: String(row.description ?? ""),
    transactionDate: String(row.transaction_date),
    createdAt: String(row.created_at),
  };
}

export function isCloudMode(): boolean {
  return isSupabaseConfigured();
}

export async function getActiveSession(): Promise<UserSession | null> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    const provider = data.user.app_metadata?.provider === "google" ? "google" : "email";
    const fullName =
      (data.user.user_metadata?.full_name as string | undefined) ||
      (data.user.user_metadata?.name as string | undefined) ||
      data.user.email?.split("@")[0] ||
      "Pengguna";
    return {
      id: data.user.id,
      email: data.user.email ?? "",
      fullName,
      provider,
    };
  }

  return readJson<UserSession | null>(LOCAL_SESSION_KEY, null);
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<UserSession> {
  const normalizedEmail = email.trim().toLowerCase();
  const supabase = getSupabaseBrowserClient();

  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error("Sesi pengguna tidak ditemukan.");
    return {
      id: data.user.id,
      email: data.user.email ?? normalizedEmail,
      fullName:
        (data.user.user_metadata?.full_name as string | undefined) ||
        normalizedEmail.split("@")[0],
      provider: "email",
    };
  }

  const users = readJson<LocalUserRecord[]>(LOCAL_USERS_KEY, []);
  const found = users.find((u) => u.email === normalizedEmail);
  if (!found) {
    throw new Error("Email belum terdaftar di penyimpanan browser ini. Silakan daftar terlebih dahulu.");
  }
  const hashed = await hashPassword(password);
  if (found.passwordHash !== hashed) {
    throw new Error("Kata sandi tidak cocok.");
  }
  const session: UserSession = {
    id: found.id,
    email: found.email,
    fullName: found.fullName,
    provider: "local",
  };
  writeJson(LOCAL_SESSION_KEY, session);
  return session;
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  fullName: string
): Promise<{ session: UserSession | null; needsConfirmation: boolean }> {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = fullName.trim() || normalizedEmail.split("@")[0];
  const supabase = getSupabaseBrowserClient();

  if (supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: { full_name: cleanName },
        emailRedirectTo:
          typeof window !== "undefined"
            ? isNativePlatform()
              ? ANDROID_OAUTH_REDIRECT
              : `${window.location.origin}/auth/callback`
            : undefined,
      },
    });
    if (error) throw new Error(error.message);
    if (data.user && data.session) {
      return {
        session: {
          id: data.user.id,
          email: data.user.email ?? normalizedEmail,
          fullName: cleanName,
          provider: "email",
        },
        needsConfirmation: false,
      };
    }
    return { session: null, needsConfirmation: true };
  }

  const users = readJson<LocalUserRecord[]>(LOCAL_USERS_KEY, []);
  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error("Email ini sudah terdaftar. Silakan masuk dengan kata sandi Anda.");
  }
  const newUser: LocalUserRecord = {
    id: generateId(),
    email: normalizedEmail,
    fullName: cleanName,
    passwordHash: await hashPassword(password),
  };
  writeJson(LOCAL_USERS_KEY, [...users, newUser]);

  const session: UserSession = {
    id: newUser.id,
    email: newUser.email,
    fullName: newUser.fullName,
    provider: "local",
  };
  writeJson(LOCAL_SESSION_KEY, session);
  return { session, needsConfirmation: false };
}

export async function signInWithGoogleOAuth(): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }
  if (isNativePlatform()) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: ANDROID_OAUTH_REDIRECT,
        skipBrowserRedirect: true,
      },
    });
    if (error) throw new Error(error.message);
    if (!data?.url) throw new Error("URL autentikasi Google tidak tersedia.");
    await openOAuthInSystemBrowser(data.url);
    return;
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  if (error) throw new Error(error.message);
}

export async function exchangeOAuthCode(code: string): Promise<UserSession> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Sesi pengguna tidak ditemukan.");
  const provider = data.user.app_metadata?.provider === "google" ? "google" : "email";
  const fullName =
    (data.user.user_metadata?.full_name as string | undefined) ||
    (data.user.user_metadata?.name as string | undefined) ||
    data.user.email?.split("@")[0] ||
    "Pengguna";
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    fullName,
    provider,
  };
}

export async function signInLocalPreviewAccount(): Promise<UserSession> {
  const demoId = "local-preview-user";
  const users = readJson<LocalUserRecord[]>(LOCAL_USERS_KEY, []);
  if (!users.some((u) => u.id === demoId)) {
    const demoUser: LocalUserRecord = {
      id: demoId,
      email: "catatan@lokal.id",
      fullName: "Pengguna Lokal",
      passwordHash: await hashPassword("lokal-preview"),
    };
    writeJson(LOCAL_USERS_KEY, [...users, demoUser]);
  }
  const session: UserSession = {
    id: demoId,
    email: "catatan@lokal.id",
    fullName: "Pengguna Lokal",
    provider: "local",
  };
  writeJson(LOCAL_SESSION_KEY, session);
  return session;
}

export async function signOutSession(): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    await supabase.auth.signOut();
    return;
  }
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
  }
}

function getLocalLedger(userId: string): LedgerData {
  const existing = readJson<LedgerData | null>(`${LOCAL_LEDGER_PREFIX}${userId}`, null);
  if (existing) return existing;

  const initial: LedgerData = {
    accounts: [],
    categories: buildStarterCategories(userId),
    transactions: [],
  };
  writeJson(`${LOCAL_LEDGER_PREFIX}${userId}`, initial);
  return initial;
}

function saveLocalLedger(userId: string, ledger: LedgerData): void {
  writeJson(`${LOCAL_LEDGER_PREFIX}${userId}`, ledger);
}

export async function loadUserLedger(userId: string): Promise<LedgerData> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return getLocalLedger(userId);
  }

  const [accRes, catRes, txRes] = await Promise.all([
    supabase.from("accounts").select("*").order("created_at", { ascending: true }),
    supabase.from("categories").select("*").order("created_at", { ascending: true }),
    supabase
      .from("transactions")
      .select("*")
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);

  if (accRes.error) throw new Error(accRes.error.message);
  if (catRes.error) throw new Error(catRes.error.message);
  if (txRes.error) throw new Error(txRes.error.message);

  let categories = (catRes.data ?? []).map(mapSupabaseCategory);

  // Seed starter categories once for a brand-new cloud user
  if (categories.length === 0) {
    const payload = STARTER_CATEGORIES.map((item) => ({
      user_id: userId,
      name: item.name,
      type: item.type,
      color_token: item.colorToken,
      is_default: true,
    }));
    const { data: insertedCats, error: seedError } = await supabase
      .from("categories")
      .insert(payload)
      .select("*");
    if (!seedError && insertedCats) {
      categories = insertedCats.map(mapSupabaseCategory);
    }
  }

  return {
    accounts: (accRes.data ?? []).map(mapSupabaseAccount),
    categories,
    transactions: (txRes.data ?? []).map(mapSupabaseTransaction),
  };
}

export async function createAccountRecord(
  userId: string,
  input: CreateAccountInput
): Promise<Account> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("accounts")
      .insert({
        user_id: userId,
        name: input.name.trim(),
        institution: input.institution.trim(),
        account_type: input.accountType,
        initial_balance: input.initialBalance,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseAccount(data);
  }

  const ledger = getLocalLedger(userId);
  const created: Account = {
    id: generateId(),
    userId,
    name: input.name.trim(),
    institution: input.institution.trim(),
    accountType: input.accountType,
    initialBalance: input.initialBalance,
    createdAt: new Date().toISOString(),
  };
  saveLocalLedger(userId, { ...ledger, accounts: [...ledger.accounts, created] });
  return created;
}

export async function deleteAccountRecord(userId: string, accountId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.from("accounts").delete().eq("id", accountId);
    if (error) throw new Error(error.message);
    return;
  }

  const ledger = getLocalLedger(userId);
  saveLocalLedger(userId, {
    ...ledger,
    accounts: ledger.accounts.filter((a) => a.id !== accountId),
    transactions: ledger.transactions.filter((t) => t.accountId !== accountId),
  });
}

export async function createCategoryRecord(
  userId: string,
  input: CreateCategoryInput
): Promise<Category> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: userId,
        name: input.name.trim(),
        type: input.type,
        color_token: input.colorToken,
        is_default: false,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseCategory(data);
  }

  const ledger = getLocalLedger(userId);
  const created: Category = {
    id: generateId(),
    userId,
    name: input.name.trim(),
    type: input.type,
    colorToken: input.colorToken,
    isDefault: false,
    createdAt: new Date().toISOString(),
  };
  saveLocalLedger(userId, { ...ledger, categories: [...ledger.categories, created] });
  return created;
}

export async function deleteCategoryRecord(userId: string, categoryId: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.from("categories").delete().eq("id", categoryId);
    if (error) throw new Error(error.message);
    return;
  }

  const ledger = getLocalLedger(userId);
  saveLocalLedger(userId, {
    ...ledger,
    categories: ledger.categories.filter((c) => c.id !== categoryId),
    transactions: ledger.transactions.map((t) =>
      t.categoryId === categoryId ? { ...t, categoryId: null } : t
    ),
  });
}

export async function createTransactionRecord(
  userId: string,
  input: CreateTransactionInput
): Promise<Transaction> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("transactions")
      .insert({
        user_id: userId,
        account_id: input.accountId,
        category_id: input.categoryId,
        type: input.type,
        amount: input.amount,
        description: input.description.trim(),
        transaction_date: input.transactionDate,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseTransaction(data);
  }

  const ledger = getLocalLedger(userId);
  const created: Transaction = {
    id: generateId(),
    userId,
    accountId: input.accountId,
    categoryId: input.categoryId,
    type: input.type,
    amount: input.amount,
    description: input.description.trim(),
    transactionDate: input.transactionDate,
    createdAt: new Date().toISOString(),
  };
  saveLocalLedger(userId, {
    ...ledger,
    transactions: [created, ...ledger.transactions].sort((a, b) =>
      b.transactionDate.localeCompare(a.transactionDate)
    ),
  });
  return created;
}

export async function updateTransactionRecord(
  userId: string,
  transactionId: string,
  input: CreateTransactionInput
): Promise<Transaction> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("transactions")
      .update({
        account_id: input.accountId,
        category_id: input.categoryId,
        type: input.type,
        amount: input.amount,
        description: input.description.trim(),
        transaction_date: input.transactionDate,
      })
      .eq("id", transactionId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return mapSupabaseTransaction(data);
  }

  const ledger = getLocalLedger(userId);
  let updatedItem: Transaction | null = null;
  const nextTx = ledger.transactions
    .map((tx) => {
      if (tx.id !== transactionId) return tx;
      updatedItem = {
        ...tx,
        accountId: input.accountId,
        categoryId: input.categoryId,
        type: input.type,
        amount: input.amount,
        description: input.description.trim(),
        transactionDate: input.transactionDate,
      };
      return updatedItem;
    })
    .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));

  if (!updatedItem) throw new Error("Transaksi tidak ditemukan.");
  saveLocalLedger(userId, { ...ledger, transactions: nextTx });
  return updatedItem;
}

export async function deleteTransactionRecord(
  userId: string,
  transactionId: string
): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (supabase) {
    const { error } = await supabase.from("transactions").delete().eq("id", transactionId);
    if (error) throw new Error(error.message);
    return;
  }

  const ledger = getLocalLedger(userId);
  saveLocalLedger(userId, {
    ...ledger,
    transactions: ledger.transactions.filter((tx) => tx.id !== transactionId),
  });
}

function monthOffsetDate(monthsAgo: number, day: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function populateSampleLedger(userId: string): Promise<LedgerData> {
  const current = await loadUserLedger(userId);
  const bca =
    current.accounts.find((a) => a.institution.toLowerCase().includes("bca")) ??
    (await createAccountRecord(userId, {
      name: "Tabungan Utama",
      institution: "BCA",
      accountType: "bank",
      initialBalance: 4500000,
    }));
  const mandiri =
    current.accounts.find((a) => a.institution.toLowerCase().includes("mandiri")) ??
    (await createAccountRecord(userId, {
      name: "Rekening Operasional",
      institution: "Mandiri",
      accountType: "bank",
      initialBalance: 2200000,
    }));
  const gopay =
    current.accounts.find((a) => a.institution.toLowerCase().includes("gopay")) ??
    (await createAccountRecord(userId, {
      name: "E-Wallet Harian",
      institution: "GoPay",
      accountType: "ewallet",
      initialBalance: 450000,
    }));

  const findCat = (namePart: string, type: TransactionType): string | null =>
    current.categories.find(
      (c) => c.type === type && c.name.toLowerCase().includes(namePart.toLowerCase())
    )?.id ?? null;

  const sampleEntries: CreateTransactionInput[] = [
    {
      accountId: bca.id,
      categoryId: findCat("gaji", "income"),
      type: "income",
      amount: 8500000,
      description: "[Contoh] Gaji bulanan",
      transactionDate: monthOffsetDate(0, 1),
    },
    {
      accountId: mandiri.id,
      categoryId: findCat("freelance", "income"),
      type: "income",
      amount: 2400000,
      description: "[Contoh] Proyek desain antarmuka",
      transactionDate: monthOffsetDate(0, 4) <= getTodayIso() ? monthOffsetDate(0, 4) : getTodayIso(),
    },
    {
      accountId: bca.id,
      categoryId: findCat("tagihan", "expense"),
      type: "expense",
      amount: 950000,
      description: "[Contoh] Listrik, air, dan internet",
      transactionDate: monthOffsetDate(0, 2) <= getTodayIso() ? monthOffsetDate(0, 2) : getTodayIso(),
    },
    {
      accountId: gopay.id,
      categoryId: findCat("makan", "expense"),
      type: "expense",
      amount: 285000,
      description: "[Contoh] Makan siang & kopi pekan ini",
      transactionDate: getTodayIso(),
    },
    {
      accountId: mandiri.id,
      categoryId: findCat("transport", "expense"),
      type: "expense",
      amount: 340000,
      description: "[Contoh] Isi BBM & tol",
      transactionDate: monthOffsetDate(0, 3) <= getTodayIso() ? monthOffsetDate(0, 3) : getTodayIso(),
    },
    {
      accountId: bca.id,
      categoryId: findCat("gaji", "income"),
      type: "income",
      amount: 8500000,
      description: "[Contoh] Gaji bulan lalu",
      transactionDate: monthOffsetDate(1, 2),
    },
    {
      accountId: bca.id,
      categoryId: findCat("belanja", "expense"),
      type: "expense",
      amount: 1650000,
      description: "[Contoh] Belanja kebutuhan rumah tangga",
      transactionDate: monthOffsetDate(1, 10),
    },
    {
      accountId: gopay.id,
      categoryId: findCat("makan", "expense"),
      type: "expense",
      amount: 720000,
      description: "[Contoh] Konsumsi harian bulan lalu",
      transactionDate: monthOffsetDate(1, 18),
    },
    {
      accountId: bca.id,
      categoryId: findCat("gaji", "income"),
      type: "income",
      amount: 8200000,
      description: "[Contoh] Gaji dua bulan lalu",
      transactionDate: monthOffsetDate(2, 2),
    },
    {
      accountId: mandiri.id,
      categoryId: findCat("kesehatan", "expense"),
      type: "expense",
      amount: 550000,
      description: "[Contoh] Cek kesehatan rutin",
      transactionDate: monthOffsetDate(2, 14),
    },
  ];

  for (const entry of sampleEntries) {
    await createTransactionRecord(userId, entry);
  }

  return loadUserLedger(userId);
}
