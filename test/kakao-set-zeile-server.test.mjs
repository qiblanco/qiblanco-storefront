// Hermetischer Test des Set-Schritts am Warenkorb (app/lib/kakao-set-zeile.server.js).
// Kein Netz. Ausführen: node --test test/kakao-set-zeile-server.test.mjs
//
// Gegenstand: Großjob vom 13.10.2026 „Warenkorb hängt", Segment s02. Christian:
// „die seite crystal cacao hängt voll im warenkorb … dauerhaft abstellen". Hinter
// jeder Kundenaktion standen bis zu zwei Shopify-Mutationen und vier Abfragen.
// Neu: Zeilen aus der Mutationsantwort, alle Varianten in einer Abfrage, und beim
// Festbetrag-Anker das Set direkt in einer Mutation. Die Preisregel bleibt.
//
// Jeder Ablauf läuft zweimal gegen denselben Fake-Shop:
//   KLASSISCH wie qiblanco.com (kein Vorladen, kein `direkt`, Mutationsantwort
//   ohne Zeilen) und NEU wie der Kakao-Laden (Vorladen, `direkt`,
//   kakaoStepperDirekt, Antwort mit Zeilen). Geprüft wird: derselbe Warenkorb am
//   Ende (Zeilen, Beträge), und wie viele Rundreisen es brauchte.
//
// Rot-vor-Grün: KAKAO_SERVER_MODUL=<alte Datei> node --test … lädt statt der
// Datei im Baum eine andere Fassung. Gegen die Fassung vor s02 müssen die Arme
// „NEU" rot sein; die Arme „KLASSISCH" pinnen den bisherigen Ablauf und bleiben
// grün (qiblanco.com fragt unverändert).
//
// Der Fake bildet nach, worauf es ankommt (gemessen 13./14.10. an der
// Storefront-API, DE/CH/US/AT): die Automatik zählt die Einzelpackungen beider
// Sorten zusammen und trägt ab 4 Packungen 30 %; Sets tragen keine Automatik,
// dort greift der Partnercode; ab 4 Packungen kosten die Sets in DE/AT, CH und
// US die Festbeträge; ein Sprung aufs Set an Ort behält die Zeilen-id; eine
// Mutation mit einem Fehler ändert nichts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';

const APP = new URL('../app/', import.meta.url).href;
registerHooks({
  resolve(spez, kontext, nächster) {
    if (spez.startsWith('~/')) {
      const pfad = APP + spez.slice(2);
      return nächster(/\.(js|jsx|mjs)$/.test(pfad) ? pfad : pfad + '.js', kontext);
    }
    // Eine Fassung außerhalb des Baums (Rot-Arm) findet node_modules von hier.
    if (spez === '@shopify/hydrogen') {
      return nächster(spez, {...kontext, parentURL: import.meta.url});
    }
    return nächster(spez, kontext);
  },
});

const MODUL = process.env.KAKAO_SERVER_MODUL
  ? pathToFileURL(process.env.KAKAO_SERVER_MODUL).href
  : new URL('../app/lib/kakao-set-zeile.server.js', import.meta.url).href;
const server = await import(MODUL);
const {legeKakaoSetZeile, kakaoPackungenEingabe} = server;
const {
  KAKAO_EINZEL,
  KAKAO_FESTBETRAG_CENT,
  KAKAO_SETS,
  KAKAO_ZEILEN,
  kakaoFestbetragGetroffen,
  kakaoPreisschutz,
  kakaoSollZeilen,
} = await import('../app/lib/kakao-set-zeile.js');
const {setzePreismodus} = await import('../app/lib/preismodus.js');

const A = KAKAO_EINZEL.awake;
const C = KAKAO_EINZEL.create;
const FREMD = 'crystal-cacao-angebot';
const ANDERES = 'qibracelet-gold';
const WAEHRUNG = {DE: 'EUR', AT: 'EUR', CH: 'CHF', US: 'USD', SE: 'SEK'};
const EINZEL_CENT = {
  DE: {awake: 7600, create: 7600},
  AT: {awake: 7600, create: 7600},
  CH: {awake: 7800, create: 7700},
  US: {awake: 9900, create: 9900},
  SE: {awake: 83300, create: 83300},
};
const CODE = 'PARTNER10';
// Einzelweg-Code: 36 € je Einzelpackung, auf Sets greift er nicht (ROBINKAKAO live).
const EW = 'ROBINKAKAO';
const EW_ABZUG_CENT = 3600;

const vid = (handle) => `gid://shopify/ProductVariant/${handle}`;

// Automatik "Mengenrabatt" über die Einzelpackungen beider Sorten zusammen.
function satz(n) {
  if (n >= 3) return 0.3;
  return n === 2 ? 0.1 : 0;
}

// Preis je Einheit im Markt. Ab 4 Packungen die Festbeträge (DE und AT
// dieselben Euro, aber nur DE hat die Tabelle), 2 bis 3 Packungen: DE/AT
// centgleich zur Automatik, CH Create-Sets 1 Franken teurer, US Sorten-Sets
// 10 Dollar billiger und gemischte 20 (also unter dem Sorten-Set).
function preisCent(handle, land) {
  const je = KAKAO_ZEILEN[handle];
  if (!je) return handle === FREMD ? 5000 : 3000;
  const e = EINZEL_CENT[land];
  const n = je.awake + je.create;
  if (n === 1) return je.awake ? e.awake : e.create;
  if (n >= 4) {
    if (land === 'CH') return KAKAO_FESTBETRAG_CENT.CH.CHF[`${je.awake}+${je.create}`];
    if (land === 'US') return KAKAO_FESTBETRAG_CENT.US.USD[n];
    if (land === 'SE' && n === 7) return 407400; // 1+6, umgerechnet, live gelesen
    if (land === 'SE' && n === 4) return 243800; // live gelesen 30.12.2026
    return KAKAO_FESTBETRAG_CENT.DE.EUR[n];
  }
  // Create-Sets in Euro wie live gelesen (28.12.2026).
  if (!je.awake && e.awake === 7600) return n === 2 ? 12200 : 15900;
  const einzelweg = Math.round((je.awake * e.awake + je.create * e.create) * (1 - satz(n)));
  if (land === 'CH' && je.awake === 0) return einzelweg + 100;
  if (land === 'US') return einzelweg - (je.awake && je.create ? 2000 : 1000);
  return einzelweg;
}

const traegtAutomatik = (handle) =>
  handle === FREMD || handle === A || handle === C;

/**
 * Fake von Storefront-API und Hydrogen-Cart-Handler.
 * mitZeilen: die Mutationsantwort trägt die Zeilen (Fragment des Kakao-Ladens).
 */
