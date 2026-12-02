// node --test app/components/black-friday-2026/bf-ohne-kette.test.mjs
// „Ohne Kette · mit Baumwollband“ im Deal QiOne® 2 Pro + Necklace (Christian 30.11.2026):
// Warenkorbzeile, Code-Kennung, Preis der Wahl. Die Längen bleiben unverändert.
import test from 'node:test';
import assert from 'node:assert/strict';
import {bfDeal, bfDealKennung, bfDealLink, bfDealZeilen, bfOhneKettePreis} from './bf-deals-daten.js';
import {bfDealCodes, bfDealCodesNachHinzufuegen} from './bf-deal-codes.server.js';

const JETZT = Date.parse('2026-12-01T12:00:00Z');
const NACH_ENDE = Date.parse('2026-12-05T12:00:00Z');
const SEITE = {handle: 'pjdz538hgs0', deal: 'qione-2-pro-necklace', basis: 'pjdz538hgs0', art: 'alpha-angebot'};
const wahl = (wert) => [{attributes: [{key: 'Kettenlänge', value: wert}]}];

test('Ohne Kette legt den QiOne 2 Pro allein in den Warenkorb, unter eigener Kennung', () => {
  assert.equal(bfDealLink(SEITE, wahl('ohne')), '/cart/39680087326790:1');
  assert.equal(bfDealKennung(SEITE, wahl('ohne')), 'qione-2-pro-baumwollband');
  assert.deepEqual(bfDealZeilen(SEITE, wahl('ohne')), [
    {
      merchandiseId: 'gid://shopify/ProductVariant/39680087326790',
      quantity: 1,
      attributes: [{key: '_bf_deal', value: 'qione-2-pro-baumwollband'}],
    },
  ]);
});

test('Längen bleiben das Bündel, unter der Deal-Kennung', () => {
  assert.equal(bfDealLink(SEITE, wahl('45 cm')), '/cart/53739513544972:1');
  assert.equal(bfDealKennung(SEITE, wahl('45 cm')), 'qione-2-pro-necklace');
  assert.equal(bfDealLink(SEITE, wahl('33 cm')), null);
});

test('Code nur für Ohne Kette und nur bis BF-Ende; Kette bleibt ohne Code', () => {
  assert.deepEqual(bfDealCodes('qione-2-pro-baumwollband', JETZT), ['BF26-BAND-K7Q4M']);
  assert.deepEqual(bfDealCodes('qione-2-pro-necklace', JETZT), []);
  assert.deepEqual(bfDealCodes('qione-2-pro-baumwollband', NACH_ENDE), []);
  assert.deepEqual(bfDealCodesNachHinzufuegen(['BF26-PRO-13GLX'], 'qione-2-pro-baumwollband', JETZT), [
    'BF26-PRO-13GLX',
    'BF26-BAND-K7Q4M',
  ]);
});

test('Preis der Wahl: 1.032 statt 1.238 € in Euro, im Land im selben Verhältnis', () => {
  const deal = bfDeal('qione-2-pro-necklace');
  assert.deepEqual(bfOhneKettePreis(deal, 1082, 1332, 'EUR'), {preis: 1032, streich: 1238});
  assert.equal(1082 - bfOhneKettePreis(deal, 1082, 1332, 'EUR').preis, 50);
  const chf = bfOhneKettePreis(deal, 1100, 1354, 'CHF');
  assert.equal(chf.preis, Math.round((1100 * 1032) / 1082));
  assert.ok(chf.streich > chf.preis);
  // ohne Daten: unverändert
  assert.deepEqual(bfOhneKettePreis(bfDeal('2x-qione-2-pro'), 1976, 2476, 'EUR'), {preis: 1976, streich: 2476});
});

test('Letzte Kette weg: Ohne Kette bleibt wählbar und ist vorausgewählt; sonst bleibt die Länge Vorwahl', async () => {
  const {laengenKacheln, mitOhneKette, startLaenge} = await import('../product-pages/alpha-vorlage-logik.js');
  const ohne = bfDeal('qione-2-pro-necklace').ohneKette;
  const kette = (verfuegbarS) => ({
    variants: {
      nodes: [
        {id: 'v40', title: 'XS - 40 cm', availableForSale: false},
        {id: 'v45', title: 'S - 45cm', availableForSale: verfuegbarS},
        {id: 'v60', title: 'L - 60 cm', availableForSale: false},
      ],
    },
  });
  const mitS = mitOhneKette(laengenKacheln(kette(true), [], {nurLieferbar: true}), ohne);
  assert.deepEqual(mitS.map((k) => k.cm), [45, 'ohne']);
  assert.equal(startLaenge(mitS, 60), 45);
  const ohneS = mitOhneKette(laengenKacheln(kette(false), [], {nurLieferbar: true}), ohne);
  assert.deepEqual(ohneS.map((k) => k.cm), ['ohne']);
  assert.equal(startLaenge(ohneS, 60), 'ohne');
  // andere Seiten (ohne Daten): unverändert
  assert.deepEqual(mitOhneKette(laengenKacheln(kette(false), [], {nurLieferbar: true}), null), []);
});

