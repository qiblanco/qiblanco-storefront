// node --test app/components/black-friday-2026/bf-abschluss-weiterleitung.test.mjs
// Black-Friday-Abschluss DE (Elina EL-20261204-6745287f Punkt 1): nach BF_DEAL_ENDE leiten bf-deals, bf-deals-b,
// pre-access und pre-access-b dauerhaft (301) auf die Startseite; vorher bleibt alles, wie es ist.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BF_ABSCHLUSS_STATUS,
  BF_ABSCHLUSS_ZIEL,
  bfAbschlussUmleitung,
  bfAbschlussVorbei,
  bfAbschlussZiel,
} from './bf-abschluss-weiterleitung.js';
import {BF_DEAL_ENDE} from './bf-deals-daten.js';

const ENDE = Date.parse('2026-12-03T22:59:59Z');
const URL_DE = 'https://qiblanco.com/pages/bf-deals';

test('Ende ist Do 03.12.2026 23:59:59 Berlin', () => {
  assert.equal(Date.parse(BF_DEAL_ENDE), ENDE);
});

test('bis zum Ende: keine Weiterleitung (auch genau auf der letzten Sekunde)', () => {
  assert.equal(bfAbschlussUmleitung(URL_DE, ENDE), null);
  assert.equal(bfAbschlussUmleitung(URL_DE, Date.parse('2026-11-30T12:00:00Z')), null);
  assert.equal(bfAbschlussVorbei(ENDE), false);
});

test('nach dem Ende: 301 auf die Startseite, no-store', () => {
  const um = bfAbschlussUmleitung(URL_DE, ENDE + 1000);
  assert.deepEqual(um, {
    pfad: '/',
    status: 301,
    headers: {'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow'},
  });
  assert.equal(BF_ABSCHLUSS_ZIEL, '/');
  assert.equal(BF_ABSCHLUSS_STATUS, 301);
});

test('Abfrageparameter aus alten Mails und Anzeigen kommen mit', () => {
  const um = bfAbschlussUmleitung(URL_DE + '?utm_source=ac&utm_medium=email&el=BF26&fbclid=x1', ENDE + 1000);
  assert.equal(um.pfad, '/?utm_source=ac&utm_medium=email&el=BF26&fbclid=x1');
  assert.equal(bfAbschlussZiel(''), '/');
  assert.equal(bfAbschlussZiel('?'), '/');
  assert.equal(bfAbschlussZiel('a=1'), '/?a=1');
});

test('Vorschau per ?pab_jetzt= wirkt in beide Richtungen', () => {
  assert.equal(bfAbschlussUmleitung(URL_DE + '?pab_jetzt=2026-12-01T10:00:00Z', ENDE + 86400000), null);
  const um = bfAbschlussUmleitung(URL_DE + '?pab_jetzt=2026-12-04T10:00:00Z', ENDE - 86400000);
  assert.equal(um.status, 301);
});

test('kaputte Adresse wirft nicht', () => {
  assert.doesNotThrow(() => bfAbschlussUmleitung('kein-url', ENDE + 1000));
  assert.equal(bfAbschlussUmleitung('kein-url', ENDE + 1000).pfad, '/');
});
