/**
 * googleRating.server — der SERVER-Teil der Google-Gesamtbewertung: Abruf,
 * Normalisierung, Ausschluss, Notfall-Schnappschuss, Cache. Läuft nur im
 * root-Loader (app/root.jsx).
 *
 * WARUM EIN EIGENES .server-MODUL (Job 20260926-rezensions-ausschluss-
 * serverseitig): bis hierher stand all das in googleRating.js, und das Modul
 * wird über `useGoogleRating` (Header.jsx und viele campaign/*.jsx) in den
 * CLIENT gebündelt. Mit ihm reisten googleReviewsAusschluss.js und
 * googleReviewsFallback.js ins öffentliche Asset
 * cdn.shopify.com/oxygen-v2/…/assets/googleRating-*.js — gemessen 2026-09-26
 * mit Verfassername und Grund jedes Ausschlusses. Eine Liste, die eine
 * Rezension verbergen soll, veröffentlichte so den Namen ihres Verfassers.
 *
 * Die Endung `.server` ist die Sperre, nicht bloß ein Name: der React-Router-
 * Build bricht ab, sobald Client-Code ein `.server`-Modul importiert. Dasselbe
 * gilt für googleReviewsAusschluss.server.js und googleReviewsFallback.server.js.
 * Der Client braucht keins davon: auch bei Feed-Ausfall rendert der root-
 * Loader den (gefilterten) Schnappschuss, der Client bekommt ihn als Daten.
 *
 * Architektur, Quellen, Cache und Fail-safe: siehe Kopf von googleRating.js.
 */

import {
  GOOGLE_PLACE_ID,
  GOOGLE_RATING_FALLBACK,
  istPlausibel,
} from '~/lib/googleRating';
import {
  GOOGLE_REVIEWS_FALLBACK,
  GOOGLE_AI_SUMMARY_FALLBACK,
} from '~/lib/googleReviewsFallback.server';
import {wendeAusschlussAn} from '~/lib/googleReviewsAusschluss.server';

/**
 * PRODUKTWELT (Christian 21.11.2026, Job 20261121-prio1-bewertungs-widget-
 * kakao-bewertungen-nicht-auf-qione-seiten-de-und-us): „Wenn Leute den Kakao
 * bewerten, sollte das nicht bei unserer 5-Sterne-Anzeige auf den Seiten
 * angezeigt werden." Ordnet eine Bewertung 'kakao' (Crystal Cacao) oder 'qi'
 * (QiOne, QiHome Air, QiBracelet, Qi Alpha, Qi Blanco) zu.
 * Der Business-API-Export (rezensionen/src/produktwelt.py) trägt je Bewertung
 * das Feld `produktwelt` und je Welt einen Block: business[0] = 'qi',
 * business[1] = 'kakao'. Das Feld gewinnt. Ohne Feld (Notfall-
 * Schnappschuss) entscheiden dieselben Wörter wie im Export: Kakao-Wort =
 * 'kakao'; trinken ohne Schmuck-/Gerätewort = 'kakao'; sonst 'qi'.
 * Spiegel derselben Ausdrücke: rezensionen/src/produktwelt.py und
 * assets/qb-reviews.js im Global Englisch-Shop. Steht hier (nicht in einem
 * eigenen Modul), weil nur der root-Loader sie braucht.
 */
export const KAKAO_RE =
  /(ka[ck]ao|cacao|cocoa|crystal[\s-]*cacao|hot[\s-]+chocolate|hei(ss|ß)e[nr]?\s+schokolade|trinkschokolade)/i;
export const TRINKEN_RE =
  /\b(trinke\w*|trinkt|getrunken|drink(s|ing)?|drank|becher|tasse|mug|sip\w*)\b/i;
export const SCHMUCK_RE =
  /(qi\s*-?\s*one|qione|qihome|qi\s*home|qibracelet|bracelet|armband|kette|necklace|anh[aä]nger|pendant|qi\s*alpha|schmuck|jewel|tr[aä]g(e|t|en|st)\b|wear\w*|chip|ger[aä]t|device|strahlung|radiation|elektrosmog|emf)/i;

/** Welt einer Bewertung (Feed-Eintrag oder normalisierte Karte mit `text`). */
export function weltVon(r) {
  if (r && (r.produktwelt === 'qi' || r.produktwelt === 'kakao')) {
    return r.produktwelt;
  }
  const t = String((r && r.text) || '');
  if (KAKAO_RE.test(t)) return 'kakao';
  if (TRINKEN_RE.test(t) && !SCHMUCK_RE.test(t)) return 'kakao';
  return 'qi';
}