test('NAHT Karte -> Zeile -> Deal-Knopf: Ohne Kette ist kaufbar, auch wenn das Bündel ausverkauft ist (live 30.11.2026)', async () => {
  const {laengenAttribut, laengenKacheln, mitOhneKette, startLaenge, warenkorbZeilen} = await import(
    '../product-pages/alpha-vorlage-logik.js'
  );
  const ohne = bfDeal('qione-2-pro-necklace').ohneKette;
  const kette = {variants: {nodes: [{id: 'v45', title: 'S - 45cm', availableForSale: false}]}};
  const kacheln = mitOhneKette(laengenKacheln(kette, [], {nurLieferbar: true}), ohne);
  const laenge = kacheln.find((k) => k.cm === startLaenge(kacheln, 45));
  assert.equal(laenge.ohne, true);
  // Bündel-Variante ohne Kette auf Lager: Shopify meldet sie nicht verkäuflich.
  const buendel = {id: 'gid://shopify/ProductVariant/53739513544972', availableForSale: false};
  const zeilen = warenkorbZeilen(buendel, null, laengenAttribut(laenge.cm), {ohneKette: laenge.ohne});
  assert.equal(zeilen.length, 1);
  assert.equal(bfDealKennung(SEITE, zeilen), 'qione-2-pro-baumwollband');
  assert.equal(bfDealZeilen(SEITE, zeilen)[0].merchandiseId, 'gid://shopify/ProductVariant/39680087326790');
  // Eine ausverkaufte Länge bleibt ohne Zeilen (nie eine Kette versprechen, die nicht da ist).
  assert.deepEqual(warenkorbZeilen(buendel, null, laengenAttribut(45)), []);
  assert.deepEqual(laengenAttribut(45), [{key: 'Kettenlänge', value: '45 cm'}]);
});

test('Letzte Kette weg: die Seite verspricht keine Kette mehr (Challenger-Befund 30.11.2026)', async () => {
  const {laengenKacheln, mitOhneKette, nurOhneKette} = await import('../product-pages/alpha-vorlage-logik.js');
  const ohne = bfDeal('qione-2-pro-necklace').ohneKette;
  const kette = (verfuegbarS) => ({
    variants: {
      nodes: [
        {id: 'v40', title: 'XS - 40 cm', availableForSale: false},
        {id: 'v45', title: 'S - 45cm', availableForSale: verfuegbarS},
      ],
    },
  });
  // Nur noch „Ohne Kette“ (auch wenn ausverkaufte Längen sichtbar bleiben): Band-Schritt ohne Maßband.
  assert.equal(nurOhneKette(mitOhneKette(laengenKacheln(kette(false), [], {nurLieferbar: true}), ohne)), true);
  assert.equal(nurOhneKette(mitOhneKette(laengenKacheln(kette(false), [], {nurLieferbar: false}), ohne)), true);
  // Eine Länge lieferbar: Längen-Schritt wie bisher.
  assert.equal(nurOhneKette(mitOhneKette(laengenKacheln(kette(true), [], {nurLieferbar: true}), ohne)), false);
  // Andere Seiten ohne Ohne-Karte: nie Band-Schritt.
  assert.equal(nurOhneKette(laengenKacheln(kette(false), [], {nurLieferbar: false})), false);
  assert.equal(nurOhneKette([]), false);
  // Texte für „Ohne Kette“: keine Kette, kein Maßband, kein „+ Necklace“.
  for (const t of [ohne.produkt, ohne.kurzzeile, ohne.summeTitel, ohne.schritt.auszeichnung, ohne.schritt.titel]) {
    assert.ok(t && !/Kette|Necklace|Maßband|Länge/.test(t), t);
  }
  assert.match(ohne.summeTitel, /Baumwollband/);
  assert.match(ohne.kurzzeile, /Baumwollband/);
});

