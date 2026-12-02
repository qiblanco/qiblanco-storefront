// Regressionstest zu app/lib/kassen-rueckfall.server.js (Notfall 27.11.2026,
// Vorgang EL-20261127-8fe7809a): scheitert die Warenkorb-Neuanlage über Oxygen,
// geht der Kunde über den nativen Kassenweg weiter; im gesunden Zustand nie.
// Ausfuehren: node --test test/kassen-rueckfall.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

// '~/x' -> app/x(.js), wie Vite es auflöst.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
import {existsSync} from 'node:fs';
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
}`),
);

const m = await import('../app/lib/kassen-rueckfall.server.js');

function anfrage(url = 'https://qiblanco.com/cart?markt=DE', kopf = {}) {
  return new Request(url, {headers: {'User-Agent': 'Mozilla/5.0 (iPhone)', ...kopf}});
}

test('neuanlageGescheitert: nur ohne Korb UND mit API-Fehler', () => {
  assert.equal(m.neuanlageGescheitert({cart: null, errors: [new Error('x')]}), true);
  assert.equal(m.neuanlageGescheitert({errors: [{message: 'x'}]}), true);
  assert.equal(m.neuanlageGescheitert({cart: {id: 'gid://shopify/Cart/1'}, errors: []}), false);
  assert.equal(m.neuanlageGescheitert({cart: {id: 'gid://shopify/Cart/1'}, errors: [{}]}), false);
  assert.equal(m.neuanlageGescheitert({cart: null, errors: [], userErrors: [{message: 'ausverkauft'}]}), false);
  assert.equal(m.neuanlageGescheitert(undefined), false);
});

test('permalinkTeil: Zeilen als Nummer:Menge, Ratenanteil nie', () => {
  assert.equal(
    m.permalinkTeil([
      {merchandiseId: 'gid://shopify/ProductVariant/44685294567692', quantity: 2},
      {merchandiseId: 'gid://shopify/ProductVariant/39680087326790', quantity: 1},
    ]),
    '44685294567692:2,39680087326790:1',
  );
  assert.equal(m.permalinkTeil([]), null);
  assert.equal(m.permalinkTeil([{merchandiseId: 'kaputt', quantity: 1}]), null);
  assert.equal(m.permalinkTeil([{merchandiseId: 'gid://shopify/ProductVariant/1', quantity: 0}]), null);
});

test('permalinkTeil: Qi-Alpha-Ratenanteil bekommt keinen Rückfall', async () => {
  const {TEILZAHLUNG} = await import('../app/lib/qi-alpha-teilzahlung.js').catch(() => ({}));
  if (!TEILZAHLUNG) return;
  assert.equal(
    m.permalinkTeil([{merchandiseId: `gid://shopify/ProductVariant/${TEILZAHLUNG.variante}`, quantity: 1}]),
    null,
  );
});

test('rueckfallUrl: nativer Kassenweg mit Code und Herkunfts-Merkmal', () => {
  const u = new URL(
    m.rueckfallUrl({
      zeilen: '44685294567692:1',
      codes: ['BF26-PRO-13GLX', 'bf26-pro-13glx'],
      request: anfrage(),
      env: {},
    }),
  );
  assert.equal(u.origin, 'https://checkout.qiblanco.com');
  assert.equal(u.pathname, '/cart/44685294567692:1');
  assert.equal(u.searchParams.get('discount'), 'BF26-PRO-13GLX');
  assert.equal(u.searchParams.get('attributes[kassen_rueckfall]'), 'oxygen-neuanlage');
  assert.ok(u.searchParams.get('attributes[attribution_source]'), 'Herkunft fehlt');
});

test('Rabatt-Cookie: hin und zurück, fremde Zeichen nie', () => {
  const keks = m.rabattCookie('BFHome400');
  assert.match(keks, /^qb_rabatt_offen=BFHome400; Path=\/; Max-Age=86400/);
  assert.equal(m.offenerRabatt(anfrage(undefined, {Cookie: 'a=1; qb_rabatt_offen=BFHome400'})), 'BFHome400');
  assert.equal(m.rabattCookie('x;y=1'), null);
  assert.equal(m.offenerRabatt(anfrage(undefined, {Cookie: 'qb_rabatt_offen=%3Cscript%3E'})), '');
});

test('Schalter KASSEN_RUECKFALL=off', () => {
  assert.equal(m.rueckfallAn({}), true);
  assert.equal(m.rueckfallAn({KASSEN_RUECKFALL: 'off'}), false);
  assert.equal(m.rueckfallAn({KASSEN_RUECKFALL: 'OFF'}), false);
});