function fakeShop({land = 'DE', mitZeilen = false, stoerung = {}} = {}) {
  const log = [];
  const codeSatz = stoerung.codeSatz || 0.1;
  // codeWare {handle: Satz}: der Code gilt nur auf dieser Ware, nicht auf Kakao.
  const codeAuf = (handle) =>
    stoerung.codeWare ? stoerung.codeWare[handle] || 0 : KAKAO_ZEILEN[handle] ? codeSatz : 0;
  let korb = null;
  let n = 0;
  const nichtVerfuegbar = new Set(stoerung.nichtVerfuegbar || []);
  const storefront = {
    i18n: {country: land, language: 'DE'},
    CacheShort: () => ({mode: 'short'}),
    CacheNone: () => ({mode: 'none'}),
    async query(q, opt = {}) {
      if (q.includes('KakaoSetVarianten(')) {
        log.push('Q:varianten');
        if (stoerung.variantenWirft) throw new Error('Netz weg');
        const daten = {};
        for (const m of q.matchAll(/k(\d+): product\(handle: "([^"]+)"\)/g)) {
          daten[`k${m[1]}`] = produkt(m[2]);
        }
        return daten;
      }
      if (q.includes('KakaoSetVariante(')) {
        log.push('Q:variante');
        return {product: produkt(opt.variables.handle)};
      }
      if (q.includes('KakaoSetZeilen(')) {
        log.push('Q:zeilen');
        if (stoerung.zeilenWirftAb && nur(log, 'Q:zeilen').length >= stoerung.zeilenWirftAb) {
          throw new Error('Netz weg');
        }
        if (stoerung.zeilenWirftBei === nur(log, 'Q:zeilen').length) throw new Error('Netz weg');
        // Genau eine Abfrage fällt aus, und zwar die nach dem Anlegen einer Zeile.
        if (stoerung.leseNachAdd && log.at(-2) === 'M:add') {
          stoerung.leseNachAdd = false;
          throw new Error('Netz weg');
        }
        if (!korb) return {cart: null};
        const summe = zeilenKosten().reduce((x, z) => x + z.total, 0);
        const cost = {totalAmount: {amount: (summe / 100).toFixed(2)}};
        return {cart: {cost, discountCodes: codes(), lines: {nodes: knoten()}}};
      }
      throw new Error(`unbekannte Abfrage ${q.slice(0, 60)}`);
    },
  };
  function produkt(handle) {
    if (stoerung.fehlt === handle) return null;
    const ctx = storefront.i18n.country;
    return {
      selectedOrFirstAvailableVariant: {
        id: vid(handle),
        availableForSale: !nichtVerfuegbar.has(handle),
        price: {amount: (preisCent(handle, ctx) / 100).toFixed(2), currencyCode: WAEHRUNG[ctx]},
      },
    };
  }
  const istEw = (c) => c.trim().toUpperCase() === EW;
  const istEinzel = (handle) => handle === A || handle === C;
  // Wie der Warenkorb seine Codes meldet: auch ein nicht geltender bleibt liegen.
  function codes() {
    return (korb.codes || []).map((code) => {
      if (istEw(code)) {
        return {
          code,
          applicable: !stoerung.codeTot && korb.zeilen.some((z) => istEinzel(z.handle)),
        };
      }
      const bekannt = code.toUpperCase() === CODE;
      return {code, applicable: bekannt && korb.zeilen.some((z) => codeAuf(z.handle))};
    });
  }
  function zeilenKosten() {
    if (codes().some((c) => istEw(c.code) && c.applicable)) {
      return korb.zeilen.map((z) => {
        const brutto = preisCent(z.handle, korb.land) * z.quantity;
        const ew = istEinzel(z.handle) ? EW_ABZUG_CENT * z.quantity : 0;
        return {z, brutto, auto: 0, code: 0, ew, total: brutto - ew};
      });
    }
    // Aktion auf Awake (Weihnachtsspecial): Shopify nimmt EINE Automatik für den
    // Korb, die mit dem größeren Nachlass (gemessen 22.12.2026: 2 Awake +
    // 1 Create = 154 €, also Create ohne Mengenrabatt).
    const summe = (f) => korb.zeilen.reduce((s, z) => s + f(z), 0);
    const roh = (z) => preisCent(z.handle, korb.land) * z.quantity;
    const abAktion = (z) => (stoerung.aktionCent && z.handle === A ? stoerung.aktionCent * z.quantity : 0);
    const einzelMenge = summe((z) => (traegtAutomatik(z.handle) ? z.quantity : 0));
    if (summe(abAktion) > summe((z) => (traegtAutomatik(z.handle) ? Math.round(roh(z) * satz(einzelMenge)) : 0))) {
      // Code und Automatik nie zusammen, die größere Ersparnis für den ganzen
      // Warenkorb gilt (gemessen 28.12.2026: 2+2 geteilt mit 30 % = 191,80 €).
      const abCode = (z) => (korb.code ? Math.round(roh(z) * codeAuf(z.handle)) : 0);
      const codeGilt = summe(abCode) > summe(abAktion);
      return korb.zeilen.map((z) => {
        const auto = codeGilt ? 0 : abAktion(z);
        const code = codeGilt ? abCode(z) : 0;
        return {z, brutto: roh(z), auto, code, total: roh(z) - auto - code};
      });
    }
    const einzelN = korb.zeilen
      .filter((z) => traegtAutomatik(z.handle))
      .reduce((s, z) => s + z.quantity, 0);
    return korb.zeilen.map((z) => {
      const brutto = preisCent(z.handle, korb.land) * z.quantity;
      const auto = traegtAutomatik(z.handle) ? Math.round(brutto * satz(einzelN)) : 0;
      const code = korb.code && !auto ? Math.round(brutto * codeAuf(z.handle)) : 0;
      return {z, brutto, auto, code, total: brutto - auto - code};
    });
  }
  function knoten() {
    return zeilenKosten().map(({z, auto, code, ew = 0, total}) => ({
      id: z.id,
      quantity: z.quantity,
      merchandise: {id: vid(z.handle), product: {handle: z.handle}},
      cost: {totalAmount: {amount: (total / 100).toFixed(2), currencyCode: WAEHRUNG[korb.land]}},
      discountAllocations: [
        ...(auto ? [{discountedAmount: {amount: (auto / 100).toFixed(2)}}] : []),
        ...(code ? [{discountedAmount: {amount: (code / 100).toFixed(2)}, code: CODE}] : []),
        ...(ew ? [{discountedAmount: {amount: (ew / 100).toFixed(2)}, code: EW}] : []),
      ],
    }));
  }
  function antwort(fehler) {
    if (!korb) return {cart: null, userErrors: fehler ? [fehler] : [], warnings: []};
    const cart = {
      id: korb.id,
      totalQuantity: korb.zeilen.reduce((s, z) => s + z.quantity, 0),
      checkoutUrl: 'https://kasse.example/k',
    };
    if (mitZeilen) {
      cart.lines = {nodes: knoten()};
      if (!stoerung.antwortOhneCodes) {
        cart.discountCodes = stoerung.antwortOhneApplicable
          ? codes().map(({code}) => ({code}))
          : codes();
      }
      if (stoerung.antwortOhneZuteilung) {
        for (const k of cart.lines.nodes) delete k.discountAllocations;
      }
    }
    return {cart, userErrors: fehler ? [fehler] : [], warnings: []};
  }
  const handleVon = (merchandiseId) => merchandiseId.split('/').pop();
  // Genau die n-te Änderung nach der Kundenaktion scheitert.
  const scheitertJetzt = () =>
    stoerung.mutationScheitertBei === log.filter((z) => z === 'M:add' || z === 'M:update').length;
  function anlegen(lines) {
    for (const l of lines) {
      if (nichtVerfuegbar.has(handleVon(l.merchandiseId))) {
        return {message: 'nicht verfügbar', code: 'MERCHANDISE_NOT_AVAILABLE'};
      }
    }
    for (const l of lines) {
      const handle = handleVon(l.merchandiseId);
      const da = korb.zeilen.find((z) => z.handle === handle);
      if (da) da.quantity += l.quantity;
      else korb.zeilen.unshift({id: `gid://shopify/CartLine/L${++n}`, handle, quantity: l.quantity});
    }
    return null;
  }
  const cart = {
    getCartId: () => korb?.id,
    async create({lines}) {
      log.push('M:create');
      korb = {id: 'gid://shopify/Cart/k1', land: storefront.i18n.country, zeilen: [], code: false};
      return antwort(anlegen(lines));
    },
    async addLines(lines) {
      if (!korb) return this.create({lines});
      log.push('M:add');
      const ab = stoerung.addScheitertAb;
      if (stoerung.addWirft) throw new Error('Netz weg');
      if (stoerung.addAntwortFehlt && stoerung.addAntwortFehlt-- > 0) {
        anlegen(lines);
        throw new Error('Antwort verloren');
      }
      if (scheitertJetzt() || (stoerung.addScheitert && stoerung.addScheitert-- > 0) || (ab && nur(log, 'M:add').length >= ab)) {
        return antwort({message: 'Fehler', code: 'INVALID'});
      }
      return antwort(anlegen(lines));
    },
    async updateLines(lines) {
      log.push('M:update');
      if (scheitertJetzt() || (stoerung.updateScheitert && stoerung.updateScheitert-- > 0)) {
        return antwort({message: 'Fehler', code: 'INVALID'});
      }
      for (const l of lines) {
        if (!korb.zeilen.some((z) => z.id === l.id)) return antwort({message: 'Zeile fehlt'});
        if (l.merchandiseId && nichtVerfuegbar.has(handleVon(l.merchandiseId))) {
          return antwort({message: 'nicht verfügbar', code: 'MERCHANDISE_NOT_AVAILABLE'});
        }
      }
      for (const l of lines) {
        const z = korb.zeilen.find((x) => x.id === l.id);
        if (l.merchandiseId) z.handle = handleVon(l.merchandiseId);
        z.quantity = l.quantity;
      }
      korb.zeilen = korb.zeilen.filter((z) => z.quantity > 0);
      return antwort();
    },
    async removeLines(ids) {
      log.push('M:remove');
      korb.zeilen = korb.zeilen.filter((z) => !ids.includes(z.id));
      return antwort();
    },
    async updateDiscountCodes(liste) {
      log.push('M:code');
      korb.codes = [...liste];
      korb.code = liste.some((c) => c.toUpperCase() === CODE);
      return antwort();
    },
  };
  return {
    cart,
    storefront,
    log,
    // Ausgangslage direkt setzen (ohne Log): [[handle, menge], …]
    lege(zeilen, {code = false, codes: liste, korbLand} = {}) {
      korb = {
        id: 'gid://shopify/Cart/k1',
        land: korbLand || land,
        zeilen: [],
        code,
        codes: liste ?? (code ? [CODE] : []),
      };
      for (const [handle, quantity] of zeilen) {
        korb.zeilen.push({id: `gid://shopify/CartLine/L${++n}`, handle, quantity});
      }
    },
    // Endzustand, vergleichbar zwischen zwei Läufen (ohne Zeilen-ids).
    stand() {
      if (!korb) return null;
      return zeilenKosten()
        .map(({z, total}) => `${z.handle} x${z.quantity} = ${total} ${WAEHRUNG[korb.land]}`)
        .sort();
    },
    zeile: (handle) => korb?.zeilen.find((z) => z.handle === handle),
  };
}

// Die Warenkorb-Action, wie sie die zwei Läden rufen.
async function aktion(shop, {laden, art, inputs, env = {}, special = false}) {
  const {cart, storefront} = shop;
  const messung = {};
  const neu = laden === 'kakao';
  if (neu) server.kakaoVariantenVorladen(storefront);
  let result;
  let codeWirkt = false;
  if (art === 'LinesAdd') {
    result = await cart.addLines(inputs.lines);
  } else if (art === 'LinesUpdate') {
    const direkt = neu
      ? await server.kakaoStepperDirekt({storefront, inputs, cart, env, messung, aktion: special})
      : null;
    result =
      direkt ??
      (await cart.updateLines(
        await kakaoPackungenEingabe({storefront, inputs, cart, ...(neu ? {messung} : {})}),
      ));
  } else if (art === 'DiscountCodesUpdate') {
    codeWirkt = await server.kakaoCodeAktionWirkt({cart, storefront, codes: inputs.codes, aktion: special});
    result = await cart.updateDiscountCodes(inputs.codes);
  } else {
    result = await cart.removeLines(inputs.lineIds);
  }
  result = await legeKakaoSetZeile({
    cart,
    storefront,
    env,
    action: art,
    result,
    codeWirkt,
    aktion: special,
    geaendert: inputs.lines,
    ...(neu ? {direkt: true, messung} : {}),
  });
  return {result, messung};
}

const nur = (log, praefix) => log.filter((x) => x.startsWith(praefix));

// Stepper-Eingabe, wie CartLineItem sie schickt.
function stepper(shop, handle, packungen) {
  const z = shop.zeile(handle);
  assert.ok(z, `keine Zeile ${handle}`);
  return {
    lines: [{id: z.id, quantity: z.quantity}],
    kakaoPackungen: {lineId: z.id, handle, packungen},
  };
}

/** Beide Läden, gleiche Ausgangslage, gleiche Aktion. */
async function beide({land = 'DE', vorher = [], code = false, codes, korbLand, art, eingabe, env, stoerung, special}) {
  const laeufe = {};
  for (const laden of ['qiblanco', 'kakao']) {
    const shop = fakeShop({land, mitZeilen: laden === 'kakao', stoerung: stoerung && {...stoerung}});
    if (vorher.length || korbLand) shop.lege(vorher, {code, codes, korbLand});
    const inputs = typeof eingabe === 'function' ? eingabe(shop) : eingabe;
    const {result, messung} = await aktion(shop, {laden, art, inputs, env, special});
    laeufe[laden] = {shop, result, messung, log: shop.log, stand: shop.stand()};
  }
  return laeufe;
}

test.beforeEach(() => setzePreismodus('brutto', 'test'));

// --- Gleichwertigkeit: der Direktweg entscheidet wie der Preisschutz ---------

