/**
 * Link-Vorschaubilder 1200x630 (og:image / twitter:image) je Pfad.
 *
 * Christian 30.11.2026 (Job 20261130-prio1-link-vorschau-og-bilder-produkt-
 * statt-logo-bf-banner-de-us): „beim QiBracelet ist QiBracelet gezeigt, QiOne
 * QiOne, Qi Alpha Qi Alpha, und beim Black Friday ein cooles Banner, wo die
 * Energie rüberbringt und nicht nur einfach unser Logo."
 *
 * WARUM 1200x630 UND NICHT DAS QUADRATISCHE PRODUKTBILD: WhatsApp, Facebook
 * und LinkedIn zeigen ein Querformat 1,91:1 als große Karte, ein Quadrat nur
 * als kleines Vorschaubild neben dem Titel. Die Karten sind aus genau EINEM
 * Shop-Studiobild je Produkt gebaut (Bildfamilien-Regel), Generator:
 * claude-jobs/<job>/teilbilder_bauen.py; Ablage Shopify Files.
 *
 * Reine Datenfabrik ohne React-Import (node --test-fähig wie seiten-seo.js).
 * Bewusst ein EIGENES Blatt-Modul: seo.js und seiten-seo.js haben eine große
 * Import-Closure (hb-deploy Gate 12); diese Datei importieren nur die Routen,
 * die sie brauchen.
 */

import {bfDealZeitAktiv} from '../components/black-friday-2026/bf-deals-daten.js';

const CDN = 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/';

function karte(datei, version, alt) {
  return {url: `${CDN}${datei}?v=${version}`, breite: 1200, hoehe: 630, alt};
}

// Fassung v2 (r2, 30.11.2026: Sales-Manager + Designmeister, PR-Manager letztes Wort):
// Produktkarten ohne senkrechte Kanten, BF-Banner mit allem Wichtigen in der quadratischen
// Mitte und dem Betrag wie auf der Seite („bis zu −500 €“). Generator:
// claude-jobs/<job>-r2-sales-design-pr-letztes-wort/teilbilder_bauen_v2.py.
// Rückweg: die v1-Dateien (ohne „-v2“, Versionen 17960299xx/17960300xx) liegen unverändert in Shopify Files.
// Markenbild v3 (31.12.2026, Christian: das alte QiOne-Bild wird nicht mehr verwendet): v2 trug noch
// das alte Rendering, v3 zeigt die gültige 3D-Fassung. Generator: claude-jobs/
// 20261231-prio6-altes-qione-bild-ueberall-ersetzen/neu_bauen.py.
export const MARKENBILD = karte(
  'qb-teilbild-marke-energie-v3-1200x630.jpg',
  '1798699478',
  'QiOne® 2 Pro im goldenen Lichtfeld',
);

/** @type {Record<string, {url: string, breite: number, hoehe: number, alt: string}>} */
export const TEILEN_BILDER = {
  '/': MARKENBILD,
  '/products/qione-2-pro': karte(
    'qb-teilbild-qione-v2-1200x630.jpg',
    '1796054217',
    'QiOne® 2 Pro von Qi Blanco',
  ),
  '/products/qibracelet': karte(
    'qb-teilbild-qibracelet-v2-1200x630.jpg',
    '1796054221',
    'Der QiBracelet® von Qi Blanco',
  ),
  '/products/qihome-air': karte(
    'qb-teilbild-qihome-v2-1200x630.jpg',
    '1796054225',
    'Das QiHome® Air von Qi Blanco',
  ),
  '/products/qi-alpha': karte(
    'qb-teilbild-qialpha-v2-1200x630.jpg',
    '1796054230',
    'Qi Alpha® von Qi Blanco',
  ),
  '/products/necklace-2': karte(
    'qb-teilbild-necklace2-v2-1200x630.jpg',
    '1796054234',
    'Necklace 2 von Qi Blanco',
  ),
  // Kaufseite für Hörer der Geldhelden: verkauft das QiOne® 2 Pro, zeigt es beim Teilen.
  '/pages/geldhelden': karte(
    'qb-teilbild-qione-v2-1200x630.jpg',
    '1796054217',
    'QiOne® 2 Pro von Qi Blanco',
  ),
  '/pages/bf-deals': karte(
    'qb-teilbild-black-friday-de-v2-1200x630.jpg',
    '1796054239',
    'Black-Friday-Banner mit dem QiOne® 2 Pro im goldenen Lichtfeld',
  ),
};

/**
 * Titel und Beschreibung für geteilte Links auf Seiten, die selbst KEINEN
 * og-Satz tragen (noindex-Deal-Seiten). Werte wie auf der Seite selbst
 * (Stand 30.11.2026: „Spare bis zu 500 €", 4,8 Sterne, über 14.000).
 */
