// Hermetische Tests des Such-Ausschlusses (Auftrag 20260910-VOLLZUG-kakao-
// dublette-aus-storefront-suche, Weg A zweite Hälfte). Wie shop-switch.test.mjs
// / catchall.test.mjs: node:test/node:assert sind Bordmittel, KEIN Netz.
// Ausführen: node --test test/such-ausschluss.test.mjs
//
// Gemessen wird das VERHALTEN des Filters, nicht seine Schreibweise. Die drei
// Gegenrichtungs-Tests sind hier die wichtigeren: ein Ausschluss, der zu weit
// greift, nimmt echte Kaufware aus der Suche, und das fällt erst auf, wenn der
// Umsatz fehlt.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SUCH_AUSSCHLUSS_TAG,
  SUCH_AUSSCHLUSS_HANDLES,
  istSuchAusgeschlossen,
  istDealSeite,
  ohneAusgeschlossene,
} from '../app/lib/such-ausschluss.js';
import {
  istNichtIndexierbaresProdukt,
  istZusammensetzungsSet,
} from '../app/lib/seo.js';

test('die Kakao-Dublette steht mit Grund in der Liste', () => {
  const eintrag = SUCH_AUSSCHLUSS_HANDLES.find(
    (e) => e.handle === 'crystal-cacao-adfiefiale',
  );
  assert.ok(eintrag, 'crystal-cacao-adfiefiale fehlt in SUCH_AUSSCHLUSS_HANDLES');
  // Eine Liste ohne Gründe ist in einem halben Jahr nicht mehr auflösbar.
  assert.ok(eintrag.grund && eintrag.grund.length > 30);
});

test('Necklace 1 steht mit Grund in der Liste (Christian 29.11.2026)', () => {
  const eintrag = SUCH_AUSSCHLUSS_HANDLES.find((e) => e.handle === 'qione-kette');
  assert.ok(eintrag, 'qione-kette fehlt in SUCH_AUSSCHLUSS_HANDLES');
  assert.ok(eintrag.grund && eintrag.grund.length > 30);
  // Raster und ItemList von /collections/all lesen dieselbe gefilterte Liste.
  const knoten = [
    {handle: 'qione-2-pro'},
    {handle: 'qione-kette'},
    {handle: 'necklace-2'},
  ];
  assert.deepEqual(
    ohneAusgeschlossene(knoten).map((k) => k.handle),
    ['qione-2-pro', 'necklace-2'],
  );
});

test('AUSSCHLUSS über die Handle-Liste', () => {
  assert.equal(istSuchAusgeschlossen({handle: 'crystal-cacao-adfiefiale'}), true);
});

test('AUSSCHLUSS über die Tag-Konvention, Schreibweise egal', () => {
  assert.equal(SUCH_AUSSCHLUSS_TAG, 'qb-nicht-suchbar');
  assert.equal(
    istSuchAusgeschlossen({handle: 'irgendwas', tags: ['Neu', 'QB-Nicht-Suchbar']}),
    true,
  );
  assert.equal(
    istSuchAusgeschlossen({handle: 'irgendwas', tags: ['  qb-nicht-suchbar  ']}),
    true,
  );
});

// --- GEGENRICHTUNG: der Filter darf nichts verschlucken -------------------

// Nach dem BF-Fenster (Weg 4 leitet dann nicht mehr weiter). Im Fenster fällt
// crystal-cacao-angebot unter Weg 4, siehe die Deal-Tests unten.
const NACH_BF = Date.parse('2026-12-05T06:00:00Z'); // nach der Verlängerung bis 03.12. (EL-20261125-af020142)
const IM_BF = Date.parse('2026-11-12T06:00:00Z');

test('GEGENBEIN: die echten Kakao-Kaufseiten bleiben drin', () => {
  for (const handle of [
    'crystal-cacao-create',
    'crystal-cacao-awake',
    'crystal-cacao-angebot',
  ]) {
    assert.equal(istSuchAusgeschlossen({handle}, NACH_BF), false, handle);
  }
  for (const handle of ['crystal-cacao-create', 'crystal-cacao-awake']) {
    assert.equal(istSuchAusgeschlossen({handle}, IM_BF), false, handle);
  }
});

test('GEGENBEIN: kein Präfix-Treffer — nur das exakte Handle fällt raus', () => {
  // Das Handle der Dublette enthält das Familien-Präfix 'crystal-cacao'.
  // Ein Teilstring-Vergleich würde die ganze Produktfamilie verschlucken.
  assert.equal(istSuchAusgeschlossen({handle: 'crystal-cacao'}), false);
  assert.equal(
    istSuchAusgeschlossen({handle: 'crystal-cacao-adfiefiale-neu'}),
    false,
  );
});

test('GEGENBEIN: fail-open bei unbrauchbarer Eingabe', () => {
  assert.equal(istSuchAusgeschlossen(null), false);
  assert.equal(istSuchAusgeschlossen(undefined), false);
  assert.equal(istSuchAusgeschlossen({}), false);
  assert.equal(istSuchAusgeschlossen({handle: 'x', tags: 'kein-array'}), false);
});

test('ohneAusgeschlossene nimmt genau einen Knoten und behält die Reihenfolge', () => {
  const vorher = [
    {handle: 'crystal-cacao-create'},
    {handle: 'crystal-cacao-adfiefiale'},
    {handle: 'crystal-cacao-awake'},
    {handle: 'qione-2-pro', tags: ['qb-nicht-suchbar']},
  ];
  const nachher = ohneAusgeschlossene(vorher);
  assert.deepEqual(
    nachher.map((n) => n.handle),
    ['crystal-cacao-create', 'crystal-cacao-awake'],
  );
});

