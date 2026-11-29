/*
 * Reine Regeln der Alpha-Vorlage (alpha-vorlage-logik.js), ohne Build:
 *   node --test app/components/product-pages/alpha-vorlage-logik.test.mjs
 * ALPHA_VORLAGE_LOGIK=<pfad> prüft eine Kopie (Mutationsmatrix des Grossjobs
 * 20261027-…-apple-konfigurator-…-ab, s05: jeder Mutant muss hier rot werden).
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {dirname, join, resolve} from 'node:path';

const HIER = dirname(fileURLToPath(import.meta.url));
const ZIEL = process.env.ALPHA_VORLAGE_LOGIK
  ? resolve(process.env.ALPHA_VORLAGE_LOGIK)
  : join(HIER, 'alpha-vorlage-logik.js');
const L = await import(pathToFileURL(ZIEL).href);

const v = (id, title, opts, frei = true) => ({
  id,
  title,
  availableForSale: frei,
  selectedOptions: opts,
  price: {amount: '1326.05', currencyCode: 'EUR'},
});

// QiBracelet wie in Shopify am 28.10.2026: eine Option „Größe“, drei Werte.
const S = v('gid://v/S', 'S – 17', [{name: 'Größe', value: 'S – 17'}]);
const M = v('gid://v/M', 'M – 19', [{name: 'Größe', value: 'M – 19'}]);
const Lg = v('gid://v/L', 'L – 21', [{name: 'Größe', value: 'L – 21'}], false);
const ARMBAND = {
  options: [
    {
      name: 'Größe',
      optionValues: [
        {name: 'S – 17', firstSelectableVariant: S},
        {name: 'M – 19', firstSelectableVariant: M},
        {name: 'L – 21', firstSelectableVariant: Lg},
      ],
    },
  ],
  selectedOrFirstAvailableVariant: S,
  adjacentVariants: [M, Lg],
};
// QiOne® 2 Pro / QiHome® Air: nur „Default Title“.
const EINS = v('gid://v/1', 'Default Title', [{name: 'Title', value: 'Default Title'}]);
const EINZEL = {
  options: [{name: 'Title', optionValues: [{name: 'Default Title', firstSelectableVariant: EINS}]}],
  selectedOrFirstAvailableVariant: EINS,
  adjacentVariants: [],
};

test('variantenOptionen: Größen des Armbands, Default Title entfällt', () => {
  const o = L.variantenOptionen(ARMBAND);
  assert.equal(o.length, 1);
  assert.equal(o[0].name, 'Größe');
  assert.deepEqual(o[0].werte.map((w) => w.name), ['S – 17', 'M – 19', 'L – 21']);
  assert.deepEqual(o[0].werte.map((w) => w.verfuegbar), [true, true, false]);
  assert.deepEqual(L.variantenOptionen(EINZEL), []);
  assert.deepEqual(L.variantenOptionen(null), []);
  // Eine Option mit nur EINEM echten Wert ist keine Wahl: kein Schritt.
  const einWert = {options: [{name: 'Farbe', optionValues: [{name: 'Gold', firstSelectableVariant: EINS}]}]};
  assert.deepEqual(L.variantenOptionen(einWert), []);
});

test('startWahl: Auswahl der Startvariante', () => {
  assert.deepEqual(L.startWahl(ARMBAND), {Größe: 'S – 17'});
  assert.deepEqual(L.startWahl({}), {});
});

test('varianteZurWahl: passende Variante, sonst null; ohne Option die Startvariante', () => {
  assert.equal(L.varianteZurWahl(ARMBAND, {Größe: 'M – 19'}).id, 'gid://v/M');
  assert.equal(L.varianteZurWahl(ARMBAND, {Größe: 'L – 21'}).id, 'gid://v/L');
  assert.equal(L.varianteZurWahl(ARMBAND, {Größe: 'XL'}), null);
  assert.equal(L.varianteZurWahl(EINZEL, {}).id, 'gid://v/1');
});

test('ratenAngebot: nur DE, nur EUR, ab 500 €, Hausformel ceil/12', () => {
  assert.deepEqual(L.ratenAngebot({brutto: 1087, waehrung: 'EUR', land: 'DE'}), {
    anzahl: 12,
    rate: 91,
    text: '91 €',
  });
  assert.equal(L.ratenAngebot({brutto: 4983, land: 'DE'}).rate, 416);
  assert.equal(L.ratenAngebot({brutto: 1087, land: 'AT'}), null);
  assert.equal(L.ratenAngebot({brutto: 1087, waehrung: 'CHF', land: 'DE'}), null);
  assert.equal(L.ratenAngebot({brutto: 499, land: 'DE'}), null);
});

test('bezahlOptionen + mitRate: Platzhalter ersetzt, ohne Angebot nur direkt', () => {
  const opts = [
    {id: 'direkt', titel: 'Direkt bezahlen', zeile: 'Einmal zahlen, fertig.'},
    {id: 'paypal', titel: 'PayPal Ratenzahlung', zeile: '12 × {rate12} € im Monat'},
    {id: 'klarna', titel: 'Klarna Ratenzahlung', zeile: '12 × {rate} € im Monat'},
  ];
  const an = L.ratenAngebot({brutto: 1087, land: 'DE'});
  const mit = L.bezahlOptionen(opts, an);
  assert.deepEqual(mit.map((o) => o.id), ['direkt', 'paypal', 'klarna']);
  assert.equal(mit[1].zeile, '12 × 91 € im Monat');
  assert.equal(mit[2].zeile, '12 × 91 € im Monat');
  assert.deepEqual(L.bezahlOptionen(opts, null).map((o) => o.id), ['direkt']);
  assert.equal(L.mitRate('ohne Platzhalter', an), 'ohne Platzhalter');
  assert.equal(L.mitRate('{rate} €', null), '{rate} €');
});

test('zusammenfassung: Posten, Summe, Rate der Summe nur bei Raten', () => {
  const k = {name: '45 cm Kette aus Chirurgenstahl'};
  const z = L.zusammenfassung({
    name: 'QiOne® 2 Pro',
    variante: EINS,
    hauptPreis: 1087,
    kette: k,
    kettePreis: 94,
    zahlart: 'paypal',
    land: 'DE',
  });
  assert.deepEqual(z.posten.map((p) => p.name), ['QiOne® 2 Pro', '45 cm Kette aus Chirurgenstahl']);
  assert.equal(z.summe, 1181);
  assert.equal(z.rate.rate, 99);
  const d = L.zusammenfassung({name: 'QiBracelet®', variante: M, hauptPreis: 1578, land: 'DE'});
  assert.equal(d.posten[0].name, 'QiBracelet® · M – 19');
  assert.equal(d.summe, 1578);
  assert.equal(d.rate, null);
  // Anzeigename (VARIANTE.namen, s08): ein Maßsystem, „S“ statt „S – 17“.
  const n = L.zusammenfassung({name: 'QiBracelet®', variante: M, varianteName: 'M', hauptPreis: 1578, land: 'DE'});
  assert.equal(n.posten[0].name, 'QiBracelet® · M');
  // Bezahlart „raten“ (s04-Schema direkt/raten) trägt die Rate wie paypal/klarna.
  const r = L.zusammenfassung({name: 'QiBracelet®', variante: M, hauptPreis: 1578, zahlart: 'raten', land: 'DE'});
  assert.equal(r.rate.rate, 132);
});

test('boxInhalt: feste Teile, die Kette nur wenn gewählt', () => {
  assert.deepEqual(L.boxInhalt(['QiOne® 2 Pro', 'Baumwollband', ' ']), ['QiOne® 2 Pro', 'Baumwollband']);
  assert.deepEqual(L.boxInhalt(['QiOne® 2 Pro'], {box: '45 cm - Kette aus Chirurgenstahl'}), [
    'QiOne® 2 Pro',
    '45 cm - Kette aus Chirurgenstahl',
  ]);
  assert.deepEqual(L.boxInhalt(null), []);
});

test('mitBreite + laengeCm', () => {
  assert.equal(L.mitBreite('https://x/a.jpg?v=1', 600), 'https://x/a.jpg?v=1&width=600');
  assert.equal(L.mitBreite('https://x/a.jpg', 600), 'https://x/a.jpg?width=600');
  assert.equal(L.laengeCm('S - 45cm'), 45);
  assert.equal(L.laengeCm('XL - 75 cm'), 75);
  assert.equal(L.laengeCm('Default Title'), null);
});

test('kettenKacheln: nur kaufbare Längen, kurz nach lang', () => {
  const kette = {
    variants: {
      nodes: [
        v('k60', 'L - 60 cm', []),
        v('k40', 'XS - 40 cm', []),
        v('k50', 'M - 50 cm', [], false),
        v('k45', 'S - 45cm', []),
      ],
    },
  };
  const texte = {name: (cm) => `${cm} cm Kette`, box: (cm) => `${cm} cm - Kette`};
  const k = L.kettenKacheln(kette, 'stahl', texte);
  assert.deepEqual(k.map((x) => x.cm), [40, 45, 60]);
  assert.equal(k[0].schluessel, 'stahl-40');
  assert.equal(k[1].box, '45 cm - Kette');
  assert.deepEqual(L.kettenKacheln(null, 'stahl', texte), []);
});

test('warenkorbZeilen: Gerät zuerst, Kette danach, ohne kaufbares Gerät leer', () => {
  const z = L.warenkorbZeilen(EINS, {variante: {id: 'k45'}});
  assert.deepEqual(z.map((x) => x.merchandiseId), ['gid://v/1', 'k45']);
  assert.deepEqual(L.warenkorbZeilen(EINS).map((x) => x.merchandiseId), ['gid://v/1']);
  assert.deepEqual(L.warenkorbZeilen(Lg), []);
  assert.deepEqual(L.warenkorbZeilen(null), []);
});

test('schrittAbschnitt: Name für die cookielose Zählung', () => {
  assert.equal(L.schrittAbschnitt('bezahlart'), 'konfig-bezahlart');
  assert.match(L.schrittAbschnitt('was ist drin?'), /^[A-Za-z0-9_.:-]{1,64}$/);
});

test('faqSichtbar: Rate live einsetzen, ohne Angebot die Raten-Frage weglassen', () => {
  const fragen = [
    {f: 'Welche Größe?', a: 'Miss die Breite.'},
    {f: 'Wie zahle ich in Raten?', a: '12 Monatsraten à {rate12} €.'},
    {f: '', a: 'leer'},
  ];
  const an = L.ratenAngebot({brutto: 1578, waehrung: 'EUR', land: 'DE'});
  const mit = L.faqSichtbar(fragen, an);
  assert.equal(mit.length, 2);
  assert.equal(mit[1].a, '12 Monatsraten à 132 €.');
  const ohne = L.faqSichtbar(fragen, null);
  assert.deepEqual(ohne.map((x) => x.f), ['Welche Größe?']);
  assert.ok(!JSON.stringify(ohne).includes('{rate'));
});

test('auswahlAngebot: Rate aus Gerät + Kette, nicht nur aus dem Gerät (Z3 29.10.)', () => {
  // QiOne® 2 Pro 1.087 € allein -> 91 €; mit 60-cm-Kette 94 € -> 1.181 € -> 99 €.
  assert.equal(L.auswahlAngebot({hauptPreis: 1087, land: 'DE'}).rate, 91);
  assert.equal(L.auswahlAngebot({hauptPreis: 1087, kettePreis: 94, land: 'DE'}).rate, 99);
  assert.equal(
    L.auswahlAngebot({hauptPreis: 1087, kettePreis: 94, land: 'DE'}).rate,
    L.zusammenfassung({name: 'Q', hauptPreis: 1087, kette: {name: 'K'}, kettePreis: 94, zahlart: 'paypal', land: 'DE'}).rate.rate,
  );
  // Unter 500 € allein, mit Kette darüber: erst dann ein Angebot.
  assert.equal(L.auswahlAngebot({hauptPreis: 450, land: 'DE'}), null);
  assert.equal(L.auswahlAngebot({hauptPreis: 450, kettePreis: 94, land: 'DE'}).rate, 46);
  assert.equal(L.auswahlAngebot({hauptPreis: 1087, kettePreis: 94, land: 'AT'}), null);
});

test('boxKacheln: nur Teile mit Name und Bild, nie eine Textzeile', () => {
  const band = {name: 'Baumwollband', bild: {url: '/b.webp', alt: 'Baumwollband'}};
  assert.deepEqual(L.boxKacheln([band]), [{schluessel: 'teil-1', ...band}]);
  assert.deepEqual(L.boxKacheln(['Baumwollband, damit du ihn sofort trägst']), []);
  assert.deepEqual(L.boxKacheln([{name: 'Ohne Bild'}]), []);
  assert.deepEqual(L.boxKacheln(null), []);
});

test('Kette im Set (s13-r3): alle Längen mit Lieferbarkeit, Vorwahl, Zeilenattribut', () => {
  const kette = {
    variants: {
      nodes: [
        v('k60', 'L - 60 cm', []),
        v('k40', 'XS - 40 cm', []),
        v('k50', 'M - 50 cm', [], false),
        v('k75', 'XL - 75 cm', [], false),
        v('k45', 'S - 45cm', []),
      ],
    },
  };
  const k = L.laengenKacheln(kette);
  assert.deepEqual(k.map((x) => x.cm), [40, 45, 50, 60, 75]);
  assert.deepEqual(k.filter((x) => !x.verfuegbar).map((x) => x.cm), [50, 75]);
  assert.equal(L.startLaenge(k, 60), 60);
  // gewünschte Länge ausverkauft: die erste lieferbare
  assert.equal(L.startLaenge(k, 50), 40);
  assert.equal(L.startLaenge([], 60), null);
  assert.deepEqual(L.laengenAttribut(60), [{key: 'Kettenlänge', value: '60 cm'}]);
  assert.equal(L.laengenAttribut(null), null);
  const z = L.warenkorbZeilen(EINS, null, L.laengenAttribut(45));
  assert.deepEqual(z[0].attributes, [{key: 'Kettenlänge', value: '45 cm'}]);
  // ohne Attribut: Zeile wie bisher, kein leeres Feld
  assert.equal('attributes' in L.warenkorbZeilen(EINS)[0], false);
});

test('BF-Deal (EL-20261112-5f5fab2e): nurLieferbar blendet ausverkaufte Längen aus, Nachschub bringt sie zurück', () => {
  const v = (id, title, _opts, frei = true) => ({id, title, availableForSale: frei});
  const kette = (m50, m75) => ({
    variants: {
      nodes: [
        v('k40', 'XS - 40 cm', []),
        v('k45', 'S - 45cm', []),
        v('k50', 'M - 50 cm', [], m50),
        v('k60', 'L - 60 cm', []),
        v('k75', 'XL - 75 cm', [], m75),
      ],
    },
  });
  const heute = L.laengenKacheln(kette(false, false), [], {nurLieferbar: true});
  assert.deepEqual(heute.map((x) => x.cm), [40, 45, 60]);
  assert.ok(heute.every((x) => x.verfuegbar));
  // Nachschub für M: die Länge ist ohne Codeänderung wieder da.
  assert.deepEqual(L.laengenKacheln(kette(true, false), [], {nurLieferbar: true}).map((x) => x.cm), [40, 45, 50, 60]);
  // ohne Schalter wie bisher: alle Längen, ausverkaufte sichtbar
  assert.deepEqual(L.laengenKacheln(kette(false, false)).map((x) => x.cm), [40, 45, 50, 60, 75]);
  // Vorwahl auf eine ausgeblendete Länge: die erste lieferbare
  assert.equal(L.startLaenge(heute, 50), 40);
});

test('Kette im Set (s13-r3): ohne Kettendaten die Längen der Datenstelle, alle wählbar', () => {
  // Abfrage gescheitert oder Kette im Markt nicht veröffentlicht: das Set
  // darf nicht ohne Längenwahl in den Warenkorb.
  for (const leer of [null, {variants: {nodes: []}}]) {
    const k = L.laengenKacheln(leer, ['75', '40', '60']);
    assert.deepEqual(k.map((x) => x.cm), [40, 60, 75]);
    assert.ok(k.every((x) => x.verfuegbar));
    assert.equal(L.startLaenge(k, 60), 60);
  }
  // Live-Daten gewinnen, die Ersatzliste greift dann nicht.
  const live = {variants: {nodes: [v('k45', 'S - 45cm', [], false)]}};
  assert.deepEqual(L.laengenKacheln(live, ['60']).map((x) => [x.cm, x.verfuegbar]), [[45, false]]);
  assert.deepEqual(L.laengenKacheln(null), []);
});

test('Stufen-Wahl (Necklace 2): nur vorhandene Längen je Material, ungültige Länge springt auf Vorwahl', () => {
  const v = (m, l, preis) => ({
    id: `${m}-${l}`,
    availableForSale: true,
    price: {amount: preis, currencyCode: 'EUR'},
    selectedOptions: [
      {name: 'Material', value: m},
      {name: 'Länge', value: l},
    ],
  });
  const product = {
    options: [
      {name: 'Material', optionValues: [{name: 'Gold'}, {name: 'Stahl'}]},
      {name: 'Länge', optionValues: ['40 cm', '45 cm', '60 cm'].map((name) => ({name}))},
    ],
    variants: {nodes: [v('Gold', '45 cm', '4379'), v('Gold', '60 cm', '4979'), v('Stahl', '40 cm', '199'), v('Stahl', '45 cm', '199'), v('Stahl', '60 cm', '199')]},
  };
  const stufen = [{option: 'Material'}, {option: 'Länge', vorwahl: '60 cm'}];
  assert.deepEqual(
    L.stufenWerte(product, 'Länge', {Material: 'Gold'}, ['Material']).map((w) => w.name),
    ['45 cm', '60 cm'],
  );
  assert.deepEqual(
    L.stufenWerte(product, 'Länge', {Material: 'Stahl'}, ['Material']).map((w) => w.name),
    ['40 cm', '45 cm', '60 cm'],
  );
  // 40 cm gibt es in Gold nicht: Wechsel springt auf die Vorwahl, nie auf eine leere Wahl.
  assert.deepEqual(L.stufenWahl(product, stufen, {Material: 'Stahl', 'Länge': '40 cm'}, 'Material', 'Gold'), {Material: 'Gold', 'Länge': '60 cm'});
  // 45 cm gibt es in beiden: bleibt stehen.
  assert.deepEqual(L.stufenWahl(product, stufen, {Material: 'Stahl', 'Länge': '45 cm'}, 'Material', 'Gold'), {Material: 'Gold', 'Länge': '45 cm'});
});

test('Wieder lieferbar (20261109): gewählte Variante und ausverkauft aus der Auswahl', () => {
  // Gerät ohne Set: die Variante der Auswahl.
  assert.deepEqual(L.lieferbarWunsch({id: 'g1', availableForSale: true}), {variantId: 'g1', ausverkauft: false});
  assert.deepEqual(L.lieferbarWunsch({id: 'g2', availableForSale: false}), {variantId: 'g2', ausverkauft: true});
  assert.deepEqual(L.lieferbarWunsch(null), {variantId: null, ausverkauft: false});
  // Kette im Set: ausverkaufte Länge gewählt -> die Kettenvariante dieser Länge.
  const kette = {
    variants: {nodes: [v('k40', 'XS - 40 cm', []), v('k75', 'XL - 75 cm', [], false)]},
  };
  const k = L.laengenKacheln(kette);
  const set = {id: 'set', availableForSale: true};
  assert.deepEqual(L.lieferbarWunsch(set, k, 75), {variantId: 'k75', ausverkauft: true});
  // lieferbare Länge: das Set gilt, es ist kaufbar.
  assert.deepEqual(L.lieferbarWunsch(set, k, 40), {variantId: 'set', ausverkauft: false});
  // Ersatzliste ohne Variante: nie ein Wunsch ohne Kennung.
  const ersatz = L.laengenKacheln(null, ['60']);
  assert.deepEqual(L.lieferbarWunsch(set, ersatz, 60), {variantId: 'set', ausverkauft: false});
});

test('kettenKacheln: Material-Filter (Necklace 2) und Lieferhinweis an der Kettenzeile', () => {
  const n2 = {variants: {nodes: [
    {id: 'g45', title: '750er ethisches Vollgold / 45 cm', availableForSale: true},
    {id: 's40', title: 'Chirurgenstahl / 40 cm', availableForSale: true},
    {id: 's75', title: 'Chirurgenstahl / 75 cm', availableForSale: true},
  ]}};
  const attr = [{key: 'Lieferbar', value: 'März 2027, kommt separat'}];
  const stahl = L.kettenKacheln(n2, 'stahl', {material: /chirurgenstahl/i, name: (c) => `${c}`, box: (c) => `${c}`, attribute: attr});
  assert.deepEqual(stahl.map((k) => k.cm), [40, 75]);
  const gold = L.kettenKacheln(n2, 'gold', {material: /vollgold/i, name: (c) => `${c}`, box: (c) => `${c}`});
  assert.deepEqual(gold.map((k) => k.schluessel), ['gold-45']);
  assert.equal('attribute' in gold[0], false);
  const z = L.warenkorbZeilen(EINS, stahl[0]);
  assert.deepEqual(z[1].attributes, attr);
  assert.equal('attributes' in L.warenkorbZeilen(EINS, gold[0])[1], false);
});
