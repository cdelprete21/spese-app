// Anello SVG: un arco per categoria, proporzionale a quanto si è speso.
import { escapeHtml } from '../utils/html.js';

const RADIUS = 50;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 1.5; // spazio tra un arco e il successivo

const arc = (color, dash, offset) =>
  `<circle cx="70" cy="70" r="${RADIUS}" stroke="${color}" stroke-dasharray="${dash} ${LENGTH}" stroke-dashoffset="${-offset}"/>`;

// slices: [{ value, color }]; label e text vanno al centro
export function ring(slices, label, text) {
  const visible = slices.filter((slice) => slice.value > 0);
  const total = visible.reduce((sum, slice) => sum + slice.value, 0);

  let offset = 0;
  const arcs = visible.map((slice) => {
    const share = (slice.value / total) * LENGTH;
    const dash = visible.length > 1 ? Math.max(share - GAP, 0.5) : share;
    const svg = arc(escapeHtml(slice.color), dash, offset);
    offset += share;
    return svg;
  });

  // I numeri lunghi si rimpiccioliscono per restare dentro l'anello
  const size = Math.min(19, 150 / text.length);

  return `
    <svg class="ring" viewBox="0 0 140 140" role="img" aria-label="${escapeHtml(`${label} ${text}`)}">
      <g fill="none" stroke-width="16" transform="rotate(-90 70 70)">
        ${total ? arcs.join('') : `<circle cx="70" cy="70" r="${RADIUS}" stroke="var(--line)"/>`}
      </g>
      <text class="ring-label" x="70" y="66">${escapeHtml(label)}</text>
      <text class="ring-value" x="70" y="85" font-size="${size}">${escapeHtml(text)}</text>
    </svg>`;
}
