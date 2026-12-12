// Pannello che sale dal basso. Usa <dialog>: blocca lo sfondo e gestisce il tasto Esc.
export function openSheet(html, label) {
  const sheet = document.createElement('dialog');
  sheet.className = 'sheet';
  sheet.setAttribute('aria-label', label);
  sheet.innerHTML = html;
  document.body.append(sheet);
  document.documentElement.classList.add('locked');
  sheet.showModal();

  let closing = false;
  function close() {
    if (closing) return;
    closing = true;
    sheet.classList.remove('open');
    // Il tempo dell'animazione di uscita
    setTimeout(() => {
      sheet.close();
      sheet.remove();
      document.documentElement.classList.remove('locked');
    }, 300);
  }

  sheet.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  // Un tocco sullo sfondo scuro chiude
  sheet.addEventListener('click', (event) => { if (event.target === sheet) close(); });

  sheet.getBoundingClientRect(); // fissa la posizione di partenza, poi anima
  sheet.classList.add('open');
  return { element: sheet, close };
}
