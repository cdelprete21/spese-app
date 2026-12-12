// Scorrimento orizzontale sulle righe .swipe: scopre i pulsanti Modifica ed Elimina.
// Larghezze come in components.css: due pulsanti, oppure solo Elimina
export function enableSwipe(list, onTap) {
  const width = () => (list.classList.contains('delete-only') ? 75 : 150);
  let open = null;

  const settle = (row, isOpen) => {
    row.classList.toggle('is-open', isOpen);
    row.querySelector('.swipe-content').style.transform = isOpen ? `translateX(-${width()}px)` : '';
    if (isOpen) open = row;
    else if (open === row) open = null;
  };

  for (const row of list.querySelectorAll('.swipe')) {
    const content = row.querySelector('.swipe-content');
    let start = null;
    let dragging = false;
    let moved = false;

    content.addEventListener('pointerdown', (event) => {
      start = { x: event.clientX, y: event.clientY, base: row.classList.contains('is-open') ? -width() : 0 };
      dragging = false;
      moved = false;
    });

    content.addEventListener('pointermove', (event) => {
      if (!start) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!dragging) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; // è uno scorrimento verticale
        dragging = moved = true;
        content.setPointerCapture(event.pointerId);
        row.classList.add('is-dragging');
        if (open && open !== row) settle(open, false);
      }
      const x = Math.min(0, Math.max(-width(), start.base + dx));
      content.style.transform = `translateX(${x}px)`;
    });

    const end = (event) => {
      if (!start) return;
      if (dragging) {
        row.classList.remove('is-dragging');
        settle(row, start.base + event.clientX - start.x < -width() / 2);
      }
      start = null;
      dragging = false;
    };
    content.addEventListener('pointerup', end);
    content.addEventListener('pointercancel', end);

    // Un tocco semplice apre il movimento; su una riga aperta la richiude
    content.addEventListener('click', () => {
      if (moved) return;
      if (open) settle(open, false);
      else onTap(row.dataset.id);
    });
  }
}
