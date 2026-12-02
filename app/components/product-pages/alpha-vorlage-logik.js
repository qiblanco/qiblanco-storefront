/**
 * Reine Regeln des Produkt-Konfigurators (Alpha-Vorlage) für /products/
 * qione-2-pro, /products/qihome-air und /products/qibracelet (Grossjob
 * 20261027-GROSSJOB-apple-konfigurator-qione-qihome-qibracelet-ab, s05,
 * KONZEPT §3). Kein Netz, kein React: testbar mit
 * `node --test app/components/product-pages/alpha-vorlage-logik.test.mjs`.
 *
 * BESTAND, NICHT NEU: der Monatsbetrag ist die Hausformel der Kaufseiten
 * (reusables/raten-angebot.js, ceil(Preis / 12), ab 500 €), der Betragstext
 * kommt aus lib/betrag-text.js (dieselbe Funktion wie auf /products/qi-alpha).
 * Varianten liest die Vorlage aus PRODUCT_QUERY (options[].optionValues[]
 * .firstSelectableVariant, selectedOrFirstAvailableVariant, adjacentVariants).
 */
import {monatsrate, RATEN_ANZAHL} from '../reusables/raten-angebot.js';
import {betragText} from '../../lib/betrag-text.js';

/** Shopifys Platzhalter für ein Produkt ohne echte Auswahl. */
const OHNE_AUSWAHL = new Set(['Default Title']);

/**
 * Wählbare Optionen eines Produkts: nur Optionen mit mehr als einem Wert und
 * nie Shopifys „Default Title“. Ohne solche Option entfällt der Schritt
 * Variante (QiOne® 2 Pro, QiHome® Air heute).
 * @returns {Array<{name: string, werte: Array<{name: string, verfuegbar: boolean, variante: object|null}>}>}
 */
export function variantenOptionen(product) {
  const optionen = product?.options ?? [];
  return optionen
    .map((o) => ({
      name: o?.name,
      werte: (o?.optionValues ?? [])
        .filter((w) => w?.name && !OHNE_AUSWAHL.has(w.name))
        .map((w) => ({
          name: w.name,
          variante: w.firstSelectableVariant ?? null,
          verfuegbar: Boolean(w.firstSelectableVariant?.availableForSale),
        })),
    }))
    .filter((o) => o.name && o.werte.length > 1);
}

/** Auswahl {Optionsname: Wert} der Startvariante (Shopify oder URL). */
export function startWahl(product) {
  const wahl = {};
  for (const s of product?.selectedOrFirstAvailableVariant?.selectedOptions ?? []) {
    if (s?.name) wahl[s.name] = s.value;
  }
  return wahl;
}

/**
 * Die Variante zur Auswahl. Gesucht wird unter allen Varianten, die die
 * Abfrage mitliefert; passt keine vollständig, gibt es null (nichts anbieten,
 * was die Kasse nicht nimmt). Ohne wählbare Option: die Startvariante.
 */
export function varianteZurWahl(product, wahl) {
  const start = product?.selectedOrFirstAvailableVariant ?? null;
  const optionen = variantenOptionen(product);
  if (!optionen.length) return start;
  const kandidaten = [
    start,
    ...(product?.adjacentVariants ?? []),
    ...optionen.flatMap((o) => o.werte.map((w) => w.variante)),
    // Stufen-Wahl (Necklace 2): die Abfrage liefert alle Varianten mit.
    ...(product?.variants?.nodes ?? []),
  ].filter(Boolean);
  const passt = (v) =>
    optionen.every((o) =>
      (v.selectedOptions ?? []).some((s) => s.name === o.name && s.value === wahl?.[o.name]),
    );
  return kandidaten.find(passt) ?? null;
}

/**
 * STUFEN-WAHL (Necklace 2, Christian 04.11.2026: „als erstes das Material
 * auswählen … und dann die verfügbaren Längen“): die Werte einer Option, die es
 * zur Wahl der Optionen davor wirklich gibt. Eine Kombination ohne Variante
 * steht nicht da. Sortiert wie Shopify, je Wert die passende Variante.
 * @returns {Array<{name: string, verfuegbar: boolean, variante: object}>}
 */
