import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-dvh flex flex-col">
      <header
        className="sticky top-0 z-30 border-b px-4 sm:px-8 pb-3.5 pt-[calc(var(--safe-top)+0.875rem)] flex items-center justify-between"
        style={{ borderColor: "var(--divider)", backgroundColor: "var(--bg)" }}
      >
        <span className="font-serif-display text-2xl font-semibold tracking-tight">
          Cash Flow
        </span>
        <Link
          href="/"
          className="inline-flex items-center px-3 min-h-[44px] rounded-md border text-sm font-medium"
          style={{
            borderColor: "var(--border-control)",
            backgroundColor: "var(--surface)",
            color: "var(--ink)",
          }}
        >
          Kembali ke Buku Kas
        </Link>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-8 pt-8 pb-[calc(2rem+var(--safe-bottom))] sm:py-12">
        <article className="ledger-card p-6 sm:p-8 space-y-6">
          <div className="border-b pb-4 space-y-1" style={{ borderColor: "var(--divider)" }}>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold">
              Kebijakan Privasi Cash Flow
            </h1>
            <p className="text-sm" style={{ color: "var(--ink-muted)" }}>
              Terakhir diperbarui: Desember 2026
            </p>
          </div>

          <section className="space-y-2 text-sm sm:text-base leading-relaxed">
            <h2 className="text-base font-semibold">1. Data yang Kami Simpan</h2>
            <p style={{ color: "var(--ink-muted)" }}>
              Cash Flow hanya menyimpan informasi yang Anda masukkan secara langsung untuk
              kebutuhan pencatatan keuangan pribadi, meliputi nama tampilan, alamat email (jika
              menggunakan sinkronisasi akun), daftar sumber rekening/dompet, kategori, serta
              catatan transaksi pemasukan dan pengeluaran.
            </p>
          </section>

          <section className="space-y-2 text-sm sm:text-base leading-relaxed">
            <h2 className="text-base font-semibold">2. Penyimpanan Lokal dan Cloud</h2>
            <p style={{ color: "var(--ink-muted)" }}>
              Dalam mode lokal, seluruh catatan keuangan disimpan secara eksklusif di penyimpanan
              perangkat Anda dan tidak dikirim ke server mana pun. Jika Anda masuk menggunakan akun
              cloud (Email atau Google OAuth), data disinkronkan melalui layanan Supabase
              PostgreSQL dengan perlindungan Row Level Security (RLS) sehingga hanya akun Anda yang
              dapat membaca dan mengubah catatan tersebut.
            </p>
          </section>

          <section className="space-y-2 text-sm sm:text-base leading-relaxed">
            <h2 className="text-base font-semibold">3. Penggunaan &amp; Pembagian Data</h2>
            <p style={{ color: "var(--ink-muted)" }}>
              Kami tidak menjual, menyewakan, atau membagikan data keuangan maupun informasi pribadi
              Anda kepada pihak ketiga untuk keperluan iklan atau pelacakan komersial. Aplikasi ini
              tidak mengakses SMS, kontak, lokasi, atau data perbankan secara otomatis.
            </p>
          </section>

          <section className="space-y-2 text-sm sm:text-base leading-relaxed">
            <h2 className="text-base font-semibold">4. Penghapusan Data</h2>
            <p style={{ color: "var(--ink-muted)" }}>
              Anda dapat menghapus catatan transaksi, kategori, maupun sumber akun kapan saja dari
              dalam aplikasi. Untuk data mode lokal, menghapus data aplikasi di pengaturan perangkat
              akan menghapus seluruh catatan secara permanen.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
