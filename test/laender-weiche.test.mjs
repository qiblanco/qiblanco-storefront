// Länder-Weiche DE -> US (Elina EL-20261113-73c7c1f9). node --test test/laender-weiche.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  laenderWeiche,
  laenderWeicheEntscheiden,
  sitzungMerken,
  usGegenseite,
  istRoboter,
  WEICHE_AKTIV_AB,
  merkZeile,
  DAUER_COOKIE_ZEILE,
  VERGESSEN_COOKIE_ZEILE,
  mitHerkunft,
} from '../app/lib/laender-weiche.js';

const NACH = Date.parse('2026-11-13T20:36:00Z');
const VOR = Date.parse('2026-11-13T20:34:00Z');
const BROWSER =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

function req(pfad, {land = 'US', ua = BROWSER, cookie, referer, method = 'GET'} = {}) {
  const h = new Headers({'user-agent': ua});
  if (land !== null) h.set('oxygen-buyer-country', land);
  if (cookie) h.set('cookie', cookie);
  if (referer) h.set('referer', referer);
  return new Request('https://qiblanco.com' + pfad, {method, headers: h});
}
const ent = (r, jetzt = NACH) => laenderWeicheEntscheiden(r, {jetzt});

test('Startzeit 21:35 Berlin = 20:35Z', () => {
  assert.equal(WEICHE_AKTIV_AB, '2026-11-13T20:35:00Z');
  assert.equal(ent(req('/'), VOR).art, 'bleiben');
  assert.equal(ent(req('/'), NACH).art, 'weiter');
  assert.equal(laenderWeiche(req('/'), {jetzt: NACH, schalter: false}), null);
});

test('Länder: EU, CH, LI, NO, IS bleiben; US, GB, TH, CA, AU gehen', () => {
  for (const l of ['DE', 'AT', 'CH', 'LI', 'NO', 'IS', 'FR', 'PL', 'SE', 'IE', 'CY', 'RE', 'AX']) {
    assert.equal(ent(req('/', {land: l})).art, 'bleiben', l);
  }
  for (const l of ['US', 'GB', 'TH', 'CA', 'AU', 'AE', 'TR', 'RS', 'UA']) {
    assert.equal(ent(req('/', {land: l})).art, 'weiter', l);
  }
});

test('Land unbekannt: bleibt (fail-closed)', () => {
  for (const l of [null, '', 'XX', 'T1', 'usa']) {
    assert.equal(ent(req('/', {land: l})).art, 'bleiben', String(l));
  }
});

test('Gegenseiten: Produkt, bf-deals, Pre-Access, Startseite, Deals', () => {
  const z = (p) => ent(req(p)).ziel;
  assert.equal(z('/'), 'https://qi-blanco.com/');
  assert.equal(z('/products/qione-2-pro'), 'https://qi-blanco.com/products/qione');
  assert.equal(z('/products/qione-kette'), 'https://qi-blanco.com/products/necklace');
  assert.equal(z('/products/qihome-air'), 'https://qi-blanco.com/products/qihome');
  assert.equal(z('/products/qibracelet'), 'https://qi-blanco.com/products/qibracelet');
  assert.equal(z('/pages/bf-deals'), 'https://qi-blanco.com/pages/bf-deals');
  assert.equal(z('/pages/bf-deals-b'), 'https://qi-blanco.com/pages/bf-deals-b');
  assert.equal(z('/pages/pre-access'), 'https://qi-blanco.com/pages/pre-access');
  assert.equal(z('/pages/pre-access-b'), 'https://qi-blanco.com/pages/pre-access-b');
  assert.equal(z('/pages/Qi-Alpha'), 'https://qi-blanco.com/pages/Qi-Alpha');
  assert.equal(z('/products/8kendiw34hd'), 'https://qi-blanco.com/pages/rk3xmgho0m0');
  assert.equal(z('/products/pjdz538hgs0'), 'https://qi-blanco.com/pages/b9rkk99ssbm');
  assert.equal(z('/products/687ghgf4ed'), 'https://qi-blanco.com/pages/w3ickm27k2i');
  assert.equal(z('/products/56huz67dds'), 'https://qi-blanco.com/pages/c4173cw1v79');
  assert.equal(z('/products/j7hcyb802kn'), 'https://qi-blanco.com/pages/izw9jai5k5x');
  assert.equal(z('/pages/impressum'), 'https://qi-blanco.com/pages/imprint');
  // ohne eigenes Paar: nächstpassende Seite statt Startseite (Christian 24.11.2026)
  assert.equal(z('/blogs/journal/irgendwas'), 'https://qi-blanco.com/blogs/knowledge');
  assert.equal(z('/pages/gibt-es-nicht'), 'https://qi-blanco.com/');
  // nach Ende der BF-Codes fällt die Deal-Zuordnung weg, es bleibt die Produktübersicht
  assert.equal(usGegenseite('/products/8kendiw34hd', Date.parse('2026-12-05T00:00:00Z')), 'https://qi-blanco.com/collections/all');
});

