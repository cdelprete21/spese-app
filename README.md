# Spese

Web app (PWA) per entrate e uscite mensili. HTML, CSS e moduli JavaScript, senza dipendenze.
I dati restano nel browser del dispositivo (IndexedDB): fai il backup da Categorie → Esporta backup.

## Provarla in locale

    python3 -m http.server 8765 --bind 127.0.0.1

Poi apri http://127.0.0.1:8765/

## Dopo una modifica

1. Aumenta `VERSION` in `sw.js` (es. `spese-v2`).
2. Se hai aggiunto o tolto file, aggiorna l'elenco `FILES`.
3. Sull'iPhone chiudi del tutto l'app e riaprila (a volte due volte).

## Aggiungerla alla Home dell'iPhone

Apri l'indirizzo in Safari → Condividi → Aggiungi alla schermata Home.
L'app sulla Home ha i suoi dati, separati da quelli di Safari: usa sempre quella.

Icone: Tabler Icons, licenza MIT (`icons/LICENSE-tabler.txt`).
