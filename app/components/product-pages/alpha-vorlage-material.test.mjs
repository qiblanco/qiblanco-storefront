/*
 * Material-Auswahl am QiOne® 2 Pro wie beim Qi Alpha (Christian 29.11.2026,
 * Nachtrag 2: „mit Baumwollband ist Standard. Dann als zweites ist eben mit
 * Chirurgenstahl und dann mit ethisches Vollgold … ab“).
 *   node --test app/components/product-pages/alpha-vorlage-material.test.mjs
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const HIER = dirname(fileURLToPath(import.meta.url));
const VORLAGE = process.env.ALPHA_VORLAGE_JSX || join(HIER, 'AlphaVorlage.jsx');
const DATEN = process.env.ALPHA_DATEN_QIONE_2_PRO || join(HIER, 'qione-2-pro-alpha-daten.js');

test('QiOne® 2 Pro: Material-Auswahl Band (inklusive), Stahl, Gold, Lieferhinweis März 2027', async () => {
  const d = await import(DATEN);
  const m = d.KETTE.materialAuswahl;
  assert.ok(m, 'KETTE.materialAuswahl fehlt');
  assert.equal(m.band.titel, 'Baumwollband');
  assert.equal(m.band.preis, 'inklusive');
  assert.equal(m.stahl.titel, 'Chirurgenstahl');
  assert.equal(m.gold.titel, 'Ethisches Vollgold');
  assert.equal(m.stahl.text([40, 45, 50, 60, 75]), 'Necklace 2, 40 bis 75 cm.');
  assert.equal(m.gold.text([45]), 'Necklace 2, 750er Gold, 45 cm.');
  assert.match(m.hinweis, /März 2027/);
  assert.match(m.zeile, /ideal geeignet für Qi Alpha® und QiOne® 2 Pro/);
});

test('Vorlage: Material-Karten in fester Folge band, stahl, gold, „ab“ aus dem kleinsten Längenpreis', () => {
  const src = readFileSync(VORLAGE, 'utf-8');
  assert.match(src, /'data-av-material': 'band'/);
  assert.match(src, /\['stahl', 'gold'\]\.map/);
  assert.match(src, /preis=\{`ab \$\{betragText\(ab, waehrung\)\}`\}/);
  assert.match(src, /Math\.min\(\.\.\.reihe\.map\(\(k\) => kettenPreis\(k\)\)\)/);
});
