// Hermetische Tests der SEO-Nachtraege vom 2026-08-15 (Auftrag
// 20260815-seo-reflexion-lowhigh-hanging-fruits):
//   - hreflang-Gegenrichtung zur US-Startseite  (app/lib/hreflang.js)
//   - Product-Auszeichnung der Produktseiten    (app/lib/produkt-schema.js)
//   - Index-Hygiene der Produkt-Handles         (app/lib/seo.js)
// node:test/node:assert sind Bordmittel, KEIN Netz, kein neuer Runner.
// Ausfuehren: node --test test/seo-hreflang-produkt.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {setzePreismodus} from '../app/lib/preismodus.js';
// Die Fixturen dieser Datei sind NETTO-Basispreise (Shop-Zustand bis zum Kipp
// 2026-10-09). Seit dem Kipp ist PREISMODUS_VORGABE 'brutto'; der Netto-Pfad
// bleibt als Rueckbau-Weg im Code und wird hier gepinnt. Brutto: preismodus.test.mjs.
setzePreismodus('netto');

import {HREFLANG_PAARE} from '../app/lib/shop-switch.js';
import {
  DACH_ORIGIN,
  SEITEN_PAARE,
  US_ORIGIN,
  hreflangLinks,
  normalisiere,
} from '../app/lib/hreflang.js';
import {produktSchema, OHNE_PREIS_NACHWEIS} from '../app/lib/produkt-schema.js';
import {
  NICHT_INDEXIERBARE_PRODUKTE,
  istNichtIndexierbaresProdukt,
} from '../app/lib/seo.js';

// --- hreflang: dieselbe Renderfalle wie beim Canonical ----------------------
// Ohne `tagName` rendert react-router-7 den Descriptor als <meta ...> statt
// als <link> — im Quelltext kaum zu unterscheiden, für Suchmaschinen
// wirkungslos. isValidMetaTag des Routers akzeptiert genau /^(meta|link)$/.
test('hreflangLinks tragen tagName=link (sonst rendert react-router <meta>)', () => {
  const links = hreflangLinks('/');
  assert.equal(links.length, 3);
  for (const l of links) {
    assert.equal(l.tagName, 'link');
    assert.match(l.tagName, /^(meta|link)$/);
    assert.equal(l.rel, 'alternate');
    assert.ok(l.hrefLang, 'hrefLang fehlt');
    assert.ok(l.href.startsWith('https://'), 'href muss absolut sein');
  }
});

// --- Der eigentliche Befund: Gegenseitigkeit --------------------------------
// Die US-Startseite liefert seit jeher exakt diese drei Angaben aus. Google
// verwirft eine hreflang-Gruppe vollständig, wenn die Gegenseite sie nicht
// bestaetigt — die DACH-Seite MUSS deshalb wortgleich dieselbe Menge nennen.
test('Startseite spiegelt die drei Angaben der US-Seite exakt', () => {
  const nach = Object.fromEntries(
    hreflangLinks('/').map((l) => [l.hrefLang, l.href]),
  );
  assert.deepEqual(nach, {
    en: `${US_ORIGIN}/`,
    de: `${DACH_ORIGIN}/`,
    'x-default': `${US_ORIGIN}/`,
  });
});

test('x-default zeigt auf dieselbe Seite wie en (sonst Widerspruch in der Gruppe)', () => {
  const nach = Object.fromEntries(
    hreflangLinks('/').map((l) => [l.hrefLang, l.href]),
  );
  assert.equal(nach['x-default'], nach.en);
});

// Sprachcode, nicht Sprache-Land: `de-DE` würde Oesterreich und die Schweiz
// aus der Auszeichnung werfen, obwohl die DACH-Seite sie mitbedient.
test('deutscher Zweig ist der reine Sprachcode, nicht de-DE', () => {
  assert.ok(hreflangLinks('/').some((l) => l.hrefLang === 'de'));
  assert.ok(!hreflangLinks('/').some((l) => l.hrefLang === 'de-DE'));
});