test('Abfrage-Parameter reisen mit', () => {
  assert.equal(
    ent(req('/products/qione-2-pro?utm_source=meta&fbclid=abc')).ziel,
    'https://qi-blanco.com/products/qione?utm_source=meta&fbclid=abc',
  );
});

test('?markt=DE: keine Weiterleitung und Sitzung merken; jedes ?markt= ist Prüf-Ausnahme', () => {
  const e = ent(req('/?markt=DE'));
  assert.equal(e.art, 'bleiben');
  assert.equal(sitzungMerken(req('/?markt=de'), {jetzt: NACH}), true);
  assert.equal(sitzungMerken(req('/?markt=DE'), {jetzt: VOR}), true);
  assert.equal(ent(req('/?markt=US')).art, 'bleiben');
  assert.equal(sitzungMerken(req('/?markt=US'), {jetzt: NACH}), false);
  assert.equal(ent(req('/', {cookie: 'a=1; qb_markt=DE'})).art, 'bleiben');
  assert.equal(ent(req('/', {cookie: 'qb_markt=US'})).art, 'weiter');
});

test('laufender Warenkorb: keine Weiterleitung', () => {
  assert.equal(ent(req('/products/qione-2-pro', {cookie: 'cart=hWN1abc; _y=1'})).art, 'bleiben');
  assert.equal(ent(req('/products/qione-2-pro', {cookie: 'cart_currency=EUR'})).art, 'weiter');
});

test('Pfade außerhalb der Seiten bleiben', () => {
  for (const p of ['/cart', '/cart/123:1', '/checkout', '/account/login', '/api/2026-04/graphql.json',
    '/discount/BF26', '/sitemap.xml', '/robots.txt', '/products/qione-2-pro.data', '/__manifest',
    '/favicon.ico', '/collect']) {
    assert.equal(ent(req(p)).art, 'bleiben', p);
  }
  assert.equal(ent(req('/', {method: 'POST'})).art, 'bleiben');
  assert.equal(ent(req('/', {method: 'HEAD'})).art, 'weiter');
});

test('Roboter bleiben, normale Browser nicht', () => {
  for (const ua of [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0)',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'AdsBot-Google (+http://www.google.com/adsbot.html)',
    'Mozilla/5.0 (compatible; YandexBot/3.0)',
    'Twitterbot/1.0',
    'Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0)',
    'Storebot-Google/1.0',
    '',
  ]) {
    assert.equal(istRoboter(ua), true, ua);
    assert.equal(ent(req('/', {ua})).art, 'bleiben', ua);
  }
  for (const ua of [
    BROWSER,
    'Mozilla/5.0 (Linux; Android 10; CUBOT X30 Build/QP1A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    'curl/8.5.0',
  ]) {
    assert.equal(istRoboter(ua), false, ua);
  }
});

test('Klick vom US-Shop: bleibt und merkt sich die Sitzung', () => {
  const r = () => req('/products/qione-2-pro', {referer: 'https://qi-blanco.com/products/qione'});
  assert.equal(ent(r()).art, 'bleiben');
  assert.equal(sitzungMerken(r(), {jetzt: NACH}), true);
  assert.equal(ent(req('/', {referer: 'https://www.google.com/'})).art, 'weiter');
});

test('Antwort: 302, no-store, Location', () => {
  const a = laenderWeiche(req('/pages/pre-access'), {jetzt: NACH});
  assert.equal(a.status, 302);
  assert.equal(a.headers.get('location'), 'https://qi-blanco.com/pages/pre-access?qb_de=%2Fpages%2Fpre-access' /* Herkunft für den Hinweis „Zum deutschen Shop“ (EL-20261128-c295ce1d) */);
  assert.equal(a.headers.get('cache-control'), 'no-store');
  assert.equal(laenderWeiche(req('/pages/pre-access', {land: 'CH'}), {jetzt: NACH}), null);
});

test('TikTok-App-Seite und alle Rechtstexte /policies/* bleiben für jedes Land im DE-Shop (EL-20261121-0e107d81, GO EL-20261122-1e6241de)', () => {
  for (const p of ['/pages/app', '/pages/app/', '/pages/APP', '/policies/privacy-policy', '/policies/terms-of-service', '/policies/refund-policy', '/policies/shipping-policy', '/POLICIES/Privacy-Policy']) {
    for (const l of ['US', 'SG', 'GB', 'TH']) {
      const e = ent(req(p, {land: l}));
      assert.equal(e.art, 'bleiben', `${p} ${l}`);
      assert.equal(e.grund, 'pfad', `${p} ${l}`);
    }
  }
  // /pages/app nur als genauer Pfad, /policies nur mit Schrägstrich: Nachbarn mit
  // gleichem Anfang gehen weiter wie bisher.
  for (const p of ['/pages/apple-test', '/pages/app-x', '/policies-x', '/pages/policies', '/']) {
    assert.equal(ent(req(p, {land: 'US'})).art, 'weiter', p);
  }
});