test('Festbetrag getroffen => kakaoPreisschutz sagt anker_festbetrag für JEDEN lesbaren Einzelweg', () => {
  let faelle = 0;
  for (const land of ['DE', 'CH', 'US']) {
    for (let packungen = 4; packungen <= 22; packungen += 1) {
      for (let awake = 0; awake <= packungen; awake += 1) {
        const je = {awake, create: packungen - awake};
        const soll = kakaoSollZeilen(je);
        if (!soll) continue;
        const sets = soll.map((s) => ({
          packungen: s.je.awake + s.je.create,
          je: s.je,
          cent: preisCent(s.handle, land),
        }));
        const getroffen = kakaoFestbetragGetroffen({land, waehrung: WAEHRUNG[land], brutto: true, sets});
        assert.equal(getroffen, true, `${land} ${awake}+${packungen - awake}`);
        const setCent = soll.reduce((s, z, i) => s + sets[i].cent * z.quantity, 0);
        for (const zeileCent of [0, 1, setCent - 5000, setCent - 1, setCent, setCent + 1, setCent + 5000, 1e9]) {
          const schutz = kakaoPreisschutz({
            packungen,
            gemischt: awake > 0 && awake < packungen,
            setCent,
            zeileCent,
            einzelZeilen: (awake > 0) + (awake < packungen),
            umgerechnet: false,
            setStueck: soll.reduce((s, z) => s + z.quantity, 0),
            festbetrag: getroffen,
          });
          assert.deepEqual(schutz, {ok: true, grund: 'anker_festbetrag'}, `${land} ${awake}+${packungen - awake} zeile ${zeileCent}`);
          faelle += 1;
        }
      }
    }
  }
  assert.ok(faelle > 3000, `nur ${faelle} Fälle`);
});

test('ohne Festbetrag (netto, 1 Cent daneben, unter 4) entscheidet weiter der Einzelweg; AT/EUR trifft die EUR-Tabelle', () => {
  const set4 = [{packungen: 4, je: {awake: 4, create: 0}, cent: 21300}];
  // seit dem Nachtlauf 2026-11-20: jedes Land mit EUR-Warenkorb rechnet mit der EUR-Tabelle
  assert.equal(kakaoFestbetragGetroffen({land: 'AT', waehrung: 'EUR', brutto: true, sets: set4}), true);
  assert.equal(kakaoFestbetragGetroffen({land: 'AT', waehrung: 'EUR', brutto: false, sets: set4}), false);
  assert.equal(kakaoFestbetragGetroffen({land: 'DE', waehrung: 'EUR', brutto: false, sets: set4}), false);
  assert.equal(
    kakaoFestbetragGetroffen({land: 'DE', waehrung: 'EUR', brutto: true, sets: [{...set4[0], cent: 21301}]}),
    false,
  );
  // Gleicher Betrag, aber 3 Packungen: der Anker greift erst ab 4.
  const schutz = kakaoPreisschutz({packungen: 3, gemischt: false, setCent: 21300, zeileCent: 15960, einzelZeilen: 1, festbetrag: true});
  assert.notEqual(schutz.grund, 'anker_festbetrag');
});

// --- KLASSISCH: qiblanco.com fragt unverändert --------------------------------

test('KLASSISCH: In den Warenkorb 3x Awake = 2 Mutationen, Nachlesen und Variante wie bisher', async () => {
  const shop = fakeShop({land: 'DE'});
  await aktion(shop, {laden: 'qiblanco', art: 'LinesAdd', inputs: {lines: [{merchandiseId: vid(A), quantity: 3}]}});
  assert.deepEqual(shop.log, ['M:create', 'Q:zeilen', 'Q:variante', 'M:update']);
  assert.deepEqual(shop.stand(), ['bundle-3x-awake x1 = 15960 EUR']);
});

// Seit Notbahn 20261119 liest der Stepper einer Set-Zeile zuerst die Zeile
// (erstes Q:zeilen): ist sie ein BF-Deal-Set, zählt der Klick ein ganzes Set.
test('KLASSISCH: Stepper 3er-Set -> 4 geht über die Einzelpackungen (2 Mutationen, 4 Abfragen)', async () => {
  const shop = fakeShop({land: 'DE'});
  shop.lege([['bundle-3x-awake', 1]]);
  await aktion(shop, {laden: 'qiblanco', art: 'LinesUpdate', inputs: stepper(shop, 'bundle-3x-awake', 4)});
  assert.deepEqual(shop.log, ['Q:zeilen', 'Q:variante', 'M:update', 'Q:zeilen', 'Q:variante', 'M:update']);
  assert.deepEqual(shop.stand(), ['bundle-4x-awake x1 = 21300 EUR']);
});

test('KLASSISCH: Antwort ohne Zeilen -> es wird nachgelesen', async () => {
  const shop = fakeShop({land: 'DE'});
  shop.lege([[A, 1]]);
  await aktion(shop, {laden: 'qiblanco', art: 'LinesAdd', inputs: {lines: [{merchandiseId: vid(A), quantity: 1}]}});
  assert.equal(nur(shop.log, 'Q:zeilen').length, 1);
  assert.deepEqual(shop.stand(), ['bundle-2x-awake x1 = 13680 EUR']);
});

// --- NEU: weniger Rundreisen, derselbe Warenkorb ----------------------------

test('NEU: Stepper 3er-Set -> 4 (DE): EINE Mutation, gleicher Warenkorb, Zeilen-id bleibt', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['bundle-4x-awake x1 = 21300 EUR']);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:update']);
  assert.deepEqual(nur(l.kakao.log, 'Q:'), ['Q:varianten']);
  assert.equal(l.kakao.messung.mutationen, 1);
  assert.equal(l.kakao.messung.abfragen ?? 0, 0);
  assert.equal(l.kakao.shop.zeile('bundle-4x-awake').id, 'gid://shopify/CartLine/L1');
});

test('NEU: Stepper je Zusammensetzung 3 -> 4..7 und 8 (DE, CH, US): gleicher Warenkorb, eine Mutation', async () => {
  for (const land of ['DE', 'CH', 'US']) {
    for (const [handle, packungen] of [
      ['bundle-3x-awake', 4],
      ['bundle-2x-awake-1x-create', 4],
      ['bundle-1x-awake-2x-create', 4],
      ['mengenrabatt-3x-create', 4],
      ['bundle-2x-awake-2x-create', 5],
      ['bundle-3x-awake-2x-create', 6],
      ['bundle-6x-create', 7],
      ['bundle-7x-awake', 8],
      ['bundle-4x-awake', 8],
    ]) {
      const l = await beide({land, vorher: [[handle, 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, handle, packungen)});
      const fall = `${land} ${handle} -> ${packungen}`;
      assert.deepEqual(l.kakao.stand, l.qiblanco.stand, fall);
      assert.equal(l.kakao.stand.length, 1, `${fall}: ${l.kakao.stand}`);
      assert.match(l.kakao.stand[0], /^bundle-/, fall);
      assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:update'], fall);
      assert.ok(nur(l.qiblanco.log, 'M:').length >= 2, fall);
    }
  }
});

test('NEU: Stepper 4 -> 3 (unter dem Festbetrag): Umweg bleibt, nur die BF-Prüfung liest (Notbahn 20261119)', async () => {
  const l = await beide({vorher: [['bundle-4x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-4x-awake', 3)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['bundle-3x-awake x1 = 15960 EUR']);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:update', 'M:update']);
  assert.deepEqual(nur(l.kakao.log, 'Q:'), ['Q:varianten', 'Q:zeilen']);
});

test('NEU: In den Warenkorb 3x Awake: 2 Mutationen ohne Abfrage dazwischen', async () => {
  const l = await beide({art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(A), quantity: 3}]}});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:create', 'M:update']);
  assert.deepEqual(nur(l.kakao.log, 'Q:'), ['Q:varianten']);
});

test('NEU: 1 Awake zum 4er-Set dazu (DE): Normalform direkt, 2 statt 3 Mutationen', async () => {
  const l = await beide({vorher: [['bundle-4x-awake', 1]], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(A), quantity: 1}]}});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['bundle-5x-awake x1 = 26600 EUR']);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:add', 'M:update']);
  assert.deepEqual(nur(l.qiblanco.log, 'M:'), ['M:add', 'M:update', 'M:update']);
});

test('NEU: gemischtes Set 2+1 plus 1 Create (CH): direkt auf 2+2 zum Festbetrag', async () => {
  const l = await beide({land: 'CH', vorher: [['bundle-2x-awake-1x-create', 1]], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(C), quantity: 1}]}});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['bundle-2x-awake-2x-create x1 = 21700 CHF']);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:add', 'M:update']);
});

test('NEU: Partnercode am Warenkorb: dieselben Beträge, Zuteilungen aus der Antwort', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], code: true, art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['bundle-4x-awake x1 = 19170 EUR']);
});

// --- NEU, wo der Preisschutz den Einzelweg braucht: alles wie bisher ---------

// Bis 2026-11-20 stand hier 'crystal-cacao-awake x4 = 21280 EUR' als Soll: genau
// der Weg, auf dem der Partnercode in AT ab 4 Packungen nicht griff.
test('NEU: AT (Euro, EUR-Tabelle wie DE): Set-Zeile zum Festbetrag, wie DE', async () => {
  const l = await beide({land: 'AT', vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['bundle-4x-awake x1 = 21300 EUR']);
});

test('NEU: Preismodus netto: kein Sprung, der Einzelweg entscheidet wie bisher', async () => {
  setzePreismodus('netto', 'test');
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['crystal-cacao-awake x4 = 21280 EUR']);
});

test('NEU: 2 bis 3 Packungen gemischt (US): Sorten-Set-Anker wie bisher', async () => {
  const l = await beide({land: 'US', vorher: [['bundle-2x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-2x-awake', 3)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  const m = await beide({land: 'US', art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(A), quantity: 1}, {merchandiseId: vid(C), quantity: 1}]}});
  assert.deepEqual(m.kakao.stand, m.qiblanco.stand);
  assert.ok(m.kakao.stand.every((z) => !z.startsWith('bundle-1x-awake-1x-create')), String(m.kakao.stand));
});

test('NEU: CH Create-Set 3 teurer als der Einzelweg: bleibt Einzelpackung wie bisher', async () => {
  const l = await beide({land: 'CH', vorher: [['bundle-4x-create', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-4x-create', 3)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['crystal-cacao-create x3 = 16170 CHF']);
});

test('NEU: fremde Kakao-Zeile daneben: Sprung wird von der Normalform zurückgelegt, Ende wie bisher', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1], [FREMD, 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.ok(l.kakao.stand.some((z) => z.startsWith(`${A} x4`)), String(l.kakao.stand));
});

test('NEU: zweite Kakao-Zeile daneben (Set 4 + Set 3, Stepper auf dem 3er): Ende wie bisher', async () => {
  const l = await beide({vorher: [['bundle-4x-awake', 1], ['mengenrabatt-3x-create', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'mengenrabatt-3x-create', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  // 4 Awake + 4 Create = 8 Packungen: Set 2+2 x2 zum Festbetrag je 213 €.
  assert.deepEqual(l.kakao.stand, ['bundle-2x-awake-2x-create x2 = 42600 EUR']);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:update', 'M:update']);
});

test('NEU: andere Ware im Warenkorb stört den Sprung nicht', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1], [ANDERES, 2]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:update']);
});

// --- FAIL-SOFT ---------------------------------------------------------------

test('FAIL-SOFT: Warenkorb in CHF, Laden fragt in DE -> Sprung zurück, Ende wie bisher', async () => {
  const l = await beide({land: 'DE', korbLand: 'CH', vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.ok(l.kakao.stand.every((z) => z.endsWith('CHF')));
});

test('FAIL-SOFT: Set nicht verfügbar -> kein Sprung, Ende wie bisher', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4), stoerung: {nichtVerfuegbar: ['bundle-4x-awake']}});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(l.kakao.stand, ['crystal-cacao-awake x4 = 21280 EUR']);
});

test('FAIL-SOFT: Varianten-Abfrage scheitert -> einzeln wie bisher, gleicher Warenkorb', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4), stoerung: {variantenWirft: true}});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.ok(nur(l.kakao.log, 'Q:variante').length >= 1);
});