// --- Die Aufnahmebedingung ist der Schutz vor Wirkungslosigkeit -------------
// Ein Paar ohne Gegenrichtung ist nicht halb so gut, sondern wirkungslos.
//
// BIS 2026-09-04 stand hier `assert.deepEqual(Object.keys(SEITEN_PAARE), ['/'])`
// — richtig gemessen und bewusst so gebaut: das US-Theme lieferte auf keiner
// Innenseite ein hreflang, also durfte hier nur die Startseite stehen.
// Seit s05 liefert es 20 Paare aus DERSELBEN Quelle (shop-mapping.yaml).
// Der alte Test war damit kein Schutz mehr, sondern nur noch die Konservierung
// eines überholten Zustands. Ersetzt wird er NICHT durch Nachziehen der Zahl
// (eine gepinnte Zahl wäre beim nächsten Paar wieder falsch), sondern durch
// die EIGENSCHAFT, die den Schutz eigentlich trägt:
//   - die Tabelle wird NICHT von Hand erweitert, sie IST die generierte Karte,
//   - und Seiten, die auf noindex stehen, duerfen NICHT darin vorkommen.
test('Paar-Tabelle ist die generierte Karte, keine Handpflege', () => {
  assert.equal(SEITEN_PAARE, HREFLANG_PAARE);
});

// Der Schutz mit Zähnen: ein hreflang, das als deutsche Fassung eine
// noindex-Seite benennt, benennt eine Fassung, die Google nicht indexieren
// darf. Diese fünf sind am 2026-09-04 live als noindex gemessen worden und
// stehen darum in shop-mapping.yaml auf `hreflang: false`. Trägt sie jemand
// nach, ohne das noindex zu entfernen, fällt dieser Test.
test('noindex-Seiten stehen NICHT in der hreflang-Tabelle', () => {
  for (const pfad of [
    '/pages/linkseite',
    '/pages/partner',
    '/pages/pre-access',
    '/pages/qibracelet',
    '/pages/qihome-air',
  ]) {
    assert.equal(SEITEN_PAARE[pfad], undefined, `${pfad} trägt noindex`);
    assert.deepEqual(hreflangLinks(pfad), [], `${pfad} darf nichts ausgeben`);
  }
});

// Mehrdeutigkeit: zwei DE-Generationen zeigen auf EIN US-Produkt. Der
// Umschalter darf das (Hinweg eindeutig), eine hreflang-Gruppe nicht.
test('mehrdeutige Paare (reverse:false) fallen heraus', () => {
  assert.equal(SEITEN_PAARE['/products/qione-1'], undefined);
  assert.deepEqual(hreflangLinks('/products/qione-1'), []);
});

// Die Paare, um derentwillen s05 gebaut wurde — die gemessene
// Kannibalisierung lag auf den Produktseiten.
test('die belegten Produkt- und Studienpaare sind ausgezeichnet', () => {
  assert.equal(SEITEN_PAARE['/products/qione-2-pro'], '/products/qione');
  assert.equal(SEITEN_PAARE['/products/qihome-air'], '/products/qihome');
  // Necklace 1 raus (29.11.2026): qione-kette leitet auf necklace-2 und faellt aus der hreflang-Gruppe,
  // das Paar necklace-2 <-> necklace-2 trägt sie (beide indexierbar, canonical auf sich selbst).
  assert.equal(SEITEN_PAARE['/products/qione-kette'], undefined);
  assert.equal(SEITEN_PAARE['/products/necklace-2'], '/products/necklace-2');
  assert.equal(SEITEN_PAARE['/pages/studien'], '/pages/studies');
});

