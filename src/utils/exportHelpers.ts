import type { CalculationInput, CalculationSummary } from '../types/calculator';
import { formatRupiah, parseSafeNumber } from './calculator';

export function buildShareText(
  input: CalculationInput,
  summary: CalculationSummary
): string {
  const title = input.productName.trim() || 'Produk UMKM Tanpa Nama';
  const roundingLabel =
    input.roundingMode === 'thousands'
      ? 'Kelipatan Rp 1.000'
      : input.roundingMode === 'hundreds'
        ? 'Kelipatan Rp 100'
        : 'Tanpa pembulatan';

  const methodLabel =
    input.profitMethod === 'margin'
      ? `Margin Omzet ${input.profitMarginPercent}%`
      : `Markup Modal ${input.profitMarginPercent}%`;

  const feeLabel =
    input.platformFeeMode === 'fixed'
      ? `Nominal Tetap ${formatRupiah(parseSafeNumber(input.platformFixedFee, 0))}`
      : `${input.discountBufferPercent}%`;

  const hasPlatformFee =
    (input.platformFeeMode === 'percent' && input.discountBufferPercent > 0) ||
    (input.platformFeeMode === 'fixed' &&
      parseSafeNumber(input.platformFixedFee, 0) > 0);

  const lines: string[] = [
    `RINGKASAN HARGA JUAL — ${title.toUpperCase()}`,
    `Target Produksi: ${summary.portions} porsi/batch`,
    '',
    'RINCIAN MODAL PRODUKSI:',
    `- Bahan Baku: ${formatRupiah(summary.totalIngredientsCost)}`,
    `- Kemasan (${summary.portions} x ${formatRupiah(parseSafeNumber(input.packagingCostPerUnit, 0))}): ${formatRupiah(summary.totalPackagingCost)}`,
    `- Operasional Batch: ${formatRupiah(summary.operationalCost)}`,
    `- Total Modal / Batch: ${formatRupiah(summary.totalModalBatch)}`,
    `- HPP (Modal) / Porsi: ${formatRupiah(summary.hppPerUnit)}`,
    `- Harga Impas (BEP) / Porsi: ${formatRupiah(summary.bepPerUnit)}`,
    '',
    'REKOMENDASI HARGA JUAL:',
    `- Metode Target: ${methodLabel} (${roundingLabel})`,
    ...(hasPlatformFee
      ? [
          `- Harga Jual Normal (Tanpa Komisi): ${formatRupiah(summary.normalPriceRounded)} / porsi`,
          `- Harga Jual Ideal (+ Platform ${feeLabel}): ${formatRupiah(summary.idealPriceRounded)} / porsi`,
          `- Potongan Platform / Porsi: ${formatRupiah(summary.platformFeePerUnit)}`,
        ]
      : [
          `- Harga Jual Ideal (Tanpa Komisi): ${formatRupiah(summary.idealPriceRounded)} / porsi`,
        ]),
    '',
    'ESTIMASI LABA BERSIH:',
    `- Laba Bersih / Porsi: ${formatRupiah(summary.netProfitPerUnit)} (Margin ${summary.effectiveMarginPercent.toFixed(1)}%)`,
    `- Laba Bersih / Batch (${summary.portions} porsi/batch): ${formatRupiah(summary.netProfitPerBatch)}`,
    '',
    'Dihitung dengan HargaCerdas',
  ];

  return lines.join('\n');
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function downloadSummaryImage(
  input: CalculationInput,
  summary: CalculationSummary
): Promise<void> {
  const width = 920;
  const height = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas tidak tersedia di browser ini.');
  }

  const cardInnerWidth = width - 168;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  const grad = ctx.createLinearGradient(0, 0, width, 240);
  grad.addColorStop(0, '#059669');
  grad.addColorStop(1, '#10b981');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 220);

  ctx.fillStyle = '#d1fae5';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText('HARGACERDAS', 56, 68);

  const productTitle = input.productName.trim() || 'Produk UMKM Tanpa Nama';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const truncatedTitle =
    productTitle.length > 34 ? `${productTitle.slice(0, 33)}...` : productTitle;
  ctx.fillText(truncatedTitle, 56, 128, width - 112);

  const dateText = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
  }).format(new Date());
  ctx.fillStyle = '#ecfdf5';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Kapasitas Batch: ${summary.portions} porsi/batch  ·  ${dateText}`,
    56,
    176,
    width - 112
  );

  // Main Highlight Card
  drawRoundedRect(ctx, 48, 252, width - 96, 250, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  const methodTitle =
    input.profitMethod === 'margin'
      ? `MARGIN OMZET ${input.profitMarginPercent}%`
      : `MARKUP MODAL ${input.profitMarginPercent}%`;

  ctx.fillStyle = '#64748b';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `HARGA JUAL IDEAL / PORSI (${methodTitle})`,
    84,
    306,
    cardInnerWidth
  );

  ctx.fillStyle = '#059669';
  ctx.font = '800 62px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    formatRupiah(summary.idealPriceRounded),
    84,
    382,
    cardInnerWidth
  );

  ctx.fillStyle = '#334155';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `BEP (Titik Impas): ${formatRupiah(summary.bepPerUnit)}  ·  Potongan Platform: ${formatRupiah(summary.platformFeePerUnit)}`,
    84,
    448,
    cardInnerWidth
  );

  // Cost Breakdown Card
  drawRoundedRect(ctx, 48, 532, width - 96, 316, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText('Rincian Modal Produksi (1 Batch)', 84, 586, cardInnerWidth);

  const rows: Array<[string, string, boolean]> = [
    ['Biaya Bahan Baku', formatRupiah(summary.totalIngredientsCost), false],
    [
      `Biaya Kemasan (${summary.portions} porsi/batch)`,
      formatRupiah(summary.totalPackagingCost),
      false,
    ],
    ['Biaya Operasional Batch', formatRupiah(summary.operationalCost), false],
    ['Total Modal per Batch', formatRupiah(summary.totalModalBatch), true],
    ['HPP (Modal) per Porsi', formatRupiah(summary.hppPerUnit), true],
    ['Harga Impas (BEP) per Porsi', formatRupiah(summary.bepPerUnit), true],
  ];

  let y = 636;
  rows.forEach(([label, val, bold], idx) => {
    if (idx === 3) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(84, y - 28);
      ctx.lineTo(width - 84, y - 28);
      ctx.stroke();
    }
    ctx.fillStyle = bold ? '#0f172a' : '#475569';
    ctx.font = `${bold ? '700' : '500'} 22px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
    ctx.fillText(label, 84, y, 420);
    ctx.textAlign = 'right';
    ctx.fillText(val, width - 84, y, 310);
    ctx.textAlign = 'left';
    y += 38;
  });

  // Profit Card
  drawRoundedRect(ctx, 48, 878, width - 96, 152, 24);
  ctx.fillStyle = '#ecfdf5';
  ctx.fill();
  ctx.strokeStyle = '#a7f3d0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#065f46';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `ESTIMASI LABA BERSIH (MARGIN ${summary.effectiveMarginPercent.toFixed(1)}% OMZET)`,
    84,
    928,
    cardInnerWidth
  );

  ctx.fillStyle = '#047857';
  ctx.font = '700 32px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${formatRupiah(summary.netProfitPerUnit)} / porsi`,
    84,
    982,
    360
  );

  ctx.textAlign = 'right';
  ctx.fillText(
    `${formatRupiah(summary.netProfitPerBatch)} / batch`,
    width - 84,
    982,
    360
  );
  ctx.textAlign = 'left';

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    'HargaCerdas · Data tersimpan lokal di perangkat',
    48,
    1078
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (!blob) {
    throw new Error('Gagal membuat gambar PNG.');
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = (input.productName.trim() || 'produk-umkm')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.href = url;
  link.download = `harga-jual-${slug || 'umkm'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
