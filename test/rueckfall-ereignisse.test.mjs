// Regressionstest zu app/lib/rueckfall-ereignisse.server.js (Job
// 20261205-kassen-rueckfall-korb-ereignisse-serverseitig-v2): im Kassen-
// Rückfall meldet der Server add_to_cart und initiate_checkout selbst, nur mit
// Einwilligung, im Format von qpx.js, und hält den Kunden nie auf.
// Ausfuehren: node --test test/rueckfall-ereignisse.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

// '~/x' -> app/x(.js|.jsx), wie Vite es auflöst; .jsx ohne JSX als ESM laden.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const APP = new URL('../app/', ${JSON.stringify(import.meta.url)});
export async function resolve(spec, ctx, next) {
  if (spec.startsWith('~/')) {
    for (const end of ['', '.js', '.jsx', '/index.js']) {
      const u = new URL(spec.slice(2) + end, APP);
      if (end !== '' || /\\.[cm]?jsx?$/.test(spec)) {
        if (existsSync(fileURLToPath(u))) return next(u.href, ctx);
      }
    }
  }
  return next(spec, ctx);
}
export async function load(url, ctx, next) {
  if (url.startsWith('file:') && url.endsWith('.jsx')) {
    return {format: 'module', source: readFileSync(fileURLToPath(url), 'utf8'), shortCircuit: true};
  }
  return next(url, ctx);
}`),
);

const m = await import('../app/lib/rueckfall-ereignisse.server.js');
const kr = await import('../app/lib/kassen-rueckfall.server.js');

const UPSTREAM = 'https://qpx.example.invalid/collect';
const ANON = '0b8f6c2e-1d4a-4c7e-9a51-3f2e8d7c6b5a';
const SES = '5e1c9a7b-2f3d-4e8a-b6c1-7d9e0f1a2b3c';
const {EINWILLIGUNG_FASSUNG} = await import('../app/lib/einwilligung-texte.js');
const wahl = (marketing) =>
  encodeURIComponent(
    `{stamp:'x',necessary:true,preferences:${marketing},statistics:${marketing},marketing:${marketing},` +
      `method:'explicit',ver:1,utc:${Date.now() - 1000},region:'de',qbv:'${EINWILLIGUNG_FASSUNG}'}`,
  );
const ZUSTIMMUNG = wahl(true);
const ABLEHNUNG = wahl(false);
const ENV = {QPX_PROXY_UPSTREAM: UPSTREAM};

function anfrage({keks = '', referer = 'https://qiblanco.com/products/qione-2-pro?utm_source=x', url = 'https://qiblanco.com/cart'} = {}) {
  return new Request(url, {
    method: 'POST',
    headers: {
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      'oxygen-buyer-ip': '2003:d9::5',
      'oxygen-buyer-country': 'DE',
      ...(referer ? {Referer: referer} : {}),
      ...(keks ? {Cookie: keks} : {}),
    },
  });
}

const MIT = `_qpx_anon=${ANON}; _fbp=fb.1.1764900000000.123456789; CookieConsent=${ZUSTIMMUNG}`;
const ZEILEN = [{merchandiseId: 'gid://shopify/ProductVariant/44659840188684', quantity: 2}];
const KORB = {
  id: 'gid://shopify/Cart/1',
  checkoutUrl: 'https://checkout.qiblanco.com/cart/c/abc?key=1',
  totalQuantity: 2,
  cost: {subtotalAmount: {amount: '998.0', currencyCode: 'EUR'}},
  lines: {nodes: [{quantity: 2, merchandise: {product: {id: 'gid://shopify/Product/8123456789', title: 'QiOne 2 Pro'}}}]},
};

function senden(req, extra = {}) {
  const calls = [];
  const warte = [];
  const fetchImpl = async (url, init) => {
    calls.push({url, init});
    return new Response(null, {status: 204});
  };
  const r = m.sendeRueckfallEreignisse({
    request: req,
    context: {env: ENV, waitUntil: (p) => warte.push(p), ...(extra.context || {})},
    weg: 'korb-kaufknopf',
    zeilen: ZEILEN,
    korb: KORB,
    sitzung: SES,
    fetchImpl,
    ...extra,
  });
  return {r, calls, warte};
}

test('mit Einwilligung: zwei Ereignisse im qpx-Format, gekennzeichnet, über waitUntil an den Empfänger', async () => {
  const {r, calls, warte} = senden(anfrage({keks: MIT}));
  assert.equal(r.anzahl, 2);
  assert.equal(warte.length, 1, 'Versand muss an waitUntil hängen');
  assert.equal(await warte[0], true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, UPSTREAM);
  const kopf = new Headers(calls[0].init.headers);
  assert.match(kopf.get('User-Agent'), /iPhone/);
  assert.equal(kopf.get('X-QPX-Client-IP'), '2003:d9::5');
  const {events} = JSON.parse(calls[0].init.body);
  assert.deepEqual(events.map((e) => e.event_name), ['add_to_cart', 'initiate_checkout']);
  for (const e of events) {
    assert.match(e.event_id, /^qbm-kr-[0-9a-f-]{36}$/);
    assert.match(e.event_id, /^qbm-[A-Za-z0-9-]{16,64}$/, 'CAPI _QBM_RE muss passen');
    assert.equal(e.anon_id, ANON);
    assert.equal(e.session_id, SES);
    assert.equal(e.sitzung_quelle, 'browser');
    assert.equal(e.url, 'https://qiblanco.com/products/qione-2-pro?utm_source=x');
    assert.equal(e.kassen_rueckfall, 'korb-kaufknopf');
    assert.deepEqual(e.consent, {ad_storage: 'granted', ad_user_data: 'granted'});
    assert.equal(e.region, 'DE');
    assert.equal(e.fbp, 'fb.1.1764900000000.123456789');
    assert.deepEqual(e.content_ids, ['8123456789']);
    assert.equal(e.value, 998);
    assert.equal(e.currency, 'EUR');
    assert.equal(e.num_items, 2);
    assert.ok(Number.isInteger(e.event_time));
  }
  assert.notEqual(events[0].event_id, events[1].event_id);
  assert.equal(events[0].content_name, 'QiOne 2 Pro');
  assert.equal(events[1].content_name, undefined);
});

test('ohne Einwilligung (kein Cookie / Ablehnung): nichts geht raus', () => {
  for (const keks of [`_qpx_anon=${ANON}`, `_qpx_anon=${ANON}; CookieConsent=${ABLEHNUNG}`]) {
    const {r, calls, warte} = senden(anfrage({keks}));
    assert.equal(r.anzahl, 0);
    assert.equal(calls.length, 0);
    assert.equal(warte.length, 0);
  }
});

test('Schalter KASSEN_RUECKFALL_EREIGNISSE=off und fehlender Upstream: aus', () => {
  const req = anfrage({keks: MIT});
  assert.equal(m.baueRueckfallEreignisse({request: req, env: {...ENV, KASSEN_RUECKFALL_EREIGNISSE: 'off'}, weg: 'x'}).length, 0);
  assert.equal(m.baueRueckfallEreignisse({request: req, env: {}, weg: 'x'}).length, 0);
  assert.equal(m.baueRueckfallEreignisse({request: req, env: ENV, weg: 'x'}).length, 2);
});

test('ohne Browser-Sitzung (Kassen-Link) eigene Sitzung, beide Ereignisse in derselben', () => {
  const ev = m.baueRueckfallEreignisse({
    request: anfrage({keks: MIT, referer: '', url: 'https://qiblanco.com/cart/44659840188684:1?utm_source=mail'}),
    env: ENV,
    weg: 'permalink',
    zeilen: [{merchandiseId: 'gid://shopify/ProductVariant/44659840188684', quantity: 1}],
  });
  assert.equal(ev.length, 2);
  assert.equal(ev[0].sitzung_quelle, 'server');
  assert.match(ev[0].session_id, /^[0-9a-f-]{36}$/);
  assert.equal(ev[0].session_id, ev[1].session_id);
  assert.equal(ev[0].url, 'https://qiblanco.com/cart/44659840188684:1?utm_source=mail');
  assert.equal(ev[0].num_items, 1);
  assert.equal(ev[0].value, undefined, 'ohne Korb kein erfundener Wert');
});

test('fremder Referer zählt nicht als Seite; kaputte Kennungen werden nie übernommen', () => {
  const ev = m.baueRueckfallEreignisse({
    request: anfrage({keks: `_qpx_anon=${ANON}; _fbp=kaputt; CookieConsent=${ZUSTIMMUNG}`, referer: 'https://l.instagram.com/x'}),
    env: ENV,
    weg: 'kaufknopf',
    sitzung: 'kaputt',
  });
  assert.equal(ev.length, 2);
  assert.equal(ev[0].url, 'https://qiblanco.com/cart');
  assert.equal(ev[0].anon_id, ANON);
  assert.equal(ev[0].fbp, undefined);
  assert.equal(ev[0].sitzung_quelle, 'server');
});

test('Einwilligung ohne gültiges _qpx_anon (Browser trackt nicht): nichts geht raus', () => {
  for (const keks of [
    `CookieConsent=${ZUSTIMMUNG}`,
    `_fbp=fb.1.1764900000000.123456789; CookieConsent=${ZUSTIMMUNG}`,
    `_qpx_anon=<script>; CookieConsent=${ZUSTIMMUNG}`,
    `_qpx_anon=; CookieConsent=${ZUSTIMMUNG}`,
  ]) {
    const {r, calls, warte} = senden(anfrage({keks}));
    assert.equal(r.anzahl, 0, keks);
    assert.equal(calls.length, 0);
    assert.equal(warte.length, 0);
    assert.equal(m.baueRueckfallEreignisse({request: anfrage({keks}), env: ENV, weg: 'kaufknopf'}).length, 0);
  }
  // Gegenprobe: dieselbe Anfrage mit _qpx_anon sendet beide Ereignisse.
  const {r} = senden(anfrage({keks: `_qpx_anon=${ANON}; CookieConsent=${ZUSTIMMUNG}`}));
  assert.equal(r.anzahl, 2);
});

test('der Kunde wartet nie: Empfänger hängt oder wirft, sendeRueckfallEreignisse kehrt sofort zurück', async () => {
  const warte = [];
  const t0 = Date.now();
  const r = m.sendeRueckfallEreignisse({
    request: anfrage({keks: MIT}),
    context: {env: ENV, waitUntil: (p) => warte.push(p)},
    weg: 'kaufknopf',
    zeilen: ZEILEN,
    fetchImpl: (url, init) =>
      new Promise((_, nein) => init.signal.addEventListener('abort', () => nein(new Error('abgebrochen')))),
    fristMs: 50,
  });
  assert.ok(Date.now() - t0 < 30, 'Rückkehr muss synchron sein');
  assert.equal(r.anzahl, 2);
  assert.equal(await warte[0], false, 'Frist greift, Fehler wird geschluckt');
  const r2 = m.sendeRueckfallEreignisse({
    request: anfrage({keks: MIT}),
    context: {env: ENV},
    weg: 'kaufknopf',
    fetchImpl: () => {
      throw new Error('kaputt');
    },
  });
  assert.equal(await r2.versand, false);
});

test('sitzungAusFormular: nur uuid-förmige Werte', () => {
  const fd = new FormData();
  fd.set('qpx_ses', SES);
  assert.equal(m.sitzungAusFormular(fd), SES);
  fd.set('qpx_ses', "x' OR 1=1");
  assert.equal(m.sitzungAusFormular(fd), '');
  assert.equal(m.sitzungAusFormular(null), '');
});

test('NAHT Korb-Anlage -> Ereignis: rueckfallKorbUrl reicht den Korb an beiKorb, sein Inhalt landet im Ereignis', async () => {
  let korb = null;
  let anfrageText = '';
  const ziel = await kr.rueckfallKorbUrl({
    zeilen: ZEILEN,
    request: anfrage({keks: MIT}),
    env: {PUBLIC_STORE_DOMAIN: 'qiblanco.myshopify.com', PUBLIC_STOREFRONT_API_TOKEN: 't'},
    fetchImpl: async (url, init) => {
      anfrageText = init.body;
      return new Response(JSON.stringify({data: {cartCreate: {cart: KORB, userErrors: []}}}), {status: 200});
    },
    beiKorb: (k) => {
      korb = k;
    },
  });
  assert.ok(ziel && ziel.startsWith('https://checkout.qiblanco.com/'));
  assert.match(anfrageText, /subtotalAmount/);
  assert.match(anfrageText, /product \{ id title \}/);
  const ev = m.baueRueckfallEreignisse({request: anfrage({keks: MIT}), env: ENV, weg: 'korb', zeilen: ZEILEN, korb});
  assert.deepEqual(ev[0].content_ids, ['8123456789']);
  assert.equal(ev[0].value, 998);
});

test('beiKorb wirft: die Kasse geht trotzdem raus', async () => {
  const ziel = await kr.rueckfallKorbUrl({
    zeilen: ZEILEN,
    request: anfrage(),
    env: {PUBLIC_STORE_DOMAIN: 'qiblanco.myshopify.com', PUBLIC_STOREFRONT_API_TOKEN: 't'},
    fetchImpl: async () => new Response(JSON.stringify({data: {cartCreate: {cart: KORB, userErrors: []}}}), {status: 200}),
    beiKorb: () => {
      throw new Error('x');
    },
  });
  assert.ok(ziel && ziel.startsWith('https://checkout.qiblanco.com/'));
});
