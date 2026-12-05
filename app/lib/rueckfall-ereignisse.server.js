/**
 * RÜCKFALL-EREIGNISSE (Job 20261205-kassen-rueckfall-korb-ereignisse-serverseitig-v2).
 *
 * Lage: Im Kassen-Rückfall (lib/kassen-rueckfall.server.js) leitet der Server
 * den Kaufknopf und den Kassen-Link per Weiterleitung direkt in die Shopify-
 * Kasse. Dabei entsteht kein Hydrogen-Warenkorb, also feuert im Browser weder
 * `product_added_to_cart` (QpxCommerce.jsx -> qpx add_to_cart, MetaPixel.jsx ->
 * AddToCart) noch der Kassen-Submit in CartSummary.jsx (qpx initiate_checkout).
 * Gemessen 02.-04.12.2026: 6 von 9 Hydrogen-Bestellungen kamen über den
 * Rückfall, seit 2026-12-01T23:40Z kein initiate_checkout mehr auf qiblanco.com.
 *
 * Regel: Vor der Weiterleitung erzeugt der Server dieselben zwei Ereignisse,
 * die der Browser im gesunden Weg sendet, im Format von qpx.js base() plus
 * qpx-commerce.js, und schickt sie über denselben Weg wie der Proxy
 * routes/collect.jsx an den eigenen Empfänger (QPX_PROXY_UPSTREAM, mit
 * User-Agent und X-QPX-Client-IP aus upstreamHeaders()).
 *
 * - Einwilligung: dieselbe Bedingung, unter der qpx.js im Browser lädt
 *   (hasAttributionConsent = consent-policy.js, Spiegel des qpx-Loaders)
 *   UND ein gültiges `_qpx_anon`-Cookie (setzt nur der qpx-Loader nach
 *   Zustimmung über window.Cookiebot; Job 20261205-kassen-rueckfall-
 *   einwilligung-qpx-anon-und-empfaengerfeld). Ohne beides geht nichts raus. `consent` am Ereignis ist der gelesene Stand
 *   des CookieConsent-Cookies, nie erfunden.
 * - Kennung: anon_id aus dem Cookie `_qpx_anon`, fbp/fbc aus `_fbp`/`_fbc`.
 *   Die Sitzung (`_qpx_ses`, sessionStorage) kann der Server nicht lesen; der
 *   Kaufknopf legt sie beim Absenden als Formularfeld `qpx_ses` bei
 *   (QpxCommerce.jsx). Fehlt sie (Kassen-Link von außen), bekommt das Ereignis
 *   eine neue Sitzung; `sitzung_quelle` sagt, welche.
 * - Kennzeichen: event_id beginnt mit `qbm-kr-` (zählbar in events.db:
 *   `event_id LIKE 'qbm-kr-%'`). Das Präfix `qbm-` lässt die CAPI-
 *   Rückspeisung AddToCart an Meta weitergeben (tiefe_ereignisse.py, _QBM_RE);
 *   der Browser-Pixel feuert auf diesem Weg nichts, also gibt es nichts zu
 *   deduplizieren. InitiateCheckout meldet in DACH die Shopify-Meta-App an der
 *   Kasse selbst; das qpx initiate_checkout bleibt First-Party.
 * - Der Kunde wartet nie: ein POST mit kurzer Frist über context.waitUntil,
 *   jeder Fehler wird geschluckt, die Weiterleitung geht sofort raus.
 *
 * Schalter (Rückweg): Env `KASSEN_RUECKFALL_EREIGNISSE=off`. Ohne
 * QPX_PROXY_UPSTREAM (Vorschau-Zweige) ist der Weg ebenfalls aus.
 */
import {hasAttributionConsent} from '~/lib/cart-attribution.server';
import {consentStateFromCookies} from '~/lib/checkout-tracking';
import {buyerCountry} from '~/lib/consent-policy';
import {uuid} from '~/lib/meta-event-id';
import {upstreamHeaders} from '~/routes/collect.jsx';

/** Präfix der event_id, an dem eine Zählung die Rückfall-Ereignisse erkennt. */
export const RUECKFALL_EREIGNIS_PRAEFIX = 'qbm-kr-';

/** Kopfzeile an der Weiterleitung: Zahl der abgeschickten Ereignisse (0 = keine Einwilligung oder aus). */
export const EREIGNIS_KOPF = 'x-qb-rueckfall-ereignisse';

/** Formularfeld, in dem der Kaufknopf die qpx-Sitzung des Browsers mitgibt. */
export const SITZUNG_FELD = 'qpx_ses';