test('FAIL-SOFT: direkte Mutation scheitert -> klassischer Weg, gleicher Warenkorb', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4), stoerung: {updateScheitert: 1}});
  // Im klassischen Lauf trifft die Störung die erste Mutation des Umwegs.
  assert.deepEqual(l.kakao.stand, ['bundle-4x-awake x1 = 21300 EUR']);
});

test('FAIL-SOFT: Antwort ohne Rabatt-Zuteilungen -> es wird nachgelesen', async () => {
  const l = await beide({vorher: [[A, 1]], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(A), quantity: 1}]}, stoerung: {antwortOhneZuteilung: true}});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.equal(nur(l.kakao.log, 'Q:zeilen').length, 1);
});

test('Kill-Schalter KAKAO_SET_DIREKT=off: derselbe Ablauf wie klassisch, nur aus der Antwort gelesen', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4), env: {KAKAO_SET_DIREKT: 'off'}});
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:update', 'M:update']);
});

test('Kill-Schalter KAKAO_SET_ZEILE=off: kein Set-Schritt, auch kein Sprung', async () => {
  const shop = fakeShop({land: 'DE', mitZeilen: true});
  shop.lege([['bundle-3x-awake', 1]]);
  await aktion(shop, {laden: 'kakao', art: 'LinesUpdate', inputs: stepper(shop, 'bundle-3x-awake', 4), env: {KAKAO_SET_ZEILE: 'off'}});
  assert.deepEqual(shop.stand(), ['crystal-cacao-awake x4 = 21280 EUR']);
});

test('Set-Tabelle: jeder Handle der Normalform ist in der einen Varianten-Abfrage', () => {
  for (const h of [...Object.values(KAKAO_SETS), A, C]) assert.ok(KAKAO_ZEILEN[h], h);
});

// --- Codes mit Einzelweg (ROBINKAKAO, Christian 05.11.2026) -------------------
// Soll: 40 € je Packung bei jeder Menge. Rot-Arm: KAKAO_SERVER_MODUL=<Fassung davor>.

const codeEingabe = (...codes) => ({codes});
const beideGleich = (l, soll) => {
  assert.deepEqual(l.qiblanco.stand, soll);
  assert.deepEqual(l.kakao.stand, soll);
};

test('Einzelweg: Code liegt, zweite Packung kommt dazu -> Einzelzeile, 80 €', async () => {
  const l = await beide({vorher: [[A, 1]], codes: [EW], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(A), quantity: 1}]}});
  beideGleich(l, [`${A} x2 = 8000 EUR`]);
});

test('Einzelweg: Code liegt, 3 Packungen auf einmal -> 120 €, keine Mutation nach der Kundenaktion', async () => {
  const l = await beide({vorher: [[C, 1]], codes: [EW], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(C).id, quantity: 3}]})});
  beideGleich(l, [`${C} x3 = 12000 EUR`]);
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:update']);
});

test('Einzelweg: Code eingeben löst das Sorten-Set auf, groß/klein egal', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe('robinKakao')});
  beideGleich(l, [`${A} x3 = 12000 EUR`]);
  assert.deepEqual(nur(l.kakao.log, 'Q:zeilen'), [], 'Kakao-Laden liest aus der Antwort');
});

test('Einzelweg: Code eingeben löst das gemischte Set in zwei Zeilen auf', async () => {
  const l = await beide({vorher: [['bundle-2x-awake-1x-create', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW)});
  beideGleich(l, [`${A} x2 = 8000 EUR`, `${C} x1 = 4000 EUR`].sort());
});

test('Einzelweg: mehrere Set-Zeilen (10 Packungen) werden eine Einzelzeile, 400 €', async () => {
  const l = await beide({vorher: [['bundle-5x-awake', 2]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW)});
  beideGleich(l, [`${A} x10 = 40000 EUR`]);
});

test('Einzelweg: Stepper auf der Einzelzeile bleibt ohne Set, auch ab 4 Packungen', async () => {
  const l = await beide({vorher: [[A, 3]], codes: [EW], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(A).id, quantity: 4}]})});
  beideGleich(l, [`${A} x4 = 16000 EUR`]);
});

test('Einzelweg: Set per Stepper im Warenkorb mit Code wird Einzelzeile', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], codes: [EW], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-3x-awake', 4)});
  beideGleich(l, [`${A} x4 = 16000 EUR`]);
});

test('Einzelweg: Code entfernen legt wieder das Set', async () => {
  const l = await beide({vorher: [[A, 3]], codes: [EW], art: 'DiscountCodesUpdate', eingabe: codeEingabe()});
  const ohneCode = await beide({vorher: [['bundle-3x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile('bundle-3x-awake').id, quantity: 1}]})});
  assert.ok(l.qiblanco.shop.zeile('bundle-3x-awake'), 'Set liegt');
  assert.ok(l.kakao.shop.zeile('bundle-3x-awake'), 'Set liegt');
  assert.deepEqual(l.kakao.stand, ohneCode.kakao.stand);
});

test('Einzelweg: Code neben Partnercode zählt auch', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], code: true, art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW, CODE)});
  beideGleich(l, [`${A} x3 = 12000 EUR`]);
});

test('Einzelweg: Antwort ohne Codes -> genau eine Abfrage, gleiches Ergebnis', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW), stoerung: {antwortOhneCodes: true}});
  beideGleich(l, [`${A} x3 = 12000 EUR`]);
  assert.ok(nur(l.kakao.log, 'Q:zeilen').length >= 1);
});

test('Einzelweg: Mutation scheitert -> Warenkorb bleibt, kein Fehler nach außen', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW), stoerung: {updateScheitert: 1}});
  for (const lauf of [l.qiblanco, l.kakao]) assert.ok(lauf.result.cart, 'Warenkorb da');
  assert.deepEqual(l.kakao.stand, l.qiblanco.stand);
  assert.ok(l.kakao.shop.zeile('bundle-3x-awake'), 'Set unverändert');
});

test('Einzelweg: zweite Sorte kommt nicht in den Warenkorb -> das Set steht wieder, keine Packung fehlt', async () => {
  const l = await beide({vorher: [['bundle-2x-awake-1x-create', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW), stoerung: {addScheitert: 1}});
  for (const lauf of [l.qiblanco, l.kakao]) {
    assert.equal(lauf.shop.zeile('bundle-2x-awake-1x-create')?.quantity, 1);
    assert.equal(lauf.shop.zeile(A), undefined);
    assert.ok(lauf.result.cart, 'Warenkorb da');
  }
});

test('Einzelweg: Antwort nennt Codes ohne applicable -> nachlesen, nicht als tot werten', async () => {
  const l = await beide({vorher: [[A, 2]], codes: [EW], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(A), quantity: 1}]}, stoerung: {antwortOhneApplicable: true}});
  beideGleich(l, [`${A} x3 = 12000 EUR`]);
  assert.ok(nur(l.kakao.log, 'Q:zeilen').length >= 1);
});

test('Ohne Einzelweg-Code davor: Entfernen ändert keine Zeile, auch nicht außerhalb der Normalform', async () => {
  for (const vorher of [[[A, 3]], [[A, 2], [C, 1]], [['bundle-2x-awake', 1], ['crystal-cacao-angebot', 1]]]) {
    for (const code of [false, true]) {
      const l = await beide({vorher, code, art: 'DiscountCodesUpdate', eingabe: codeEingabe()});
      for (const lauf of [l.qiblanco, l.kakao]) {
        assert.deepEqual(nur(lauf.log, 'M:'), ['M:code'], JSON.stringify({vorher, code}));
      }
    }
  }
});

test('Code-Eingabe ohne Einzelweg-Code: keine einzige Abfrage mehr als vorher', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(CODE)});
  for (const lauf of [l.qiblanco, l.kakao]) assert.deepEqual(nur(lauf.log, 'Q:zeilen'), []);
});

test('Toter Code auf Set: Einzelform nur kurz, am Ende liegt wieder das Set', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW), stoerung: {codeTot: true}});
  assert.ok(l.qiblanco.shop.zeile('bundle-3x-awake'));
  assert.ok(l.kakao.shop.zeile('bundle-3x-awake'));
});

test('Toter Code auf Einzelzeilen: die nächste Zeilen-Aktion legt das Set', async () => {
  const l = await beide({vorher: [[A, 2]], codes: [EW], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(A), quantity: 1}]}, stoerung: {codeTot: true}});
  assert.ok(l.qiblanco.shop.zeile('bundle-3x-awake'));
  assert.ok(l.kakao.shop.zeile('bundle-3x-awake'));
});

test('Anderer Code: Code-Aktion ändert keine Zeile', async () => {
  for (const [vorher, land] of [[[['bundle-3x-awake', 1]], 'DE'], [[[C, 2]], 'CH'], [[['bundle-2x-awake', 1], [ANDERES, 1]], 'DE']]) {
    for (const code of [CODE, 'TIPPFEHLER']) {
      const l = await beide({land, vorher, art: 'DiscountCodesUpdate', eingabe: codeEingabe(code)});
      for (const lauf of [l.qiblanco, l.kakao]) {
        assert.deepEqual(nur(lauf.log, 'M:'), ['M:code'], `${land} ${code}`);
      }
    }
  }
});

test('Kein Code mehr auf CH-Einzelzeile: Preisschutz hält wie zuvor', async () => {
  const l = await beide({land: 'CH', vorher: [[C, 2]], code: true, art: 'DiscountCodesUpdate', eingabe: codeEingabe()});
  for (const lauf of [l.qiblanco, l.kakao]) {
    assert.deepEqual(nur(lauf.log, 'M:'), ['M:code']);
    assert.ok(lauf.shop.zeile(C));
  }
});

