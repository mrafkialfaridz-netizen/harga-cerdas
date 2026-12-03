import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calculator, Check, Copy, Delete, X } from 'lucide-react';

interface QuickCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type CalcOperator = '+' | '-' | '×' | '÷';

interface CalcTokenNumber {
  type: 'number';
  value: number;
  isPercent: boolean;
}

interface CalcTokenOperator {
  type: 'operator';
  value: CalcOperator;
}

type CalcToken = CalcTokenNumber | CalcTokenOperator;

function cleanFloat(num: number): number {
  if (!Number.isFinite(num)) return NaN;
  const rounded = Number(num.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function formatCalcResult(num: number): string {
  const cleaned = cleanFloat(num);
  if (!Number.isFinite(cleaned)) return 'Error';
  // Avoid scientific notation for ordinary business numbers when possible
  return String(cleaned);
}

function formatIndonesianNumberDisplay(numStr: string): string {
  if (!/^-?\d+(\.\d*)?$/.test(numStr)) return numStr;
  const isNegative = numStr.startsWith('-');
  const unsigned = isNegative ? numStr.slice(1) : numStr;
  const dotIdx = unsigned.indexOf('.');
  const intPart = dotIdx >= 0 ? unsigned.slice(0, dotIdx) : unsigned;
  const decPart = dotIdx >= 0 ? unsigned.slice(dotIdx + 1) : null;
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = isNegative ? '-' : '';
  return decPart !== null ? `${sign}${formattedInt},${decPart}` : `${sign}${formattedInt}`;
}

function formatDisplayWithSpaces(expr: string): string {
  if (!expr) return '';
  const withFormattedNumbers = expr.replace(/\d+(\.\d*)?/g, (match) =>
    formatIndonesianNumberDisplay(match)
  );
  return withFormattedNumbers
    .replace(/([+\-×÷])/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeExpression(expr: string): CalcToken[] | null {
  const tokens: CalcToken[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    // Unary minus at start or right after another operator
    const prev = tokens[tokens.length - 1];
    const isUnaryMinus =
      ch === '-' && (!prev || prev.type === 'operator');

    if (isUnaryMinus || /\d/.test(ch) || ch === '.') {
      let numStr = isUnaryMinus ? '-' : '';
      if (isUnaryMinus) i++;

      let hasDigits = false;
      let hasDot = false;
      while (i < expr.length && (/\d/.test(expr[i]) || expr[i] === '.')) {
        if (expr[i] === '.') {
          if (hasDot) return null;
          hasDot = true;
        } else {
          hasDigits = true;
        }
        numStr += expr[i];
        i++;
      }

      if (!hasDigits) return null;

      let isPercent = false;
      if (i < expr.length && expr[i] === '%') {
        isPercent = true;
        i++;
      }

      const parsed = Number.parseFloat(numStr);
      if (!Number.isFinite(parsed)) return null;

      tokens.push({ type: 'number', value: parsed, isPercent });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '×' || ch === '÷') {
      if (!prev || prev.type !== 'number') return null;
      tokens.push({ type: 'operator', value: ch });
      i++;
      continue;
    }

    return null;
  }

  return tokens;
}

function evaluateExpression(expr: string): { value: number | null; error: string | null } {
  if (!expr.trim()) {
    return { value: 0, error: null };
  }

  // Strip trailing operator or decimal point for live preview safety
  let cleanExpr = expr.trim();
  while (
    cleanExpr.length > 0 &&
    ['+', '-', '×', '÷', '.'].includes(cleanExpr[cleanExpr.length - 1])
  ) {
    cleanExpr = cleanExpr.slice(0, -1);
  }

  if (!cleanExpr) {
    return { value: 0, error: null };
  }

  const tokens = tokenizeExpression(cleanExpr);
  if (!tokens || tokens.length === 0) {
    return { value: null, error: 'Format tidak valid' };
  }

  // Pass 1: handle × and ÷ (percent operands act as value / 100)
  const pass1: CalcToken[] = [];
  let idx = 0;
  while (idx < tokens.length) {
    const token = tokens[idx];
    if (
      token.type === 'operator' &&
      (token.value === '×' || token.value === '÷')
    ) {
      const leftToken = pass1.pop();
      const rightToken = tokens[idx + 1];
      if (
        !leftToken ||
        leftToken.type !== 'number' ||
        !rightToken ||
        rightToken.type !== 'number'
      ) {
        return { value: null, error: 'Format tidak valid' };
      }

      const leftVal = leftToken.isPercent
        ? leftToken.value / 100
        : leftToken.value;
      const rightVal = rightToken.isPercent
        ? rightToken.value / 100
        : rightToken.value;

      if (token.value === '÷' && rightVal === 0) {
        return { value: null, error: 'Tidak dapat dibagi 0' };
      }

      const combined =
        token.value === '×' ? leftVal * rightVal : leftVal / rightVal;

      pass1.push({
        type: 'number',
        value: cleanFloat(combined),
        isPercent: false,
      });
      idx += 2;
      continue;
    }

    pass1.push(token);
    idx += 1;
  }

  // Pass 2: handle + and - left-to-right (A + B% => A + A * B / 100)
  const firstToken = pass1[0];
  if (!firstToken || firstToken.type !== 'number') {
    return { value: null, error: 'Format tidak valid' };
  }

  let acc = firstToken.isPercent ? firstToken.value / 100 : firstToken.value;
  for (let j = 1; j < pass1.length; j += 2) {
    const opToken = pass1[j];
    const rhsToken = pass1[j + 1];
    if (
      !opToken ||
      opToken.type !== 'operator' ||
      !rhsToken ||
      rhsToken.type !== 'number'
    ) {
      return { value: null, error: 'Format tidak valid' };
    }

    const rhsVal = rhsToken.isPercent
      ? (acc * rhsToken.value) / 100
      : rhsToken.value;

    acc = opToken.value === '+' ? acc + rhsVal : acc - rhsVal;
    acc = cleanFloat(acc);
  }

  if (!Number.isFinite(acc)) {
    return { value: null, error: 'Error' };
  }

  return { value: acc, error: null };
}

function getCurrentSegment(expr: string): string {
  const match = expr.match(/[^+\-×÷]*$/);
  return match ? match[0] : '';
}

export const QuickCalculatorModal: React.FC<QuickCalculatorModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [expression, setExpression] = useState<string>('');
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [finalResult, setFinalResult] = useState<string>('0');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [resultPulse, setResultPulse] = useState<boolean>(false);

  const liveEval = useMemo(() => evaluateExpression(expression), [expression]);

  const activeResultText = useMemo(() => {
    if (errorText) return errorText;
    if (justEvaluated) return finalResult;
    if (!expression) return '0';
    if (liveEval.error) return liveEval.error;
    if (liveEval.value !== null) return formatCalcResult(liveEval.value);
    return '0';
  }, [errorText, justEvaluated, finalResult, expression, liveEval]);

  const displayedResultText = useMemo(
    () => formatIndonesianNumberDisplay(activeResultText),
    [activeResultText]
  );

  useEffect(() => {
    if (!resultPulse) return;
    const timer = window.setTimeout(() => setResultPulse(false), 320);
    return () => window.clearTimeout(timer);
  }, [resultPulse]);

  const handleClear = useCallback(() => {
    setExpression('');
    setJustEvaluated(false);
    setFinalResult('0');
    setErrorText(null);
    setCopied(false);
  }, []);

  const handleDigit = useCallback(
    (digit: string) => {
      setErrorText(null);
      if (justEvaluated) {
        setExpression(digit);
        setJustEvaluated(false);
        return;
      }

      setExpression((prev) => {
        const seg = getCurrentSegment(prev);
        if (seg.endsWith('%')) return prev;
        if (seg === '0') {
          if (digit === '0') return prev;
          return prev.slice(0, -1) + digit;
        }
        return prev + digit;
      });
    },
    [justEvaluated]
  );

  const handleDecimal = useCallback(() => {
    setErrorText(null);
    if (justEvaluated) {
      setExpression('0.');
      setJustEvaluated(false);
      return;
    }

    setExpression((prev) => {
      const seg = getCurrentSegment(prev);
      if (seg.includes('.') || seg.endsWith('%')) return prev;
      if (seg === '') return prev + '0.';
      return prev + '.';
    });
  }, [justEvaluated]);

  const handleOperator = useCallback(
    (op: CalcOperator) => {
      if (errorText) {
        setErrorText(null);
        setExpression(op === '-' ? '-' : '');
        setJustEvaluated(false);
        return;
      }

      if (justEvaluated) {
        const base = finalResult === 'Error' ? '0' : finalResult;
        setExpression(base + op);
        setJustEvaluated(false);
        return;
      }

      setExpression((prev) => {
        if (!prev) {
          return op === '-' ? '-' : '0' + op;
        }
        if (prev === '-') {
          return op === '-' ? '-' : '';
        }
        const last = prev[prev.length - 1];
        if (last === '.') {
          return prev.slice(0, -1) + op;
        }
        if (last === '+' || last === '-' || last === '×' || last === '÷') {
          return prev.slice(0, -1) + op;
        }
        return prev + op;
      });
    },
    [errorText, justEvaluated, finalResult]
  );

  const handlePercent = useCallback(() => {
    setErrorText(null);
    if (justEvaluated) {
      const num = Number.parseFloat(finalResult);
      if (Number.isFinite(num)) {
        const next = formatCalcResult(num / 100);
        setExpression(next);
        setFinalResult(next);
      }
      setJustEvaluated(false);
      return;
    }

    setExpression((prev) => {
      const seg = getCurrentSegment(prev);
      if (!seg || seg === '-' || seg.endsWith('.') || seg.endsWith('%')) {
        return prev;
      }
      return prev + '%';
    });
  }, [justEvaluated, finalResult]);

  const handleBackspace = useCallback(() => {
    setErrorText(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      setExpression((prev) => (prev.length > 0 ? prev.slice(0, -1) : ''));
      return;
    }
    setExpression((prev) => prev.slice(0, -1));
  }, [justEvaluated]);

  const handleEquals = useCallback(() => {
    const triggerPulse = () => {
      setResultPulse(false);
      window.requestAnimationFrame(() => setResultPulse(true));
    };

    if (!expression.trim()) {
      setFinalResult('0');
      setJustEvaluated(true);
      setErrorText(null);
      triggerPulse();
      return;
    }

    const res = evaluateExpression(expression);
    if (res.error || res.value === null) {
      setErrorText(res.error || 'Error');
      setJustEvaluated(false);
      return;
    }

    const formatted = formatCalcResult(res.value);
    setFinalResult(formatted);
    setJustEvaluated(true);
    setErrorText(null);
    triggerPulse();
  }, [expression]);

  const handleCopyResult = useCallback(async () => {
    if (errorText || liveEval.error) return;
    const textToCopy = activeResultText;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored silently if clipboard is restricted
    }
  }, [activeResultText, errorText, liveEval.error]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.' || e.key === ',') {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOperator('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === '%') {
        e.preventDefault();
        handlePercent();
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOpen,
    onClose,
    handleDigit,
    handleDecimal,
    handleOperator,
    handlePercent,
    handleEquals,
    handleBackspace,
    handleClear,
  ]);

  if (!isOpen) return null;

  const canCopy = !errorText && !(expression && liveEval.error);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-calculator-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Calculator className="h-4 w-4" />
            </span>
            <div>
              <h3
                id="quick-calculator-title"
                className="text-sm font-bold text-slate-900 dark:text-white"
              >
                Kalkulator Cepat
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Alat bantu hitung sebelum isi biaya
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kalkulator cepat"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Display Panel */}
        <div
          className={`mt-4 rounded-xl border p-3.5 text-right transition-colors duration-300 ${
            resultPulse
              ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/40'
              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
          }`}
        >
          <p
            className="min-h-[20px] truncate font-num text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400"
            title={expression ? formatDisplayWithSpaces(expression) : '0'}
          >
            {expression
              ? `${formatDisplayWithSpaces(expression)}${justEvaluated ? ' =' : ''}`
              : '0'}
          </p>
          <p
            className={`mt-1 truncate origin-right font-num text-2xl sm:text-3xl font-extrabold tabular-nums transition-all duration-300 ease-out ${
              resultPulse ? 'scale-[1.04]' : 'scale-100'
            } ${
              errorText
                ? 'text-rose-600 dark:text-rose-400'
                : justEvaluated
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-900 dark:text-white'
            }`}
          >
            {displayedResultText}
          </p>

          <div className="mt-2.5 flex justify-end border-t border-slate-200/70 pt-2.5 dark:border-slate-800/80">
            <button
              type="button"
              disabled={!canCopy}
              onClick={() => void handleCopyResult()}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 shrink-0" />
                  <span>Salin Hasil</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Keypad Grid */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {/* Row 1 */}
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-rose-200 bg-rose-50 font-num text-base font-bold text-rose-700 transition-colors hover:bg-rose-100 active:scale-[0.98] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 cursor-pointer"
          >
            C
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus satu karakter"
            className="flex min-h-[48px] sm:min-h-[50px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Delete className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handlePercent}
            className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-slate-200 bg-slate-100 font-num text-base font-bold text-slate-700 transition-colors hover:bg-slate-200 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            %
          </button>
          <button
            type="button"
            onClick={() => handleOperator('÷')}
            aria-label="Bagi"
            className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-emerald-200 bg-emerald-50 font-num text-lg font-bold text-emerald-700 transition-colors hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/70 cursor-pointer"
          >
            ÷
          </button>

          {/* Row 2 */}
          {['7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-slate-200 bg-white font-num text-lg font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('×')}
            aria-label="Kali"
            className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-emerald-200 bg-emerald-50 font-num text-lg font-bold text-emerald-700 transition-colors hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/70 cursor-pointer"
          >
            ×
          </button>

          {/* Row 3 */}
          {['4', '5', '6'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-slate-200 bg-white font-num text-lg font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('-')}
            aria-label="Kurang"
            className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-emerald-200 bg-emerald-50 font-num text-lg font-bold text-emerald-700 transition-colors hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/70 cursor-pointer"
          >
            -
          </button>

          {/* Row 4 */}
          {['1', '2', '3'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-slate-200 bg-white font-num text-lg font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('+')}
            aria-label="Tambah"
            className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-emerald-200 bg-emerald-50 font-num text-lg font-bold text-emerald-700 transition-colors hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/70 cursor-pointer"
          >
            +
          </button>

          {/* Row 5 */}
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="col-span-2 min-h-[48px] sm:min-h-[50px] rounded-xl border border-slate-200 bg-white font-num text-lg font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDecimal}
            className="min-h-[48px] sm:min-h-[50px] rounded-xl border border-slate-200 bg-white font-num text-lg font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEquals}
            aria-label="Sama dengan"
            className="min-h-[48px] sm:min-h-[50px] rounded-xl bg-emerald-600 font-num text-lg font-bold text-white transition-colors hover:bg-emerald-700 active:scale-[0.98] cursor-pointer"
          >
            =
          </button>
        </div>
      </div>
    </div>
  );
};