export function stufenWerte(product, optionName, wahl, vorherige = []) {
  const varianten = product?.variants?.nodes ?? [];
  const passt = (v) =>
    vorherige.every((n) =>
      (v.selectedOptions ?? []).some((s) => s.name === n && s.value === wahl?.[n]),
    );
  const option = (product?.options ?? []).find((o) => o?.name === optionName);
  return (option?.optionValues ?? [])
    .map((w) => {
      const treffer = varianten.filter(
        (v) =>
          passt(v) &&
          (v.selectedOptions ?? []).some((s) => s.name === optionName && s.value === w.name),
      );
      const variante = treffer.find((v) => v.availableForSale) ?? treffer[0] ?? null;
      return {name: w.name, variante, verfuegbar: Boolean(variante?.availableForSale)};
    })
    .filter((w) => w.variante);
}

/**
 * Neue Wahl nach einem Klick in einer Stufe: Stufen danach behalten ihren Wert,
 * wenn es ihn weiter gibt, sonst der `vorwahl`-Wert der Stufe, sonst der erste.
 */
export function stufenWahl(product, stufen, wahl, optionName, wert) {
  const neu = {...wahl, [optionName]: wert};
  const namen = stufen.map((s) => s.option);
  const ab = namen.indexOf(optionName) + 1;
  stufen.slice(ab).forEach((stufe, i) => {
    const werte = stufenWerte(product, stufe.option, neu, namen.slice(0, ab + i));
    if (!werte.some((w) => w.name === neu[stufe.option])) {
      neu[stufe.option] =
        werte.find((w) => w.name === stufe.vorwahl)?.name ?? werte[0]?.name ?? null;
    }
  });
  return neu;
}

/**
 * Ratenangebot für die Bezahlart: nur im Markt DE (Ratenzahlung steht nur
 * Kundinnen und Kunden mit deutschem Wohnsitz offen, KaufZusage.jsx), nur in
 * EUR und erst ab der Klarna-Schwelle (monatsrate liefert sonst null).
 * @returns {{anzahl: number, rate: number, text: string}|null}
 */
export function ratenAngebot({brutto, waehrung = 'EUR', land}) {
  if (land !== 'DE' || waehrung !== 'EUR') return null;
  const rate = monatsrate(brutto);
  if (!rate) return null;
  return {anzahl: RATEN_ANZAHL, rate, text: betragText(rate, waehrung)};
}

/**
 * Ratenangebot der ganzen Auswahl: Gerät plus gewählte Kette. Bezahlart-Karten,
 * Hinweis und Zusammenfassung rechnen damit auf derselben Summe; bis
 * 29.10.2026 nahmen Karten und Hinweis nur den Gerätepreis und blieben bei
 * gewählter Kette stehen (Christian Z3).
 */
export function auswahlAngebot({hauptPreis, kettePreis = 0, waehrung = 'EUR', land}) {
  const summe = (Number(hauptPreis) || 0) + (Number(kettePreis) || 0);
  return ratenAngebot({brutto: summe, waehrung, land});
}

/**
 * Bezahl-Optionen der Daten mit eingesetztem Monatsbetrag. Platzhalter
 * `{rate}` bzw. `{rate12}` (Schreibweise der Texte aus s03/s04) werden durch
 * die Zahl ersetzt. Ohne Ratenangebot bleibt allein „direkt“.
 * @param {Array<{id: string, titel: string, zeile?: string}>} optionen
 */
export function bezahlOptionen(optionen, angebot) {
  return (optionen ?? [])
    .filter((o) => o?.id === 'direkt' || angebot)
    .map((o) => ({...o, zeile: mitRate(o.zeile, angebot)}));
}

/** `{rate}`/`{rate12}` durch den Monatsbetrag ersetzen (ohne „ €“ davor). */
export function mitRate(text, angebot) {
  if (typeof text !== 'string') return text ?? null;
  if (!angebot) return text;
  return text.replace(/\{rate(?:12)?\}/g, String(angebot.rate));
}

/**
 * Posten der Zusammenfassung: Gerät (mit gewählter Variante), Kette (wenn
 * gewählt), Summe und, bei Raten, die Monatsrate der Summe.
 * @returns {{posten: Array<{schluessel: string, name: string, betrag: number}>, summe: number, rate: object|null}}
 */
export function zusammenfassung({
  name,
  variante,
  varianteName: anzeige = null,
  hauptPreis,
  kette = null,
  kettePreis = 0,
  zahlart = 'direkt',
  waehrung = 'EUR',
  land,
}) {
  // `anzeige`: Anzeigename der Variante (VARIANTE.namen, z. B. „S“ statt
  // Shopifys „S – 17“); ohne ihn der Shopify-Titel.
  const varianteName =
    variante?.title && !OHNE_AUSWAHL.has(variante.title) ? anzeige || variante.title : null;
  const posten = [
    {
      schluessel: 'produkt',
      name: varianteName ? `${name} · ${varianteName}` : name,
      betrag: hauptPreis || 0,
    },
  ];
  if (kette) posten.push({schluessel: 'kette', name: kette.name, betrag: kettePreis || 0});
  const summe = posten.reduce((s, p) => s + p.betrag, 0);
  const rate = zahlart !== 'direkt' ? ratenAngebot({brutto: summe, waehrung, land}) : null;
  return {posten, summe, rate};
}