test('Kill-Schalter KAKAO_SET_ZEILE=off: Code-Aktion ändert keine Zeile', async () => {
  const l = await beide({vorher: [['bundle-3x-awake', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW), env: {KAKAO_SET_ZEILE: 'off'}});
  assert.ok(l.kakao.shop.zeile('bundle-3x-awake'));
  assert.deepEqual(nur(l.kakao.log, 'M:'), ['M:code']);
});

test('Einzelweg-Liste: nur ROBINKAKAO, groß/klein und Leerzeichen egal', () => {
  assert.deepEqual(server.KAKAO_EINZELWEG_CODES, [EW]);
  assert.equal(server.istKakaoEinzelwegCode(' robinkakao '), true);
  for (const c of ['ROBINKAKAO2', 'hackyourbio', '', null, undefined]) {
    assert.equal(server.istKakaoEinzelwegCode(c), false);
  }
});

// Rauchprobe in voller Breite: ohne Einzelweg-Code derselbe Warenkorb und dieselben
// Rundreisen wie die Fassung davor. KAKAO_SERVER_ALT=<Datei> schaltet den Vergleich an.
test('Ohne Einzelweg-Code: jeder Warenkorb gleich wie die Fassung davor', {skip: !process.env.KAKAO_SERVER_ALT}, async () => {
  const alt = await import(pathToFileURL(process.env.KAKAO_SERVER_ALT).href);
  const lauf = async (modul, laden, land, je, art, partner) => {
    const shop = fakeShop({land, mitZeilen: laden === 'kakao'});
    const start = [];
    if (je.awake) start.push([A, je.awake]);
    if (je.create) start.push([C, je.create]);
    const soll = kakaoSollZeilen(je);
    const ausSet = art === 'plusAufSet' || art === 'codeAufSet';
    shop.lege(ausSet && soll ? soll.map((z) => [z.handle, z.quantity]) : start, {code: partner});
    const neu = laden === 'kakao';
    if (neu) modul.kakaoVariantenVorladen(shop.storefront);
    const inputs = {lines: [{merchandiseId: vid(A), quantity: 1}]};
    const codeArt = art === 'code' || art === 'codeAufSet';
    const codes = partner ? [CODE] : [];
    const codeWirkt = codeArt
      ? await modul.kakaoCodeAktionWirkt?.({cart: shop.cart, storefront: shop.storefront, codes})
      : false;
    const result = codeArt
      ? await shop.cart.updateDiscountCodes(codes)
      : await shop.cart.addLines(inputs.lines);
    const r = await modul.legeKakaoSetZeile({
      cart: shop.cart,
      storefront: shop.storefront,
      env: {},
      action: codeArt ? 'DiscountCodesUpdate' : 'LinesAdd',
      result,
      codeWirkt,
      ...(neu ? {direkt: true} : {}),
    });
    return {stand: shop.stand(), mut: nur(shop.log, 'M:'), ok: Boolean(r?.cart)};
  };
  let faelle = 0;
  for (const land of ['DE', 'AT', 'CH', 'US']) {
    for (let awake = 0; awake <= 8; awake += 1) {
      for (let create = 0; create <= 8; create += 1) {
        if (!awake && !create) continue;
        for (const art of ['plus', 'plusAufSet', 'code', 'codeAufSet']) {
          for (const partner of [false, true]) {
            for (const laden of ['qiblanco', 'kakao']) {
              const je = {awake, create};
              const vorher = await lauf(alt, laden, land, je, art, partner);
              const nachher = await lauf(server, laden, land, je, art, partner);
              assert.deepEqual(nachher, vorher, JSON.stringify({land, je, art, partner, laden}));
              faelle += 1;
            }
          }
        }
      }
    }
  }
  assert.ok(faelle > 2000, String(faelle));
  console.log(`Vergleichsfaelle: ${faelle}`);
});

// ===========================================================================
// BF-DEAL-ZEILEN (Merkmal _bf_deal) bleiben in der Kakao-Normalform unberuehrt.
// Anlass: Notbahn 20261119 (Christian, DM Nina Froitzheim, Patient in NL): im
// Pre-Sale sprang der Warenkorb "ab 2 Bundles" auf den Normalpreis. Gemessen
// live 19.11.: zweiter Deal-Klick bundle-2x-awake -> bundle-4x-awake (213 EUR,
// BF26-KAKAO-NKSKX applicable=false), NL -> 4x crystal-cacao-awake mit 30 %
// (212,80 EUR) statt 2 x 76 = 152 EUR. Rot-vor-Gruen: mit KAKAO_SERVER_MODUL=
// <Fassung origin/main 81a22370> werden die Arme A, A2 und B rot.
// ===========================================================================

const bfVid = (h) => `gid://shopify/ProductVariant/${h}`;
const BF_MERKMAL = [{key: '_bf_deal', value: 'kakao'}];

function bfFake(zeilen) {
  const log = [];
  let n = 0;
  const korb = {
    id: 'gid://shopify/Cart/k1',
    zeilen: zeilen.map(([handle, quantity, bf]) => ({
      id: `gid://shopify/CartLine/L${++n}`, handle, quantity, attributes: bf ? BF_MERKMAL : [],
    })),
  };
  const knoten = () =>
    korb.zeilen.map((z) => ({
      id: z.id,
      quantity: z.quantity,
      attributes: z.attributes,
      merchandise: {id: bfVid(z.handle), product: {handle: z.handle}},
      cost: {totalAmount: {amount: (76 * z.quantity).toFixed(2), currencyCode: 'EUR'}},
      discountAllocations: [],
    }));
  const storefront = {
    i18n: {country: 'DE', language: 'DE'},
    CacheShort: () => ({}),
    CacheNone: () => ({}),
    async query(q, opt = {}) {
      if (q.includes('KakaoSetZeilen(')) {
        log.push('Q:zeilen');
        return {cart: {discountCodes: [{code: 'BF26-KAKAO-NKSKX', applicable: true}], lines: {nodes: knoten()}}};
      }
      if (q.includes('KakaoSetVariante(')) {
        log.push('Q:variante');
        const h = opt.variables.handle;
        return {product: {selectedOrFirstAvailableVariant: {id: bfVid(h), availableForSale: true, price: {amount: '122.00', currencyCode: 'EUR'}}}};
      }
      if (q.includes('KakaoSetVarianten(')) return {};
      throw new Error('unbekannte Abfrage');
    },
  };
  const antwort = () => ({cart: {id: korb.id, totalQuantity: 1}, userErrors: []});
  const cart = {
    getCartId: () => korb.id,
    async updateLines(lines) {
      log.push('M:update');
      for (const l of lines) {
        const z = korb.zeilen.find((x) => x.id === l.id);
        if (l.merchandiseId) z.handle = l.merchandiseId.split('/').pop();
        z.quantity = l.quantity;
      }
      return antwort();
    },
    async addLines(lines) {
      log.push('M:add');
      for (const l of lines) korb.zeilen.push({id: `gid://shopify/CartLine/L${++n}`, handle: l.merchandiseId.split('/').pop(), quantity: l.quantity, attributes: l.attributes || []});
      return antwort();
    },
    async removeLines() { log.push('M:remove'); return antwort(); },
  };
  return {cart, storefront, log, korb, antwort};
}

const bfStand = (k) => k.korb.zeilen.map((z) => `${z.handle} x${z.quantity}`).sort();

test('BF-Deal A: zwei BF-Sets 2x Awake bleiben zwei BF-Sets (kein Umlegen auf 4x)', async () => {
  const k = bfFake([['bundle-2x-awake', 2, true]]);
  await legeKakaoSetZeile({cart: k.cart, storefront: k.storefront, action: 'LinesAdd', result: k.antwort()});
  assert.deepEqual(bfStand(k), ['bundle-2x-awake x2']);
  assert.equal(k.log.filter((x) => x.startsWith('M:')).length, 0);
});

test('BF-Deal A2: BF-Set 1x Awake + 1x Create und BF-Set 2x Create bleiben getrennt', async () => {
  const k = bfFake([['bundle-1x-awake-1x-create', 1, true], ['mengenrabatt-2x', 1, true]]);
  await legeKakaoSetZeile({cart: k.cart, storefront: k.storefront, action: 'LinesAdd', result: k.antwort()});
  assert.deepEqual(bfStand(k), ['bundle-1x-awake-1x-create x1', 'mengenrabatt-2x x1']);
});

test('BF-Deal B: Stepper + auf BF-Set (alter Browser, Packungen) erhoeht die Set-Menge', async () => {
  const k = bfFake([['bundle-2x-awake', 1, true]]);
  const id = k.korb.zeilen[0].id;
  const lines = await kakaoPackungenEingabe({storefront: k.storefront, cart: k.cart,
    inputs: {lines: [{id, quantity: 1}], kakaoPackungen: {lineId: id, handle: 'bundle-2x-awake', packungen: 3}}});
  assert.deepEqual(lines, [{id, quantity: 2}]);
  const runter = await kakaoPackungenEingabe({storefront: k.storefront, cart: k.cart,
    inputs: {lines: [{id, quantity: 3}], kakaoPackungen: {lineId: id, handle: 'bundle-2x-awake', packungen: 5}}});
  assert.deepEqual(runter, [{id, quantity: 2}]);
});

test('BF-Deal C: ohne BF-Merkmal bleibt die Normalform wie bisher (zwei 2x-Sets -> umgelegt)', async () => {
  const k = bfFake([['bundle-2x-awake', 2, false]]);
  await legeKakaoSetZeile({cart: k.cart, storefront: k.storefront, action: 'LinesAdd', result: k.antwort()});
  assert.notDeepEqual(bfStand(k), ['bundle-2x-awake x2']);
});

test('BF-Deal D: Stepper ohne BF-Merkmal nimmt den Packungsweg wie bisher', async () => {
  const k = bfFake([['bundle-2x-awake', 1, false]]);
  const id = k.korb.zeilen[0].id;
  const lines = await kakaoPackungenEingabe({storefront: k.storefront, cart: k.cart,
    inputs: {lines: [{id, quantity: 1}], kakaoPackungen: {lineId: id, handle: 'bundle-2x-awake', packungen: 3}}});
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 3);
  assert.ok(lines[0].merchandiseId.endsWith('crystal-cacao-awake'));
});

// --- Aktion auf der Einzelpackung (Weihnachtsspecial Awake, 22.12.2026) ------
// Echter Kundenweg vorher: 3 Awake 117 €, ein Klick auf „+“ -> Set 4x für 213 €.

const SPECIAL = {special: true, stoerung: {aktionCent: 3700}};

