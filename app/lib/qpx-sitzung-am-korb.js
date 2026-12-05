/**
 * qpx-Sitzung am Kaufknopf-Formular (Job 20261205-kassen-rueckfall-korb-
 * ereignisse-serverseitig-v2).
 *
 * Der Server kann die qpx-Sitzung (`_qpx_ses`, sessionStorage, gesetzt von
 * qpx.js) nicht lesen. Im Kassen-Rückfall meldet er add_to_cart und
 * initiate_checkout selbst (lib/rueckfall-ereignisse.server.js); damit diese in
 * derselben Sitzung stehen wie page_view und view_content davor (Trichter je
 * Sitzung in funnel.db, CAPI-Rückspeisung braucht eine bekannte Sitzung), legt
 * dieser Hörer beim Absenden eines Formulars auf /cart ein verstecktes Feld
 * `qpx_ses` bei.
 *
 * Er läuft in der Capture-Phase am document, also vor dem Submit-Handler von
 * React Router, der das FormData erst in diesem Moment baut. Kein Cookie, kein
 * Netz, keine neue Kennung: dieselbe Sitzung, die qpx.js ohnehin an jedes
 * Ereignis hängt. Ohne Einwilligung hat qpx.js nie gebootet, dann gibt es keine
 * Sitzung und das Feld bleibt weg. Das Feld wird nach dem Absenden wieder
 * entfernt, damit React keinen fremden Knoten im Formular behält.
 *
 * @returns {() => void} Aufräumer für useEffect
 */
export const SITZUNG_FELD = 'qpx_ses';
const SITZUNG_SPEICHER = '_qpx_ses';
const KENNUNG_RE = /^[0-9a-fA-F-]{16,64}$/;

/**
 * Gehört das Formular zum Warenkorb (/cart, nicht /cart/<zeilen>)?
 * @param {any} form
 */
export function istKorbFormular(form) {
  try {
    if (!form || String(form.method || '').toLowerCase() !== 'post') return false;
    const roh = form.getAttribute ? form.getAttribute('action') : '';
    const pfad = new URL(roh || '', window.location.href).pathname;
    return /^\/cart\/?$/.test(pfad) || /^\/cart\.data\/?$/.test(pfad);
  } catch {
    return false;
  }
}

/** @returns {string} */
export function browserSitzung() {
  try {
    const s = window.sessionStorage.getItem(SITZUNG_SPEICHER) || '';
    return KENNUNG_RE.test(s) ? s : '';
  } catch {
    return '';
  }
}

export function sitzungAnKorbFormular() {
  if (typeof document === 'undefined') return () => {};
  /** @param {Event} ereignis */
  const hoerer = (ereignis) => {
    try {
      const form = ereignis.target;
      if (!istKorbFormular(form)) return;
      const sitzung = browserSitzung();
      if (!sitzung) return;
      let feld = form.querySelector(`input[name="${SITZUNG_FELD}"]`);
      const neu = !feld;
      if (neu) {
        feld = document.createElement('input');
        feld.type = 'hidden';
        feld.name = SITZUNG_FELD;
        form.appendChild(feld);
      }
      feld.value = sitzung;
      if (neu) {
        setTimeout(() => {
          try {
            feld.remove();
          } catch {
            // schon weg
          }
        }, 0);
      }
    } catch {
      // Tracking darf den Kaufknopf nie aufhalten.
    }
  };
  document.addEventListener('submit', hoerer, true);
  return () => document.removeEventListener('submit', hoerer, true);
}