// KORB STATT PERMALINK (Challenger chm-20261127-6bc4970e, 02.12.2026): der
// Permalink kennt nur Online-Store-Varianten (410); der Rückfall legt zuerst
// selbst einen Korb über die Storefront API an.
const ENV_KORB = {PUBLIC_STORE_DOMAIN: 'qiblanco.myshopify.com', PUBLIC_STOREFRONT_API_TOKEN: 'oeffentlich'};
const KASSE_C = 'https://checkout.qiblanco.com/cart/c/hWNJtest?key=abc';
function stubFetch(antwort, mit = {}) {
  const f = async (url, init) => {
    f.aufrufe.push({url, init, body: JSON.parse(init.body)});
    if (antwort instanceof Error) throw antwort;
    return {ok: mit.ok ?? true, json: async () => antwort};
  };
  f.aufrufe = [];
  return f;
}
const KORB_OK = {data: {cartCreate: {cart: {id: 'gid://shopify/Cart/hWNJtest', checkoutUrl: KASSE_C, totalQuantity: 1}, userErrors: []}}};
const HEAL = [
  {merchandiseId: 'gid://shopify/ProductVariant/39680087326790', quantity: 1},
  {merchandiseId: 'gid://shopify/ProductVariant/54611441025292', quantity: 2},
];

test('rueckfallKorbUrl: legt Korb mit Zeilen, Codes, Merkmal und Land an und leitet auf dessen Kasse', async () => {
  const f = stubFetch(KORB_OK);
  const ziel = await m.rueckfallKorbUrl({zeilen: HEAL, codes: ['HEALWORLD5', 'healworld5', ''], request: anfrage(), env: ENV_KORB, land: 'DE', fetchImpl: f});
  assert.equal(f.aufrufe.length, 1);
  assert.equal(f.aufrufe[0].url, 'https://qiblanco.myshopify.com/api/2026-04/graphql.json');
  assert.equal(f.aufrufe[0].init.headers['X-Shopify-Storefront-Access-Token'], 'oeffentlich');
  const input = f.aufrufe[0].body.variables.input;
  assert.deepEqual(input.lines.map((z) => [z.merchandiseId, z.quantity]), [
    ['gid://shopify/ProductVariant/39680087326790', 1],
    ['gid://shopify/ProductVariant/54611441025292', 2],
  ]);
  assert.deepEqual(input.discountCodes, ['HEALWORLD5']);
  assert.equal(input.buyerIdentity.countryCode, 'DE');
  assert.equal(f.aufrufe[0].body.variables.country, 'DE');
  assert.ok(input.attributes.some((a) => a.key === 'kassen_rueckfall' && a.value === 'sfapi-neuanlage'));
  assert.equal(input.attributes.filter((a) => a.key === 'kassen_rueckfall').length, 1);
  const u = new URL(ziel);
  assert.equal(u.origin + u.pathname, 'https://checkout.qiblanco.com/cart/c/hWNJtest');
  assert.equal(u.searchParams.get('key'), 'abc');
  assert.equal(u.searchParams.get('kassen_rueckfall'), 'sfapi-neuanlage');
});

test('rueckfallKorbUrl: null (Permalink-Reserve), wenn die Anlage nicht traegt', async () => {
  const leer = {data: {cartCreate: {cart: {id: 'gid://shopify/Cart/x', checkoutUrl: KASSE_C, totalQuantity: 0}, userErrors: []}}};
  const fremd = {data: {cartCreate: {cart: {id: 'gid://shopify/Cart/x', checkoutUrl: 'https://boese.example/cart/c/x', totalQuantity: 1}}}};
  const fehler = {errors: [{message: 'Unexpected Server Error'}]};
  for (const [name, f] of [
    ['Netzfehler', stubFetch(new Error('netz'))],
    ['HTTP 500', stubFetch(KORB_OK, {ok: false})],
    ['GraphQL-Fehler', stubFetch(fehler)],
    ['alle Zeilen verworfen', stubFetch(leer)],
    ['fremder Host', stubFetch(fremd)],
  ]) {
    assert.equal(await m.rueckfallKorbUrl({zeilen: HEAL, request: anfrage(), env: ENV_KORB, fetchImpl: f}), null, name);
  }
  const f = stubFetch(KORB_OK);
  assert.equal(await m.rueckfallKorbUrl({zeilen: HEAL, request: anfrage(), env: {...ENV_KORB, KASSEN_RUECKFALL_KORB: 'off'}, fetchImpl: f}), null, 'Schalter off');
  assert.equal(await m.rueckfallKorbUrl({zeilen: HEAL, request: anfrage(), env: {...ENV_KORB, KASSEN_RUECKFALL: 'off'}, fetchImpl: f}), null, 'Rueckfall off');
  assert.equal(await m.rueckfallKorbUrl({zeilen: HEAL, request: anfrage(), env: {PUBLIC_STORE_DOMAIN: 'x'}, fetchImpl: f}), null, 'ohne Token');
  assert.equal(await m.rueckfallKorbUrl({zeilen: [], request: anfrage(), env: ENV_KORB, fetchImpl: f}), null, 'ohne Zeilen');
  assert.equal(f.aufrufe.length, 0, 'kein Aufruf ohne Voraussetzung');
});
