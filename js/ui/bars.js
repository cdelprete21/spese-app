// Grafico a barre: una colonna per mese, da toccare per scegliere il mese.
import { escapeHtml } from '../utils/html.js';
import { formatMoney, formatNumber } from '../utils/money.js';

const COLORS = ['#5856d6', '#ff9500', '#00a3a3', '#007aff', '#ff2d55', '#af52de'];

// items: [{ key, label, value }]
export function bars(items, selected) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return `<div class="bars">${items.map((item, i) => `
    <button type="button" class="bar" data-month="${item.key}" aria-pressed="${item.key === selected}"
      aria-label="${escapeHtml(`${item.label}: ${formatMoney(item.value)}`)}">
      <span class="bar-value">${item.value ? formatNumber(Math.round(item.value / 100) * 100) : ''}</span>
      <span class="bar-track"><span style="height:${(item.value / max) * 100}%;background:${COLORS[i % COLORS.length]}"></span></span>
      <span class="bar-label">${escapeHtml(item.label)}</span>
    </button>`).join('')}</div>`;
}
