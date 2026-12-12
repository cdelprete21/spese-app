// Lo sprite viene copiato nella pagina: un riferimento al file esterno non passa dal
// service worker, e senza rete le icone sparirebbero.
export async function loadIcons() {
  const response = await fetch('icons/sprite.svg');
  if (!response.ok) throw new Error(`sprite.svg: ${response.status}`);
  const holder = document.createElement('div');
  holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  holder.setAttribute('aria-hidden', 'true');
  holder.innerHTML = await response.text();
  document.body.append(holder);
}

// Restituisce un'icona presa dallo sprite.
export function icon(name) {
  // Il nome viene dai dati (anche da un backup): si accettano solo caratteri innocui
  name = String(name).replace(/[^a-z0-9-]/g, '');
  return `<svg class="icon" aria-hidden="true"><use href="#${name}"></use></svg>`;
}
