/**
 * AKTIONS-LEISTE (Christian 29.11.2026, Job 20261129-prio1-shop-banner-black-
 * friday-spare-500-zur-bf-landingpage-live-mail-elina): „Hier in den Shops oben
 * nochmal einen dritten Banner einbauen. Black Friday, spare jetzt 500 € …
 * Und der führt dann per Klick auf die Landingpage von Black Friday“ und „das
 * quasi auch für die nächsten Teams so mit einplanen … beim Pre-Sale … dass man
 * sich da oben einloggen kann. Und beim Black Friday geht es direkt auf die
 * Landingpage.“
 *
 * EINE Leiste je Aktion, ganz oben über den anderen Kopfleisten. Inhalt und
 * Laufzeit stehen NICHT im Code, sondern im Shop-Metafeld
 * `qb_kopfleiste.aktion` (Typ json, PUBLIC_READ), gesetzt mit
 * `homepage-bauer/bin/kopfleiste-wahl --flaeche aktion setze-aktion …`:
 *   {"text": "...", "link": "/pages/...", "start": ISO, "ende": ISO, "art": "aktion"|"presale"}
 * Sichtbar nur im Fenster start <= jetzt < ende. `jetzt` ist die Serverzeit
 * des Root-Loaders (wie die Qi-Alpha-Freischaltung), im Browser kippt ein
 * Zeitgeber die Leiste zum Ende weg: kein Abschalten nötig. Leeres oder
 * ungültiges Feld = keine Leiste (nie eine halbe).
 * Regel für die Teams: design-meister/db/webdesign/aktions-kopfleiste-regel.md.
 * Rückweg: `kopfleiste-wahl --flaeche aktion aus` (sofort), Code: git revert.
 *
 * MESSFIXTUR (Job 20261129-gate12-pixelsoll-de-mit-bf-kopfleiste-abloesen2):
 * die Leiste ist absichtlich zeitgesteuert. Solange sie live steht, wich jedes
 * Pixel-Soll von Gate 12 um ihre Höhe ab (34 px Handy, 46 px Desktop) und
 * sperrte jeden Zweig mit globaler Reichweite; zum Aktionsende kippte es
 * zurück, beim nächsten Pre-Sale wieder. Wie /pages/live
 * (coming-home-live.server.js) misst der Formate-Prüfer deshalb auf der
 * lokalen Bank mit festen Daten: Kopf x-hbfmt-messfixtur: 1 an einer Anfrage
 * an localhost = keine Aktion (fester Zustand „keine Aktion läuft“). Auf
 * Oxygen ist der Host nie localhost: Kundschaft sieht immer das Metafeld.
 * Den echten Inhalt misst der Rand (Live-Probe der Leiste), nicht der
 * Pixel-Diff. Das Dokument trägt dann <meta data-messfixtur="aktions-leiste">,
 * der Prüfer schreibt es in den Beleg.
 */

export const AKTION_METAFELD = Object.freeze({namespace: 'qb_kopfleiste', key: 'aktion'});
export const AKTION_ARTEN = Object.freeze(['aktion', 'presale']);
export const AKTION_TEXT_MAX = 80;
/** Name im Beleg des Formate-Prüfers (data-messfixtur). */
export const AKTION_MESSFIXTUR_NAME = 'aktions-leiste';

export const AKTION_QUERY = `#graphql
  query KopfleisteAktion {
    shop {
      aktion: metafield(namespace: "qb_kopfleiste", key: "aktion") {
        value
      }
    }
  }
`;

/**
 * Prüft einen Metafeld-Wert. Gibt das bereinigte Objekt oder null zurück.
 * @param {string|object|null|undefined} wert
 */
export function pruefeAktion(wert) {
  let a = wert;
  if (typeof a === 'string') {
    try {
      a = JSON.parse(a);
    } catch {
      return null;
    }
  }
  if (!a || typeof a !== 'object') return null;
  const text = String(a.text ?? '').replace(/\s+/g, ' ').trim();
  const link = String(a.link ?? '').trim();
  const start = Date.parse(String(a.start ?? ''));
  const ende = Date.parse(String(a.ende ?? ''));
  const art = AKTION_ARTEN.includes(a.art) ? a.art : 'aktion';
  if (text.length < 3 || text.length > AKTION_TEXT_MAX) return null;
  if (!link.startsWith('/') || link.startsWith('//') || /\s/.test(link)) return null;
  if (!Number.isFinite(start) || !Number.isFinite(ende) || ende <= start) return null;
  return {text, link, art, startMs: start, endeMs: ende};
}

/** Liegt `jetztMs` im Fenster der Aktion? */
export function aktionLaeuft(aktion, jetztMs) {
  return Boolean(
    aktion && Number.isFinite(jetztMs) && jetztMs >= aktion.startMs && jetztMs < aktion.endeMs,
  );
}

function pfadOhneEnde(p) {
  let s = String(p || '/').split(/[?#]/)[0].toLowerCase();
  if (s.length > 1) s = s.replace(/\/+$/, '');
  return s;
}

/**
 * Zeigt diese Seite die Aktions-Leiste? Nur auf Seiten, die überhaupt eine
 * Kopfleiste tragen (`hatLeiste`), nie in der Kakao-Welt (eigene Zone,
 * app/lib/kakao-zone.js) und nicht auf der Zielseite selbst.
 */
export function zeigeAktionsLeiste({aktion, jetztMs, pathname, hatLeiste, kakao = false}) {
  if (!hatLeiste || kakao) return false;
  if (!aktionLaeuft(aktion, jetztMs)) return false;
  return pfadOhneEnde(pathname) !== pfadOhneEnde(aktion.link);
}

/**
 * Liest das Feld über die Storefront-API (Cache 30 s frisch + 300 s stale).
 * Wirft nie; unlesbar = null = keine Leiste.
 * Mit `messfixtur: true` (nur lokale Bank, istMessfixtur im Root-Loader):
 * kein Abruf, fester Zustand „keine Aktion“.
 * @param {any} storefront Hydrogen-Storefront-Client
 * @param {{messfixtur?: boolean}} [optionen]
 */
export async function ladeAktion(storefront, {messfixtur = false} = {}) {
  if (messfixtur === true) return null;
  try {
    const cache =
      typeof storefront?.CacheCustom === 'function'
        ? storefront.CacheCustom({mode: 'public', maxAge: 30, staleWhileRevalidate: 300})
        : undefined;
    const data = await storefront.query(AKTION_QUERY, {cache});
    const a = pruefeAktion(data?.shop?.aktion?.value ?? null);
    return a ? {...a} : null;
  } catch {
    return null;
  }
}