// ?land=de (Elina EL-20261128-c295ce1d): Deutschsprachige im Ausland, Links aus DE-Mails.

test('?land=de: bleibt im DE-Shop und merkt sich das ein Jahr', () => {
  for (const w of ['de', 'DE', ' De ']) {
    const r = req('/pages/live?land=' + encodeURIComponent(w), {land: 'TH'});
    assert.equal(ent(r).art, 'bleiben', w);
    assert.equal(laenderWeiche(r, {jetzt: NACH}), null, w);
    assert.equal(merkZeile(r, {jetzt: NACH}), DAUER_COOKIE_ZEILE, w);
  }
  assert.match(DAUER_COOKIE_ZEILE, /^qb_markt=DE; Path=\/; Max-Age=31536000; Secure; SameSite=Lax$/);
  // mit weiteren Parametern (Mail-Link mit utm_*)
  assert.equal(ent(req('/pages/bf-deals?utm_source=klaviyo&land=de', {land: 'US'})).art, 'bleiben');
});

test('nach ?land=de: nächster Besuch ohne Parameter bleibt per Cookie im DE-Shop', () => {
  const r = req('/pages/live', {land: 'TH', cookie: 'qb_markt=DE'});
  assert.equal(ent(r).art, 'bleiben');
  assert.equal(merkZeile(r, {jetzt: NACH}), null);
});

test('ohne ?land=de und ohne Cookie: Weiche wie bisher', () => {
  assert.equal(ent(req('/pages/live', {land: 'TH'})).art, 'weiter');
  assert.equal(ent(req('/pages/live?land=xx', {land: 'TH'})).art, 'weiter');
  assert.equal(merkZeile(req('/pages/live', {land: 'TH'}), {jetzt: NACH}), null);
});

test('?markt=DE bleibt Sitzungs-Cookie, Klick vom US-Shop ebenso', () => {
  const zeile = merkZeile(req('/?markt=DE'), {jetzt: NACH});
  assert.ok(zeile && !/Max-Age/.test(zeile), zeile);
  const vonUs = merkZeile(req('/', {referer: 'https://qi-blanco.com/pages/why-qi-blanco'}), {jetzt: NACH});
  assert.ok(vonUs && !/Max-Age/.test(vonUs), vonUs);
});

test('?land=us löscht die Merkung und die Weiche greift wieder', () => {
  const r = req('/pages/live?land=us', {land: 'TH', cookie: 'qb_markt=DE'});
  assert.equal(ent(r).art, 'weiter');
  const a = laenderWeiche(r, {jetzt: NACH});
  assert.equal(a.status, 302);
  assert.equal(a.headers.get('set-cookie'), VERGESSEN_COOKIE_ZEILE);
  // im DACH-Raum: bleibt, Cookie wird trotzdem gelöscht
  const d = req('/pages/live?land=us', {land: 'DE', cookie: 'qb_markt=DE'});
  assert.equal(ent(d).art, 'bleiben');
  assert.equal(merkZeile(d, {jetzt: NACH}), VERGESSEN_COOKIE_ZEILE);
});

test('?land=de wirkt auch vor der Startzeit / bei Schalter aus ohne Fehler', () => {
  assert.equal(merkZeile(req('/?land=de'), {jetzt: VOR}), DAUER_COOKIE_ZEILE);
  assert.equal(ent(req('/?land=de'), VOR).art, 'bleiben');
});

test('302 nennt dem US-Shop die DE-Herkunftsseite (?qb_de=, Hinweis „Zum deutschen Shop“)', () => {
  const a = laenderWeiche(req('/pages/live', {land: 'TH'}), {jetzt: NACH});
  assert.equal(a.headers.get('location'), 'https://qi-blanco.com/pages/why-qi-blanco?qb_de=%2Fpages%2Flive');
  const b = laenderWeiche(req('/pages/live?utm_source=meta&fbclid=abc', {land: 'US'}), {jetzt: NACH});
  assert.equal(
    b.headers.get('location'),
    'https://qi-blanco.com/pages/why-qi-blanco?utm_source=meta&fbclid=abc&qb_de=%2Fpages%2Flive',
  );
  assert.equal(mitHerkunft('kaputt', '/x'), 'kaputt');
  assert.equal(mitHerkunft('https://qi-blanco.com/', 'ohne-schraegstrich'), 'https://qi-blanco.com/');
});