test('Aktion: 3 Awake, Stepper auf 4 und 5 -> Einzelpackungen zum Aktionspreis, beide Läden', async () => {
  for (const [menge, cent] of [[4, 15600], [5, 19500], [8, 31200]]) {
    const l = await beide({...SPECIAL, vorher: [[A, 3]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(A).id, quantity: menge}]})});
    for (const laden of ['qiblanco', 'kakao']) {
      assert.deepEqual(l[laden].stand, [`${A} x${menge} = ${cent} EUR`], laden);
    }
  }
});

test('Aktion: altes 4er-Set im Kakao-Laden, Stepper auf 5 -> Einzelpackungen', async () => {
  const l = await beide({...SPECIAL, vorher: [['bundle-4x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => stepper(s, 'bundle-4x-awake', 5)});
  assert.deepEqual(l.kakao.stand, [`${A} x5 = 19500 EUR`]);
  assert.deepEqual(l.qiblanco.stand, l.kakao.stand);
});

test('Aktion: gemischt kostet jede Awake-Packung den Aktionspreis, Create den Preis seines eigenen Sets', async () => {
  for (const [awake, create, soll] of [
    [4, 1, [`${A} x4 = 15600 EUR`, `${C} x1 = 7600 EUR`]], // 232 statt 266
    [3, 1, [`${A} x3 = 11700 EUR`, `${C} x1 = 7600 EUR`]], // 193 statt 213
    [2, 2, [`${A} x2 = 7800 EUR`, 'mengenrabatt-2x x1 = 12200 EUR']],
    [1, 3, [`${A} x1 = 3900 EUR`, 'mengenrabatt-3x-create x1 = 15900 EUR']],
    [2, 3, [`${A} x2 = 7800 EUR`, 'mengenrabatt-3x-create x1 = 15900 EUR']],
    [3, 3, [`${A} x3 = 11700 EUR`, 'mengenrabatt-3x-create x1 = 15900 EUR']],
    [1, 4, ['bundle-4x-create x1 = 21300 EUR', `${A} x1 = 3900 EUR`]],
    [0, 4, ['bundle-4x-create x1 = 21300 EUR']], // reiner Create-Korb unverändert
  ]) {
    const lines = [[A, awake], [C, create]].filter(([, n]) => n).map(([h, quantity]) => ({merchandiseId: vid(h), quantity}));
    const l = await beide({...SPECIAL, art: 'LinesAdd', eingabe: {lines}});
    assert.deepEqual(l.kakao.stand, [...soll].sort(), `${awake}+${create}`);
    assert.deepEqual(l.qiblanco.stand, l.kakao.stand, `${awake}+${create}`);
  }
});

test('Aktion: Festbeträge ohne laufenden Rabatt im Markt bleiben (DE, CH, US, jede Mischung 4 bis 10)', async () => {
  for (const land of ['DE', 'CH', 'US']) {
    for (let n = 4; n <= 10; n += 1) {
      for (let awake = 0; awake <= n; awake += 1) {
        const lines = [[A, awake], [C, n - awake]].filter(([, m]) => m).map(([h, quantity]) => ({merchandiseId: vid(h), quantity}));
        const mit = await beide({land, special: true, art: 'LinesAdd', eingabe: {lines}});
        const ohne = await beide({land, art: 'LinesAdd', eingabe: {lines}});
        assert.deepEqual(mit.kakao.stand, ohne.kakao.stand, `${land} ${awake}+${n - awake}`);
        assert.deepEqual(mit.qiblanco.stand, ohne.qiblanco.stand, `${land} ${awake}+${n - awake}`);
      }
    }
  }
});

test('Aktion mit Partnercode: es liegt die billigere Form, egal ob der Code vorher oder nachher kommt', async () => {
  for (const [a, c, soll] of [
    [4, 2, [`${A} x4 = 15600 EUR`, 'mengenrabatt-2x x1 = 12200 EUR']], // 278 gegen 287,10 im Set
    [5, 3, [`${A} x5 = 19500 EUR`, 'mengenrabatt-3x-create x1 = 15900 EUR']],
    [2, 2, ['bundle-2x-awake-2x-create x1 = 19170 EUR']], // geteilt 200
    [4, 0, [`${A} x4 = 15600 EUR`]],
    [3, 1, ['bundle-3x-awake-1x-create x1 = 19170 EUR']], // einzeln 193
    [4, 1, [`${A} x4 = 15600 EUR`, `${C} x1 = 7600 EUR`]], // 232 gegen 239,40 im Set
    [5, 2, [`${A} x5 = 19500 EUR`, 'mengenrabatt-2x x1 = 12200 EUR']],
    [2, 5, ['bundle-2x-awake-5x-create x1 = 33480 EUR']], // geteilt 344
  ]) {
    const korb = (n) => [[A, n], [C, c]].filter(([, m]) => m);
    const vorher = await beide({...SPECIAL, vorher: korb(a - 1), code: true, art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(A).id, quantity: a}]})});
    const nachher = await beide({...SPECIAL, vorher: korb(a), art: 'DiscountCodesUpdate', eingabe: {codes: [CODE]}});
    beideStehen(vorher, soll, `${a}+${c} Code vorher`);
    beideStehen(nachher, soll, `${a}+${c} Code nachher`);
  }
});

// Der Challenger-Befund vom 23.12.2026: jeder Code-Text galt als 5 % Nachlass.
const TOT = 'ZZUNGUELTIG77';
const geteilt = (a, c) => [
  `${A} x${a} = ${a * 3900} EUR`,
  {2: 'mengenrabatt-2x x1 = 12200 EUR', 3: 'mengenrabatt-3x-create x1 = 15900 EUR', 4: 'bundle-4x-create x1 = 21300 EUR'}[c],
].sort();
const korbAus = (a, c) => [[A, a], [C, c]];
const beideStehen = (l, soll, was) => {
  for (const laden of ['qiblanco', 'kakao']) assert.deepEqual(l[laden].stand, soll, `${laden} ${was}`);
};

test('Aktion mit unwirksamem Code: dieselben Zeilen wie ohne Code, egal ob der Code vorher oder nachher kommt', async () => {
  for (const [a, c] of [[2, 2], [4, 2], [5, 3], [6, 3], [7, 4], [8, 4]]) {
    const vorher = await beide({...SPECIAL, vorher: korbAus(a - 1, c), codes: [TOT], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(A).id, quantity: a}]})});
    const nachher = await beide({...SPECIAL, vorher: korbAus(a, c), art: 'DiscountCodesUpdate', eingabe: {codes: [TOT]}});
    beideStehen(vorher, geteilt(a, c), `${a}+${c} Code vorher`);
    beideStehen(nachher, geteilt(a, c), `${a}+${c} Code nachher`);
  }
});

test('Aktion: ein gemischtes Set im Warenkorb wird bei jeder Code-Aktion zur geteilten Form', async () => {
  const set = [['bundle-4x-awake-2x-create', 1]];
  for (const codes of [[], [TOT]]) {
    const l = await beide({...SPECIAL, vorher: set, code: true, art: 'DiscountCodesUpdate', eingabe: {codes}});
    beideStehen(l, geteilt(4, 2), JSON.stringify(codes));
  }
  const mitCode = await beide({...SPECIAL, vorher: set, art: 'DiscountCodesUpdate', eingabe: {codes: [CODE]}});
  beideStehen(mitCode, [`${A} x4 = 15600 EUR`, 'mengenrabatt-2x x1 = 12200 EUR'], 'wirksamer Code');
});

test('Aktion: „+“ auf ein liegendes 4er-Set gibt 8 Einzelpackungen, eine andere Zeile lässt das Set liegen', async () => {
  const plus = await beide({...SPECIAL, vorher: [['bundle-4x-awake', 1]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile('bundle-4x-awake').id, quantity: 2}]})});
  beideStehen(plus, [`${A} x8 = 31200 EUR`], 'plus');
  const andere = await beide({...SPECIAL, vorher: [['bundle-4x-awake', 1], [ANDERES, 1]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(ANDERES).id, quantity: 2}]})});
  beideStehen(andere, ['bundle-4x-awake x1 = 21300 EUR', `${ANDERES} x2 = 6000 EUR`], 'andere Zeile');
  for (const laden of ['qiblanco', 'kakao']) assert.deepEqual(nur(andere[laden].log, 'M:'), ['M:update'], laden);
  const create = await beide({...SPECIAL, vorher: [['bundle-4x-create', 1]], art: 'DiscountCodesUpdate', eingabe: {codes: [TOT]}});
  for (const laden of ['qiblanco', 'kakao']) assert.deepEqual(nur(create[laden].log, 'M:'), ['M:code'], laden);
});

test('Störung mittendrin verliert keine Packung (Aktion mit unwirksamem Code, „+“ ohne Aktion)', async () => {
  const packungen = (shop) =>
    Object.keys(KAKAO_ZEILEN).reduce((s, h) => {
      const z = shop.zeile(h);
      return z ? [s[0] + KAKAO_ZEILEN[h].awake * z.quantity, s[1] + KAKAO_ZEILEN[h].create * z.quantity] : s;
    }, [0, 0]);
  const stoerungen = [
    ...[1, 2, 3].map((ab) => ({addScheitertAb: ab})),
    ...[1, 2, 3, 4].map((ab) => ({zeilenWirftAb: ab})),
    ...[1, 2, 3].map((n) => ({updateScheitert: n})),
    {addScheitertAb: 1, leseNachAdd: true},
    {addWirft: true},
  ];
  for (const stoerung of stoerungen) {
    // Ohne Aktion verliert „+“ auf ein gemischtes 3er-Set auch keine Packung.
    const ohne = !stoerung.leseNachAdd && await beide({stoerung, vorher: [['bundle-2x-awake-1x-create', 1]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile('bundle-2x-awake-1x-create').id, quantity: 2}]})});
    for (const laden of ['qiblanco', 'kakao']) {
      if (ohne && !stoerung.updateScheitert) assert.deepEqual(packungen(ohne[laden].shop), [4, 2], `${laden} ohne Aktion ${JSON.stringify(stoerung)}`);
    }
    for (const [vorher, code] of [[korbAus(4, 2), false], [[['bundle-4x-awake-2x-create', 1]], true]]) {
      const l = await beide({special: true, stoerung: {aktionCent: 3700, ...stoerung}, vorher, code, art: 'DiscountCodesUpdate', eingabe: {codes: [TOT]}});
      for (const laden of ['qiblanco', 'kakao']) {
        assert.deepEqual(packungen(l[laden].shop), [4, 2], `${laden} ${JSON.stringify(stoerung)}: ${l[laden].stand}`);
      }
    }
  }
});