/**
 * Inhalt von „What's in the Box“: die festen Teile des Produkts, dazu die
 * gewählte Kette. Ohne Kette steht nur, was immer in der Box liegt.
 * @param {Array<string>} teile  feste Teile (Daten je Produkt)
 */
export function boxInhalt(teile, kette = null) {
  const fest = (teile ?? []).filter((t) => typeof t === 'string' && t.trim());
  return kette?.box ? [...fest, kette.box] : fest;
}

/**
 * Weitere Box-Teile als Bild mit Bildunterschrift (Daten BOX.kacheln:
 * [{name, bild: {url, alt}}]). Nur Teile mit Name UND Bild; eine Zeile ohne
 * Bild gibt es in der Box nicht mehr (Christian 29.10.2026 Z1: „nicht mehr
 * unten drunter anzeigen … wie beim qi bracelet“).
 */
export function boxKacheln(kacheln) {
  return (kacheln ?? [])
    .filter((k) => typeof k?.name === 'string' && k.name.trim() && k?.bild?.url && k?.bild?.alt)
    .map((k, i) => ({schluessel: `teil-${i + 1}`, name: k.name, bild: k.bild}));
}

/** Shopify-CDN-Breite anhängen, egal ob die URL schon eine Query trägt. */
export function mitBreite(url, breite) {
  if (!url) return url;
  return `${url}${url.includes('?') ? '&' : '?'}width=${breite}`;
}

/** Länge in cm aus dem Variantentitel („S - 45cm“, „L - 60 cm“). */
export function laengeCm(titel) {
  const m = /(\d{2,3})\s*cm/i.exec(String(titel || ''));
  return m ? Number(m[1]) : null;
}

/**
 * Ketten-Kacheln aus den Shopify-Varianten (Elinas Vorschau): nur kaufbare
 * Längen, kurz nach lang.
 */
export function kettenKacheln(produkt, art, texte) {
  const nodes = produkt?.variants?.nodes ?? [];
  // MATERIAL (Necklace 2, Christian 29.11.2026): ein Produkt trägt beide
  // Metalle („Chirurgenstahl / 40 cm“). `texte.material` (RegExp) wählt die
  // Varianten eines Metalls; ohne Angabe zählen alle Varianten wie bisher.
  const passt = (v) => !texte?.material || texte.material.test(String(v?.title ?? ''));
  return nodes
    .filter((v) => v?.availableForSale && v?.id && passt(v))
    .map((v) => ({v, cm: laengeCm(v.title)}))
    .filter((x) => x.cm)
    .sort((a, b) => a.cm - b.cm)
    .map(({v, cm}) => ({
      schluessel: `${art}-${cm}`,
      art,
      cm,
      name: texte.name(cm),
      box: texte.box(cm),
      variante: v,
      // Lieferhinweis an der Kettenzeile (Warenkorb, Kasse, Bestellmail).
      ...(texte?.attribute?.length ? {attribute: texte.attribute} : {}),
    }));
}

/**
 * Warenkorbzeilen: Gerät zuerst, die Kette als eigene Zeile derselben
 * LinesAdd-Aktion. Ohne kaufbares Gerät keine Zeile. `attribute` (optional)
 * hängt an der Gerätezeile, z. B. die Kettenlänge eines Sets, dessen Kette
 * Shopify nicht als Variante führt (s13-r3).
 */
export function warenkorbZeilen(variante, kette = null, attribute = null, {ohneKette = false} = {}) {
  // Ohne Kette · mit Baumwollband (BF-Deal, 30.11.2026): die Zeile ist nur Träger
  // der Wahl; der Deal-Knopf ersetzt sie durch den QiOne® 2 Pro (bfDealZeilen).
  // Darum zählt hier nicht, ob das Bündel (mit Kette) noch verkäuflich ist —
  // sonst wäre die Wahl genau dann tot, wenn die letzte Kette weg ist.
  if (!variante?.id || (!variante.availableForSale && !ohneKette)) return [];
  const haupt = {merchandiseId: variante.id, quantity: 1, selectedVariant: variante};
  if (attribute?.length) haupt.attributes = attribute;
  const zeilen = [haupt];
  if (kette?.variante?.id) {
    const ketteZeile = {merchandiseId: kette.variante.id, quantity: 1, selectedVariant: kette.variante};
    if (kette.attribute?.length) ketteZeile.attributes = kette.attribute;
    zeilen.push(ketteZeile);
  }
  return zeilen;
}

