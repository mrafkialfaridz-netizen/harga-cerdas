import type {
  CalculationInput,
  CalculationSummary,
  HistoryRecord,
  IngredientItem,
  PlatformFeeMode,
  ProfitMethod,
  RoundingMode,
} from '../types/calculator';

export const STORAGE_KEYS = {
  HISTORY: 'umkm_calc_history_v1',
  DRAFT: 'umkm_calc_draft_v1',
  THEME: 'umkm_calc_theme_v1',
} as const;

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Safely parses unknown numeric input into a finite non-negative number clamped within bounds.
 */
export function parseSafeNumber(
  value: unknown,
  min = 0,
  max = 1_000_000_000
): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || Number.isNaN(value)) return min;
    return Math.min(max, Math.max(min, value));
  }
  if (typeof value === 'string') {
    const raw = value.replace(/[^\d.,-]/g, '');
    // Handle Indonesian thousand separators like "10.000" or "1.250.000" when no comma is present
    const normalized =
      /^-?\d{1,3}(\.\d{3})+$/.test(raw)
        ? raw.replace(/\./g, '')
        : raw.replace(',', '.');
    const parsed = Number.parseFloat(normalized);
    if (!Number.isFinite(parsed) || Number.isNaN(parsed)) return min;
    return Math.min(max, Math.max(min, parsed));
  }
  return min;
}

/**
 * Parses currency input string into clean number or ''.
 */
export function parseCurrencyField(raw: string): number | '' {
  const digitsOnly = raw.replace(/[^\d]/g, '');
  if (!digitsOnly) return '';
  const num = Number.parseInt(digitsOnly, 10);
  if (!Number.isFinite(num) || Number.isNaN(num)) return '';
  return Math.min(1_000_000_000, Math.max(0, num));
}

export function formatNumberInput(value: number | ''): string {
  if (value === '' || !Number.isFinite(value)) return '';
  return new Intl.NumberFormat('id-ID').format(Math.max(0, Math.round(value)));
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) && !Number.isNaN(amount) ? amount : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
}

export function roundSellingPrice(price: number, mode: RoundingMode): number {
  const safe = Number.isFinite(price) && price > 0 ? price : 0;
  if (safe === 0) return 0;
  if (mode === 'hundreds') {
    return Math.ceil(safe / 100) * 100;
  }
  if (mode === 'thousands') {
    return Math.ceil(safe / 1000) * 1000;
  }
  return Math.round(safe);
}

