/**
 * KASSEN-RÜCKFALL (Notfall Black Friday 27.11.2026, Job
 * 20261127-notfall-de-warenkorb-oxygen-neuanlage-wieder-aus, Elina
 * EL-20261127-8fe7809a „sofort beheben").
 *
 * Lage: Die Neuanlage eines Warenkorbs über Oxygen (Hydrogen `cartCreate` mit
 * privatem Storefront-Token) scheitert stundenweise mit einem GraphQL-Fehler
 * (18.11. 21:58–22:40Z, 27.11. ca. 03:14–03:57Z und ab ca. 05:05Z). In
 * derselben Minute legt der native Shopify-Kassenweg
 * `https://checkout.qiblanco.com/cart/<variante>:<menge>` den Korb an und
 * leitet in die Kasse (gemessen 27.11. 05:36Z: 302 in /checkouts/cn/...).
 * Ein Kunde ohne Warenkorb bekam bisher einen leeren Korb (Kaufknopf), 410
 * (Kassen-Link) oder 500 (Rabattlink).
 *
 * Regel: NUR wenn die Neuanlage gescheitert ist (kein Warenkorb, GraphQL-
 * Fehler), geht der Kunde über den nativen Kassenweg weiter, mit denselben
 * Zeilen, denselben Codes und den Herkunfts-Merkmalen als Warenkorb-Attribut.
 * Im gesunden Zustand ändert sich nichts. Der Qi-Alpha-Ratenanteil bekommt
 * nie einen Rückfall (seine Bindung lebt nur im Hydrogen-Weg).
 *
 * Schalter: Env `KASSEN_RUECKFALL=off` schaltet den Rückfall ab (dann wie
 * vorher: leerer Korb / 410 / 500).
 *
 * KORB STATT PERMALINK (Challenger-Befund chm-20261127-6bc4970e, 02.12.2026):
 * Der Permalink checkout.qiblanco.com/cart/<variante>:<menge> kennt nur
 * Varianten im Online-Store-Kanal. Für alle anderen (Bündel, Sets vor dem
 * Kanal-Fix, das Heal-World-Geschenk im geschützten QR-Link HEALWORLD5)
 * antwortet Shopify mit 410 „Link existiert nicht mehr“. Deshalb legt der
 * Rückfall den Korb zuerst selbst an: `cartCreate` an der Storefront API mit
 * dem ÖFFENTLICHEN Token (dieser Weg ist im Störfall gesund, gemessen
 * 27.11. und 02.12.: korb_anlage Arm neuanlage_direkt ok), und leitet auf
 * dessen checkoutUrl. Nicht verfügbare Zeilen verwirft Shopify dabei still,
 * statt den ganzen Link zu töten. Der Permalink bleibt nur die Reserve, wenn
 * auch diese Anlage scheitert. Schalter: Env `KASSEN_RUECKFALL_KORB=off`
 * (dann nur Permalink wie in PR #1737).
 */
import {
  getAttributionCartAttributes,
  getOriginCartAttributes,
  getTrackedCheckoutUrl,
  hasAttributionConsent,
} from '~/lib/cart-attribution.server';
import {mitRatenanteil} from '~/lib/qi-alpha-teilzahlung';

/** Nativer Shopify-Kassenweg des Global Deutsch-Shops. */
export const KASSE = 'https://checkout.qiblanco.com';

/** Kopfzeile, an der eine Messung den Rückfall erkennt. */
export const RUECKFALL_KOPF = 'x-qb-kassen-rueckfall';

/** Rabattcode aus einem Rabattlink, der im Störfenster keinen Korb bekam. */
export const RABATT_COOKIE = 'qb_rabatt_offen';

/** @param {Record<string, string | undefined> | undefined} env */
export function rueckfallAn(env) {
  return String(env?.KASSEN_RUECKFALL ?? '').toLowerCase() !== 'off';
}

/**
 * Ist die NEUANLAGE gescheitert? Kein Warenkorb UND ein Fehler der API.
 * userErrors allein (z. B. ausverkauft) sind keine Störung.
 * @param {any} result
 */
export function neuanlageGescheitert(result) {
  return !result?.cart?.id && Array.isArray(result?.errors) && result.errors.length > 0;
}

/** @param {string} gid */
function variantenNummer(gid) {
  const m = String(gid ?? '').match(/(\d+)\s*$/);
  return m ? m[1] : '';
}

/**
 * Zeilen für den Permalink, oder null, wenn ein Rückfall nicht erlaubt ist.
 * @param {Array<{merchandiseId?: string, quantity?: number}>} zeilen
 */
