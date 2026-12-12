// Riga di un modulo: quadratino colorato, etichetta e campo.
import { escapeHtml } from '../utils/html.js';
import { icon } from './icon.js';

export const field = (color, iconName, label, control, extra = '') => `
  <label class="row" ${extra}>
    <span class="badge" style="background:${escapeHtml(color)}">${icon(`${iconName}-filled`)}</span>
    <span class="row-body"><span>${label}</span>${control}</span>
  </label>`;