export function calculatePricing(input: CalculationInput): CalculationSummary {
  const portions = Math.max(
    1,
    Math.floor(parseSafeNumber(input.batchPortions, 1, 1_000_000))
  );

  const totalIngredientsCost = (input.ingredients || []).reduce((sum, item) => {
    return sum + parseSafeNumber(item.totalPrice, 0, 1_000_000_000);
  }, 0);
  const ingredientsPerUnit = totalIngredientsCost / portions;

  const packagingPerUnit = parseSafeNumber(
    input.packagingCostPerUnit,
    0,
    100_000_000
  );
  const totalPackagingCost = packagingPerUnit * portions;
  const operationalCost = parseSafeNumber(
    input.operationalCostPerBatch,
    0,
    1_000_000_000
  );
  const operationalPerUnit = operationalCost / portions;

  const totalModalBatch =
    totalIngredientsCost + totalPackagingCost + operationalCost;
  const hppPerUnit = totalModalBatch / portions;
  const hppPerUnitDisplayed = Math.round(hppPerUnit);

  const profitMethod: ProfitMethod =
    input.profitMethod === 'margin' ? 'margin' : 'markup';
  const platformFeeMode: PlatformFeeMode =
    input.platformFeeMode === 'fixed' ? 'fixed' : 'percent';

  const commPct =
    platformFeeMode === 'percent'
      ? parseSafeNumber(input.discountBufferPercent, 0, 75)
      : 0;
  const commRate = commPct / 100;
  const fixedFeePerUnit =
    platformFeeMode === 'fixed'
      ? parseSafeNumber(input.platformFixedFee, 0, 100_000_000)
      : 0;

  let normalPriceRaw = 0;
  let idealPriceRaw = 0;
  let marginCapped = false;
  const maxAllowedMarginPct =
    platformFeeMode === 'percent' ? Math.max(0, 95 - commPct) : 75;

  if (profitMethod === 'markup') {
    const markupRate = parseSafeNumber(input.profitMarginPercent, 0, 500) / 100;
    const targetRevenueBeforeFee = hppPerUnit * (1 + markupRate);
    normalPriceRaw = targetRevenueBeforeFee;
    if (platformFeeMode === 'percent') {
      idealPriceRaw =
        targetRevenueBeforeFee / Math.max(0.05, 1 - commRate);
    } else {
      idealPriceRaw =
        hppPerUnit > 0 || fixedFeePerUnit > 0
          ? targetRevenueBeforeFee + fixedFeePerUnit
          : 0;
    }
  } else {
    const marginPct = parseSafeNumber(input.profitMarginPercent, 0, 75);
    const marginRate = marginPct / 100;
    normalPriceRaw = hppPerUnit / Math.max(0.05, 1 - marginRate);
    if (platformFeeMode === 'percent') {
      if (marginPct + commPct > 95) {
        marginCapped = true;
      }
      idealPriceRaw =
        hppPerUnit / Math.max(0.05, 1 - marginRate - commRate);
    } else {
      idealPriceRaw =
        (hppPerUnit + fixedFeePerUnit) / Math.max(0.05, 1 - marginRate);
    }
  }

  const normalPriceRounded = roundSellingPrice(
    normalPriceRaw,
    input.roundingMode
  );
  const idealPriceRounded = roundSellingPrice(
    idealPriceRaw,
    input.roundingMode
  );

  // Break-Even Point (BEP) per unit including platform fee
  const bepPerUnit = Math.round(
    platformFeeMode === 'percent'
      ? hppPerUnit / Math.max(0.05, 1 - commRate)
      : hppPerUnit + fixedFeePerUnit
  );

  // Actual platform fee & profit at Ideal Rounded Price (aligned in whole Rupiah with displayed Modal & batch)
  const platformFeePerUnit = Math.round(
    platformFeeMode === 'percent'
      ? idealPriceRounded * commRate
      : idealPriceRounded > 0
        ? fixedFeePerUnit
        : 0
  );

  const netProfitPerUnit =
    idealPriceRounded > 0
      ? idealPriceRounded - platformFeePerUnit - hppPerUnitDisplayed
      : 0;
  const netProfitPerBatch = netProfitPerUnit * portions;

  const netProfitPerUnitNormal =
    normalPriceRounded > 0 ? normalPriceRounded - hppPerUnitDisplayed : 0;
  const netProfitPerBatchNormal = netProfitPerUnitNormal * portions;

  const effectiveMarginPercent =
    idealPriceRounded > 0 ? (netProfitPerUnit / idealPriceRounded) * 100 : 0;
  const hppMarkupBase = hppPerUnitDisplayed > 0 ? hppPerUnitDisplayed : hppPerUnit;
  const effectiveMarkupPercent =
    hppMarkupBase > 0 ? (netProfitPerUnit / hppMarkupBase) * 100 : 0;

  const costShareIngredientsPct =
    totalModalBatch > 0 ? (totalIngredientsCost / totalModalBatch) * 100 : 0;
  const costSharePackagingPct =
    totalModalBatch > 0 ? (totalPackagingCost / totalModalBatch) * 100 : 0;
  const costShareOperationalPct =
    totalModalBatch > 0 ? (operationalCost / totalModalBatch) * 100 : 0;

  const revDenominator = idealPriceRounded > 0 ? idealPriceRounded : 1;
  const pkgPerUnitRounded = Math.round(packagingPerUnit);
  const opPerUnitRounded =
    totalIngredientsCost > 0
      ? Math.round(operationalPerUnit)
      : Math.max(0, hppPerUnitDisplayed - pkgPerUnitRounded);
  const ingPerUnitRounded =
    totalIngredientsCost > 0
      ? Math.max(0, hppPerUnitDisplayed - pkgPerUnitRounded - opPerUnitRounded)
      : 0;

  const revenueShareIngredientsPct =
    idealPriceRounded > 0 ? (ingPerUnitRounded / revDenominator) * 100 : 0;
  const revenueSharePackagingPct =
    idealPriceRounded > 0 ? (pkgPerUnitRounded / revDenominator) * 100 : 0;
  const revenueShareOperationalPct =
    idealPriceRounded > 0 ? (opPerUnitRounded / revDenominator) * 100 : 0;
  const revenueSharePlatformPct =
    idealPriceRounded > 0 ? (platformFeePerUnit / revDenominator) * 100 : 0;
  const revenueShareProfitPct =
    idealPriceRounded > 0
      ? Math.max(0, (netProfitPerUnit / revDenominator) * 100)
      : 0;

  return {
    portions,
    totalIngredientsCost,
    ingredientsPerUnit: ingPerUnitRounded,
    packagingPerUnit: pkgPerUnitRounded,
    totalPackagingCost,
    operationalCost,
    operationalPerUnit: opPerUnitRounded,
    totalModalBatch,
    hppPerUnit,
    bepPerUnit,
    normalPriceRaw,
    normalPriceRounded,
    idealPriceRaw,
    idealPriceRounded,
    bufferedPriceRaw: idealPriceRaw,
    bufferedPriceRounded: idealPriceRounded,
    platformFeePerUnit,
    netProfitPerUnit,
    netProfitPerBatch,
    netProfitPerUnitNormal,
    netProfitPerBatchNormal,
    netProfitPerUnitBuffered: netProfitPerUnit,
    netProfitPerBatchBuffered: netProfitPerBatch,
    effectiveMarginPercent,
    effectiveMarkupPercent,
    costShareIngredientsPct,
    costSharePackagingPct,
    costShareOperationalPct,
    revenueShareIngredientsPct,
    revenueSharePackagingPct,
    revenueShareOperationalPct,
    revenueSharePlatformPct,
    revenueShareProfitPct,
    marginCapped,
    maxAllowedMarginPct,
  };
}