// Crystal-Spiegel (seit 17.10.2026): die DE-Seiten kanonisieren auf
// crystal-cacao.com und stehen in KEINER hreflang-Gruppe. Bis 2026-11-10 fuehrte
// der SSoT beide Paare hreflang-tauglich, und das US-Snippet nannte sie als
// deutsche Fassung - einseitig (K2-Befund us:hreflang W43-W46, Job
// seo-2026-w43-k2-hreflang-gegenseitigkeit-zwi). Seitdem `hreflang: false`.
test('fremd-kanonische Crystal-Spiegel-Seiten stehen in keiner hreflang-Gruppe', () => {
  for (const pfad of ['/products/crystal-cacao-awake', '/products/crystal-cacao-create']) {
    assert.equal(SEITEN_PAARE[pfad], undefined, `${pfad} kanonisiert fremd`);
    assert.deepEqual(hreflangLinks(pfad), [], `${pfad} darf nichts ausgeben`);
  }
});

test('ausgezeichneter Pfad nennt beide Seiten absolut und gegenseitig', () => {
  const nach = Object.fromEntries(
    hreflangLinks('/products/qione-2-pro').map((l) => [l.hrefLang, l.href]),
  );
  assert.deepEqual(nach, {
    en: `${US_ORIGIN}/products/qione`,
    de: `${DACH_ORIGIN}/products/qione-2-pro`,
    'x-default': `${US_ORIGIN}/products/qione`,
  });
});

test('unbekannter Pfad ergibt KEINE geratene Zuordnung', () => {
  assert.deepEqual(hreflangLinks('/products/gibt-es-nicht'), []);
  assert.deepEqual(hreflangLinks('/pages/irgendwas'), []);
});

test('normalisiere trimmt Query, Hash und Schluss-Slash', () => {
  assert.equal(normalisiere('/pages/x/'), '/pages/x');
  assert.equal(normalisiere('/pages/x?a=1'), '/pages/x');
  assert.equal(normalisiere('/pages/x#y'), '/pages/x');
  assert.equal(normalisiere('/'), '/');
  assert.equal(normalisiere(''), '/');
});

// --- Index-Hygiene der Produkte --------------------------------------------
test('die sechs am 2026-08-15 belegten Handles stehen auf der Liste', () => {
  for (const handle of [
    'test-page-crystal-cacao®-create-spater-wieder-loschen',
    'crystal-cacao-adfiefiale',
    '8kendiw34hd',
    'pjdz538hgs0',
    'aw783hfn',
    '37cr378n',
  ]) {
    assert.ok(
      istNichtIndexierbaresProdukt(handle),
      `${handle} fehlt in NICHT_INDEXIERBARE_PRODUKTE`,
    );
  }
});

// Gegenrichtung: die Liste darf keine Seite treffen, die man kaufen kann.
// Genau das ist ihr Aufnahme-Kriterium, und ohne diesen Test wäre ein
// versehentlich zuviel eingetragener Handle von außen nicht zu bemerken.
test('kaufbare Produkte bleiben indexierbar', () => {
  for (const handle of [
    'qione-2-pro',
    'qibracelet',
    'qihome-air',
    'qione-kette',
    'crystal-cacao-awake',
    'crystal-cacao-create',
    'bundle-2x-awake',
    'mengenrabatt-3x-create',
    'broschure',
    'qione-1',
  ]) {
    assert.ok(
      !istNichtIndexierbaresProdukt(handle),
      `${handle} darf NICHT auf der Liste stehen`,
    );
  }
});

test('die drei Bestands-Bundles sind beim Zusammenlegen nicht verloren gegangen', () => {
  for (const handle of [
    'bundle-fundament',
    'bundle-unabhangig',
    'bundle-erholungs-residenz',
  ]) {
    assert.ok(NICHT_INDEXIERBARE_PRODUKTE.includes(handle), handle);
  }
});

test('istNichtIndexierbaresProdukt verträgt undefined', () => {
  assert.equal(istNichtIndexierbaresProdukt(undefined), false);
  assert.equal(istNichtIndexierbaresProdukt(''), false);
});

