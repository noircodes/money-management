import { MoneyApp } from "@/components/MoneyApp";

interface HomePageProps {
  searchParams: Promise<{ auth_error?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const authError =
    params.auth_error === "oauth_failed"
      ? "Autentikasi Google gagal diselesaikan. Silakan coba masuk kembali."
      : null;

  return <MoneyApp initialAuthError={authError} />;
}