export interface MarginHealthInfo {
  level: 'loss' | 'thin' | 'fair' | 'healthy' | 'excellent';
  badge: string;
  headline: string;
  summary: string;
  tip: string;
}

export function getMarginHealth(
  effectiveMarginPercent: number,
  netProfitPerUnit: number,
  idealPriceRounded: number
): MarginHealthInfo {
  if (idealPriceRounded <= 0) {
    return {
      level: 'fair',
      badge: 'Menunggu Data',
      headline: 'Isi Biaya Modal Terlebih Dahulu',
      summary: 'Masukkan biaya bahan baku, kemasan, atau operasional untuk melihat analisis margin.',
      tip: 'Tips: Coba muat salah satu contoh menu UMKM untuk melihat simulasi instan.',
    };
  }
  if (netProfitPerUnit <= 0) {
    return {
      level: 'loss',
      badge: 'Rugi / Impas',
      headline: 'Margin Belum Menghasilkan Laba',
      summary: 'Harga jual saat ini baru menutup modal dan potongan biaya platform tanpa keuntungan bersih.',
      tip: 'Tips: Naikkan persentase target profit atau pilih metode pembulatan ke atas agar bisnis tetap untung.',
    };
  }
  if (effectiveMarginPercent < 15) {
    return {
      level: 'thin',
      badge: 'Margin Tipis',
      headline: 'Margin Tipis (Waspada)',
      summary: 'Ruang untuk diskon, retur, atau kenaikan harga bahan baku masih sangat terbatas.',
      tip: 'Tips: Pertimbangkan menaikkan target profit ke minimal 25–30% atau efisiensi biaya kemasan.',
    };
  }
  if (effectiveMarginPercent < 25) {
    return {
      level: 'fair',
      badge: 'Margin Cukup',
      headline: 'Margin Cukup Sehat',
      summary: 'Cukup aman untuk penjualan harian reguler, namun tetap perlu berhati-hati saat ikut promo diskon besar.',
      tip: 'Tips: Gunakan harga buffer diskon sebelum mendaftarkan menu ke campaign flash sale.',
    };
  }
  if (effectiveMarginPercent < 30) {
    return {
      level: 'healthy',
      badge: 'Margin Sehat',
      headline: 'Margin Sehat',
      summary: 'Komposisi keuntungan cukup seimbang untuk menopang biaya operasional dan promosi ringan.',
      tip: 'Tips: Anda dapat memberi promo diskon maksimal 5–10% atau paket bundling hemat.',
    };
  }
  return {
    level: 'excellent',
    badge: 'Margin Sangat Sehat',
    headline: 'Margin Sangat Sehat (Aman)',
    summary: 'Memberikan ruang aman untuk promo diskon, flash sale, dan retur tanpa mengorbankan keuntungan bisnis.',
    tip: 'Tips: Anda memiliki ruang margin yang sangat bagus! Cocok untuk strategi bundling beli 2 diskon 10% atau ikut program gratis ongkir ekstra marketplace.',
  };
}

