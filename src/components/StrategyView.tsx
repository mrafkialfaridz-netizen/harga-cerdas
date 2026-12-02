import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  Percent,
  PieChart,
  ShoppingCart,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import type { CalculationInput, CalculationSummary } from '../types/calculator';
import {
  calculatePsychologicalPricing,
  formatNumberInput,
  formatRupiah,
  getMarginHealth,
  parseCurrencyField,
  parseSafeNumber,
} from '../utils/calculator';

interface StrategyViewProps {
  input: CalculationInput;
  summary: CalculationSummary;
  onGoToCalculator: () => void;
}

interface DonutSlice {
  id: string;
  label: string;
  amount: number;
  percent: number;
  color: string;
}

export const StrategyView: React.FC<StrategyViewProps> = ({
  input,
  summary,
  onGoToCalculator,
}) => {
  const [monthlyTargetProfit, setMonthlyTargetProfit] = useState<number | ''>(
    5_000_000
  );
  const [flashDiscountPct, setFlashDiscountPct] = useState<number>(10);
  const [flashDiscountText, setFlashDiscountText] = useState<string>('10');
  const [flashFocused, setFlashFocused] = useState<boolean>(false);
  const [faqOpen, setFaqOpen] = useState<boolean>(false);

  const health = getMarginHealth(
    summary.effectiveMarginPercent,
    summary.netProfitPerUnit,
    summary.idealPriceRounded
  );

  const psychOptions = useMemo(
    () => calculatePsychologicalPricing(input, summary),
    [input, summary]
  );

  const slices: DonutSlice[] = useMemo(() => {
    const raw: DonutSlice[] = [
      {
        id: 'ingredients',
        label: 'Bahan Baku (HPP)',
        amount: summary.ingredientsPerUnit,
        percent: summary.revenueShareIngredientsPct,
        color: '#0f766e',
      },
      {
        id: 'packaging',
        label: 'Kemasan & Aksesori',
        amount: summary.packagingPerUnit,
        percent: summary.revenueSharePackagingPct,
        color: '#d97706',
      },
      {
        id: 'operational',
        label: 'Operasional',
        amount: summary.operationalPerUnit,
        percent: summary.revenueShareOperationalPct,
        color: '#0284c7',
      },
      {
        id: 'platform',
        label: 'Biaya Platform / Komisi',
        amount: summary.platformFeePerUnit,
        percent: summary.revenueSharePlatformPct,
        color: '#2563eb',
      },
      {
        id: 'profit',
        label: 'Keuntungan Bersih',
        amount: Math.max(0, summary.netProfitPerUnit),
        percent: summary.revenueShareProfitPct,
        color: '#10b981',
      },
    ];
    return raw.filter((s) => s.amount > 0 || s.id === 'ingredients' || s.id === 'profit');
  }, [summary]);

  // SVG Donut Geometry
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const totalSliceAmount = slices.reduce((acc, s) => acc + Math.max(0, s.amount), 0);

  let cumulativeOffset = 0;
  const donutSegments = slices.map((slice) => {
    const ratio =
      totalSliceAmount > 0 ? Math.max(0, slice.amount) / totalSliceAmount : 0;
    const dashLength = ratio * circumference;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += dashLength;
    return {
      ...slice,
      dashLength,
      dashOffset,
    };
  });

  // Monthly Profit Simulation
  const targetProfitNum = parseSafeNumber(monthlyTargetProfit, 0, 100_000_000_000);
  const canReachMonthlyTarget =
    summary.netProfitPerUnit > 0 && summary.idealPriceRounded > 0;
  const unitsPerMonth = canReachMonthlyTarget
    ? Math.ceil(targetProfitNum / summary.netProfitPerUnit)
    : 0;
  const unitsPerDay = canReachMonthlyTarget ? Math.ceil(unitsPerMonth / 30) : 0;
  const projectedMonthlyRevenue = unitsPerMonth * summary.idealPriceRounded;

  // Flash Sale Simulation (consistent whole-Rupiah rounding with main calculator)
  const displayedHpp = Math.round(summary.hppPerUnit);
  const discountSafe = parseSafeNumber(flashDiscountPct, 0, 90);
  const discountAmount = Math.round(
    summary.idealPriceRounded * (discountSafe / 100)
  );
  const discountedPrice = Math.max(
    0,
    summary.idealPriceRounded - discountAmount
  );
  const commRate =
    input.platformFeeMode === 'percent'
      ? parseSafeNumber(input.discountBufferPercent, 0, 75) / 100
      : 0;
  const fixedFee =
    input.platformFeeMode === 'fixed'
      ? parseSafeNumber(input.platformFixedFee, 0, 100_000_000)
      : 0;
  const hasPlatformFee =
    (input.platformFeeMode === 'percent' && input.discountBufferPercent > 0) ||
    (input.platformFeeMode === 'fixed' && fixedFee > 0);
  const feeAfterDiscount = Math.round(
    input.platformFeeMode === 'percent'
      ? discountedPrice * commRate
      : discountedPrice > 0
        ? fixedFee
        : 0
  );
  const remainingProfit =
    discountedPrice - feeAfterDiscount - displayedHpp;

  const flashStatus =
    summary.idealPriceRounded <= 0
      ? 'neutral'
      : remainingProfit > 0
        ? 'profit'
        : remainingProfit === 0
          ? 'breakeven'
          : 'loss';

  const handleFlashDiscountChange = (raw: string) => {
    setFlashDiscountText(raw);
    if (raw.trim() === '') {
      setFlashDiscountPct(0);
      return;
    }
    const next = Math.round(parseSafeNumber(raw, 0, 90));
    setFlashDiscountPct(next);
  };

  if (summary.idealPriceRounded <= 0) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <PieChart className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Belum Ada Data untuk Dianalisis
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Isi rincian modal bahan baku atau muat salah satu contoh menu di tab{' '}
          <strong className="text-slate-700 dark:text-slate-200">
            Kalkulator
          </strong>{' '}
          untuk melihat grafik struktur biaya, harga psikologis, dan simulasi target laba.
        </p>
        <button
          type="button"
          onClick={onGoToCalculator}
          className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer"
        >
          <span>Isi Kalkulator Sekarang</span>
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top 2-column grid on desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 1. Struktur Biaya vs Keuntungan (Donut + Bar) */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <PieChart className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Struktur Biaya vs Keuntungan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Komposisi pembagian pendapatan dari setiap 1 porsi produk yang terjual
              </p>
            </div>
          </div>

          {/* Stacked Progress Bar */}
          <div className="mt-5 flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {donutSegments.map((seg) => (
              <div
                key={seg.id}
                style={{
                  width: `${Math.max(0, seg.percent)}%`,
                  backgroundColor: seg.color,
                }}
                title={`${seg.label}: ${seg.percent.toFixed(1)}%`}
              />
            ))}
          </div>

          {/* Donut + Legend */}
          <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
            <div className="relative mx-auto flex h-48 w-48 items-center justify-center sm:col-span-5">
              <svg
                viewBox="0 0 180 180"
                className="h-full w-full -rotate-90"
                role="img"
                aria-label="Grafik donat struktur harga jual"
              >
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="22"
                  className="text-slate-100 dark:text-slate-800"
                />
                {donutSegments.map((seg) =>
                  seg.dashLength > 0 ? (
                    <circle
                      key={seg.id}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="22"
                      strokeDasharray={`${seg.dashLength} ${circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                    />
                  ) : null
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Harga Jual Ideal
                </span>
                <span className="mt-0.5 font-num text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatRupiah(summary.idealPriceRounded)}
                </span>
                <span
                  className={`mt-0.5 text-xs font-semibold ${
                    summary.netProfitPerUnit > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : summary.netProfitPerUnit === 0
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  Laba: {summary.effectiveMarginPercent.toFixed(1)}%
                </span>
              </div>
            </div>

            <div className="space-y-3 sm:col-span-7">
              {slices.map((slice) => (
                <div
                  key={slice.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    <span className="text-slate-700 dark:text-slate-200">
                      {slice.label}
                    </span>
                  </div>
                  <div className="shrink-0 text-right font-num text-xs sm:text-sm tabular-nums">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {slice.percent.toFixed(1)}%
                    </span>
                    <span className="ml-1.5 text-slate-500 dark:text-slate-400">
                      ({formatRupiah(slice.amount)})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Stack: Margin Health + Psychological Pricing */}
        <div className="space-y-6 lg:col-span-5">
          {/* 2. Analisis Kesehatan Margin */}
          <section
            className={`rounded-2xl border p-5 ${
              health.level === 'loss' || health.level === 'thin'
                ? 'border-amber-200 bg-amber-50/80 dark:border-amber-900/70 dark:bg-amber-950/30'
                : 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/70 dark:bg-emerald-950/30'
            }`}
          >
            <div className="flex items-start gap-3">
              {health.level === 'loss' || health.level === 'thin' ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
              )}
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {health.headline}
                </h3>
                <p
                  className={`mt-0.5 text-xs font-semibold ${
                    health.level === 'loss'
                      ? 'text-rose-700 dark:text-rose-300'
                      : health.level === 'thin'
                        ? 'text-amber-800 dark:text-amber-300'
                        : 'text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  Margin bersih aktual: {summary.effectiveMarginPercent.toFixed(1)}%
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {health.summary}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {health.tip}
                </p>
              </div>
            </div>
          </section>

          {/* 3. Opsi Strategi Harga Psikologis */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Opsi Strategi Harga Psikologis
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Trik penetapan harga yang meningkatkan konversi pembeli online
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {psychOptions.map((opt) => (
                <div
                  key={opt.id}
                  className="flex flex-col gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {opt.subtitle}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-3 border-t border-slate-200/70 pt-2.5 dark:border-slate-800/80">
                    <p className="font-num text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {formatRupiah(opt.price)}
                    </p>
                    <p className="font-num text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {opt.id === 'buffer15' ? 'Laba setelah diskon:' : 'Laba:'}{' '}
                      {formatRupiah(opt.profitPerUnit)} (
                      {opt.marginPercent.toFixed(1)}%)
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Bottom 2-column simulations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 4. Simulasi Target Laba Bulanan */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Simulasi Target Laba Bulanan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hitung berapa porsi produk yang harus terjual untuk mencapai target laba bulanan Anda
              </p>
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="monthly-profit-target"
              className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Target Laba Bersih Bulanan (Rp)
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-xs font-semibold text-slate-400">
                Rp
              </span>
              <input
                id="monthly-profit-target"
                type="text"
                inputMode="numeric"
                value={formatNumberInput(monthlyTargetProfit)}
                onChange={(e) =>
                  setMonthlyTargetProfit(parseCurrencyField(e.target.value))
                }
                placeholder="5.000.000"
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 font-num text-base font-bold tabular-nums text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {[3_000_000, 5_000_000, 10_000_000, 20_000_000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMonthlyTargetProfit(preset)}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    monthlyTargetProfit === preset
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset >= 1_000_000
                    ? `Rp ${preset / 1_000_000} Jt`
                    : formatRupiah(preset)}
                </button>
              ))}
            </div>
          </div>

          {canReachMonthlyTarget ? (
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:p-4 text-center dark:border-slate-800 dark:bg-slate-950/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Target / Bulan
                </p>
                <p className="mt-1 font-num text-lg sm:text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {new Intl.NumberFormat('id-ID').format(unitsPerMonth)} Porsi
                </p>
                <p className="mt-1 font-num text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  Omzet: {formatRupiah(projectedMonthlyRevenue)}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 sm:p-4 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  Rata-rata / Hari
                </p>
                <p className="mt-1 font-num text-lg sm:text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {new Intl.NumberFormat('id-ID').format(unitsPerDay)} Porsi
                </p>
                <p className="mt-1 font-num text-[11px] tabular-nums text-emerald-700/80 dark:text-emerald-300/80">
                  ~{new Intl.NumberFormat('id-ID').format(unitsPerDay)} porsi/hari
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              Laba bersih per porsi saat ini belum positif. Naikkan target profit terlebih dahulu untuk menghitung target penjualan bulanan.
            </div>
          )}
        </section>

        {/* 5. Simulasi Diskon & Flash Sale */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Percent className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Simulasi Diskon & Flash Sale
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cek apakah harga masih aman jika Anda memasang promo diskon
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="flash-discount-input"
                className="text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Besaran Diskon:
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="flash-discount-input"
                  type="number"
                  min={0}
                  max={90}
                  step={1}
                  value={flashFocused ? flashDiscountText : String(flashDiscountPct)}
                  onFocus={() => {
                    setFlashFocused(true);
                    setFlashDiscountText(String(flashDiscountPct));
                  }}
                  onBlur={() => {
                    setFlashFocused(false);
                    setFlashDiscountText(String(flashDiscountPct));
                  }}
                  onChange={(e) => handleFlashDiscountChange(e.target.value)}
                  className="w-20 min-h-[40px] rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-center font-num text-sm font-bold tabular-nums text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <span className="text-sm font-semibold text-slate-500">%</span>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                flashStatus === 'profit'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : flashStatus === 'breakeven'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {flashStatus === 'profit' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Masih Untung</span>
                </>
              ) : flashStatus === 'breakeven' ? (
                <>
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Impas (BEP)</span>
                </>
              ) : (
                <>
                  <TrendingDown className="h-4 w-4 shrink-0" />
                  <span>Rugi! Diskon Terlalu Besar</span>
                </>
              )}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={90}
            step={1}
            value={discountSafe}
            onChange={(e) => {
              const next = Math.round(parseSafeNumber(e.target.value, 0, 90));
              setFlashDiscountPct(next);
              setFlashDiscountText(String(next));
            }}
            style={{
              background: `linear-gradient(to right, #10b981 0%, #10b981 ${(discountSafe / 90) * 100}%, rgba(148, 163, 184, 0.3) ${(discountSafe / 90) * 100}%, rgba(148, 163, 184, 0.3) 100%)`,
            }}
            aria-label="Slider simulasi besaran diskon"
            className="umkm-slider mt-4 w-full cursor-pointer"
          />
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>0%</span>
            <span>Ketik angka (0–90%) atau geser slider</span>
            <span>90%</span>
          </div>

          {/* Detailed Breakdown */}
          <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950/60 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-slate-600 dark:text-slate-300">
              <span>Harga Awal</span>
              <span className="font-num font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatRupiah(summary.idealPriceRounded)}
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-slate-600 dark:text-slate-300">
              <span>Potongan Diskon ({discountSafe}%)</span>
              <span className="font-num font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                {discountAmount > 0 ? `-${formatRupiah(discountAmount)}` : formatRupiah(0)}
              </span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-slate-200/80 pt-2 font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-100">
              <span>Harga Setelah Diskon</span>
              <span className="font-num font-bold tabular-nums">
                {formatRupiah(discountedPrice)}
              </span>
            </div>
            {hasPlatformFee && (
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-slate-600 dark:text-slate-300">
                <span>
                  Estimasi Komisi Platform (
                  {input.platformFeeMode === 'fixed'
                    ? 'Tetap'
                    : `${input.discountBufferPercent}%`}
                  )
                </span>
                <span className="font-num font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                  -{formatRupiah(feeAfterDiscount)}
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-slate-600 dark:text-slate-300">
              <span>Modal per Porsi</span>
              <span className="font-num font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                -{formatRupiah(displayedHpp)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Harga Setelah Diskon
              </p>
              <p className="mt-0.5 font-num text-lg sm:text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {formatRupiah(discountedPrice)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sisa Laba Bersih per Porsi
              </p>
              <p
                className={`mt-0.5 font-num text-lg sm:text-xl font-extrabold tabular-nums ${
                  remainingProfit >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatRupiah(remainingProfit)}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* 6. Paham Bisnis: Bedanya Margin vs Markup? (Accordion) */}
      <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setFaqOpen((prev) => !prev)}
          aria-expanded={faqOpen}
          className="flex w-full min-h-[56px] items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-white">
            <Lightbulb className="h-5 w-5 text-amber-500 shrink-0" />
            <span>Paham Bisnis: Bedanya Margin vs Markup?</span>
          </span>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
              faqOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {faqOpen && (
          <div className="border-t border-slate-100 px-5 py-5 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300 space-y-3">
            <p>
              Banyak pelaku UMKM keliru mengira <strong>Markup 25%</strong> sama
              dengan <strong>Margin 25%</strong>. Padahal perbedaannya sangat
              besar:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-slate-900 dark:text-white">
                  Markup dihitung dari MODAL (Cost).
                </strong>{' '}
                Contoh modal Rp 10.000 + markup 25% = Harga Rp 12.500 (Untung Rp 2.500).
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">
                  Margin dihitung dari HARGA JUAL (Omzet).
                </strong>{' '}
                Jika ingin margin 25% dari penjualan, harga jual harus Rp 13.333
                agar laba Rp 3.333 adalah 25% dari harga jual.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">
                  Mengapa Margin tidak bisa 100%?
                </strong>{' '}
                Jika produk memiliki biaya modal (contoh Rp 22.500), margin
                penjualan 100% secara matematis mustahil. Jika Anda ingin untung
                100% dari modal (untung Rp 22.500), pilihlah metode{' '}
                <strong>Markup Modal 100%</strong>.
              </li>
            </ul>
            <p className="rounded-xl bg-emerald-50/80 p-3.5 text-xs leading-relaxed text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200">
              Mengapa ini penting di e-commerce? Karena potongan komisi
              marketplace (seperti Shopee 6.5%–8%) dipotong dari HARGA JUAL,
              bukan dari modal. Kalkulator ini otomatis menghitung harga jual
              agar komisi marketplace tidak memakan target laba Anda.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
