import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Minus,
  Plus,
  Trash2,
  Package,
  Flame,
  TrendingUp,
  Tag,
  ShoppingBasket,
  Store,
} from 'lucide-react';
import type {
  CalculationInput,
  IngredientItem,
  PlatformFeeMode,
  ProfitMethod,
} from '../types/calculator';
import {
  PRESET_TEMPLATES,
  formatNumberInput,
  formatRupiah,
  parseCurrencyField,
  parseSafeNumber,
} from '../utils/calculator';
import { QuickCalculatorModal } from './QuickCalculatorModal';

interface CalculatorFormProps {
  input: CalculationInput;
  totalIngredientsCost: number;
  totalPackagingCost: number;
  portions: number;
  onChange: (next: CalculationInput) => void;
  onLoadPreset: (presetIndex: number) => void;
}

const MARKETPLACE_PRESETS: Array<{ label: string; pct: number }> = [
  { label: 'Offline / WA (0%)', pct: 0 },
  { label: 'Tokopedia (6%)', pct: 6 },
  { label: 'Shopee Star (6.5%)', pct: 6.5 },
  { label: 'TikTok Shop (6.5%)', pct: 6.5 },
  { label: 'Shopee Mall (8%)', pct: 8 },
  { label: 'Ojek Online (20%)', pct: 20 },
];

