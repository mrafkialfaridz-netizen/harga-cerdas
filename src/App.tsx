import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  History,
  Moon,
  Sun,
} from 'lucide-react';
import { CalculatorForm } from './components/CalculatorForm';
import { GuideView } from './components/GuideView';
import { HistoryView } from './components/HistoryView';
import { OfflineBanner } from './components/OfflineBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { StrategyView } from './components/StrategyView';
import { SummaryPanel } from './components/SummaryPanel';
import type {
  AppTab,
  CalculationInput,
  HistoryRecord,
  RoundingMode,
} from './types/calculator';
import {
  PRESET_TEMPLATES,
  STORAGE_KEYS,
  calculatePricing,
  createEmptyCalculation,
  formatRupiah,
  generateId,
  loadDraft,
  loadHistory,
  saveDraft,
  saveHistory,
} from './utils/calculator';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('calculator');
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [input, setInput] = useState<CalculationInput>(() => loadDraft());
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistory());
  const [justSaved, setJustSaved] = useState(false);

  const summary = useMemo(() => calculatePricing(input), [input]);

  // Persist current draft automatically in device LocalStorage
  useEffect(() => {
    saveDraft(input);
  }, [input]);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem(STORAGE_KEYS.THEME, next ? 'dark' : 'light');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleLoadPreset = (presetIndex: number) => {
    const preset = PRESET_TEMPLATES[presetIndex];
    if (!preset) return;
    setInput({
      ...preset.data,
      ingredients: preset.data.ingredients.map((item) => ({
        ...item,
        id: generateId(),
      })),
    });
    setJustSaved(false);
  };

  const handleRoundingChange = (roundingMode: RoundingMode) => {
    setInput((prev) => ({ ...prev, roundingMode }));
  };

  const handleSaveToHistory = () => {
    const now = new Date().toISOString();
    const recordId = input.id || generateId();
    const cleanInput: CalculationInput = {
      ...input,
      id: recordId,
      productName: input.productName.trim() || 'Produk UMKM Tanpa Nama',
    };
    const recordSummary = calculatePricing(cleanInput);

    setHistory((prev) => {
      const existingIdx = prev.findIndex((item) => item.id === recordId);
      let nextRecords: HistoryRecord[];
      if (existingIdx >= 0) {
        nextRecords = prev.map((item) =>
          item.id === recordId
            ? {
                ...item,
                updatedAt: now,
                input: cleanInput,
                summary: recordSummary,
              }
            : item
        );
      } else {
        const newRecord: HistoryRecord = {
          id: recordId,
          savedAt: now,
          updatedAt: now,
          input: cleanInput,
          summary: recordSummary,
        };
        nextRecords = [newRecord, ...prev];
      }
      saveHistory(nextRecords);
      return nextRecords;
    });

    setInput(cleanInput);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2200);
  };

  const handleResetForm = () => {
    setInput(createEmptyCalculation());
    setJustSaved(false);
  };

  const handleLoadHistoryRecord = (record: HistoryRecord) => {
    setInput({
      ...record.input,
      id: record.id,
      ingredients: record.input.ingredients.map((item) => ({ ...item })),
    });
    setActiveTab('calculator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHistoryRecord = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
    if (input.id === id) {
      setInput((prev) => ({ ...prev, id: undefined }));
    }
  };

  const handleClearAllHistory = () => {
    setHistory([]);
    saveHistory([]);
    setInput((prev) => ({ ...prev, id: undefined }));
  };

  const handleOpenStrategy = () => {
    setActiveTab('strategy');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isEditingExisting = Boolean(
    input.id && history.some((item) => item.id === input.id)
  );

  const navItems: Array<{
    id: AppTab;
    mobileLabel: string;
    desktopLabel: string;
    icon: typeof Calculator;
  }> = [
    {
      id: 'calculator',
      mobileLabel: 'Kalkulator',
      desktopLabel: 'Kalkulator & Output',
      icon: Calculator,
    },
    {
      id: 'strategy',
      mobileLabel: 'Strategi',
      desktopLabel: 'Grafik & Strategi',
      icon: BarChart3,
    },
    {
      id: 'history',
      mobileLabel: 'Riwayat',
      desktopLabel: 'Riwayat',
      icon: History,
    },
    {
      id: 'guide',
      mobileLabel: 'Panduan',
      desktopLabel: 'Panduan',
      icon: BookOpen,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex h-[52px] lg:h-16 max-w-6xl items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('calculator')}
            className="text-left font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            HargaCerdas
          </button>

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-7"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <span>
                    {item.desktopLabel}
                    {item.id === 'history' && history.length > 0
                      ? ` (${history.length})`
                      : ''}
                  </span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>
            <div className="sm:hidden">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
              title={isDark ? 'Mode Terang' : 'Mode Gelap'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <OfflineBanner />

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 pb-24 lg:py-8">
        {activeTab === 'calculator' && (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
                  Hitung Modal & Harga Jual Produk
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Simulasi HPP, Markup vs Margin Omzet, BEP, dan komisi marketplace dalam satu layar.
                </p>
              </div>

              {/* Compact Mobile Inline Snapshot (non-sticky) */}
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 lg:hidden dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    BEP / Porsi
                  </span>
                  <p className="font-num text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatRupiah(summary.bepPerUnit)}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Harga Jual Ideal
                  </span>
                  <p className="font-num text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(summary.idealPriceRounded)}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
              <div className="lg:col-span-7">
                <CalculatorForm
                  input={input}
                  totalIngredientsCost={summary.totalIngredientsCost}
                  totalPackagingCost={summary.totalPackagingCost}
                  portions={summary.portions}
                  onChange={setInput}
                  onLoadPreset={handleLoadPreset}
                />
              </div>

              <div className="lg:col-span-5 lg:sticky lg:top-22">
                <SummaryPanel
                  input={input}
                  summary={summary}
                  onRoundingChange={handleRoundingChange}
                  onSaveHistory={handleSaveToHistory}
                  onResetForm={handleResetForm}
                  onOpenStrategy={handleOpenStrategy}
                  isEditingExisting={isEditingExisting}
                  justSaved={justSaved}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'strategy' && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Grafik & Strategi Harga
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Produk aktif:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {input.productName.trim() || 'Menu UMKM Baru'}
                </strong>{' '}
                · {summary.portions} porsi/batch
              </p>
            </div>
            <StrategyView
              input={input}
              summary={summary}
              onGoToCalculator={() => setActiveTab('calculator')}
            />
          </div>
        )}

        {activeTab === 'history' && (
          <HistoryView
            records={history}
            onLoadRecord={handleLoadHistoryRecord}
            onDeleteRecord={handleDeleteHistoryRecord}
            onClearAll={handleClearAllHistory}
            onGoToCalculator={() => setActiveTab('calculator')}
          />
        )}

        {activeTab === 'guide' && <GuideView />}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Menu navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-950/95 pb-safe"
      >
        <div className="mx-auto grid h-[60px] max-w-lg grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className="h-5 w-5 shrink-0"
                  strokeWidth={isActive ? 2.4 : 1.8}
                />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                  {item.id === 'history' && history.length > 0
                    ? ` (${history.length})`
                    : ''}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