export const TEILEN_TEXTE = {
  '/pages/bf-deals': {
    titel: 'Black Friday: spare bis zu 500 € | Qi Blanco',
    beschreibung:
      'Schutz vor E-Smog zum Black-Friday-Preis: QiOne® 2 Pro, QiBracelet® und QiHome® Air. 4,8 Sterne, über 14.000 zufriedene Anwender.',
  },
};

/**
 * Seiten, deren Teilbild und Text nur gelten, solange die Aktion läuft. Danach
 * zeigt die Seite beim Teilen das Markenbild und ihren eigenen Titel, nie einen
 * abgelaufenen Betrag. Die Uhr ist die Deal-Uhr der Seite selbst (BF_DEAL_ENDE in
 * bf-deals-daten.js): verlängert Elina, verlängert sich das Banner mit.
 * @type {Record<string, (jetzt: number) => boolean>}
 */
const NUR_WAEHREND = {
  '/pages/bf-deals': (jetzt) => bfDealZeitAktiv(jetzt),
};

function aktionLaeuft(pfad, jetzt) {
  const gilt = NUR_WAEHREND[pfad];
  return !gilt || gilt(jetzt);
}

/**
 * @param {string} pfad
 * @param {number} [jetzt]
 */
export function teilenBild(pfad, jetzt = Date.now()) {
  const bild = TEILEN_BILDER[pfad] || null;
  if (bild && !aktionLaeuft(pfad, jetzt)) return MARKENBILD;
  return bild;
}

/**
 * NUR Bild-Tags (og:image + Maße + Alt, twitter:image, twitter:card).
 * Leere Liste, wenn der Pfad kein eigenes Teilbild hat.
 * @param {string} pfad
 */
export function teilenBildTags(pfad, jetzt = Date.now()) {
  const bild = teilenBild(pfad, jetzt);
  if (!bild) return [];
  return [
    {property: 'og:image', content: bild.url},
    {property: 'og:image:width', content: String(bild.breite)},
    {property: 'og:image:height', content: String(bild.hoehe)},
    {property: 'og:image:alt', content: bild.alt},
    {name: 'twitter:card', content: 'summary_large_image'},
    {name: 'twitter:image', content: bild.url},
  ];
}

/**
 * Rückfall für JEDE Seite ohne eigenes Vorschaubild (31.12.2026: 99 von 277
 * Adressen, vor allem noindex-Seiten, zeigten beim Teilen kein oder ein
 * zufälliges Bild). Aufgerufen an genau einer Stelle, im Kopf von root.jsx.
 * Trägt die Route schon ein og:image, kommt nichts dazu. Sonst das Teilbild
 * des Pfads, ohne eigenes Teilbild das Markenbild. Kein Index-Signal.
 * @param {Array<{property?: string}>} vorhanden Eigenschaften der Meta-Tags der Route
 * @param {string} [pfad]
 */
export function rueckfallBildTags(vorhanden, pfad = '/', jetzt = Date.now()) {
  if ((vorhanden || []).some((m) => m?.property === 'og:image')) return [];
  const eigenes = teilenBildTags(pfad, jetzt);
  return eigenes.length ? eigenes : teilenBildTags('/', jetzt);
}

/**
 * Vollständiger Teilen-Satz für Seiten OHNE eigenen og-Satz (noindex-Seiten,
 * die trotzdem geteilt werden: Deal-Seite, Vorschau-Produktseite). Kein
 * canonical, kein Index-Signal: nur das, was ein Messenger beim Teilen liest.
 * @param {string} pfad
 * @param {{titel?: string, beschreibung?: string, typ?: string}} [standard]
 */
export function teilenSatz(pfad, standard = {}, jetzt = Date.now()) {
  const bildTags = teilenBildTags(pfad, jetzt);
  if (!bildTags.length) return [];
  const text = (aktionLaeuft(pfad, jetzt) && TEILEN_TEXTE[pfad]) || {};
  const titel = text.titel || standard.titel;
  const beschreibung = text.beschreibung || standard.beschreibung;
  const tags = [
    {property: 'og:type', content: standard.typ || 'website'},
    {property: 'og:site_name', content: 'Qi Blanco'},
    {property: 'og:locale', content: 'de_DE'},
    {property: 'og:url', content: `https://qiblanco.com${pfad}`},
  ];
  if (titel) tags.push({property: 'og:title', content: titel});
  if (beschreibung) tags.push({property: 'og:description', content: beschreibung});
  return [...tags, ...bildTags];
}