export function permalinkTeil(zeilen) {
  if (!Array.isArray(zeilen) || !zeilen.length) return null;
  if (mitRatenanteil(zeilen.map((z) => z?.merchandiseId))) return null;
  const teile = [];
  for (const z of zeilen) {
    const nr = variantenNummer(z?.merchandiseId);
    const menge = Number.isFinite(Number(z?.quantity)) ? Math.trunc(Number(z.quantity)) : 1;
    if (!nr || menge < 1 || menge > 99) return null;
    teile.push(`${nr}:${menge}`);
  }
  return teile.join(',');
}

/**
 * Code aus dem Cookie eines gescheiterten Rabattlinks.
 * @param {Request} request
 */
export function offenerRabatt(request) {
  const m = String(request.headers.get('Cookie') || '').match(
    new RegExp(`(?:^|;\\s*)${RABATT_COOKIE}=([^;]*)`),
  );
  if (!m) return '';
  let c = m[1];
  try {
    c = decodeURIComponent(c);
  } catch {
    return '';
  }
  return /^[A-Za-z0-9_-]{1,64}$/.test(c) ? c : '';
}

/**
 * Set-Cookie für den Code eines Rabattlinks (24 h, nur dieser Shop).
 * @param {string} code
 */
export function rabattCookie(code) {
  const c = String(code ?? '').trim();
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(c)) return null;
  return `${RABATT_COOKIE}=${encodeURIComponent(c)}; Path=/; Max-Age=86400; SameSite=Lax; Secure`;
}

/**
 * Bis zu 5 Codes, ohne leere und ohne Doppelte (Groß/klein egal).
 * @param {unknown[]} codes
 */
function eindeutigeCodes(codes) {
  const eindeutig = [];
  for (const c of Array.isArray(codes) ? codes : []) {
    const s = String(c ?? '').trim();
    if (s && !eindeutig.some((x) => x.toUpperCase() === s.toUpperCase())) eindeutig.push(s);
  }
  return eindeutig.slice(0, 5);
}

/**
 * Herkunfts-Merkmale (bei Einwilligung plus Attribution) und die Einwilligung.
 * @param {Request} request
 * @param {any} env
 * @returns {{zustimmung: boolean, merkmale: Array<{key: string, value: string}>}}
 */
function merkmaleFuer(request, env) {
  let zustimmung = false;
  try {
    zustimmung = Boolean(hasAttributionConsent(request, env));
  } catch {
    zustimmung = false;
  }
  /** @type {Array<{key: string, value: string}>} */
  let roh = [];
  try {
    roh = [
      ...getOriginCartAttributes(request),
      ...(zustimmung ? getAttributionCartAttributes(request) : []),
    ];
  } catch {
    roh = [];
  }
  const gesehen = new Set();
  const merkmale = [];
  for (const m of roh) {
    if (!m?.key || m.value == null || gesehen.has(m.key) || m.key === 'kassen_rueckfall') continue;
    gesehen.add(m.key);
    merkmale.push({key: String(m.key), value: String(m.value).slice(0, 500)});
  }
  return {zustimmung, merkmale};
}

/**
 * URL des nativen Kassenwegs mit Codes und Herkunfts-Merkmalen.
 * @param {{zeilen: string, codes?: string[], request: Request, env: any}} a
 * @returns {string}
 */
export function rueckfallUrl({zeilen, codes = [], request, env}) {
  const url = new URL(`${KASSE}/cart/${zeilen}`);
  const eindeutig = eindeutigeCodes(codes);
  if (eindeutig.length) url.searchParams.set('discount', eindeutig.join(','));

  const {zustimmung, merkmale} = merkmaleFuer(request, env);
  for (const m of merkmale) url.searchParams.set(`attributes[${m.key}]`, m.value);
  url.searchParams.set('attributes[kassen_rueckfall]', 'oxygen-neuanlage');

  const ziel = url.toString();
  try {
    return zustimmung ? getTrackedCheckoutUrl(ziel, request, env) : ziel;
  } catch {
    return ziel;
  }
}

/** @param {Record<string, string | undefined> | undefined} env */
export function korbRueckfallAn(env) {
  return rueckfallAn(env) && String(env?.KASSEN_RUECKFALL_KORB ?? '').toLowerCase() !== 'off';
}

/** Merkmal am Korb und an der Kassen-URL, an dem eine Messung den Korb-Rückfall erkennt. */
export const KORB_MERKMAL = 'sfapi-neuanlage';