/** Der Block der Welt aus einem Feed im Export-Format; sonst business[0]. */
export function blockFuerWelt(data, welt) {
  const bs = Array.isArray(data?.business) ? data.business : [];
  return bs.find((b) => b && b.produktwelt === welt) || bs[0];
}

// KEIN REPUTON-RÜCKFALL MEHR (01.12.2026, Grossjob 20261123-eigenbau-google-
// bewertungen-widget-statt-app s03): bis hierher las der Loader bei Export-
// Ausfall den Storefront-Feed der Shopify-App „Google Reviews“ (Reputon). Die
// App wird gekündigt (Eigenbau statt App, Christian 23.11.2026); ihr Feed war
// ohne Zeitgrenze abgerufen und wäre nach der Kündigung ein langsamer oder
// leerer Abruf geworden. Rückfall ist jetzt direkt der gefilterte Notfall-
// Schnappschuss.

/**
 * BUSINESS-API-EXPORT (Christian 12.11.2026, Job 20261112-prio1-
 * bewertungsleiste-neueste-50-google-bewertungen-laden: „das sind ja keine
 * 20 Bewertungen, also ruhig mal die letzten 50 Bewertungen laden").
 * Der Reputon-Feed führt nur rund 40 Fünf-Sterne-Texte (gemessen 12.11.: 39),
 * 50 gibt es nur über die Inhaber-API des Google-Profils. Die liest der
 * Server alle 6 h (rezensionen shop-export, rt rezensionen-bewertungsleiste-
 * export) und legt die neuesten 60 Fünf-Sterne-Texte als Datei IM FORMAT DES
 * REPUTON-FEEDS ab — deshalb läuft sie durch denselben Normalisierer und
 * dieselbe Ausschlussliste. Text = Original (ohne Googles Übersetzung).
 * Fällt die Datei aus (Zeitgrenze, 4xx/5xx, kaputt), liest der Loader den
 * gefilterten Notfall-Schnappschuss (seit 01.12.2026 ohne Reputon dazwischen):
 * die Leiste zeigt dann weniger Karten, nie keine. Der Ausfall wird nicht
 * gecacht, der nächste Aufruf versucht den Export erneut.
 */
export const BEWERTUNGS_EXPORT_URL =
  'https://bewertungen.dienst.qiblanco.com/google-bewertungen-de.json';
const EXPORT_ZEITGRENZE_MS = 2500;

/**
 * Der Notfall-Schnappschuss läuft DURCH DEN AUSSCHLUSS, bevor er irgendwo
 * ausgeliefert wird. Bis 2026-09-26 tat er das nicht: googleRating.js
 * reichte GOOGLE_REVIEWS_FALLBACK an vier Stellen ungefiltert durch. Ein aus
 * dem Feed neu erzeugter Schnappschuss hätte eine ausgeschlossene Rezension
 * bei jedem Feed-Ausfall still zurückgebracht.
 *
 * Verglichen wird AUCH PER NAME: der Schnappschuss trägt nur Reputons
 * wandernde hashId, keine Google-id (googleReviewsAusschluss.server.js,
 * `perName`). Ein Namensvetter fiele mit heraus — im Notfall eine Karte
 * weniger, nie eine zu viel.
 */
export function schnappschussMitAusschluss(liste) {
  // Produktwelt (Christian 21.11.2026): auch der Notfall-Schnappschuss zeigt
  // an den Qi-Positionen keine Kakao-Bewertung.
  return wendeAusschlussAn(liste, {perName: true}).reviews.filter(
    (r) => weltVon(r) === 'qi',
  );
}

export const GOOGLE_REVIEWS_FALLBACK_GEFILTERT = schnappschussMitAusschluss(
  GOOGLE_REVIEWS_FALLBACK,
);

/** Der vollständige Fallback des Loaders: Zahl aus googleRating.js + Texte. */
export const GOOGLE_RATING_FALLBACK_VOLL = {
  ...GOOGLE_RATING_FALLBACK,
  reviews: GOOGLE_REVIEWS_FALLBACK_GEFILTERT,
  aiSummary: GOOGLE_AI_SUMMARY_FALLBACK,
};