// --- Product-Auszeichnung ---------------------------------------------------
const PRODUKT = {
  handle: 'qione-2-pro',
  title: 'QiOne® 2 Pro',
  description: 'Schutz  im\nAlltag.',
  images: {nodes: [{url: 'https://cdn.example/1.webp'}, {url: null}]},
  selectedOrFirstAvailableVariant: {
    availableForSale: true,
    sku: 'QO2P',
    price: {amount: '1290.00', currencyCode: 'EUR'},
  },
};

test('Product-Knoten trägt die tragenden Felder', () => {
  const s = produktSchema(PRODUKT);
  assert.equal(s['@type'], 'Product');
  assert.equal(s.name, 'QiOne® 2 Pro');
  assert.equal(s.url, 'https://qiblanco.com/products/qione-2-pro');
  // BRUTTO, nicht der Netto-Betrag der API: 1290,00 x 1,19 = 1535,10 = Kasse
  // (seit 2026-10-04 auf den Cent, kassenAnzeige; davor aufgerundet 1536).
  // Ein Suchergebnis, das weniger nennt als die Seite verlangt, ist
  // irrefuehrend — das war der Live-Defekt vom 2026-08-15.
  assert.equal(s.offers.price, '1535.10');
  assert.equal(s.offers.priceCurrency, 'EUR');
  assert.equal(s.offers.availability, 'https://schema.org/InStock');
  assert.equal(s.sku, 'QO2P');
  assert.deepEqual(s.image, ['https://cdn.example/1.webp']);
  assert.equal(s.description, 'Schutz im Alltag.');
});

test('ausverkauft wird als OutOfStock ausgezeichnet', () => {
  const s = produktSchema({
    ...PRODUKT,
    selectedOrFirstAvailableVariant: {
      ...PRODUKT.selectedOrFirstAvailableVariant,
      availableForSale: false,
    },
  });
  assert.equal(s.offers.availability, 'https://schema.org/OutOfStock');
});

test('gepflegtes seo.description hat Vorrang vor dem Produkttext', () => {
  const s = produktSchema({...PRODUKT, seo: {description: 'Gepflegt.'}});
  assert.equal(s.description, 'Gepflegt.');
});

// Lieber gar kein Knoten als ein unvollständiger: ein fehlerhaftes Element
// steht dauerhaft in der Search Console, ein fehlendes bewirkt nur nichts.
test('ohne Preis entsteht KEIN Knoten', () => {
  assert.equal(
    produktSchema({...PRODUKT, selectedOrFirstAvailableVariant: {}}),
    null,
  );
  assert.equal(produktSchema({...PRODUKT, selectedOrFirstAvailableVariant: undefined}), null);
});

test('ohne Handle oder Titel entsteht KEIN Knoten', () => {
  assert.equal(produktSchema({...PRODUKT, handle: undefined}), null);
  assert.equal(produktSchema({...PRODUKT, title: ''}), null);
  assert.equal(produktSchema(undefined), null);
});

// Erfundene Sterne sind ein Richtlinienverstoss mit Domain-weiter Wirkung.
// Solange keine Produktbewertungen erhoben werden, darf das Feld nicht
// entstehen — auch nicht "vorsorglich" aus einer fremden Quelle.
test('KEINE erfundene aggregateRating/review-Auszeichnung', () => {
  const s = produktSchema(PRODUKT);
  assert.equal(s.aggregateRating, undefined);
  assert.equal(s.review, undefined);
});

test('KEINE geratene GTIN/MPN', () => {
  const s = produktSchema(PRODUKT);
  assert.equal(s.gtin, undefined);
  assert.equal(s.gtin13, undefined);
  assert.equal(s.mpn, undefined);
});