export const CalculatorForm: React.FC<CalculatorFormProps> = ({
  input,
  totalIngredientsCost,
  totalPackagingCost,
  portions,
  onChange,
  onLoadPreset,
}) => {
  const updateField = <K extends keyof CalculationInput>(
    key: K,
    value: CalculationInput[K]
  ) => {
    onChange({ ...input, [key]: value });
  };

  const handlePortionsChange = (raw: string) => {
    if (raw.trim() === '') {
      updateField('batchPortions', '');
      return;
    }
    const digits = raw.replace(/[^\d]/g, '');
    if (!digits) {
      updateField('batchPortions', '');
      return;
    }
    const num = Math.min(1_000_000, Math.max(1, Number.parseInt(digits, 10)));
    updateField('batchPortions', num);
  };

  const handlePortionsBlur = () => {
    if (input.batchPortions === '' || Number(input.batchPortions) < 1) {
      updateField('batchPortions', 1);
    }
  };

  const stepPortions = (delta: number) => {
    const current = parseSafeNumber(input.batchPortions, 1, 1_000_000);
    const next = Math.max(1, Math.min(1_000_000, Math.floor(current) + delta));
    updateField('batchPortions', next);
  };

  const updateIngredient = (id: string, patch: Partial<IngredientItem>) => {
    const nextIngredients = input.ingredients.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    updateField('ingredients', nextIngredients);
  };

  const addIngredient = () => {
    const nextItem: IngredientItem = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: '',
      quantity: '',
      totalPrice: '',
    };
    updateField('ingredients', [...input.ingredients, nextItem]);
  };

  const removeIngredient = (id: string) => {
    if (input.ingredients.length <= 1) {
      updateField('ingredients', [
        { ...input.ingredients[0], name: '', quantity: '', totalPrice: '' },
      ]);
      return;
    }
    updateField(
      'ingredients',
      input.ingredients.filter((item) => item.id !== id)
    );
  };

  const handleProfitMethodChange = (method: ProfitMethod) => {
    const maxPct = method === 'margin' ? 75 : 500;
    const clampedPct = Math.min(maxPct, input.profitMarginPercent);
    onChange({
      ...input,
      profitMethod: method,
      profitMarginPercent: clampedPct,
    });
  };

  const handlePlatformModeChange = (mode: PlatformFeeMode) => {
    updateField('platformFeeMode', mode);
  };

  const [bufferText, setBufferText] = useState<string>(
    String(input.discountBufferPercent)
  );
  const [bufferFocused, setBufferFocused] = useState(false);
  const [marginText, setMarginText] = useState<string>(
    String(input.profitMarginPercent)
  );
  const [marginFocused, setMarginFocused] = useState(false);
  const [quickCalcOpen, setQuickCalcOpen] = useState(false);

  useEffect(() => {
    if (!bufferFocused) {
      setBufferText(String(input.discountBufferPercent));
    }
  }, [input.discountBufferPercent, bufferFocused]);

  useEffect(() => {
    if (!marginFocused) {
      setMarginText(String(input.profitMarginPercent));
    }
  }, [input.profitMarginPercent, marginFocused]);

  const handleMarginInput = (raw: string) => {
    setMarginText(raw);
    const maxPct = input.profitMethod === 'margin' ? 75 : 500;
    if (raw.trim() === '') {
      updateField('profitMarginPercent', 0);
      return;
    }
    const val = parseSafeNumber(raw, 0, maxPct);
    updateField('profitMarginPercent', Math.round(val * 10) / 10);
  };

  const handleMarginBlur = () => {
    setMarginFocused(false);
    setMarginText(String(input.profitMarginPercent));
  };

  const handleBufferInput = (raw: string) => {
    setBufferText(raw);
    if (raw.trim() === '') {
      updateField('discountBufferPercent', 0);
      return;
    }
    const val = parseSafeNumber(raw, 0, 75);
    updateField('discountBufferPercent', Math.round(val * 10) / 10);
  };

  const handleBufferBlur = () => {
    setBufferFocused(false);
    setBufferText(String(input.discountBufferPercent));
  };

  const isMarginCommissionCapped =
    input.profitMethod === 'margin' &&
    input.platformFeeMode === 'percent' &&
    input.profitMarginPercent + input.discountBufferPercent > 95;
  const maxSafeMargin = Math.max(0, 95 - input.discountBufferPercent);

  const sliderPercentBg = (val: number, max: number) => {
    const pct = Math.min(100, Math.max(0, (val / max) * 100));
    return {
      background: `linear-gradient(to right, #10b981 0%, #10b981 ${pct}%, rgba(148, 163, 184, 0.3) ${pct}%, rgba(148, 163, 184, 0.3) 100%)`,
    };
  };

  const profitPresets =
    input.profitMethod === 'margin'
      ? [15, 20, 25, 30, 40, 50, 60]
      : [20, 30, 50, 75, 100, 150, 200];

  return (
    <div className="space-y-6">
      {/* Quick Example Templates */}
      <section
        aria-label="Contoh menu cepat"
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Baru mulai menghitung?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Coba muat contoh menu UMKM untuk melihat cara kerja simulasi.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_TEMPLATES.map((preset, idx) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onLoadPreset(idx)}
                className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Step 1: Identitas & Target Produksi */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <Tag className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              1. Identitas & Target Produksi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Isi nama menu dan jumlah porsi/batch. Biaya bahan baku dan operasional di bawah harus sesuai dengan jumlah porsi/batch ini (misalnya jika diisi 10 porsi/batch, masukkan total biaya bahan untuk 10 porsi/batch; jika diisi 1 porsi/batch, masukkan biaya untuk 1 porsi/batch).
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label
              htmlFor="product-name"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Nama Produk / Menu
            </label>
            <input
              id="product-name"
              type="text"
              value={input.productName}
              onChange={(e) => updateField('productName', e.target.value)}
              placeholder="Contoh: Kopi Susu Gula Aren 250ml"
              maxLength={120}
              className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="batch-portions"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Jumlah Porsi / Batch
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepPortions(-1)}
                disabled={portions <= 1}
                aria-label="Kurangi jumlah porsi"
                className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="batch-portions"
                type="text"
                inputMode="numeric"
                value={input.batchPortions === '' ? '' : String(input.batchPortions)}
                onChange={(e) => handlePortionsChange(e.target.value)}
                onBlur={handlePortionsBlur}
                placeholder="10"
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center font-num text-base font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="button"
                onClick={() => stepPortions(1)}
                aria-label="Tambah jumlah porsi"
                className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Minimal 1 porsi/batch.
            </p>
          </div>
        </div>
      </section>

      {/* Step 2: Rincian Biaya Bahan Baku */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShoppingBasket className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                2. Rincian Biaya Bahan Baku
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setQuickCalcOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Calculator className="h-3.5 w-3.5 shrink-0" />
              <span>Kalkulator Cepat</span>
            </button>
          </div>
          <div className="mt-1.5 flex flex-wrap items-end justify-between gap-2 pl-[30px]">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex-1 min-w-[200px]">
              Masukkan total harga bahan untuk membuat <strong className="text-slate-700 dark:text-slate-200">{portions} porsi/batch</strong> sesuai target produksi di atas (bila diisi 1 porsi/batch, masukkan biaya bahan untuk 1 porsi/batch).
            </p>
            <span className="font-num text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
              {formatRupiah(totalIngredientsCost)}
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="hidden sm:grid sm:grid-cols-12 sm:gap-3 text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
            <span className="sm:col-span-5">Nama Bahan</span>
            <span className="sm:col-span-3">Takaran / Jumlah (satuan)</span>
            <span className="sm:col-span-3">Total Harga (Rp)</span>
            <span className="sm:col-span-1 text-right">Hapus</span>
          </div>

          {input.ingredients.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-12 sm:items-center sm:gap-3 sm:border-0 sm:bg-transparent sm:p-0 dark:border-slate-800 dark:bg-slate-950/50 sm:dark:bg-transparent"
            >
              <div className="sm:col-span-5">
                <label
                  htmlFor={`ingredient-name-${item.id}`}
                  className="mb-1.5 block text-xs font-semibold text-slate-600 sm:hidden dark:text-slate-300"
                >
                  Bahan #{idx + 1}
                </label>
                <input
                  id={`ingredient-name-${item.id}`}
                  type="text"
                  value={item.name}
                  onChange={(e) =>
                    updateIngredient(item.id, { name: e.target.value })
                  }
                  placeholder="Contoh: Ayam Potong"
                  aria-label={`Nama bahan ${idx + 1}`}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>

              <div className="grid grid-cols-2 items-end gap-3 sm:col-span-6 sm:grid-cols-6 sm:items-center sm:gap-3">
                <div className="flex flex-col justify-end sm:block sm:col-span-3">
                  <label
                    htmlFor={`ingredient-qty-${item.id}`}
                    className="mb-1.5 block text-[11px] font-medium leading-tight text-slate-500 sm:hidden dark:text-slate-400"
                  >
                    Takaran / Jumlah (satuan)
                  </label>
                  <input
                    id={`ingredient-qty-${item.id}`}
                    type="text"
                    value={item.quantity}
                    onChange={(e) =>
                      updateIngredient(item.id, { quantity: e.target.value })
                    }
                    placeholder="1 kg, 250 gr, 2 pcs"
                    aria-label={`Takaran bahan ${idx + 1}`}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="flex flex-col justify-end sm:block sm:col-span-3">
                  <label
                    htmlFor={`ingredient-price-${item.id}`}
                    className="mb-1.5 block text-[11px] font-medium leading-tight text-slate-500 sm:hidden dark:text-slate-400"
                  >
                    Total Harga (Rp)
                  </label>
                  <div className="relative flex items-center">
                    <span className="pointer-events-none absolute left-3 text-xs font-semibold text-slate-400">
                      Rp
                    </span>
                    <input
                      id={`ingredient-price-${item.id}`}
                      type="text"
                      inputMode="numeric"
                      value={formatNumberInput(item.totalPrice)}
                      onChange={(e) =>
                        updateIngredient(item.id, {
                          totalPrice: parseCurrencyField(e.target.value),
                        })
                      }
                      placeholder="0"
                      aria-label={`Harga bahan ${idx + 1}`}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-right font-num text-sm font-medium tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200/70 pt-2.5 sm:col-span-1 sm:flex sm:justify-end sm:border-0 sm:pt-0 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => removeIngredient(item.id)}
                  aria-label={`Hapus bahan ${item.name || idx + 1}`}
                  className="flex w-full sm:w-auto min-h-[42px] sm:min-h-[44px] sm:min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/50 px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100/70 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/60 sm:border-0 sm:bg-transparent sm:hover:bg-rose-50 sm:dark:bg-transparent sm:dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">Hapus Baris</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={addIngredient}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/70 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100/80 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Bahan Baku</span>
          </button>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Subtotal {input.ingredients.length} item:{' '}
            <strong className="font-num tabular-nums text-slate-900 dark:text-white">
              {formatRupiah(totalIngredientsCost)}
            </strong>
          </p>
        </div>
      </section>

      {/* Step 3: Biaya Kemasan & Operasional */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <Package className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              3. Biaya Kemasan & Operasional
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tambahkan biaya kemasan per porsi dan biaya operasional (gas, listrik, tenaga) per batch.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="packaging-cost"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Biaya Kemasan & Aksesori per Porsi
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-xs font-semibold text-slate-400">
                Rp
              </span>
              <input
                id="packaging-cost"
                type="text"
                inputMode="numeric"
                value={formatNumberInput(input.packagingCostPerUnit)}
                onChange={(e) =>
                  updateField(
                    'packagingCostPerUnit',
                    parseCurrencyField(e.target.value)
                  )
                }
                placeholder="Contoh: 2.000"
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-right font-num text-sm font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Box, plastik, stiker, sendok. Total {portions} porsi/batch:{' '}
              <strong className="font-num tabular-nums text-slate-800 dark:text-slate-200">
                {formatRupiah(totalPackagingCost)}
              </strong>
            </p>
          </div>

          <div>
            <label
              htmlFor="operational-cost"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <Flame className="h-4 w-4 text-slate-400" />
              <span>Biaya Operasional per Batch</span>
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-xs font-semibold text-slate-400">
                Rp
              </span>
              <input
                id="operational-cost"
                type="text"
                inputMode="numeric"
                value={formatNumberInput(input.operationalCostPerBatch)}
                onChange={(e) =>
                  updateField(
                    'operationalCostPerBatch',
                    parseCurrencyField(e.target.value)
                  )
                }
                placeholder="Contoh: 15.000"
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-right font-num text-sm font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Gas LPG, listrik, air, transportasi belanja, atau tenaga kerja per 1 batch.
            </p>
          </div>
        </div>
      </section>

      {/* Step 4: Biaya Layanan Platform / Marketplace */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <Store className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              4. Biaya Layanan Platform / Buffer Diskon
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lindungi laba Anda dari potongan komisi marketplace, ojek online, atau buffer diskon.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* Segmented Switch: Persen Komisi vs Nominal Tetap */}
          <div
            role="group"
            aria-label="Jenis biaya layanan platform"
            className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => handlePlatformModeChange('percent')}
              className={`min-h-[42px] rounded-lg px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold leading-tight transition-colors cursor-pointer ${
                input.platformFeeMode === 'percent'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Persen Komisi (%)
            </button>
            <button
              type="button"
              onClick={() => handlePlatformModeChange('fixed')}
              className={`min-h-[42px] rounded-lg px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold leading-tight transition-colors cursor-pointer ${
                input.platformFeeMode === 'fixed'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Nominal Tetap (Rp)
            </button>
          </div>

          {input.platformFeeMode === 'percent' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="discount-buffer-input"
                  className="text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Potongan Komisi / Buffer Diskon (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="discount-buffer-input"
                    type="number"
                    min={0}
                    max={75}
                    step={0.5}
                    value={bufferText}
                    onFocus={() => setBufferFocused(true)}
                    onBlur={handleBufferBlur}
                    onChange={(e) => handleBufferInput(e.target.value)}
                    className="w-24 min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-right font-num text-sm font-bold tabular-nums text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <span className="text-sm font-semibold text-slate-500">%</span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={60}
                step={0.5}
                value={Math.min(60, input.discountBufferPercent)}
                onChange={(e) => handleBufferInput(e.target.value)}
                style={sliderPercentBg(
                  Math.min(60, input.discountBufferPercent),
                  60
                )}
                aria-label="Slider potongan komisi atau buffer diskon"
                className="umkm-slider w-full cursor-pointer"
              />

              <div>
                <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  Pilihan Cepat Komisi Marketplace Populer:
                </p>
                <div className="flex flex-wrap gap-2">
                  {MARKETPLACE_PRESETS.map((preset) => {
                    const isSelected =
                      Math.abs(input.discountBufferPercent - preset.pct) < 0.01;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setBufferText(String(preset.pct));
                          updateField('discountBufferPercent', preset.pct);
                        }}
                        className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label
                htmlFor="platform-fixed-fee"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Potongan Biaya Tetap per Porsi / Transaksi (Rp)
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-3.5 text-xs font-semibold text-slate-400">
                  Rp
                </span>
                <input
                  id="platform-fixed-fee"
                  type="text"
                  inputMode="numeric"
                  value={formatNumberInput(input.platformFixedFee)}
                  onChange={(e) =>
                    updateField(
                      'platformFixedFee',
                      parseCurrencyField(e.target.value)
                    )
                  }
                  placeholder="Contoh: 1.500"
                  className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-right font-num text-sm font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[0, 1000, 2000, 3000, 5000].map((fee) => (
                  <button
                    key={fee}
                    type="button"
                    onClick={() =>
                      updateField('platformFixedFee', fee === 0 ? '' : fee)
                    }
                    className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      parseSafeNumber(input.platformFixedFee, 0) === fee
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {fee === 0 ? 'Tanpa Biaya' : formatRupiah(fee)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Step 5: Target Keuntungan (Markup Modal vs Margin Omzet) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800">
          <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              5. Target Keuntungan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Metode:{' '}
              {input.profitMethod === 'markup'
                ? 'Markup Modal (Standar UMKM)'
                : 'Margin Harga Jual (Omzet)'}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {/* Segmented Switch: Markup Modal vs Margin Omzet */}
          <div
            role="group"
            aria-label="Pilih metode perhitungan profit"
            className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={() => handleProfitMethodChange('markup')}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                input.profitMethod === 'markup'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Markup Modal (Rekomendasi)
            </button>
            <button
              type="button"
              onClick={() => handleProfitMethodChange('margin')}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                input.profitMethod === 'margin'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Margin Omzet
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="profit-margin-input"
              className="text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              {input.profitMethod === 'markup'
                ? 'Target Keuntungan dari Modal (%)'
                : 'Target Margin dari Harga Jual (%)'}
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="profit-margin-input"
                type="number"
                min={0}
                max={input.profitMethod === 'margin' ? 75 : 500}
                step={1}
                value={marginText}
                onFocus={() => setMarginFocused(true)}
                onBlur={handleMarginBlur}
                onChange={(e) => handleMarginInput(e.target.value)}
                className="w-24 min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-right font-num text-sm font-bold tabular-nums text-emerald-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-emerald-400"
              />
              <span className="text-sm font-semibold text-slate-500">%</span>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={input.profitMethod === 'margin' ? 75 : 200}
            step={1}
            value={Math.min(
              input.profitMethod === 'margin' ? 75 : 200,
              input.profitMarginPercent
            )}
            onChange={(e) => handleMarginInput(e.target.value)}
            style={sliderPercentBg(
              Math.min(
                input.profitMethod === 'margin' ? 75 : 200,
                input.profitMarginPercent
              ),
              input.profitMethod === 'margin' ? 75 : 200
            )}
            aria-label="Slider target keuntungan"
            className="umkm-slider w-full cursor-pointer"
          />

          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-950/70 dark:text-slate-300">
            {input.profitMethod === 'markup'
              ? 'Untung dihitung dari modal. Contoh: Modal Rp 10.000 + Target 100% = Laba Rp 10.000.'
              : 'Persentase laba bersih dari omzet penjualan akhir (maksimal 75%).'}
          </p>

          {isMarginCommissionCapped && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Kombinasi Margin Omzet ({input.profitMarginPercent}%) + Komisi Platform ({input.discountBufferPercent}%) melebihi batas 95%. Total potongan dibatasi maksimal 95% agar harga jual tetap terhitung, sehingga margin efektif maksimal menjadi{' '}
                <strong className="font-num tabular-nums">{maxSafeMargin.toFixed(1)}%</strong>.
              </span>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              {input.profitMethod === 'markup'
                ? 'Pilihan Cepat Target Untung dari Modal:'
                : 'Pilihan Cepat Margin Harga Jual:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {profitPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setMarginText(String(preset));
                    updateField('profitMarginPercent', preset);
                  }}
                  className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    input.profitMarginPercent === preset
                      ? 'border-emerald-600 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <QuickCalculatorModal
        isOpen={quickCalcOpen}
        onClose={() => setQuickCalcOpen(false)}
      />
    </div>
  );
};
