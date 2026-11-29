import React from 'react';
import {
  BookOpen,
  Lock,
  Percent,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export const GuideView: React.FC = () => {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Intro */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Panduan HargaCerdas
          </h2>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Aplikasi ini dirancang untuk membantu pelaku UMKM kuliner, minuman,
          kerajinan, dan ritel menentukan harga jual yang sehat agar modal
          kembali dan keuntungan tetap aman saat berjualan langsung maupun di
          aplikasi pesan-antar.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              01. Hitung per Batch Produksi
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Masukkan seluruh bahan baku untuk 1 kali masak/produksi (misalnya
              10 porsi), lalu sistem otomatis membaginya menjadi HPP per porsi.
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-950/60">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              02. Jangan Lupa Kemasan & Gas
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Biaya kotak makan, stiker, sendok, gas LPG, dan listrik sering
              terlupa. Masukkan di bagian Biaya Kemasan &amp; Operasional agar laba tidak tergerus.
            </p>
          </div>
        </div>
      </section>

      {/* Formula Explanation */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Percent className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Cara Kerja Target Profit & Buffer Diskon
          </h3>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              1. HPP (Modal) per Porsi
            </p>
            <p className="mt-1 font-mono text-xs rounded-lg bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              HPP / Porsi = (Total Bahan Baku + Total Kemasan + Operasional Batch) ÷ Jumlah Porsi
            </p>
          </div>

          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              2. Harga Jual Normal (Tanpa Komisi Platform)
            </p>
            <p className="mt-1 font-mono text-xs rounded-lg bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Markup Modal: Harga Normal = HPP / Porsi × (1 + Target Markup %)
            </p>
            <p className="mt-1.5 font-mono text-xs rounded-lg bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Margin Omzet: Harga Normal = HPP / Porsi ÷ (1 − Target Margin %)
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Contoh: Jika modal Rp 10.000 dengan <strong>Markup 30%</strong>, Harga Normal = Rp 13.000 (laba Rp 3.000). Jika memakai <strong>Margin Omzet 30%</strong>, Harga Normal = Rp 10.000 ÷ 0,7 = Rp 14.286 (laba Rp 4.286 atau 30% dari harga jual).
            </p>
          </div>

          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              3. Harga + Komisi Marketplace / Buffer Diskon
            </p>
            <p className="mt-1 font-mono text-xs rounded-lg bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Komisi % (Markup): Harga Ideal = Harga Normal ÷ (1 − Komisi %)
            </p>
            <p className="mt-1.5 font-mono text-xs rounded-lg bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Komisi % (Margin Omzet): Harga Ideal = HPP / Porsi ÷ (1 − Margin % − Komisi %)
            </p>
            <p className="mt-1.5 font-mono text-xs rounded-lg bg-slate-100 p-3 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
              Nominal Tetap (Rp): Biaya tetap per porsi ditambahkan sebelum margin/markup diterapkan
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Contoh (Markup): Jika Harga Normal Rp 13.000 dan marketplace memotong komisi 20%, maka harga jual menjadi Rp 13.000 ÷ 0,8 = Rp 16.250. Setelah dipotong 20%, uang yang Anda terima tetap Rp 13.000 sehingga laba Rp 3.000 tetap aman.
            </p>
          </div>
        </div>
      </section>

      {/* PWA Install Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Pasang di Layar Utama Ponsel (PWA)
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Aplikasi dapat dipasang seperti aplikasi native dan tetap dapat
                dibuka saat koneksi internet lemah atau offline.
              </p>
            </div>
          </div>
          <PWAInstallButton />
        </div>
      </section>

      {/* Privacy Notice (Required by user) */}
      <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6 dark:border-emerald-900/70 dark:bg-emerald-950/30">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-emerald-950 dark:text-emerald-100">
              <span>Catatan Privasi & Penyimpanan Data Lokal</span>
              <Lock className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-emerald-900/90 dark:text-emerald-200/90">
              Seluruh data resep, harga bahan baku, dan riwayat perhitungan Anda{' '}
              <strong>
                tersimpan secara lokal di browser/perangkat masing-masing
                pengguna (LocalStorage)
              </strong>
              . Data tidak dikirim atau disimpan ke server eksternal mana pun
              dan terisolasi sepenuhnya di perangkat Anda. Jika Anda menghapus
              data situs/cache browser, riwayat lokal juga akan terhapus—gunakan
              fitur <strong>Bagikan / Salin Laporan</strong> atau <strong>Unduh Gambar Ringkasan</strong>{' '}
              untuk menyimpan cadangan.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
