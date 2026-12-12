// Messaggio breve sopra la barra, con un eventuale pulsante (es. "Annulla").
let current = null;

export function toast(message, { action, onAction, duration = action ? 6000 : 3000 } = {}) {
  current?.remove();
  const box = document.createElement('div');
  box.className = 'toast';
  box.setAttribute('role', 'status');
  box.append(Object.assign(document.createElement('span'), { textContent: message }));
  if (action) {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: action });
    button.onclick = () => { box.remove(); onAction(); };
    box.append(button);
  }
  document.body.append(box);
  current = box;
  setTimeout(() => box.remove(), duration);
}
