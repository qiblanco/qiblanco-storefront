// Hermetische Tests: Mediathek im Partnerbereich, PDF-Weg und Auswahl
// (Job 20261226-partnerbereich-mediathek-abschnitt-auf-qiblanco-com).
// node:test/node:assert, kein Netz. Ausfuehren: node --test test/partner-mediathek.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  linkFuerProdukt,
  materialAntwort,
  mediathekGruppen,
  textMitLink,
} from '../app/lib/partner-mediathek.js';

const PDF = Buffer.from('%PDF-1.7\n\x00\xff\x80 Probe', 'latin1');
const DATEI = {name: 'QiOne 2 Pro.pdf', typ: 'application/pdf', groesse: PDF.length, base64: PDF.toString('base64')};
const konto = (angemeldet = true) => ({
  isLoggedIn: async () => angemeldet,
  getAccessToken: async () => 'geheim-token',
});

function rufe(rumpf, {status = 200, id = 'booklet-qione', angemeldet = true} = {}) {
  const aufrufe = [];
  const fetchImpl = async (url, opt) => {
    aufrufe.push({url, ...opt});
    if (rumpf instanceof Error) throw rumpf;
    return new Response(typeof rumpf === 'string' ? rumpf : JSON.stringify(rumpf), {status});
  };
  return materialAntwort({id, customerAccount: konto(angemeldet), fetchImpl}).then((r) => ({r, aufrufe}));
}

test('PDF kommt byte-gleich als Download, Token nur zum Dienst', async () => {
  const {r, aufrufe} = await rufe({partner: true, datei: DATEI});
  assert.equal(r.status, 200);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()), PDF);
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  assert.equal(r.headers.get('content-disposition'), 'attachment; filename="QiOne_2_Pro.pdf"');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(aufrufe[0].headers.Authorization, 'geheim-token');
  assert.deepEqual(JSON.parse(aufrufe[0].body), {datei: 'booklet-qione'});
});

test('Fehlerfaelle: Status, no-store, kein Token im Text', async () => {
  const faelle = [
    [401, {}, {angemeldet: false}, 0],
    [404, {}, {id: '../x'}, 0],
    [404, {partner: true, datei: null}, {}, 1],
    [404, {partner: false}, {}, 1],
    [401, {}, {status: 401}, 1],
    [429, {}, {status: 429}, 1],
    [503, {}, {status: 502}, 1],
    [503, 'kein json', {}, 1],
    [503, {partner: true, datei: {...DATEI, groesse: 1}}, {}, 1],
    [503, new Error('Netz'), {}, 1],
  ];
  for (const [soll, rumpf, opt, anzahl] of faelle) {
    const {r, aufrufe} = await rufe(rumpf, opt);
    assert.equal(r.status, soll);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.equal(aufrufe.length, anzahl);
    assert.ok(!(await r.text()).includes('geheim-token'));
  }
});

test('Scheitert die Anmeldepruefung selbst, kommt 503 statt eines Absturzes', async () => {
  const customerAccount = {isLoggedIn: async () => { throw new Error('Shopify weg'); }};
  const r = await materialAntwort({id: 'booklet-qione', customerAccount, fetchImpl: assert.fail});
  assert.equal(r.status, 503);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('Gruppen: nur Freigegebenes, feste Reihenfolge', () => {
  const stuecke = ['briefing', 'booklet', 'leitfaden', 'booklet'].map((gruppe, i) => ({id: `s-${i}`, gruppe}));
  for (const leer of [undefined, null, {status: 'aus', stuecke}, {status: 'ok', stuecke: []}]) {
    assert.deepEqual(mediathekGruppen(leer), []);
  }
  assert.deepEqual(
    mediathekGruppen({status: 'ok', stuecke}).flatMap((g) => g.eintraege.map((s) => s.id)),
    ['s-1', 's-3', 's-2', 's-0'],
  );
});

test('Link des Partners: Produktlink vor allgemeinem Link, sonst Platzhalter', () => {
  const konten = [{link: 'https://a', links: [{name: 'X', link: 'https://a/x'}]}];
  assert.equal(linkFuerProdukt(konten, 'X'), 'https://a/x');
  assert.equal(linkFuerProdukt(konten, 'Y'), 'https://a');
  assert.equal(linkFuerProdukt([], 'X'), null);
  assert.equal(textMitLink('Hier: [dein Link]', 'https://a/x'), 'Hier: https://a/x');
  // Ein Eintrag ohne Text darf die Partnerseite nicht mitreissen.
  assert.equal(textMitLink(undefined, 'https://a/x'), '');
  assert.equal(textMitLink('Hier: [dein Link]', null), 'Hier: [dein Link]');
});
