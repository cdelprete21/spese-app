// Si usa sempre l'ora locale: toISOString() userebbe UTC e a mezzanotte sbaglierebbe giorno.
const pad = (n) => String(n).padStart(2, '0');

export const monthKey = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

export function monthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  const text = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' })
    .format(new Date(year, month - 1, 1));
  return text[0].toUpperCase() + text.slice(1);
}

export const dayKey = (date = new Date()) => `${monthKey(date)}-${pad(date.getDate())}`;

export function dayLabel(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })
    .format(new Date(year, month - 1, day));
}

// "2026-01" spostato di -1 diventa "2025-12"
export function addMonths(key, delta) {
  const [year, month] = key.split('-').map(Number);
  return monthKey(new Date(year, month - 1 + delta, 1));
}

// La data di quel giorno in quel mese; il 31 di un mese corto diventa l'ultimo giorno
export function dateInMonth(key, day) {
  const [year, month] = key.split('-').map(Number);
  const last = new Date(year, month, 0).getDate();
  return `${key}-${pad(Math.min(day, last))}`;
}

// Ordina dal più recente per data ("AAAA-MM-GG")
export const newestDate = (a, b) => b.date.localeCompare(a.date);