test('Aktion mit totem Code: ein Set, das der Kunde nicht angefasst hat, wird nicht teurer (Schweden)', async () => {
  const vorher = [['bundle-1x-awake-6x-create', 1]];
  const l = await beide({special: true, land: 'SE', codes: [TOT], vorher, art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(ANDERES), quantity: 1}]}, stoerung: {aktionCent: 0, codeTot: true}});
  for (const laden of ['qiblanco', 'kakao']) {
    assert.deepEqual(l[laden].stand.map((z) => z.split(' = ')[0]), ['bundle-1x-awake-6x-create x1', `${ANDERES} x1`], laden);
  }
});

test('Aktion: die geteilte Form liegt still, eine andere Zeile bewegt keinen Kakao', async () => {
  const vorher = [[A, 2], ['mengenrabatt-2x', 1], [ANDERES, 1]];
  const l = await beide({...SPECIAL, vorher, art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(ANDERES).id, quantity: 2}]})});
  beideStehen(l, [`${A} x2 = 7800 EUR`, 'mengenrabatt-2x x1 = 12200 EUR', `${ANDERES} x2 = 6000 EUR`].sort(), 'andere Zeile');
  for (const laden of ['qiblanco', 'kakao']) assert.deepEqual(nur(l[laden].log, 'M:'), ['M:update'], laden);
});

test('Aktion: geteilte Form nur bei gemischt ab 4 mit mindestens 2 Create, nie neben fremdem Kakao, Zusatz-Set bleibt eigener Weg', async () => {
  const drei = await beide({...SPECIAL, vorher: [[A, 1], [C, 1]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(C).id, quantity: 2}]})});
  const dreiOhne = await beide({stoerung: SPECIAL.stoerung, vorher: [[A, 1], [C, 1]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(C).id, quantity: 2}]})});
  beideStehen(drei, dreiOhne.kakao.stand, '1+2');
  const ew = await beide({...SPECIAL, vorher: [[A, 2], ['mengenrabatt-2x', 1]], art: 'DiscountCodesUpdate', eingabe: codeEingabe(EW)});
  beideStehen(ew, [`${A} x2 = 8000 EUR`, `${C} x2 = 8000 EUR`], 'Einzelweg-Code');
});

test('Aktion mit 30-%-Code: das gemischte Set bleibt, wo es damit billiger ist, keine Packung geht verloren', async () => {
  const stoerung = {...SPECIAL.stoerung, codeSatz: 0.3};
  for (const vorher of [korbAus(2, 2), [['bundle-2x-awake-2x-create', 1]], [[A, 2], ['mengenrabatt-2x', 1]]]) {
    const l = await beide({special: true, stoerung, vorher, art: 'DiscountCodesUpdate', eingabe: {codes: [CODE]}});
    beideStehen(l, ['bundle-2x-awake-2x-create x1 = 14910 EUR'], JSON.stringify(vorher)); // geteilt 163,40
  }
});

test('Aktion mit Code: nur Awake oder 1 Create wird gemessen, nicht geschätzt', async () => {
  const stoerung = (codeSatz) => ({special: true, stoerung: {...SPECIAL.stoerung, codeSatz}});
  for (const [codeSatz, a, c, soll] of [
    [0.05, 3, 1, [`${A} x3 = 11700 EUR`, `${C} x1 = 7600 EUR`]], // 193 gegen 202,35
    [0.2, 3, 1, ['bundle-3x-awake-1x-create x1 = 17040 EUR']],
    [0.3, 4, 0, ['bundle-4x-awake x1 = 14910 EUR']],
    [0.2, 4, 0, [`${A} x4 = 15600 EUR`]], // 170,40 im Set
  ]) {
    const lose = [[A, a], [C, c]].filter(([, n]) => n);
    const set = [[c ? `bundle-${a}x-awake-${c}x-create` : `bundle-${a}x-awake`, 1]];
    for (const vorher of [lose, set]) {
      const l = await beide({...stoerung(codeSatz), vorher, art: 'DiscountCodesUpdate', eingabe: {codes: [CODE]}});
      beideStehen(l, soll, `${a}+${c} mit ${codeSatz} aus ${vorher[0][0]}`);
    }
  }
});

test('Aktion mit Code: ein Markt ohne Festbetrag misst genauso (Österreich)', async () => {
  // Bis 28.12.2026 galt hier ungemessen der Aktionspreis (GB 3+1: 198,80 statt 156,10 £).
  for (const [codeSatz, a, c, soll] of [
    [0.3, 4, 0, ['bundle-4x-awake x1 = 14910 EUR']],
    [0.3, 3, 1, ['bundle-3x-awake-1x-create x1 = 14910 EUR']],
    [0.05, 3, 1, [`${A} x3 = 11700 EUR`, `${C} x1 = 7600 EUR`]],
  ]) {
    const special = {special: true, land: 'AT', stoerung: {...SPECIAL.stoerung, codeSatz}};
    const lose = [[A, a], [C, c]].filter(([, n]) => n);
    const set = [[c ? `bundle-${a}x-awake-${c}x-create` : `bundle-${a}x-awake`, 1]];
    for (const vorher of [lose, set]) {
      const l = await beide({...special, vorher, art: 'DiscountCodesUpdate', eingabe: {codes: [CODE]}});
      beideStehen(l, soll, `${a}+${c} mit ${codeSatz} aus ${vorher[0][0]}`);
    }
    const daneben = await beide({...special, vorher: [...set, [ANDERES, 1]], code: true, art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(ANDERES).id, quantity: 2}]})});
    for (const laden of ['qiblanco', 'kakao']) {
      const kakao = daneben[laden].stand.filter((z) => !z.startsWith(ANDERES));
      assert.deepEqual(kakao, soll, `${laden} ${a}+${c} mit ${codeSatz}, andere Zeile`);
    }
  }
});

test('Aktion mit Code: eine einzelne ausgefallene Abfrage oder Änderung lässt nicht die teurere Form liegen', async () => {
  const faelle = [
    ...[1, 2, 3, 4, 5, 6].map((n) => ({zeilenWirftBei: n})),
    ...[1, 2, 3, 4].map((n) => ({mutationScheitertBei: n})),
  ];
  for (const einmal of faelle) {
    for (const [codes, codeSatz, vorher, soll] of [
      [[CODE], 0.3, [[A, 4]], ['bundle-4x-awake x1 = 14910 EUR']],
      [[CODE], 0.05, [['bundle-4x-awake', 1]], [`${A} x4 = 15600 EUR`]],
      [[TOT], 0.1, [[A, 4]], [`${A} x4 = 15600 EUR`]],
      [[TOT], 0.1, [['bundle-4x-awake', 1]], [`${A} x4 = 15600 EUR`]],
    ]) {
      const l = await beide({special: true, stoerung: {...SPECIAL.stoerung, codeSatz, ...einmal}, vorher, art: 'DiscountCodesUpdate', eingabe: {codes}});
      beideStehen(l, soll, `${codes} ${codeSatz} aus ${vorher[0][0]}, ${JSON.stringify(einmal)}`);
    }
  }
});

test('Aktion mit Code: ist die Einzelpackung ausverkauft, wird kein Set zur Probe gelegt', async () => {
  const stoerung = {...SPECIAL.stoerung, nichtVerfuegbar: [A]};
  const l = await beide({special: true, stoerung, vorher: [[A, 4]], art: 'DiscountCodesUpdate', eingabe: {codes: [TOT]}});
  beideStehen(l, [`${A} x4 = 15600 EUR`], 'toter Code');
  for (const laden of ['qiblanco', 'kakao']) assert.deepEqual(nur(l[laden].log, 'M:'), ['M:code'], laden);
});

test('Aktion: ein Set, das gerade in den Korb kommt, wird gegen die Einzelpackungen gemessen', async () => {
  for (const [handle, soll] of [
    ['bundle-4x-awake', [`${A} x4 = 15600 EUR`]],
    ['bundle-3x-awake-1x-create', [`${A} x3 = 11700 EUR`, `${C} x1 = 7600 EUR`]],
  ]) {
    const eingabe = {lines: [{merchandiseId: vid(handle), quantity: 1}]};
    beideStehen(await beide({...SPECIAL, vorher: [], art: 'LinesAdd', eingabe}), soll, handle);
    // Permalink: der Korb entsteht neu, die Route nennt keine Zeilen.
    const shop = fakeShop({stoerung: SPECIAL.stoerung});
    const result = await shop.cart.create(eingabe);
    await legeKakaoSetZeile({cart: shop.cart, storefront: shop.storefront, env: {}, action: 'LinesAdd', result, aktion: true});
    assert.deepEqual(shop.stand(), soll, `Permalink ${handle}`);
  }
  // Trägt der Markt die Aktion nicht, liegt das Set danach wieder da.
  const ohne = await beide({special: true, vorher: [], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid('bundle-4x-awake'), quantity: 1}]}});
  beideStehen(ohne, ['bundle-4x-awake x1 = 21300 EUR'], 'ohne Rabatt');
  // Andere Ware dazu lässt ein liegendes Set ohne Code in Ruhe.
  const ware = await beide({...SPECIAL, vorher: [['bundle-4x-awake', 1]], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(ANDERES), quantity: 1}]}});
  for (const laden of ['qiblanco', 'kakao']) assert.deepEqual(nur(ware[laden].log, 'M:'), ['M:add'], laden);
});

test('Aktion mit Code nur auf anderer Ware: der ganze Korb entscheidet, auch wenn sie dazukommt oder wegfällt', async () => {
  // Der Code zieht 30 € von zwei anderen Artikeln ab. Geteilt verdrängt die Aktion ihn: 260 statt 243 €.
  const stoerung = {...SPECIAL.stoerung, codeWare: {[ANDERES]: 0.5}};
  const ware = `${ANDERES} x2 = 3000 EUR`;
  for (const [kakao, set, ohneWare] of [
    [[[A, 2], ['mengenrabatt-2x', 1]], 'bundle-2x-awake-2x-create x1 = 21300 EUR', [`${A} x2 = 7800 EUR`, 'mengenrabatt-2x x1 = 12200 EUR']],
    [[['bundle-2x-awake-2x-create', 1]], 'bundle-2x-awake-2x-create x1 = 21300 EUR', [`${A} x2 = 7800 EUR`, 'mengenrabatt-2x x1 = 12200 EUR']],
  ]) {
    const eingabe = {lines: [{merchandiseId: vid(ANDERES), quantity: 2}]};
    const dazu = await beide({special: true, stoerung, vorher: kakao, code: true, art: 'LinesAdd', eingabe});
    beideStehen(dazu, [set, ware].sort(), 'dazu');
    const weg = await beide({special: true, stoerung, vorher: [...kakao, [ANDERES, 2]], code: true, art: 'LinesRemove', eingabe: (s) => ({lineIds: [s.zeile(ANDERES).id]})});
    beideStehen(weg, ohneWare, 'weg');
  }
  // Nur Awake: 213 + 30 € im Set gegen 156 + 60 € einzeln, mit 90 % Nachlass 213 + 6 gegen 216 €.
  for (const [satzWare, soll] of [[0.5, [`${A} x4 = 15600 EUR`, `${ANDERES} x2 = 6000 EUR`]], [0.99, ['bundle-4x-awake x1 = 21300 EUR', `${ANDERES} x2 = 60 EUR`]]]) {
    const l = await beide({special: true, stoerung: {...stoerung, codeWare: {[ANDERES]: satzWare}}, vorher: [[A, 4]], code: true, art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(ANDERES), quantity: 2}]}});
    beideStehen(l, soll.sort(), `nur Awake ${satzWare}`);
  }
});

