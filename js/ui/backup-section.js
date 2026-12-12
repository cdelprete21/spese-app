// Sezione "Backup" in fondo alla scheda Categorie.
import { exportData, importData, lastBackupAt, markBackup, parseBackup } from '../data/backup.js';
import { dayKey } from '../utils/dates.js';
import { toast } from './toast.js';

const redraw = () => window.dispatchEvent(new Event('datachange'));

async function exportBackup() {
  const file = new File([JSON.stringify(await exportData())], `spese-backup-${dayKey()}.json`, { type: 'application/json' });
  // Su iPhone si apre il foglio di condivisione ("Salva su File"); altrove si scarica
  let shared = false;
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file] });
      shared = true;
    } catch (error) {
      if (error.name === 'AbortError') return; // condivisione annullata: nessun backup fatto
      console.warn(error); // condivisione non permessa: si scarica il file
    }
  }
  if (!shared) {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  await markBackup();
  redraw();
}

async function importBackup(file) {
  let backup;
  try {
    backup = parseBackup(await file.text());
  } catch (error) {
    toast(error.message);
    return;
  }
  const { movements, categories, goals } = backup.data;
  const when = new Date(backup.exportedAt).toLocaleDateString('it-IT');
  const question = `Sostituire TUTTI i dati con il backup del ${when}?\n${movements.length} movimenti, ${categories.length} categorie, ${goals.length} obiettivi.`;
  if (!confirm(question)) return;
  await importData(backup);
  redraw();
  toast('Backup importato');
}

export async function renderBackupSection(container) {
  const last = await lastBackupAt();
  container.innerHTML = `
    <h2>Backup</h2>
    <div class="group">
      <button type="button" class="action-row" data-export>Esporta backup</button>
      <label class="action-row">Importa backup<input type="file" accept=".json,application/json" hidden></label>
    </div>
    <div class="muted caption">Ultimo backup: ${last ? new Date(last).toLocaleDateString('it-IT') : 'mai'}</div>`;

  const fail = (error) => { console.error(error); toast('Operazione non riuscita'); };
  container.querySelector('[data-export]').onclick = () => exportBackup().catch(fail);
  const input = container.querySelector('input');
  input.onchange = () => {
    const [file] = input.files;
    input.value = '';
    if (file) importBackup(file).catch(fail);
  };
}