export interface PsychologicalPricingOption {
  id: 'charm' | 'thousands' | 'buffer15';
  title: string;
  subtitle: string;
  price: number;
  profitPerUnit: number;
  marginPercent: number;
}

export function calculatePsychologicalPricing(
  input: CalculationInput,
  summary: CalculationSummary
): PsychologicalPricingOption[] {
  const base = summary.idealPriceRounded;
  if (base <= 0) {
    return [
      {
        id: 'charm',
        title: 'Charm Pricing',
        subtitle: 'Efek psikologis angka 9 menarik pembeli online',
        price: 0,
        profitPerUnit: 0,
        marginPercent: 0,
      },
      {
        id: 'thousands',
        title: 'Pembulatan Ribuan',
        subtitle: 'Harga bulat rapi dan mudah diingat konsumen',
        price: 0,
        profitPerUnit: 0,
        marginPercent: 0,
      },
      {
        id: 'buffer15',
        title: 'Harga Buffer Diskon (+15%)',
        subtitle: 'Harga coret untuk promo diskon 15% agar laba ideal tetap aman',
        price: 0,
        profitPerUnit: 0,
        marginPercent: 0,
      },
    ];
  }

  const commRate =
    input.platformFeeMode === 'percent'
      ? parseSafeNumber(input.discountBufferPercent, 0, 75) / 100
      : 0;
  const fixedFee =
    input.platformFeeMode === 'fixed'
      ? parseSafeNumber(input.platformFixedFee, 0, 100_000_000)
      : 0;
  const displayedHpp = Math.round(summary.hppPerUnit);

  const evalPrice = (p: number) => {
    const fee = Math.round(
      input.platformFeeMode === 'percent' ? p * commRate : fixedFee
    );
    const profit = p - fee - displayedHpp;
    const margin = p > 0 ? (profit / p) * 100 : 0;
    return { profit, margin };
  };

  // 1. Charm Pricing (...900 or ...90 for prices below Rp 2.000)
  let charmPrice = 0;
  if (base < 2000) {
    const candidate90 = Math.floor(base / 100) * 100 + 90;
    charmPrice = candidate90 >= base ? candidate90 : candidate90 + 100;
  } else {
    const candidate = Math.floor(base / 1000) * 1000 + 900;
    charmPrice = candidate >= base ? candidate : candidate + 1000;
  }
  const charmStats = evalPrice(charmPrice);

  // 2. Pembulatan Ribuan
  const thousandsPrice = Math.ceil(base / 1000) * 1000;
  const thousandsStats = evalPrice(thousandsPrice);

  // 3. Harga Buffer Diskon (+15%)
  const buffer15Price = Math.ceil(base / 0.85 / 1000) * 1000;
  const buffer15Discount = Math.round(buffer15Price * 0.15);
  const buffer15AfterDiscount = Math.max(0, buffer15Price - buffer15Discount);
  const buffer15Stats = evalPrice(buffer15AfterDiscount);

  return [
    {
      id: 'charm',
      title: 'Charm Pricing',
      subtitle: 'Efek psikologis angka 9 menarik pembeli online',
      price: charmPrice,
      profitPerUnit: charmStats.profit,
      marginPercent: charmStats.margin,
    },
    {
      id: 'thousands',
      title: 'Pembulatan Ribuan',
      subtitle: 'Harga bulat rapi dan mudah diingat konsumen',
      price: thousandsPrice,
      profitPerUnit: thousandsStats.profit,
      marginPercent: thousandsStats.margin,
    },
    {
      id: 'buffer15',
      title: 'Harga Buffer Diskon (+15%)',
      subtitle: 'Harga coret untuk promo diskon 15% agar laba ideal tetap aman',
      price: buffer15Price,
      profitPerUnit: buffer15Stats.profit,
      marginPercent: buffer15Stats.margin,
    },
  ];
}

