import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Copy,
  ImageDown,
  RotateCcw,
  Share2,
} from 'lucide-react';
import type {
  CalculationInput,
  CalculationSummary,
  RoundingMode,
} from '../types/calculator';
import {
  formatRupiah,
  getMarginHealth,
  parseSafeNumber,
} from '../utils/calculator';
import { buildShareText, downloadSummaryImage } from '../utils/exportHelpers';

interface SummaryPanelProps {
  input: CalculationInput;
  summary: CalculationSummary;
  onRoundingChange: (mode: RoundingMode) => void;
  onSaveHistory: () => void;
  onResetForm: () => void;
  onOpenStrategy: () => void;
  isEditingExisting: boolean;
  justSaved: boolean;
}

export const SummaryPanel: React.FC<SummaryPanelProps> = ({
  input,
  summary,
  onRoundingChange,
  onSaveHistory,
  onResetForm,
  onOpenStrategy,
  isEditingExisting,
  justSaved,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [exportingImage, setExportingImage] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const health = getMarginHealth(
    summary.effectiveMarginPercent,
    summary.netProfitPerUnit,
    summary.idealPriceRounded
  );

  const handleCopyOrShare = async () => {
    setFeedbackError(null);
    const text = buildShareText(input, summary);

    try {
      if (
        navigator.share &&
        /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
      ) {
        await navigator.share({
          title: `Harga Jual: ${input.productName || 'Produk UMKM'}`,
          text,
        });
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2200);
    } catch {
      setFeedbackError('Gagal menyalin ringkasan ke clipboard.');
    }
  };

  const handleDownloadImage = async () => {
    setFeedbackError(null);
    setExportingImage(true);
    try {
      await downloadSummaryImage(input, summary);
    } catch {
      setFeedbackError('Gagal mengunduh gambar ringkasan.');
    } finally {
      setExportingImage(false);
    }
  };

  const handleResetClick = () => {
    const hasContent =
      input.productName.trim().length > 0 || summary.totalModalBatch > 0;
    if (!hasContent) {
      onResetForm();
      return;
    }
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setConfirmReset(false);
    onResetForm();
  };

  const roundingOptions: Array<{ mode: RoundingMode; label: string }> = [
    { mode: 'none', label: 'Asli' },
    { mode: 'hundreds', label: 'Rp 100' },
    { mode: 'thousands', label: 'Rp 1.000' },
  ];

  const hasPlatformFee =
    (input.platformFeeMode === 'percent' && input.discountBufferPercent > 0) ||
    (input.platformFeeMode === 'fixed' &&
      parseSafeNumber(input.platformFixedFee, 0) > 0);

  const methodSubtitle =
    input.profitMethod === 'margin'
      ? `Target Margin ${input.profitMarginPercent}% (Omzet)`
      : `Target Markup ${input.profitMarginPercent}% (Modal)`;

  const healthColorClass =
    health.level === 'loss' || health.level === 'thin'
      ? 'text-amber-700 dark:text-amber-300'
      : 'text-emerald-700 dark:text-emerald-300';

  return (
    <aside
      aria-label="Ringkasan perhitungan harga jual"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Highlight Hero Card */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 sm:p-5 dark:border-emerald-900/70 dark:bg-emerald-950/40">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Harga Jual Ideal
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {methodSubtitle} · {summary.portions} porsi/batch
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold ${healthColorClass}`}
          >
            {health.level === 'loss' || health.level === 'thin' ? (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{health.badge}</span>
          </span>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="font-num text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300">
            {formatRupiah(summary.idealPriceRounded)}
          </p>
          {input.roundingMode !== 'none' &&
            summary.idealPriceRounded !== Math.round(summary.idealPriceRaw) && (
              <span className="font-num text-xs tabular-nums text-slate-500 line-through dark:text-slate-400">
                {formatRupiah(summary.idealPriceRaw)}
              </span>
            )}
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Harga per 1 porsi setelah memperhitungkan seluruh modal dan potongan platform.
        </p>

        {summary.marginCapped && (
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200">
            Kombinasi Margin + Komisi melebihi 95%; batas potongan otomatis dikunci di 95% (margin efektif maks{' '}
            <strong className="font-num tabular-nums">{summary.maxAllowedMarginPct.toFixed(1)}%</strong>).
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-emerald-200/80 pt-3.5 dark:border-emerald-900/60">
          <div>
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Estimasi Laba Bersih
            </p>
            <p className="mt-0.5 font-num text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {formatRupiah(summary.netProfitPerUnit)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
              +{summary.effectiveMarkupPercent.toFixed(1)}% modal · Margin{' '}
              {summary.effectiveMarginPercent.toFixed(1)}%
            </p>
          </div>

          <div className="text-right">
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Harga Impas (BEP)
            </p>
            <p className="mt-0.5 font-num text-base font-bold tabular-nums text-slate-900 dark:text-white">
              {formatRupiah(summary.bepPerUnit)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
              Titik nol laba rugi
            </p>
          </div>
        </div>
      </div>

      {/* Harga Normal (Tanpa Platform) note when platform fee > 0 */}
      {hasPlatformFee && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <span className="text-slate-600 dark:text-slate-300">
            Harga Jual Normal (Offline / Tanpa Komisi)
          </span>
          <strong className="font-num tabular-nums text-slate-900 dark:text-white">
            {formatRupiah(summary.normalPriceRounded)}
          </strong>
        </div>
      )}

      {/* Rounding Segmented Toggle */}
      <div className="mt-4">
        <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          Pembulatan Harga Otomatis (Ke Atas)
        </p>
        <div
          role="group"
          aria-label="Pilih mode pembulatan harga"
          className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
        >
          {roundingOptions.map((opt) => (
            <button
              key={opt.mode}
              type="button"
              onClick={() => onRoundingChange(opt.mode)}
              className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                input.roundingMode === opt.mode
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          Opsi <strong>Asli</strong> membulatkan ke rupiah penuh terdekat (tanpa angka desimal/sen), sedangkan <strong>Rp 100</strong> dan <strong>Rp 1.000</strong> membulatkan ke atas sesuai kelipatannya.
        </p>
      </div>

      {/* 4-Metric Grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Total Modal / Porsi
          </p>
          <p className="mt-0.5 font-num text-sm font-bold tabular-nums text-slate-900 dark:text-white">
            {formatRupiah(summary.hppPerUnit)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Batch: {formatRupiah(summary.totalModalBatch)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Harga Impas (BEP)
          </p>
          <p className="mt-0.5 font-num text-sm font-bold tabular-nums text-slate-900 dark:text-white">
            {formatRupiah(summary.bepPerUnit)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Nol laba nol rugi
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Laba Bersih / Batch
          </p>
          <p className="mt-0.5 font-num text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatRupiah(summary.netProfitPerBatch)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Untuk {summary.portions} porsi/batch
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/50">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Potongan Komisi
          </p>
          <p className="mt-0.5 font-num text-sm font-bold tabular-nums text-slate-900 dark:text-white">
            {formatRupiah(summary.platformFeePerUnit)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {input.platformFeeMode === 'fixed'
              ? 'Nominal tetap / porsi'
              : `${input.discountBufferPercent}% per transaksi`}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-5 space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSaveHistory}
            className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 active:scale-[0.99] cursor-pointer"
          >
            {justSaved ? (
              <>
                <Check className="h-4 w-4 shrink-0" />
                <span>Tersimpan</span>
              </>
            ) : (
              <>
                <BookmarkCheck className="h-4 w-4 shrink-0" />
                <span>{isEditingExisting ? 'Perbarui' : 'Simpan Produk'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleCopyOrShare()}
            className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
          >
            {copiedText ? (
              <>
                <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Laporan Disalin</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 shrink-0 sm:hidden" />
                <Copy className="hidden h-4 w-4 shrink-0 sm:inline" />
                <span className="sm:hidden">Bagikan Laporan</span>
                <span className="hidden sm:inline">Salin Laporan</span>
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          disabled={exportingImage}
          onClick={() => void handleDownloadImage()}
          className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
        >
          <ImageDown className="h-4 w-4 shrink-0" />
          <span>{exportingImage ? 'Menyiapkan Gambar...' : 'Unduh Gambar Ringkasan'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenStrategy}
          className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100/80 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70 cursor-pointer"
        >
          <BarChart3 className="h-4 w-4 shrink-0" />
          <span>Lihat Grafik, Target Laba & Strategi Harga</span>
        </button>

        <button
          type="button"
          onClick={handleResetClick}
          className={`flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            confirmReset
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <span>
            {confirmReset
              ? 'Ketuk lagi untuk Reset Formulir'
              : 'Hitung Ulang / Reset Formulir'}
          </span>
        </button>

        {feedbackError && (
          <p
            role="alert"
            className="text-center text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            {feedbackError}
          </p>
        )}
      </div>
    </aside>
  );
};
