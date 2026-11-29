export type AppTab = 'calculator' | 'strategy' | 'history' | 'guide';

export type RoundingMode = 'none' | 'hundreds' | 'thousands';

export type ProfitMethod = 'markup' | 'margin';

export type PlatformFeeMode = 'percent' | 'fixed';

export interface IngredientItem {
  id: string;
  name: string;
  quantity: string;
  totalPrice: number | '';
}

export interface CalculationInput {
  id?: string;
  productName: string;
  batchPortions: number | '';
  ingredients: IngredientItem[];
  packagingCostPerUnit: number | '';
  operationalCostPerBatch: number | '';
  profitMethod: ProfitMethod;
  profitMarginPercent: number;
  platformFeeMode: PlatformFeeMode;
  discountBufferPercent: number;
  platformFixedFee: number | '';
  roundingMode: RoundingMode;
}

export interface CalculationSummary {
  portions: number;
  totalIngredientsCost: number;
  ingredientsPerUnit: number;
  packagingPerUnit: number;
  totalPackagingCost: number;
  operationalCost: number;
  operationalPerUnit: number;
  totalModalBatch: number;
  hppPerUnit: number;
  bepPerUnit: number;
  normalPriceRaw: number;
  normalPriceRounded: number;
  idealPriceRaw: number;
  idealPriceRounded: number;
  bufferedPriceRaw: number;
  bufferedPriceRounded: number;
  platformFeePerUnit: number;
  netProfitPerUnit: number;
  netProfitPerBatch: number;
  netProfitPerUnitNormal: number;
  netProfitPerBatchNormal: number;
  netProfitPerUnitBuffered: number;
  netProfitPerBatchBuffered: number;
  effectiveMarginPercent: number;
  effectiveMarkupPercent: number;
  costShareIngredientsPct: number;
  costSharePackagingPct: number;
  costShareOperationalPct: number;
  revenueShareIngredientsPct: number;
  revenueSharePackagingPct: number;
  revenueShareOperationalPct: number;
  revenueSharePlatformPct: number;
  revenueShareProfitPct: number;
  marginCapped: boolean;
  maxAllowedMarginPct: number;
}

export interface HistoryRecord {
  id: string;
  savedAt: string;
  updatedAt: string;
  input: CalculationInput;
  summary: CalculationSummary;
}