export function createEmptyIngredient(): IngredientItem {
  return {
    id: generateId(),
    name: '',
    quantity: '',
    totalPrice: '',
  };
}

export function createEmptyCalculation(): CalculationInput {
  return {
    productName: '',
    batchPortions: 10,
    ingredients: [createEmptyIngredient()],
    packagingCostPerUnit: '',
    operationalCostPerBatch: '',
    profitMethod: 'markup',
    profitMarginPercent: 30,
    platformFeeMode: 'percent',
    discountBufferPercent: 0,
    platformFixedFee: '',
    roundingMode: 'none',
  };
}

export interface PresetTemplate {
  label: string;
  data: Omit<CalculationInput, 'id'>;
}

export const PRESET_TEMPLATES: PresetTemplate[] = [
  {
    label: 'Ayam Kremes Komplit',
    data: {
      productName: 'Ayam Kremes Komplit',
      batchPortions: 10,
      ingredients: [
        { id: 'ex-1', name: 'Ayam Potong Segar', quantity: '1,5 kg (10 potong)', totalPrice: 58000 },
        { id: 'ex-2', name: 'Beras Pulen', quantity: '1,5 kg', totalPrice: 22000 },
        { id: 'ex-3', name: 'Bumbu Ungkep & Kremesan', quantity: '1 paket', totalPrice: 15000 },
        { id: 'ex-4', name: 'Sambal & Lalapan', quantity: '10 porsi', totalPrice: 12000 },
        { id: 'ex-5', name: 'Minyak Goreng', quantity: '500 ml', totalPrice: 9000 },
      ],
      packagingCostPerUnit: 1800,
      operationalCostPerBatch: 15000,
      profitMethod: 'markup',
      profitMarginPercent: 35,
      platformFeeMode: 'percent',
      discountBufferPercent: 20,
      platformFixedFee: '',
      roundingMode: 'thousands',
    },
  },
  {
    label: 'Kopi Susu Gula Aren',
    data: {
      productName: 'Kopi Susu Gula Aren 250ml',
      batchPortions: 1,
      ingredients: [
        { id: 'ex-k1', name: 'Espresso, Susu UHT, Gula Aren & Es', quantity: '1 porsi', totalPrice: 8500 },
      ],
      packagingCostPerUnit: 2000,
      operationalCostPerBatch: 0,
      profitMethod: 'markup',
      profitMarginPercent: 50,
      platformFeeMode: 'percent',
      discountBufferPercent: 6.5,
      platformFixedFee: '',
      roundingMode: 'none',
    },
  },
  {
    label: 'Brownies Kukus Lumer',
    data: {
      productName: 'Brownies Kukus Lumer Box',
      batchPortions: 12,
      ingredients: [
        { id: 'ex-b1', name: 'Dark Cooking Chocolate', quantity: '500 gr', totalPrice: 38000 },
        { id: 'ex-b2', name: 'Telur Ayam & Gula', quantity: '8 butir + 400 gr', totalPrice: 28000 },
        { id: 'ex-b3', name: 'Tepung, Cokelat Bubuk & Mentega', quantity: '1 set', totalPrice: 32000 },
        { id: 'ex-b4', name: 'Topping Keju & Choco Chips', quantity: '200 gr', totalPrice: 18000 },
      ],
      packagingCostPerUnit: 2500,
      operationalCostPerBatch: 18000,
      profitMethod: 'markup',
      profitMarginPercent: 40,
      platformFeeMode: 'percent',
      discountBufferPercent: 0,
      platformFixedFee: '',
      roundingMode: 'thousands',
    },
  },
];

