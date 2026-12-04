/*
 * BLACK-FRIDAY-ABSCHLUSS DE (Elina EL-20261204-6745287f, 04.12.2026, Punkt 1):
 * „ALLE BF-Landingpages (bf-deals und alle Deal-/Fokus-Seiten …, Pre-Access-Seiten) auf ENTWURF stellen bzw.
 * unveröffentlichen. Damit Klicks aus alten Mails/Anzeigen nicht auf 404 laufen, die Adressen per Weiterleitung auf
 * die reguläre Produktseite bzw. Startseite leiten (Adressen selbst nicht ändern).“
 *
 * Nach BF_DEAL_ENDE (Do 03.12.2026 23:59:59 Berlin) antworten /pages/bf-deals, /pages/bf-deals-b, /pages/pre-access
 * und /pages/pre-access-b mit einer dauerhaften Weiterleitung (301) auf die Startseite; alle Abfrageparameter (utm_*,
 * fbclid, el, markt …) kommen mit. Die Adressen bleiben bestehen und führen nie auf eine Fehlerseite (Schutzliste,
 * Elina EL-20261125-490a83e2 S3/S5). Vorher (Pre-Sale/Black Friday) ändert sich nichts.
 * Die gleichen Ziele stehen zusätzlich als Shopify-Weiterleitung im Admin (Online Store → Navigation →
 * URL-Weiterleitungen), damit Elina sie dort sieht und ändern kann.
 * Cache-Control no-store: der Browser merkt sich die 301 nicht, ein Rückweg (alter Deploy) wirkt sofort.
 * Vorschau eines anderen Zeitpunkts: ?pab_jetzt=<ISO> (wie Countdown und Pre-Access-Weiterleitung).
 * Rückweg: diese Datei und die Aufrufe in pages.bf-deals-b.tsx / pages.pre-access-b.tsx entfernen.
 */
import {BF_DEAL_ENDE} from './bf-deals-daten.js';
import {preAccessJetzt} from './bf-pre-access-weiterleitung.js';

export const BF_ABSCHLUSS_ZIEL = '/';
export const BF_ABSCHLUSS_STATUS = 301;

/** true nach dem Ende von Black Friday (nach BF_DEAL_ENDE). */
export function bfAbschlussVorbei(jetzt = Date.now()) {
  return jetzt > Date.parse(BF_DEAL_ENDE);
}

/** Ziel mit allen Abfrageparametern der alten Adresse. */
export function bfAbschlussZiel(suche) {
  const s = String(suche || '');
  if (!s || s === '?') return BF_ABSCHLUSS_ZIEL;
  return BF_ABSCHLUSS_ZIEL + (s.startsWith('?') ? s : '?' + s);
}

/**
 * Weiterleitung für den Loader: `null` bis zum BF-Ende, danach {pfad, status, headers}.
 * @param {string} requestUrl volle Adresse der Anfrage
 * @param {number} [jetzt]
 */
export function bfAbschlussUmleitung(requestUrl, jetzt = Date.now()) {
  let suche = '';
  try {
    suche = new URL(requestUrl).search;
  } catch {
    suche = '';
  }
  if (!bfAbschlussVorbei(preAccessJetzt(suche, jetzt))) return null;
  return {
    pfad: bfAbschlussZiel(suche),
    status: BF_ABSCHLUSS_STATUS,
    headers: {'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow'},
  };
}