// --- Preis ist der BRUTTO-Anzeigewert (Live-Defekt 2026-08-15) -------------
// Shopify speichert auf den EUR-Maerkten NETTO. Die erste Fassung schrieb den
// API-Betrag ungeprueft ins Schema: 913,45 statt der 1.087,- EUR, die die
// Seite zeigt. Diese Tests halten die Umrechnung fest.
test('EUR-Preis wird als Brutto ausgezeichnet (19 %)', () => {
  const s = produktSchema({
    handle: 'qione-2-pro',
    title: 'QiOne® 2 Pro',
    selectedOrFirstAvailableVariant: {
      availableForSale: true,
      price: {amount: '913.45', currencyCode: 'EUR'},
    },
  });
  // Netto-Rueckbau-Weg: 913,45 x 1,19 auf den Cent, wie die Kasse (seit s09
  // ohne DE-1-Cent-Notbehelf). Live (Brutto-Modus) steht der Preis selbst ganz.
  assert.equal(s.offers.price, '1087.01');
});

test('Kakao trägt den ermaessigten Satz (7 %), nicht 19 %', () => {
  const s = produktSchema({
    handle: 'crystal-cacao-awake',
    title: 'Crystal Cacao® Awake',
    selectedOrFirstAvailableVariant: {
      availableForSale: true,
      price: {amount: '66.38', currencyCode: 'EUR'},
    },
  });
  // 66,38 x 1,07 = 71,03 = Kasse (seit 2026-10-04 auf den Cent, s03; davor
  // aufgerundet 72). Mit 19 % wären es 78,99 — der Kanon kennt den
  // Unterschied, eine eigene Umrechnung an dieser Stelle würde ihn verlieren.
  assert.equal(s.offers.price, '71.03');
});

test('Nicht-EUR-Maerkte liefern bereits den Endbetrag (kein MwSt-Aufschlag)', () => {
  const s = produktSchema({
    handle: 'qione-2-pro',
    title: 'QiOne® 2 Pro',
    selectedOrFirstAvailableVariant: {
      availableForSale: true,
      price: {amount: '1048.00', currencyCode: 'CHF'},
    },
  });
  assert.equal(s.offers.price, '1048');
  assert.equal(s.offers.priceCurrency, 'CHF');
});

test('unbrauchbarer Betrag ergibt KEINEN Knoten', () => {
  for (const amount of [undefined, null, '', 'abc']) {
    assert.equal(
      produktSchema({
        handle: 'x',
        title: 'X',
        selectedOrFirstAvailableVariant: {price: {amount, currencyCode: 'EUR'}},
      }),
      null,
      `amount=${String(amount)} haette keinen Knoten ergeben duerfen`,
    );
  }
});

// --- Kein Knoten ohne Preis-Nachweis (Messung 2026-08-15) ------------------
// Auf diesen fuenf Seiten stimmt der angezeigte Preis nicht mit dem
// Kanon-Wert ueberein (crystal-cacao-angebot: Seite 85,- EUR gegen Kanon 76)
// bzw. war gar kein Preis-Element auffindbar. Solange das ungeklaert ist,
// darf dort KEIN Preis ausgezeichnet werden.
test('Seiten ohne Preis-Nachweis bekommen KEINEN Product-Knoten', () => {
  for (const handle of OHNE_PREIS_NACHWEIS) {
    assert.equal(
      produktSchema({
        handle,
        title: 'Irgendein Titel',
        selectedOrFirstAvailableVariant: {
          availableForSale: true,
          price: {amount: '71.03', currencyCode: 'EUR'},
        },
      }),
      null,
      `${handle}: darf keinen Knoten bekommen`,
    );
  }
});

// Gegenrichtung: die Sperre darf die belegten Seiten nicht mitnehmen.
test('die belegten Produktseiten behalten ihren Knoten', () => {
  for (const handle of ['qione-2-pro', 'qibracelet', 'qihome-air', 'qione-kette',
                        'crystal-cacao-awake', 'crystal-cacao-create', 'qione-1']) {
    assert.ok(
      produktSchema({
        handle,
        title: 'T',
        selectedOrFirstAvailableVariant: {
          availableForSale: true,
          price: {amount: '100.00', currencyCode: 'EUR'},
        },
      }),
      `${handle}: haette einen Knoten behalten müssen`,
    );
  }
});