test('Aktion zu Ende: aus der geteilten Form wird bei der nächsten Aktion wieder das gemischte Set', async () => {
  const l = await beide({vorher: [[A, 2], ['mengenrabatt-2x', 1], [ANDERES, 1]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(ANDERES).id, quantity: 2}]})});
  beideStehen(l, ['bundle-2x-awake-2x-create x1 = 21300 EUR', `${ANDERES} x2 = 6000 EUR`], 'nach der Aktion');
});

test('Vor der Kasse: ein Korb von vor dem Aktionswechsel bekommt die Form, die jetzt gilt, sonst keine Abfrage', async () => {
  const geteilte = [[A, 2], ['mengenrabatt-2x', 1], [ANDERES, 1]];
  const gemischte = [['bundle-2x-awake-2x-create', 1], [ANDERES, 1]];
  for (const [vorher, aktiv, soll, code = false, codeSatz = 0.1] of [
    [geteilte, false, 'bundle-2x-awake-2x-create x1 = 21300 EUR'],
    [gemischte, true, 'mengenrabatt-2x x1 = 12200 EUR'],
    [geteilte, true, null],
    [[[A, 2], [C, 2]], true, 'mengenrabatt-2x x1 = 12200 EUR'],
    [gemischte, false, null],
    [[[A, 4]], true, null],
    [[['bundle-4x-awake', 1]], true, `${A} x4 = 15600 EUR`],
    [[[ANDERES, 1]], false, null],
    [[[A, 4]], false, 'bundle-4x-awake x1 = 21300 EUR'], // der Setpreis, nicht 212,80
    [[[C, 4]], false, null],
    [[[A, 4]], false, 'bundle-4x-awake x1 = 19170 EUR', true], // mit Code 10 % weniger
    // Mit geltendem Code wird das Set gemessen: es bleibt nur, wo es billiger ist.
    [gemischte, true, 'bundle-2x-awake-2x-create x1 = 19170 EUR', true],
    [gemischte, true, 'mengenrabatt-2x x1 = 12200 EUR', true, 0.05],
    [[['bundle-4x-awake', 1]], true, `${A} x4 = 15600 EUR`, true, 0.05],
    [[['bundle-4x-awake', 1]], true, 'bundle-4x-awake x1 = 14910 EUR', true, 0.3],
  ]) {
    const shop = fakeShop({mitZeilen: true, stoerung: {...(aktiv ? SPECIAL.stoerung : {}), codeSatz}});
    shop.lege(vorher, {code});
    const korb = (await shop.cart.updateLines([])).cart;
    const davor = shop.stand();
    shop.log.length = 0;
    await server.kakaoVorDerKasse({cart: shop.cart, storefront: shop.storefront, env: {}, korb, aktion: aktiv});
    if (soll) assert.ok(shop.stand().includes(soll), `${aktiv}: ${shop.stand()}`);
    else assert.deepEqual([shop.stand(), shop.log], [davor, []], `${aktiv} ${JSON.stringify(vorher)}`);
  }
});

test('Nach der Aktion: Einzelpackungen im Korb werden bei der nächsten Aktion wieder das Set', async () => {
  const l = await beide({vorher: [[A, 3]], art: 'LinesUpdate', eingabe: (s) => ({lines: [{id: s.zeile(A).id, quantity: 4}]})});
  assert.deepEqual(l.kakao.stand, ['bundle-4x-awake x1 = 21300 EUR']);
  assert.deepEqual(l.qiblanco.stand, l.kakao.stand);
});

// --- Fertige Sets mit 2 und 3 Packungen (Elina 19.12., Christian 30.12.2026) ---
// Echter Kundenweg vorher: Set-Seite „2 Awake" 122 statt 78 €, 3 Awake 159 statt 117 €.
const KLEINE_SETS = [
  ['bundle-2x-awake', [`${A} x2 = 7800 EUR`]],
  ['bundle-3x-awake', [`${A} x3 = 11700 EUR`]],
  ['bundle-1x-awake-1x-create', [`${A} x1 = 3900 EUR`, `${C} x1 = 7600 EUR`]],
  ['bundle-2x-awake-1x-create', [`${A} x2 = 7800 EUR`, `${C} x1 = 7600 EUR`]],
];

test('Aktion: ein fertiges Set mit 2 oder 3 Packungen kostet je Awake den Aktionspreis, im Korb, per Link und an der Kasse', async () => {
  for (const [handle, soll] of KLEINE_SETS) {
    const eingabe = {lines: [{merchandiseId: vid(handle), quantity: 1}]};
    beideStehen(await beide({...SPECIAL, vorher: [], art: 'LinesAdd', eingabe}), soll, handle);
    const link = fakeShop({stoerung: SPECIAL.stoerung});
    const result = await link.cart.create(eingabe);
    await legeKakaoSetZeile({cart: link.cart, storefront: link.storefront, env: {}, action: 'LinesAdd', result, aktion: true});
    assert.deepEqual(link.stand(), soll, `Permalink ${handle}`);
    const alt = fakeShop({mitZeilen: true, stoerung: SPECIAL.stoerung});
    alt.lege([[handle, 1]]);
    const korb = (await alt.cart.updateLines([])).cart;
    await server.kakaoVorDerKasse({cart: alt.cart, storefront: alt.storefront, env: {}, korb, aktion: true});
    assert.deepEqual(alt.stand(), soll, `Kasse ${handle}`);
  }
  // Ohne laufenden Rabatt im Markt und bei reinem Create bleibt das Set.
  for (const [stoerung, handle, cent] of [[{}, 'bundle-2x-awake', 13680], [SPECIAL.stoerung, 'mengenrabatt-2x', 12200]]) {
    const l = await beide({special: true, stoerung, vorher: [], art: 'LinesAdd', eingabe: {lines: [{merchandiseId: vid(handle), quantity: 1}]}});
    beideStehen(l, [`${handle} x1 = ${cent} EUR`], handle);
  }
});

test('Aktion mit Code: 2 und 3 Packungen liegen in der billigeren Form, egal wann der Code kommt', async () => {
  const set = 'bundle-2x-awake-1x-create';
  const ware = [ANDERES, 1]; // ohne Zeile gäbe es keinen Korb für den Code
  const mitWare = (kakao) => [...kakao, `${ANDERES} x1 = 3000 EUR`].sort();
  const einzeln = mitWare([`${A} x2 = 7800 EUR`, `${C} x1 = 7600 EUR`]);
  for (const [codeSatz, soll] of [[0.05, mitWare([`${set} x1 = 15162 EUR`])], [0.02, einzeln]]) {
    const stoerung = {...SPECIAL.stoerung, codeSatz};
    const eingabe = {lines: [{merchandiseId: vid(set), quantity: 1}]};
    const vorher = await beide({special: true, stoerung, vorher: [ware], code: true, art: 'LinesAdd', eingabe});
    const nachher = await beide({special: true, stoerung, vorher: [[A, 2], [C, 1], ware], art: 'DiscountCodesUpdate', eingabe: {codes: [CODE]}});
    beideStehen(vorher, soll, `${codeSatz} vorher`);
    beideStehen(nachher, soll, `${codeSatz} nachher`);
    const weg = await beide({special: true, stoerung, vorher: [[set, 1], ware], code: true, art: 'DiscountCodesUpdate', eingabe: {codes: []}});
    beideStehen(weg, einzeln, `${codeSatz} Code entfernt`);
  }
});

test('Vor der Kasse nach der Aktion: 2 und 3 einzelne Packungen mit Awake werden wieder das Set, Create bleibt', async () => {
  for (const [vorher, soll, code] of [
    [[[A, 1], [C, 1]], 'bundle-1x-awake-1x-create x1 = 12312 EUR', true],
    [[[A, 2]], 'bundle-2x-awake x1 = 13680 EUR', false],
    [[[C, 2]], null, true],
  ]) {
    const shop = fakeShop({mitZeilen: true});
    shop.lege(vorher, {code});
    const korb = (await shop.cart.updateLines([])).cart;
    const davor = shop.stand();
    await server.kakaoVorDerKasse({cart: shop.cart, storefront: shop.storefront, env: {}, korb, aktion: false});
    assert.deepEqual(shop.stand(), soll ? [soll] : davor);
  }
});

test('Aktion mit Code in umgerechneter Währung: auch ab 4 Packungen entscheidet die Messung', async () => {
  const ware = [ANDERES, 1];
  const summe = (stand) => stand.reduce((n, z) => n + Number(/= (\d+) /.exec(z)[1]), 0);
  for (const codeSatz of [0.3, 0.1, 0.02]) {
    const stoerung = {aktionCent: 41000, codeSatz};
    const l = await beide({land: 'SE', special: true, stoerung, vorher: [[A, 3], [C, 1], ware], art: 'DiscountCodesUpdate', eingabe: {codes: [CODE]}});
    const shop = fakeShop({land: 'SE', stoerung});
    shop.lege([['bundle-3x-awake-1x-create', 1], ware], {code: true});
    const set = summe(shop.stand());
    shop.lege([[A, 3], [C, 1], ware], {code: true});
    assert.equal(summe(l.kakao.stand), Math.min(set, summe(shop.stand())), `${codeSatz}`);
    assert.deepEqual(l.qiblanco.stand, l.kakao.stand);
  }
});

test('Aktion: kommt eine Zeile an und nur die Antwort geht verloren, liegt nichts doppelt', async () => {
  for (const mitZeilen of [true, false]) {
    const shop = fakeShop({mitZeilen, stoerung: {...SPECIAL.stoerung, addAntwortFehlt: 1}});
    shop.lege([['bundle-2x-awake-2x-create', 1]]);
    const korb = (await shop.cart.updateLines([])).cart;
    await legeKakaoSetZeile({cart: shop.cart, storefront: shop.storefront, env: {}, action: 'LinesAdd', result: {cart: korb}, aktion: true});
    assert.deepEqual(shop.stand().sort(), [`${A} x2 = 7800 EUR`, 'mengenrabatt-2x x1 = 12200 EUR'].sort());
  }
});
