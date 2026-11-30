// app/routes/pages.bf-deals.tsx
// Echte Black-Friday-Deal-Übersicht DACH (Elina GO 11.11.2026, EL-20261111-e0dc0a54). Hierher führt das Pre-Access-Formular 27
// nach dem Eintragen (EL-20261109-4e7db5c4). Ersetzt die leere Shopify-Seite „Blackfriday Übersichtsseite“.
// SPIEGEL, KEINE KOPIE: Seite und Stil kommen aus pages.bf-deals-b.tsx (EL-20261109-79b117c7, b0f2e574), jede Änderung dort
// gilt hier sofort mit; die B-Adresse bleibt als Vorschau bestehen.
// noindex wie die B-Fassung: die Deals sind bis 27.11. nur für Pre-Access-Mitglieder gedacht.
// Rückbau: diese Datei löschen, dann rendert pages.$handle.jsx wieder die Shopify-Seite.
// loader mit (EL-20261111-f72ec899): er sagt der Seite, welche BF-Deal-Seiten der Shop schon ausliefert.
import {teilenSatz} from '../lib/teilen-vorschau';

export {default, links, loader} from './pages.bf-deals-b';

// Geschlossene Funnel-Seite wie Qi Alpha: kein Menü, kein Fuß, Kopf nur mit Marke, Konto und Warenkorb
// (Elina EL-20261112-5f5fab2e; Weiche in PageLayout.jsx, Merkmal-Leser black-friday-2026/bf-funnel.js).
// Eigenes Merkmal dieser Adresse, unabhängig von pages.bf-deals-b. Rückweg: diese Zeile entfernen.
export const handle = {bfFunnel: true};

// Link-Vorschau (Christian 30.11.2026): beim Teilen per WhatsApp & Co. zeigte die Seite nur das Logo. Jetzt das
// BF-Banner 1200x630 plus Titel/Beschreibung mit Nutzen aus ~/lib/teilen-vorschau; nur Meta, kein Seiteninhalt,
// kein canonical (noindex bleibt). Rückweg: die teilenSatz-Zeile entfernen.
export const meta = () => [
  {title: 'Black Friday Deals | Qi Blanco'},
  {name: 'robots', content: 'noindex,nofollow'},
  ...teilenSatz('/pages/bf-deals', {titel: 'Black Friday Deals | Qi Blanco'}),
];

export function headers() {
  return {'X-Robots-Tag': 'noindex, nofollow'};
}