// v3 (2026-09-26): neues Payload-Format ohne `ausschlussTreffer`. Der
// Key-Wechsel verwirft zugleich jeden v2-Eintrag, der das Feld noch trägt.
// v4 (2026-11-12): Quelle ist zuerst der Business-API-Export (bis zu 50 Karten
// statt der ~40 des Reputon-Feeds). Der Key-Wechsel verwirft die v3-Einträge,
// damit nach dem Deploy nicht bis zu 6 h die alte, kürzere Liste steht.
// v5 (2026-11-21): Produktwelt — Kakao-Bewertungen nicht an Qi-Positionen.
// Der Key-Wechsel verwirft die v4-Einträge, die noch Kakao-Karten tragen.
// v6 (2027-01-02): Einträge tragen `gemessenAm`.
const CACHE_KEY = 'https://qpx.internal/google-rating-v6/' + GOOGLE_PLACE_ID;
// Derselbe Wert, 30 Tage gehalten: der Ersatzwert, wenn der Abruf ausfällt.
const ZULETZT_KEY = 'https://qpx.internal/google-rating-zuletzt-v1/' + GOOGLE_PLACE_ID;
const ZULETZT_TTL_S = 30 * 86400;
const CACHE_TTL_S = 21600; // 6 h — „periodischer Refresh", nie je Seitenaufruf
const MAX_REVIEWS = 50; // Deckel: die NEUESTEN 50 Fünf-Sterne-Reviews
// (Christian 2026-08-01). Hinweis: der Reputon-Storefront-Feed liefert
// real nur wenige Dutzend Fünf-Sterne-Reviews (keine Pagination; gemessen
// 2026-09-18: 38 vor Ausschluss, 37 danach) — mehr gibt die Quelle derzeit
// nicht her; NICHT auffüllen/erfinden. Die Zahl ist eine Messung, keine
// Konstante: sie wächst mit jeder neuen Google-Rezension.

/**
 * Was den Server verlassen darf. `ausschlussTreffer` bleibt drinnen: seine
 * Schlüssel sind die Google-ids der ausgeschlossenen Rezensionen, und der
 * Loader-Wert steht als Turbo-Stream im HTML jeder Seite. Die Trefferzahl
 * misst die Probe am Feed selbst (probe_review_ausschluss_wirkt.py --arm
 * quelle), nicht am ausgelieferten Wert.
 */
export function auslieferbar(wert) {
  if (!wert || typeof wert !== 'object') return wert;
  const {ausschlussTreffer: _intern, ...rest} = wert;
  return rest;
}

/**
 * Googles deutsche Relativzeit („vor 3 Tagen", „vor 1 Monat") → Alter in
 * Tagen. Sie ist die verlässlichere Sortier-Achse: der epoch im Feed weicht
 * nachweislich von Googles eigener Anzeige ab (Feed 2026-07-30: „vor 1 Tag"
 * bei epoch 2026-06-15). Fallback: epoch, sonst „uralt".
 */
export function relativZeitInTagen(zeitText, epochSekunden) {
  const m = /vor\s+(\d+)\s+(Minute|Stunde|Tag|Woche|Monat|Jahr)/i.exec(
    zeitText || '',
  );
  if (m) {
    const faktor = {
      minute: 1 / 1440,
      stunde: 1 / 24,
      tag: 1,
      woche: 7,
      monat: 30,
      jahr: 365,
    }[m[2].toLowerCase()];
    return parseInt(m[1], 10) * (faktor || 1);
  }
  if (typeof epochSekunden === 'number' && epochSekunden > 0) {
    return Math.max(0, (Date.now() / 1000 - epochSekunden) / 86400);
  }
  return 99999;
}

/** Rohantwort der Places-API → normalisiertes {rating,total,source} oder null. */
export function normalisiereGoogleAntwort(data) {
  const r = data?.result?.rating;
  const t = data?.result?.user_ratings_total;
  if (typeof r !== 'number' || r < 1 || r > 5) return null;
  return {
    rating: Math.round(r * 10) / 10, // eine Nachkommastelle wie Google
    total: typeof t === 'number' && t > 0 ? Math.round(t) : null,
    source: 'google',
    gemessenAm: new Date().toISOString(),
    reviews: GOOGLE_REVIEWS_FALLBACK_GEFILTERT, // Places liefert keine sortierbaren Reviews
    aiSummary: GOOGLE_AI_SUMMARY_FALLBACK,
  };
}

