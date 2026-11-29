// Aktions-Leiste (lib/aktions-leiste.js). Lauf: node --test.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pruefeAktion, aktionLaeuft, zeigeAktionsLeiste, ladeAktion, AKTION_MESSFIXTUR_NAME} from './aktions-leiste.js';

const roh = JSON.stringify({
  text: 'Black Friday – spare jetzt 500 €', link: '/pages/bf-deals', art: 'aktion',
  start: '2026-11-29T06:00:00Z', ende: '2026-12-03T22:59:59Z',
});

test('pruefeAktion nimmt gueltiges JSON und lehnt Kaputtes ab', () => {
  const a = pruefeAktion(roh);
  assert.equal(a.text, 'Black Friday – spare jetzt 500 €');
  assert.equal(a.endeMs, Date.parse('2026-12-03T22:59:59Z'));
  assert.equal(pruefeAktion(null), null);
  assert.equal(pruefeAktion('{kaputt'), null);
  assert.equal(pruefeAktion({...JSON.parse(roh), link: 'https://fremd.example'}), null);
  assert.equal(pruefeAktion({...JSON.parse(roh), ende: '2026-11-01T00:00:00Z'}), null);
  assert.equal(pruefeAktion({...JSON.parse(roh), text: ''}), null);
});

test('Fenster: an ab Start, aus ab Ende', () => {
  const a = pruefeAktion(roh);
  assert.equal(aktionLaeuft(a, Date.parse('2026-11-29T05:59:59Z')), false);
  assert.equal(aktionLaeuft(a, Date.parse('2026-11-29T06:00:00Z')), true);
  assert.equal(aktionLaeuft(a, Date.parse('2026-12-03T22:59:58Z')), true);
  assert.equal(aktionLaeuft(a, Date.parse('2026-12-03T22:59:59Z')), false);
});

test('zeigeAktionsLeiste: nicht in der Kakao-Welt, nicht auf der Zielseite, nur mit Kopfleiste', () => {
  const a = pruefeAktion(roh);
  const t = Date.parse('2026-11-30T12:00:00Z');
  assert.equal(zeigeAktionsLeiste({aktion: a, jetztMs: t, pathname: '/', hatLeiste: true}), true);
  assert.equal(zeigeAktionsLeiste({aktion: a, jetztMs: t, pathname: '/pages/bf-deals/', hatLeiste: true}), false);
  assert.equal(zeigeAktionsLeiste({aktion: a, jetztMs: t, pathname: '/', hatLeiste: true, kakao: true}), false);
  assert.equal(zeigeAktionsLeiste({aktion: a, jetztMs: t, pathname: '/', hatLeiste: false}), false);
  assert.equal(zeigeAktionsLeiste({aktion: null, jetztMs: t, pathname: '/', hatLeiste: true}), false);
});

test('ladeAktion wirft nie', async () => {
  const gut = {query: async () => ({shop: {aktion: {value: roh}}})};
  assert.equal((await ladeAktion(gut)).link, '/pages/bf-deals');
  assert.equal(await ladeAktion({query: async () => { throw new Error('x'); }}), null);
  assert.equal(await ladeAktion({query: async () => ({shop: {aktion: null}})}), null);
});

test('Messfixtur der Bank: kein Abruf, fester Zustand keine Aktion; ohne Fixtur unveraendert', async () => {
  let abrufe = 0;
  const sf = {query: async () => { abrufe += 1; return {shop: {aktion: {value: roh}}}; }};
  assert.equal(await ladeAktion(sf, {messfixtur: true}), null);
  assert.equal(abrufe, 0);
  // Nur genau true schaltet: ein Wahrheitswert anderer Art (z. B. Kopf-Text) nie.
  assert.equal((await ladeAktion(sf, {messfixtur: '1'}))?.text, 'Black Friday – spare jetzt 500 €');
  assert.equal((await ladeAktion(sf))?.text, 'Black Friday – spare jetzt 500 €');
  assert.equal(abrufe, 2);
  assert.equal(AKTION_MESSFIXTUR_NAME, 'aktions-leiste');
});