export function sanitizeCalculationInput(raw: unknown): CalculationInput {
  const base = createEmptyCalculation();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  const ingredientsRaw = Array.isArray(obj.ingredients) ? obj.ingredients : [];
  const sanitizedIngredients: IngredientItem[] = ingredientsRaw
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const row = item as Record<string, unknown>;
      const priceVal =
        row.totalPrice === '' || row.totalPrice === null || row.totalPrice === undefined
          ? ''
          : parseSafeNumber(row.totalPrice, 0, 1_000_000_000);
      return {
        id: typeof row.id === 'string' && row.id ? row.id : generateId(),
        name: typeof row.name === 'string' ? row.name.slice(0, 120) : '',
        quantity: typeof row.quantity === 'string' ? row.quantity.slice(0, 60) : '',
        totalPrice: priceVal,
      };
    });

  const rounding: RoundingMode =
    obj.roundingMode === 'none' ||
    obj.roundingMode === 'hundreds' ||
    obj.roundingMode === 'thousands'
      ? obj.roundingMode
      : 'none';

  const profitMethod: ProfitMethod =
    obj.profitMethod === 'margin' ? 'margin' : 'markup';
  const platformFeeMode: PlatformFeeMode =
    obj.platformFeeMode === 'fixed' ? 'fixed' : 'percent';

  const maxProfitPct = profitMethod === 'margin' ? 75 : 500;

  return {
    id: typeof obj.id === 'string' ? obj.id : undefined,
    productName: typeof obj.productName === 'string' ? obj.productName.slice(0, 120) : '',
    batchPortions:
      obj.batchPortions === ''
        ? ''
        : Math.max(1, Math.floor(parseSafeNumber(obj.batchPortions, 1, 1_000_000))),
    ingredients:
      sanitizedIngredients.length > 0
        ? sanitizedIngredients
        : [createEmptyIngredient()],
    packagingCostPerUnit:
      obj.packagingCostPerUnit === '' ||
      obj.packagingCostPerUnit === null ||
      obj.packagingCostPerUnit === undefined
        ? ''
        : parseSafeNumber(obj.packagingCostPerUnit, 0, 100_000_000),
    operationalCostPerBatch:
      obj.operationalCostPerBatch === '' ||
      obj.operationalCostPerBatch === null ||
      obj.operationalCostPerBatch === undefined
        ? ''
        : parseSafeNumber(obj.operationalCostPerBatch, 0, 1_000_000_000),
    profitMethod,
    profitMarginPercent: parseSafeNumber(
      obj.profitMarginPercent ?? 30,
      0,
      maxProfitPct
    ),
    platformFeeMode,
    discountBufferPercent: parseSafeNumber(obj.discountBufferPercent ?? 0, 0, 75),
    platformFixedFee:
      obj.platformFixedFee === '' ||
      obj.platformFixedFee === null ||
      obj.platformFixedFee === undefined
        ? ''
        : parseSafeNumber(obj.platformFixedFee, 0, 100_000_000),
    roundingMode: rounding,
  };
}

export function loadDraft(): CalculationInput {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DRAFT);
    if (!raw) return createEmptyCalculation();
    return sanitizeCalculationInput(JSON.parse(raw));
  } catch {
    return createEmptyCalculation();
  }
}

export function saveDraft(input: CalculationInput): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(input));
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

export function loadHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && item.input)
      .map((item) => {
        const cleanInput = sanitizeCalculationInput(item.input);
        const summary = calculatePricing(cleanInput);
        return {
          id: typeof item.id === 'string' && item.id ? item.id : generateId(),
          savedAt:
            typeof item.savedAt === 'string'
              ? item.savedAt
              : new Date().toISOString(),
          updatedAt:
            typeof item.updatedAt === 'string'
              ? item.updatedAt
              : new Date().toISOString(),
          input: cleanInput,
          summary,
        };
      });
  } catch {
    return [];
  }
}

export function saveHistory(records: HistoryRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(records));
  } catch {
    // Ignore storage errors cleanly
  }
}