test('ohneAusgeschlossene ist robust gegen fehlende Knotenliste', () => {
  assert.deepEqual(ohneAusgeschlossene(undefined), []);
  assert.deepEqual(ohneAusgeschlossene(null), []);
  assert.deepEqual(ohneAusgeschlossene([]), []);
});

// Elina EL-20261001-397a9719: Kakao-Zusammensetzungs-Sets sind Warenkorb-Ziele
// und fallen per REGEL aus der Suche. Die Gegenrichtung ist die wichtigere:
// die Bestands-Sets und die Sorten selbst bleiben auffindbar.
test('AUSSCHLUSS der Kakao-Zusammensetzungs-Sets per Regel', () => {
  for (const handle of [
    'bundle-1x-awake-1x-create',
    'bundle-2x-awake-1x-create',
    'bundle-1x-awake-6x-create',
    'bundle-4x-awake',
    'bundle-7x-create',
    'bundle-12x-awake',
  ]) {
    assert.equal(istSuchAusgeschlossen({handle}), true, handle);
  }
});

test('GEGENRICHTUNG: Sorten und Bestands-Sets bleiben in der Suche', () => {
  for (const handle of [
    'crystal-cacao-awake',
    'crystal-cacao-create',
    'bundle-2x-awake',
    'bundle-3x-awake',
    'bundle-3x-create',
    'mengenrabatt-2x',
    'mengenrabatt-3x-create',
    'bundle-4x-awake-geschenk',
    'bundle-04x-awake',
  ]) {
    assert.equal(istSuchAusgeschlossen({handle}, NACH_BF), false, handle);
  }
});

// Index-Seite derselben Regel (Sitemap, robots-Meta, Kollektionen).

test('alle 29 Sets vom 30.09. fallen unter die Regel', () => {
  const handles = [];
  for (const [a, c] of [[1, 1], [2, 1], [1, 2]]) {
    handles.push(`bundle-${a}x-awake-${c}x-create`);
  }
  for (let n = 4; n <= 7; n++) {
    handles.push(`bundle-${n}x-awake`, `bundle-${n}x-create`);
    for (let a = 1; a < n; a++) handles.push(`bundle-${a}x-awake-${n - a}x-create`);
  }
  assert.equal(handles.length, 29);
  for (const h of handles) {
    assert.equal(istZusammensetzungsSet(h), true, h);
    assert.equal(istNichtIndexierbaresProdukt(h), true, h);
  }
});

test('GEGENRICHTUNG: Bestands-Sets und Sorten bleiben indexierbar', () => {
  for (const h of [
    'bundle-2x-awake',
    'bundle-3x-awake',
    'mengenrabatt-2x',
    'mengenrabatt-3x-create',
    'crystal-cacao-awake',
    'crystal-cacao-create',
    undefined,
    '',
  ]) {
    assert.equal(istNichtIndexierbaresProdukt(h), false, String(h));
  }
});

test('die Liste wirkt weiter neben der Regel', () => {
  assert.equal(istNichtIndexierbaresProdukt('bundle-fundament'), true);
  assert.equal(istZusammensetzungsSet('bundle-fundament'), false);
});

// --- Weg 4: Deal-Seiten (Elina EL-20261111-fa47cfd9, D2: nicht in Suche und
// Kollektionen). Quelle ist bf-deals-daten.js, keine zweite Liste.

const eur = (handle) => ({handle, priceRange: {minVariantPrice: {currencyCode: 'EUR'}}});
const chf = (handle) => ({handle, priceRange: {minVariantPrice: {currencyCode: 'CHF'}}});

test('DEAL: die Shopify-Deal-Produkte sind immer ausgeschlossen', () => {
  for (const h of ['8kendiw34hd', 'pjdz538hgs0']) {
    assert.equal(istDealSeite(eur(h), IM_BF), true, h);
    assert.equal(istDealSeite(eur(h), NACH_BF), true, h);
    assert.equal(istSuchAusgeschlossen(eur(h), IM_BF), true, h);
  }
});

test('DEAL: alte Kakao-Adressen nur, solange sie weiterleiten', () => {
  for (const h of ['bundle-2x-awake', 'mengenrabatt-2x', 'crystal-cacao-angebot']) {
    assert.equal(istSuchAusgeschlossen(eur(h), IM_BF), true, h);
    assert.equal(istSuchAusgeschlossen(eur(h), NACH_BF), false, h);
  }
  // nurEuro: im Fremdmarkt leitet bundle-2x-awake nicht weiter, die Kachel bleibt
  assert.equal(istDealSeite(chf('bundle-2x-awake'), IM_BF), false);
  // unbekannte Währung zählt als Euro
  assert.equal(istDealSeite({handle: 'mengenrabatt-2x'}, IM_BF), true);
});

test('DEAL GEGENBEIN: normale Produkte und Deal-Basisprodukte bleiben', () => {
  for (const h of [
    'qione-2-pro',
    'qibracelet',
    'qihome-air',
    'bundle-3x-awake',
    'mengenrabatt-3x-create',
    'bundle-1x-awake-1x-create',
  ]) {
    assert.equal(istDealSeite(eur(h), IM_BF), false, h);
  }
  assert.equal(istDealSeite(null), false);
  assert.equal(istDealSeite({}), false);
});

test('DEAL: ohneAusgeschlossene nimmt die Deal-Kacheln aus dem Raster', () => {
  const raster = ['qione-1', 'qione-2-pro', 'pjdz538hgs0', '8kendiw34hd', 'broschure'].map(eur);
  assert.deepEqual(
    ohneAusgeschlossene(raster, IM_BF).map((n) => n.handle),
    ['qione-1', 'qione-2-pro', 'broschure'],
  );
});