/**
 * Rohantwort im Feed-Format (Business-API-Export, früher Reputon) → normalisiertes
 * {rating,total,source,reviews[]} oder null. Reviews: nur 5 Sterne, nicht
 * versteckt, mit Text; sortiert neueste zuerst; auf MAX_REVIEWS gedeckelt.
 *
 * PRODUKTWELT (Christian 21.11.2026: „Wenn Leute den Kakao bewerten, sollte
 * das nicht bei unserer 5-Sterne-Anzeige auf den Seiten angezeigt werden."):
 * gelesen wird der Block der Welt (`welt`, Vorgabe 'qi'), und jede Bewertung
 * einer anderen Welt fällt weg (app/lib/produktwelt.js). Note und Anzahl
 * bleiben die des ganzen Google-Profils.
 */
export function normalisiereFeedAntwort(data, welt = 'qi') {
  const b = blockFuerWelt(data, welt);
  const r = b?.rating;
  if (typeof r !== 'number' || r < 1 || r > 5) return null;
  const sortiert = (Array.isArray(b.reviews) ? b.reviews : [])
    .filter(
      (rv) =>
        rv &&
        rv.rating === 5 &&
        !rv.hide &&
        weltVon(rv) === welt &&
        typeof rv.text === 'string' &&
        rv.text.trim().length > 0,
    )
    .map((rv) => ({
      id: String(rv.hashId || rv.id || ''),
      // STABILE GOOGLE-KENNUNG, getrennt von `id` geführt. `id` ist die
      // Reputon-`hashId` und WANDERT: gemessen 2026-09-20 sprang sie bei
      // völlig unverändertem Text (1954 Zeichen) von -582554336 auf
      // -1130994804 — sie hängt nicht nur am Text, sondern auch an der
      // mitlaufenden Relativzeit („vor 9 Monaten" -> „vor 10 Monaten").
      // Die Google-`id` blieb dabei gleich und ist zusätzlich
      // shopübergreifend stabil (DACH/US, gemessen 2026-09-18).
      // Ein Ausschluss darf deshalb NUR an dieser Kennung hängen.
      quellId: String(rv.id || ''),
      name: rv.authorName || 'Google-Nutzer',
      foto: rv.profilePhotoUrl || '',
      // KUNDENFOTOS (Feed-Feld `images`) — NICHT mit `foto` verwechseln:
      // `foto`/profilePhotoUrl ist das Google-PROFILBILD des Verfassers
      // (37/37 Rezensionen), `bilder`/images sind die vom Kunden GEPOSTETEN
      // Fotos (gemessen 2026-08-08: 3/37). Das Feld wurde bis hierher gar
      // nicht durchgereicht — genau deshalb rendert der Slider bisher keine.
      bilder: Array.isArray(rv.images)
        ? rv.images
            .filter((b) => b && typeof b.url === 'string' && b.url)
            .map((b) => ({url: b.url, thumb: b.thumbnailUrl || b.url}))
        : [],
      rating: 5,
      text: rv.text.trim(),
      zeitText: rv.relativeTimeDescription || '',
      alterTage: relativZeitInTagen(rv.relativeTimeDescription, rv.time),
      zeit: typeof rv.time === 'number' ? rv.time : 0,
    }))
    .sort((a, c) => a.alterTage - c.alterTage || c.zeit - a.zeit);
  // AUSSCHLUSS vor dem Deckel, nie danach: eine ausgeschlossene Rezension
  // darf keinen der MAX_REVIEWS Plätze verbrauchen, sonst zeigt das Widget
  // je Ausschluss eine Karte weniger, obwohl der Feed sie hätte.
  // Die Trefferzahlen gehen an den Aufrufer (Tests); ausgeliefert werden sie
  // nicht (auslieferbar()). Wer 0 liest, hat einen Eintrag, der sein Objekt
  // nicht mehr findet (googleReviewsAusschluss.server.js).
  const {reviews: sichtbar, treffer: ausschlussTreffer} =
    wendeAusschlussAn(sortiert);
  const reviews = sichtbar.slice(0, MAX_REVIEWS);
  // Fix #1: Googles KI-Zusammenfassung der Rezensionen (business.summary.items)
  const aiSummary = Array.isArray(b?.summary?.items)
    ? b.summary.items
        .map((s) => (typeof s === 'string' ? s.replace(/[;.\s]+$/, '').trim() : ''))
        .filter(Boolean)
    : [];
  return {
    rating: Math.round(r * 10) / 10,
    total:
      typeof b.reviewsNumber === 'number' && b.reviewsNumber > 0
        ? Math.round(b.reviewsNumber)
        : null,
    source: 'google-api',
    // Zeitpunkt der Messung am Google-Profil, nicht des Abrufs: fällt der
    // Export aus, bleibt die alte Datei liegen und verrät sich hier.
    gemessenAm: typeof data.stand === 'string' ? data.stand : null,
    reviews: reviews.length > 0 ? reviews : GOOGLE_REVIEWS_FALLBACK_GEFILTERT,
    ausschlussTreffer,
    aiSummary: aiSummary.length > 0 ? aiSummary : GOOGLE_AI_SUMMARY_FALLBACK,
  };
}