/** Name des Messabschnitts eines Schritts (qpx-basis: [A-Za-z0-9_.:-]{1,64}). */
export function schrittAbschnitt(schritt) {
  return `konfig-${String(schritt).replace(/[^A-Za-z0-9_.:-]/g, '-')}`.slice(0, 64);
}

/**
 * Sichtbare FAQ des Konfigurators (Slot AlphaFaq, s08): {rate}/{rate12} aus
 * dem Ratenangebot; ohne Angebot entfällt jede Frage, die eine Rate nennt
 * (nie ein Raten-Versprechen ohne Angebot, wie BEZAHLART.titelDirekt).
 * Eingang [{f, a}], Ausgang [{f, a}] ohne Platzhalter.
 */
export function faqSichtbar(fragen, angebot) {
  const rate = /\{rate(?:12)?\}/;
  return (fragen ?? [])
    .filter((x) => x?.f && x?.a)
    .filter((x) => angebot || !rate.test(`${x.f} ${x.a}`))
    .map((x) => ({f: mitRate(x.f, angebot), a: mitRate(x.a, angebot)}));
}

/*
 * KETTE IM SET (s13-r3, Angebot /products/pjdz538hgs0 „QiOne® 2 Pro +
 * Necklace“): Shopify führt das Set mit EINER Variante, die Kette liegt bei.
 * Ihre Länge geht als Zeilenattribut an die Bestellung (KETTENLAENGE_ATTR,
 * ohne Unterstrich, damit Kasse und Bestellung sie zeigen). Bis 31.10.2026
 * kam sie nur an, wenn jemand sie selbst in die Notiz schrieb (3 von 12
 * Bestellungen, s13/mess/r3/angebot-bestellungen.json).
 */
export const KETTENLAENGE_ATTR = 'Kettenlänge';

/**
 * Längen-Kacheln der beiliegenden Kette aus den Varianten des Kettenprodukts:
 * ALLE Längen, kurz nach lang, mit Lieferbarkeit (ausverkauft = sichtbar,
 * nicht wählbar). Keine Variante wird gekauft, nur die Länge gemerkt.
 * nurLieferbar (BF-Deal-Seiten, Elina EL-20261112-5f5fab2e): ausverkaufte
 * Längen gar nicht zeigen statt durchgestrichen; kommt Nachschub
 * (availableForSale wieder true), ist die Länge von selbst wieder da.
 */
export function laengenKacheln(produkt, ersatzCm = [], {nurLieferbar = false} = {}) {
  const live = (produkt?.variants?.nodes ?? [])
    .map((v) => ({
      cm: laengeCm(v?.title),
      verfuegbar: Boolean(v?.availableForSale),
      // Nur für „Benachrichtige mich, wenn wieder lieferbar“: die Kettenvariante
      // dieser Länge (gekauft wird sie nie, s. oben).
      varianteId: v?.id ?? null,
    }))
    .filter((x) => x.cm);
  // Kettendaten nicht geladen (Abfrage gescheitert, Kette im Markt nicht
  // veröffentlicht): die Längen aus der Datenstelle, alle wählbar. Sonst wäre
  // das Set ohne Längenwahl kaufbar und die Länge fehlte wieder an der
  // Bestellung (Prüfer s13-r3).
  const basis = live.length
    ? live
    : ersatzCm.map((cm) => ({cm: Number(cm), verfuegbar: true, varianteId: null}));
  return basis
    .filter((x) => x.cm)
    .filter((x) => !nurLieferbar || x.verfuegbar)
    .sort((a, b) => a.cm - b.cm)
    .map((x) => ({schluessel: `laenge-${x.cm}`, ...x}));
}

/**
 * „Ohne Kette · mit Baumwollband“ (BF-Deal QiOne® 2 Pro + Necklace, Christian
 * 30.11.2026): eine Karte nach den Längen, immer lieferbar. Sind alle Längen
 * ausverkauft, ist sie die einzige lieferbare und damit die Vorwahl
 * (startLaenge). `ohne` = bf-deals-daten ohneKette, sonst unverändert.
 */
export function mitOhneKette(kacheln, ohne = null) {
  if (!ohne) return kacheln ?? [];
  return [
    ...(kacheln ?? []),
    {schluessel: 'laenge-ohne', cm: ohne.wert, verfuegbar: true, varianteId: null, ohne: true},
  ];
}