const KORB_MUTATION = `mutation KassenRueckfallKorb($input: CartInput!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
  cartCreate(input: $input) {
    cart {
      id checkoutUrl totalQuantity
      cost { subtotalAmount { amount currencyCode } }
      lines(first: 50) { nodes { quantity merchandise { ... on ProductVariant { product { id title } } } } }
    }
    userErrors { code message }
  }
}`;

/**
 * Korb direkt an der Storefront API anlegen (öffentlicher Token) und die
 * Kassen-URL liefern; null, wenn das nicht geht (dann Permalink-Reserve).
 * @param {{
 *   zeilen: Array<{merchandiseId?: string, quantity?: number, attributes?: Array<{key: string, value: string}>}>,
 *   codes?: string[], request: Request, env: any, land?: string, sprache?: string,
 *   fetchImpl?: typeof fetch, fristMs?: number,
 *   beiKorb?: (korb: any) => void,
 * }} a
 * `beiKorb` bekommt den angelegten Korb (Menge, Summe, Produkte) für die
 * Rückfall-Ereignisse (lib/rueckfall-ereignisse.server.js); ein Fehler darin
 * hält die Kasse nie auf.
 * @returns {Promise<string | null>}
 */
export async function rueckfallKorbUrl({
  zeilen,
  codes = [],
  request,
  env,
  land = 'DE',
  sprache = 'DE',
  fetchImpl = globalThis.fetch,
  fristMs = 5000,
  beiKorb,
}) {
  if (!korbRueckfallAn(env)) return null;
  if (!Array.isArray(zeilen) || !zeilen.length) return null;
  if (mitRatenanteil(zeilen.map((z) => z?.merchandiseId))) return null;
  const domain = env?.PUBLIC_STORE_DOMAIN;
  const token = env?.PUBLIC_STOREFRONT_API_TOKEN;
  const version = env?.PUBLIC_STOREFRONT_API_VERSION || '2026-04';
  if (!domain || !token || typeof fetchImpl !== 'function') return null;

  const lines = [];
  for (const z of zeilen) {
    const id = String(z?.merchandiseId ?? '');
    const nr = variantenNummer(id);
    const menge = Number.isFinite(Number(z?.quantity)) ? Math.trunc(Number(z.quantity)) : 1;
    if (!nr || menge < 1 || menge > 99) return null;
    const zeile = {merchandiseId: `gid://shopify/ProductVariant/${nr}`, quantity: menge};
    if (Array.isArray(z?.attributes) && z.attributes.length) {
      zeile.attributes = z.attributes
        .filter((a) => a?.key && a.value != null)
        .map((a) => ({key: String(a.key), value: String(a.value)}));
    }
    lines.push(zeile);
  }

  const {zustimmung, merkmale} = merkmaleFuer(request, env);
  const input = {
    lines,
    discountCodes: eindeutigeCodes(codes),
    attributes: [...merkmale, {key: 'kassen_rueckfall', value: KORB_MERKMAL}],
    buyerIdentity: {countryCode: String(land || 'DE').toUpperCase()},
  };

  const abbruch = typeof AbortController === 'function' ? new AbortController() : null;
  const uhr = abbruch ? setTimeout(() => abbruch.abort(), fristMs) : null;
  let checkoutUrl = '';
  try {
    const antwort = await fetchImpl(`https://${domain}/api/${version}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': token,
      },
      body: JSON.stringify({
        query: KORB_MUTATION,
        variables: {
          input,
          country: String(land || 'DE').toUpperCase(),
          language: String(sprache || 'DE').toUpperCase(),
        },
      }),
      ...(abbruch ? {signal: abbruch.signal} : {}),
    });
    if (!antwort?.ok) return null;
    const daten = await antwort.json();
    const korb = daten?.data?.cartCreate?.cart;
    if (!korb?.id || !korb?.checkoutUrl || !(Number(korb.totalQuantity) > 0)) return null;
    checkoutUrl = String(korb.checkoutUrl);
    if (typeof beiKorb === 'function') {
      try {
        beiKorb(korb);
      } catch {
        // Ereignisse sind Beiwerk, die Kasse geht vor.
      }
    }
  } catch {
    return null;
  } finally {
    if (uhr) clearTimeout(uhr);
  }

  let ziel;
  try {
    const url = new URL(checkoutUrl);
    if (!/(^|\.)qiblanco\.com$/.test(url.hostname)) return null;
    url.searchParams.set('kassen_rueckfall', KORB_MERKMAL);
    ziel = url.toString();
  } catch {
    return null;
  }
  try {
    return zustimmung ? getTrackedCheckoutUrl(ziel, request, env) : ziel;
  } catch {
    return ziel;
  }
}