const KENNUNG_RE = /^[0-9a-fA-F-]{16,64}$/;
const FB_RE = /^fb\.[0-9]\.[0-9]{10,16}\.[\w.-]{1,255}$/;

/** @param {Record<string, string | undefined> | undefined} env */
export function ereignisseAn(env) {
  return (
    String(env?.KASSEN_RUECKFALL_EREIGNISSE ?? '').toLowerCase() !== 'off' &&
    Boolean(env?.QPX_PROXY_UPSTREAM)
  );
}

/**
 * Sitzung aus dem Formular des Kaufknopfs, nur im Format von qpx.js uuid().
 * @param {FormData | null | undefined} formData
 * @returns {string}
 */
export function sitzungAusFormular(formData) {
  try {
    const roh = String(formData?.get?.(SITZUNG_FELD) ?? '').trim();
    return KENNUNG_RE.test(roh) ? roh : '';
  } catch {
    return '';
  }
}

/** @param {string | null} kopf */
function kekse(kopf) {
  /** @type {Record<string, string>} */
  const aus = {};
  for (const teil of String(kopf || '').split(';')) {
    const i = teil.indexOf('=');
    if (i < 1) continue;
    const name = teil.slice(0, i).trim();
    if (name in aus) continue; // das erste gewinnt, wie document.cookie in qpx.js
    let wert = teil.slice(i + 1).trim();
    try {
      wert = decodeURIComponent(wert);
    } catch {
      // roh lassen
    }
    aus[name] = wert;
  }
  return aus;
}

/** @param {unknown} gid */
function nummer(gid) {
  const m = String(gid ?? '').match(/(\d+)\s*$/);
  return m ? m[1] : '';
}

/** @param {unknown} betrag */
function zahl(betrag) {
  const n = parseFloat(String(betrag ?? ''));
  return Number.isFinite(n) ? n : null;
}

/**
 * Seite, auf der der Knopf stand: der Referer, wenn er auf diesem Laden liegt,
 * sonst die Anfrage selbst (Kassen-Link).
 * @param {Request} request
 */
function seitenUrl(request) {
  let eigen = '';
  try {
    eigen = new URL(request.url).host;
  } catch {
    eigen = '';
  }
  const ref = request.headers.get('Referer') || '';
  try {
    if (ref && eigen && new URL(ref).host === eigen) return ref;
  } catch {
    // Referer unlesbar: Anfrage-URL
  }
  return request.url;
}

/**
 * Inhalt der beiden Ereignisse: aus dem angelegten Korb (Storefront-API-
 * Antwort mit cost und lines), sonst nur Menge aus den Formularzeilen.
 * @param {Array<{merchandiseId?: string, quantity?: number}>} zeilen
 * @param {any} korb
 */
function inhalt(zeilen, korb) {
  const knoten = Array.isArray(korb?.lines?.nodes) ? korb.lines.nodes : null;
  if (knoten && knoten.length) {
    const ids = [];
    let menge = 0;
    for (const z of knoten) {
      const id = nummer(z?.merchandise?.product?.id);
      if (id && !ids.includes(id)) ids.push(id);
      menge += Math.max(0, Math.trunc(Number(z?.quantity) || 0));
    }
    const wert = zahl(korb?.cost?.subtotalAmount?.amount);
    const titel = knoten[0]?.merchandise?.product?.title;
    return {
      content_ids: ids,
      ...(ids.length === 1 && titel ? {content_name: String(titel)} : {}),
      content_type: 'product',
      ...(wert != null ? {value: wert} : {}),
      currency: korb?.cost?.subtotalAmount?.currencyCode || 'EUR',
      ...(menge > 0 ? {num_items: menge} : {}),
    };
  }
  let menge = 0;
  for (const z of Array.isArray(zeilen) ? zeilen : []) {
    const q = Math.trunc(Number(z?.quantity));
    menge += Number.isFinite(q) && q > 0 ? q : 1;
  }
  return {content_ids: [], content_type: 'product', currency: 'EUR', ...(menge > 0 ? {num_items: menge} : {})};
}

/**
 * Die zwei Ereignisse (add_to_cart, initiate_checkout) im Format von qpx.js,
 * oder [] ohne Einwilligung bzw. bei abgeschaltetem Weg.
 * @param {{
 *   request: Request, env: any, weg: string,
 *   zeilen?: Array<{merchandiseId?: string, quantity?: number}>,
 *   korb?: any, sitzung?: string, jetzt?: number,
 * }} a
 * @returns {Array<Record<string, any>>}
 */