async function holeExport() {
  const signal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(EXPORT_ZEITGRENZE_MS)
      : undefined;
  const res = await fetch(BEWERTUNGS_EXPORT_URL, {
    headers: {accept: 'application/json'},
    signal,
  });
  if (!res || !res.ok) return null;
  const wert = normalisiereFeedAntwort(await res.json());
  // Ohne eigene Karten ist der Export nichts wert: dann der Schnappschuss.
  if (!wert || wert.reviews === GOOGLE_REVIEWS_FALLBACK_GEFILTERT) return null;
  return {...wert, source: 'google-api'};
}

async function holePlaces(key) {
  const url =
    'https://maps.googleapis.com/maps/api/place/details/json' +
    `?place_id=${encodeURIComponent(GOOGLE_PLACE_ID)}` +
    '&fields=rating,user_ratings_total&language=de' +
    `&key=${encodeURIComponent(key)}`;
  const res = await fetch(url);
  if (!res || !res.ok) return null;
  return normalisiereGoogleAntwort(await res.json());
}

/** Plausibler Cache-Eintrag oder null; wirft nie. */
async function ausCache(cache, key) {
  const hit = await cache?.match(new Request(key)).catch(() => null);
  const wert = await hit?.json().catch(() => null);
  return istPlausibel(wert) ? wert : null;
}

function inCache(cache, key, wert, sekunden) {
  return cache.put(
    new Request(key),
    new Response(JSON.stringify(wert), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': `max-age=${sekunden}`,
      },
    }),
  );
}

/**
 * Lädt Gesamtbewertung + neueste 5-Sterne-Reviews fail-safe. Wirft NIE
 * (root-Loader darf nicht 500en).
 * @param {any} context Hydrogen-AppLoadContext (mit .env, optional .waitUntil)
 * @returns {Promise<{rating:number,total:number|null,source:string,gemessenAm:string|null,jetzt:number,reviews:Array}>}
 */
export async function ladeGoogleRating(context) {
  return {...(await ladeWert(context)), jetzt: Date.now()};
}

async function ladeWert(context) {
  const env = context?.env || {};
  const key = env.GOOGLE_PLACES_API_KEY || env.PUBLIC_GOOGLE_PLACES_API_KEY;

  try {
    // Ohne Cache (nicht verfügbar) wird einfach live abgerufen.
    const cache =
      typeof caches === 'undefined'
        ? null
        : await caches.open('hydrogen').catch(() => null);
    const aktuell = await ausCache(cache, CACHE_KEY);
    if (aktuell) return auslieferbar(aktuell);

    // Zuerst der Business-API-Export (seit 12.11.2026, bis zu 50 Karten),
    // sekundär Places (falls der Key je gesetzt wird), sonst Schnappschuss.
    // Kein Reputon mehr (01.12.2026, siehe oben bei BEWERTUNGS_EXPORT_URL).
    let wert = await holeExport().catch(() => null);
    if (!istPlausibel(wert) && key) {
      wert = await holePlaces(key).catch(() => null);
    }
    if (!istPlausibel(wert)) {
      // Der jüngere der beiden Ersatzwerte (gleiche ISO-Form, UTC).
      const zuletzt = await ausCache(cache, ZULETZT_KEY);
      const ersatz =
        zuletzt?.gemessenAm > GOOGLE_RATING_FALLBACK.gemessenAm
          ? zuletzt
          : GOOGLE_RATING_FALLBACK_VOLL;
      return {...ersatz, source: 'fallback'};
    }
    wert = auslieferbar(wert);

    if (cache) {
      const put = Promise.all([
        inCache(cache, CACHE_KEY, wert, CACHE_TTL_S),
        inCache(cache, ZULETZT_KEY, wert, ZULETZT_TTL_S),
      ]);
      if (context?.waitUntil) context.waitUntil(put);
      else await put;
    }
    return wert;
  } catch (fehler) {
    console.error(
      '[google-rating-fallback] Abruf fehlgeschlagen:',
      fehler?.message || fehler,
    );
    return {...GOOGLE_RATING_FALLBACK_VOLL};
  }
}
