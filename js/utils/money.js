// Nel database gli importi sono interi in centesimi; qui diventano testo come "€ 1.234,50".
export function formatNumber(cents) {
  return new Intl.NumberFormat('it-IT', {
    useGrouping: 'always',
    minimumFractionDigits: cents % 100 ? 2 : 0, // i decimali solo se servono
    maximumFractionDigits: 2,
  }).format(Math.abs(cents) / 100);
}

export const formatMoney = (cents) => `${cents < 0 ? '−' : ''}€ ${formatNumber(cents)}`;

// Legge un importo scritto all'italiana ("12,50", "1.234,56", "12.5") e restituisce i centesimi,
// oppure null se il testo non è un importo valido.
export function parseAmount(input) {
  let text = input.replace(/[\s€]/g, '');
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, '');
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(text)) return null;
  return Math.round(Number(text) * 100);
}