export function baueRueckfallEreignisse({request, env, weg, zeilen = [], korb = null, sitzung = '', jetzt = Date.now()}) {
  if (!ereignisseAn(env)) return [];
  let erlaubt = false;
  try {
    erlaubt = Boolean(hasAttributionConsent(request, env));
  } catch {
    erlaubt = false;
  }
  if (!erlaubt) return [];

  const kopf = request.headers.get('Cookie');
  const k = kekse(kopf);
  const anon = KENNUNG_RE.test(k._qpx_anon || '') ? k._qpx_anon : '';
  // Ohne gültiges `_qpx_anon` trackt der Browser nicht: das Cookie setzt nur
  // der qpx-Loader, und der lädt qpx.js nur, wenn window.Cookiebot zugestimmt
  // hat. Das CookieConsent-Cookie allein reicht nicht (Cookiebot-Skript
  // blockiert: Cookie da, Browser stumm). Der Server erfasst nie mehr als der
  // Browser (Challenger chm-20261205-d59ae358-r1 Befund 2; die Erweiterung hat
  // sich Christian vorbehalten, forschung mailnaht-consent-cookie-fallback).
  if (!anon) return [];
  const eigeneSitzung = KENNUNG_RE.test(sitzung || '') ? sitzung : '';

  /** @type {Record<string, any>} */
  const basis = {
    event_time: Math.floor(jetzt / 1000),
    anon_id: anon,
    session_id: eigeneSitzung || uuid(),
    sitzung_quelle: eigeneSitzung ? 'browser' : 'server',
    url: seitenUrl(request),
    referrer: '',
    click_ids: {},
    utm: {},
    referrer_host: '',
    kassen_rueckfall: String(weg || 'unbekannt'),
  };
  if (FB_RE.test(k._fbp || '')) basis.fbp = k._fbp;
  if (FB_RE.test(k._fbc || '')) basis.fbc = k._fbc;
  let stand = 'unknown';
  try {
    stand = consentStateFromCookies(kopf);
  } catch {
    stand = 'unknown';
  }
  if (stand === 'granted' || stand === 'denied') {
    basis.consent = {ad_storage: stand, ad_user_data: stand};
  }
  try {
    const land = buyerCountry(request);
    if (land) basis.region = land;
  } catch {
    // ohne Region
  }

  const daten = inhalt(zeilen, korb);
  const ohneName = {...daten};
  delete ohneName.content_name;
  return [
    {
      ...basis,
      event_id: `${RUECKFALL_EREIGNIS_PRAEFIX}${uuid()}`,
      event_name: 'add_to_cart',
      ...daten,
    },
    {
      ...basis,
      event_id: `${RUECKFALL_EREIGNIS_PRAEFIX}${uuid()}`,
      event_name: 'initiate_checkout',
      ...ohneName,
    },
  ];
}

/**
 * Sendet die Ereignisse im Hintergrund (context.waitUntil). Hält nie auf und
 * wirft nie. Liefert, was es getan hat (für Tests und die Kopfzeile).
 * @param {{
 *   request: Request, context: any, weg: string,
 *   zeilen?: Array<{merchandiseId?: string, quantity?: number}>,
 *   korb?: any, sitzung?: string,
 *   fetchImpl?: typeof fetch, fristMs?: number,
 * }} a
 * @returns {{anzahl: number, versand: Promise<boolean> | null}}
 */
export function sendeRueckfallEreignisse({
  request,
  context,
  weg,
  zeilen = [],
  korb = null,
  sitzung = '',
  fetchImpl = globalThis.fetch,
  fristMs = 3000,
}) {
  try {
    const env = context?.env;
    const ereignisse = baueRueckfallEreignisse({request, env, weg, zeilen, korb, sitzung});
    if (!ereignisse.length || typeof fetchImpl !== 'function') return {anzahl: 0, versand: null};
    const kopf = upstreamHeaders(request);
    const gpc = request.headers.get('Sec-GPC');
    if (gpc) kopf['Sec-GPC'] = gpc;
    const abbruch = typeof AbortController === 'function' ? new AbortController() : null;
    const uhr = abbruch ? setTimeout(() => abbruch.abort(), fristMs) : null;
    const versand = Promise.resolve()
      .then(() =>
        fetchImpl(env.QPX_PROXY_UPSTREAM, {
          method: 'POST',
          headers: kopf,
          body: JSON.stringify({events: ereignisse}),
          ...(abbruch ? {signal: abbruch.signal} : {}),
        }),
      )
      .then((antwort) => Boolean(antwort && antwort.status < 400))
      .catch(() => false)
      .finally(() => {
        if (uhr) clearTimeout(uhr);
      });
    if (typeof context?.waitUntil === 'function') context.waitUntil(versand);
    return {anzahl: ereignisse.length, versand};
  } catch {
    return {anzahl: 0, versand: null};
  }
}
