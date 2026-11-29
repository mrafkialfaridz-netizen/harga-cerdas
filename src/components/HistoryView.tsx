import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calculator,
  Search,
  Trash2,
} from 'lucide-react';
import type { HistoryRecord } from '../types/calculator';
import { formatRupiah } from '../utils/calculator';

interface HistoryViewProps {
  records: HistoryRecord[];
  onLoadRecord: (record: HistoryRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onGoToCalculator: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  records,
  onLoadRecord,
  onDeleteRecord,
  onClearAll,
  onGoToCalculator,
}) => {
  const [query, setQuery] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter((rec) =>
      (rec.input.productName || 'Menu Tanpa Nama').toLowerCase().includes(q)
    );
  }, [records, query]);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '-';
    }
  };

  const handleClearAllClick = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      setTimeout(() => setConfirmClearAll(false), 4000);
      return;
    }
    setConfirmClearAll(false);
    onClearAll();
  };

  if (records.length === 0) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <Calculator className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Belum Ada Riwayat Tersimpan
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Setelah menghitung HPP dan harga jual suatu menu, tekan tombol{' '}
          <strong className="text-slate-700 dark:text-slate-200">
            Simpan Produk
          </strong>{' '}
          agar data tersimpan otomatis di perangkat Anda.
        </p>
        <button
          type="button"
          onClick={onGoToCalculator}
          className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer"
        >
          <Calculator className="h-4 w-4" />
          <span>Mulai Hitung Produk</span>
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Riwayat Kalkulasi Produk
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {records.length} menu tersimpan lokal di browser perangkat ini.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearAllClick}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            confirmClearAll
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 dark:border-slate-800 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/40'
          }`}
        >
          <Trash2 className="h-4 w-4 shrink-0" />
          <span>
            {confirmClearAll
              ? 'Ketuk lagi untuk Hapus Semua'
              : 'Hapus Semua Riwayat'}
          </span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama produk atau menu..."
          aria-label="Cari riwayat produk"
          className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
        />
      </div>

      {/* History List */}
      {filteredRecords.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Tidak ditemukan menu dengan kata kunci "{query}".
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredRecords.map((rec) => {
            const title = rec.input.productName.trim() || 'Menu Tanpa Nama';
            const methodLabel =
              rec.input.profitMethod === 'margin'
                ? `Margin ${rec.input.profitMarginPercent}%`
                : `Markup ${rec.input.profitMarginPercent}%`;
            return (
              <article
                key={rec.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">
                        {title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{rec.summary.portions} porsi/batch</span>
                        <span aria-hidden="true">·</span>
                        <span>{methodLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(rec.updatedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Modal / Porsi
                      </p>
                      <p className="mt-0.5 font-num text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatRupiah(rec.summary.hppPerUnit)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Harga Jual Ideal
                      </p>
                      <p className="mt-0.5 font-num text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(rec.summary.idealPriceRounded)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Harga Impas (BEP)
                      </p>
                      <p className="mt-0.5 font-num text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatRupiah(rec.summary.bepPerUnit)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Laba Bersih / Batch
                      </p>
                      <p className="mt-0.5 font-num text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(rec.summary.netProfitPerBatch)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onLoadRecord(rec)}
                    className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer"
                  >
                    <span>Buka Ulang</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    aria-label={`Hapus riwayat ${title}`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 px-3 text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