/**
 * Nur noch „Ohne Kette“ kaufbar? Wahr, wenn die Ohne-Karte da ist und keine
 * Kettenlänge lieferbar ist. Dann zeigt der Schritt kein Maßband und keine
 * Grenzregel „Zwischen zwei Längen …“ (Challenger-Befund 30.11.2026: eine Karte,
 * aber Messanleitung für Längen).
 */
export function nurOhneKette(kacheln) {
  const k = kacheln ?? [];
  return k.some((l) => l.ohne) && !k.some((l) => !l.ohne && l.verfuegbar);
}

/**
 * Nur „Ohne Kette“ lieferbar, gerechnet aus den Kettenvarianten und den Deal-Daten
 * (dieselbe Rechnung wie die Vorlage), für Teile der Seite außerhalb der Vorlage
 * (Fragen, Wissen, Kacheln, Schluss-Banner). Challenger-Befund chm-20261130-15074b2c-r2.
 */
export function nurOhneKetteLieferbar(ketteStahl, kettenImSet, ohne) {
  if (!kettenImSet || !ohne) return false;
  return nurOhneKette(mitOhneKette(laengenKacheln(ketteStahl, Object.keys(kettenImSet.zeilen ?? {})), ohne));
}

/**
 * Galerie bei „Ohne Kette“ (Challenger-Befund chm-20261130-15074b2c-r3): sie eröffnet
 * mit dem Gerät ohne Kette (`bild` = bf-deals-daten ohneKette.galerieBild), die übrigen
 * Bilder folgen unverändert. Ohne `bild` bleibt die Liste, wie sie ist.
 */
export function galerieMitOhneKette(bilder, bild) {
  const liste = bilder ?? [];
  if (!bild?.url) return liste;
  return [bild, ...liste.filter((b) => b?.url !== bild.url)];
}

/**
 * Einträge, die eine Kette im Paket versprechen, fallen weg, wenn nur „Ohne Kette“
 * lieferbar ist. `weg`: Liste der Werte von `feld` (Frage, Kapiteltitel, Kachelsatz).
 * Ohne `weg` bleibt die Liste unverändert.
 */
export function ohneKetteWeg(liste, weg, feld) {
  if (!weg?.length || !Array.isArray(liste)) return liste;
  const w = new Set(weg);
  return liste.filter((x) => !w.has(x?.[feld]));
}

/** Vorwahl: die gewünschte Länge, wenn lieferbar, sonst die erste lieferbare. */
export function startLaenge(kacheln, vorwahl = null) {
  const lieferbar = (kacheln ?? []).filter((k) => k.verfuegbar);
  return (lieferbar.find((k) => k.cm === vorwahl) ?? lieferbar[0] ?? null)?.cm ?? null;
}

/**
 * „Benachrichtige mich, wenn wieder lieferbar“ (Job 20261109-wiederlieferbar-
 * in-alphavorlage): welche Variante gilt als gewählt, und ist sie ausverkauft?
 * Kette im Set: ist die gewählte Länge ausverkauft, gilt die Kettenvariante
 * dieser Länge. Das Set selbst bleibt lieferbar, und nur eine ausverkaufte
 * Variante nimmt der Anmelde-Endpunkt an; kommt die Länge zurück, ist das Set
 * mit ihr wieder kaufbar. Sonst die Variante der Auswahl.
 * @returns {{variantId: string|null, ausverkauft: boolean}}
 */
export function lieferbarWunsch(variante, laengen = [], laengeWahl = null) {
  const wahlLaenge = (laengen ?? []).find((l) => l.cm === laengeWahl) ?? null;
  if (wahlLaenge && !wahlLaenge.verfuegbar) {
    return {variantId: wahlLaenge.varianteId ?? null, ausverkauft: Boolean(wahlLaenge.varianteId)};
  }
  return {
    variantId: variante?.id ?? null,
    ausverkauft: Boolean(variante?.id) && !variante.availableForSale,
  };
}

/** Zeilenattribut der gewählten Länge; ohne Länge keins. */
export function laengenAttribut(cm) {
  if (!cm) return null;
  // Zahl = Länge in cm; ein Wort (z. B. 'ohne' für Ohne Kette) bleibt, wie es ist,
  // denn bfDealLink/bfOhneKetteGewaehlt vergleichen genau diesen Wert.
  const wert = /^\d+$/.test(String(cm)) ? `${cm} cm` : String(cm);
  return [{key: KETTENLAENGE_ATTR, value: wert}];
}