test('Nur Ohne Kette lieferbar: Fragen, Wissen und Kacheln mit Kette fallen weg, Banner nennt Preis der Wahl (Challenger-Befund chm-20261130-15074b2c-r2)', async () => {
  const {nurOhneKetteLieferbar, ohneKetteWeg} = await import('../product-pages/alpha-vorlage-logik.js');
  const DATEN = await import('../product-pages/pjdz538hgs0-alpha-daten.js');
  const ORIGINAL = await import('../product-pages/qione-2-pro-alpha-daten.js');
  const ohne = bfDeal('qione-2-pro-necklace').ohneKette;
  const kette = (verfuegbar) => ({variants: {nodes: [{id: 'v45', title: 'S - 45cm', availableForSale: verfuegbar}]}});
  assert.equal(nurOhneKetteLieferbar(kette(false), DATEN.KETTE_IM_SET, ohne), true);
  assert.equal(nurOhneKetteLieferbar(kette(true), DATEN.KETTE_IM_SET, ohne), false);
  assert.equal(nurOhneKetteLieferbar(kette(false), DATEN.KETTE_IM_SET, null), false);
  assert.equal(nurOhneKetteLieferbar(kette(false), null, ohne), false);
  // Jeder Eintrag der Ausblend-Liste trifft eine echte Stelle (sonst fällt er still nicht weg).
  const fragen = [...DATEN.FAQ.fragen, ...ORIGINAL.FAQ.fragen];
  for (const f of ohne.ausblenden.faq) assert.ok(fragen.some((x) => x.f === f), f);
  for (const t of ohne.ausblenden.wissen) assert.ok(DATEN.WISSEN.kapitel.some((k) => k.titel === t), t);
  for (const s of ohne.ausblenden.fakten) assert.ok(DATEN.FAKTEN.kacheln.some((k) => k.satz === s), s);
  // Nach dem Ausblenden verspricht keine Frage, kein Kapitel, keine Kachel der Deal-Daten eine Kette.
  const kettig = /Kette in einem Paket|seine Kette|Maßband|An der Kette|Karabiner|Kette und Gehäuse/;
  const rest = [
    ...ohneKetteWeg(fragen, ohne.ausblenden.faq, 'f').map((x) => `${x.f} ${x.a}`),
    ...ohneKetteWeg(DATEN.WISSEN.kapitel, ohne.ausblenden.wissen, 'titel').map((k) => k.absaetze.join(' ')),
    ...ohneKetteWeg(DATEN.FAKTEN.kacheln, ohne.ausblenden.fakten, 'satz').map((k) => k.satz),
  ];
  for (const t of rest) assert.ok(!kettig.test(t), t);
  // Ohne Liste: unverändert (Kette lieferbar, andere Seiten).
  assert.equal(ohneKetteWeg(DATEN.FAQ.fragen, undefined, 'f'), DATEN.FAQ.fragen);
  // Name ohne „+ Necklace“, Banner-Preis = Preis der Wahl.
  assert.ok(!/Necklace|Kette/.test(ohne.produkt));
  assert.deepEqual(bfOhneKettePreis(bfDeal('qione-2-pro-necklace'), 1082, 1332, 'EUR'), {preis: 1032, streich: 1238});
});

test('Ohne Kette: Galerie eröffnet mit dem Gerät ohne Kette, Tab-Titel nennt den kaufbaren Inhalt (Challenger-Befund chm-20261130-15074b2c-r3)', async () => {
  const {galerieMitOhneKette} = await import('../product-pages/alpha-vorlage-logik.js');
  const ohne = bfDeal('qione-2-pro-necklace').ohneKette;
  const g = ohne.galerieBild;
  // Das Eröffnungsbild nennt keine Kette, weder im Dateinamen noch im Alt-Text.
  assert.ok(g?.url && g.altText, 'galerieBild fehlt');
  assert.ok(!/kette|necklace/i.test(`${g.url} ${g.altText}`), g.url);
  // Es steht sonst nirgends auf der Seite (Box/Zusammenfassung zeigen QiOne1, Banner ein Trage-Foto).
  assert.ok(!/QiOne1\.webp|box-baumwollband/.test(g.url), g.url);
  const gold = {url: 'https://cdn.example/mail-bf2026-qione-2-pro-necklace.jpg', altText: 'QiOne® 2 Pro Anhänger mit Kette'};
  const rest = [gold, {url: 'https://cdn.example/necklace_01.png', altText: ''}];
  // „Ohne Kette“ gewählt: zuerst das Gerät ohne Kette, die übrigen Bilder unverändert dahinter.
  assert.deepEqual(galerieMitOhneKette(rest, g), [g, ...rest]);
  // Sonst (Kettenlänge gewählt) bleibt die Galerie, wie sie ist.
  assert.deepEqual(galerieMitOhneKette(rest, null), rest);
  assert.deepEqual(galerieMitOhneKette(null, null), []);
  // Nie doppelt, falls das Bild schon in der Liste steht.
  assert.deepEqual(galerieMitOhneKette([g, gold], g), [g, gold]);
  // Tab-Titel: der Name der Wahl ohne „+ Necklace“.
  assert.ok(ohne.produkt && !/Necklace|Kette/.test(ohne.produkt), ohne.produkt);
});
