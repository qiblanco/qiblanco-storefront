/*
 * BF-DEAL-SEITEN DE (Elina EL-20261111-aff06215, GO 11.11.2026): EINE Datenstelle
 * für Preis, Streichpreis, Warenkorb-Link und Galerie-Kachel je Deal.
 *
 * Preise wörtlich nach Elinas Preisliste EL-20261111-4f071c31: Preis = BF-Preis,
 * Streichpreis = UVP. Die Warenkorb-Links sind die in der echten Kasse
 * gemessenen Links (EL-20261111-4f071c31, BF2026-Preispruefung-Warenkorb.csv):
 * Einzelprodukte + BF-Code, Endpreis = BF-Preis. Ausverkaufte Kettenlängen
 * zeigt keine Seite an (Elina EL-20261112-5f5fab2e, automatisch nach Bestand);
 * ein Link auf eine ausverkaufte Kette ließe die Kette aus dem Warenkorb fallen
 * (Kasse 1.087 €), darum wird er nie angeboten, solange der Bestand 0 ist.
 *
 * Die Bundle-Produkte hinter den Deal-Adressen bleiben Entwurf bzw. archiviert
 * (Elina EL-20261111-9065b985). Darum rendert die Deal-Adresse die Seite des
 * BASISPRODUKTS (`basis`) mit den Preisen von hier. Ausnahmen: die Kakao-Bundles
 * (24.11.) und 734husd8hh (QiOne 2 Pro + Necklace, 27.11.) sind aktiv, weil der
 * Kaufknopf sie in den Warenkorb legt; ihre Adressen rendern weiter die Deal-Seite.
 *
 * Zeitfenster: bis Ende der Codes, 03.12.2026 23:59 Berlin (Verlängerung, vorher 30.11.). Danach liefern die
 * Deal-Handles wieder 404 (Shopify-Weiterleitung wie vorher), und
 * 8kendiw34hd / pjdz538hgs0 zeigen wieder ihre normale Seite.
 *
 * Bilder (Elina EL-20261111-a9af196f + EL-20261111-83f5cc6d): die BF-Gold-Bilder
 * aus BF_GOLD_BILDER, EINE Stelle für bf-deals, Deal-Galerie und Deal-Seiten.
 * Die Originalproduktseiten behalten ihre Shopify-Bilder.
 */

// Verlängerung (Elina EL-20261125-af020142): Black Friday 27.–30.11., danach 3 Tage verlängert bis Do 03.12.2026 23:59 Berlin.
export const BF_DEAL_ENDE = '2026-12-03T22:59:59Z';

const CDN = 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/';

/*
 * BF-GOLD-BILDER (Elina EL-20261111-a9af196f, Punkt 1): dunkler Grund mit
 * Goldlicht, 1200x1200, Shopify-Dateien DACH (Größe per ?width=). Bei 2x QiOne
 * die Fassung mit Dartsch-Siegel (EL-20261111-21205271). QiBracelet und QiHome Air
 * OHNE Siegel (Elina EL-20261113-fb8595c6: in der ganzen BF-Kampagne ohne Siegel).
 * Der Rand jedes Bildes ist #090806 (BF_GOLD_RAND): eine Bildfläche in anderem
 * Seitenverhältnis zeigt das Bild ganz (object-fit: contain) auf genau diesem
 * Ton, damit das Siegel unten rechts nie angeschnitten wird.
 */
export const BF_GOLD_RAND = '#090806';
export const BF_GOLD_BILDER = {
  '2x-qione-2-pro': CDN + 'mail-bf2026-2x-qione-2-pro-siegel.jpg',
  'qione-2-pro-necklace': CDN + 'mail-bf2026-qione-2-pro-necklace.jpg',
  qibracelet: CDN + 'mail-bf2026-qibracelet.jpg',
  'qihome-air': CDN + 'mail-bf2026-qihome-air.jpg',
  'kakao-awake-create': CDN + 'mail-bf2026-kakao-1x-awake-1x-create.jpg',
  'kakao-2x-awake': CDN + 'mail-bf2026-kakao-2x-awake.jpg',
  'kakao-2x-create': CDN + 'mail-bf2026-kakao-2x-create.jpg',
};
export const BF_GOLD_KANTE = 1200;

/*
 * SECTION-BILDER DER DEAL-SEITEN (Elina EL-20261128-e9f6b23e, Dauerregel für alle
 * neuen Deal-Seiten): jede Wissen-Section einer Deal-Seite bekommt ihr Bild hier
 * FEST per Adresse, nie per Nummer. Grund: die Nummern (`bild: N` in den
 * *-alpha-daten.js) zeigen in die Bildliste des Produkts, und die ist auf der
 * Deal-Seite verschoben (BF-Gold-Bild vorn, unscharfe und alte Bilder fallen weg),
 * beim 2x-QiOne-Paket kommen außerdem die Sections der QiOne-2-Pro-Seite dazu,
 * deren Nummern in eine ganz andere Liste zeigen. Ergebnis war das Lifestyle-Foto
 * neben der Immunzell-Studie und doppelte Bilder.
 * Regeln: 1) Bild passt zur Section (Studie = Studien-/Mikroskopbild, Erdstrahlung =
 * Schlaf-/Bett-Szene, Tragebilder nur in der Trage-Section), 2) Produkt DIESER
 * Deal-Seite, 3) kein Bild doppelt auf der Seite (bfDealBildSetzen nimmt die hier
 * genannten Bilder aus der Galerie), 4) nur echte Fotos aus dem Bestand.
 * Eine Section, die hier NICHT steht, zeigt auf der Deal-Seite KEIN Bild (lieber
 * ohne als falsch). Schlüssel = `basis` der Deal-Seite, darin der Section-Titel.
 */
const BILD_ZELLSTUDIE_QIONE = {
  url: CDN + 'qb-produktseite-stimmen--zellvideo-poster-230413-cellstudy-comparison-1x1-de--a112f9ac7cd0.jpg',
  altText: 'Immunzellen unter dem Mikroskop: ohne Schutz und mit GitterChip® im Vergleich',
};
const BILD_SCHLAF_QIONE = {
  url: CDN + 'qb-infoslider--infoslider-erholsame-naechte-bali-06825--2f21555b63e2.webp',
  altText: 'Ein Mann schläft auf weißer Bettwäsche, um den Hals trägt er seinen QiOne® Anhänger',
};
export const BF_SECTION_BILDER = {
  '8kendiw34hd': {
    '84,7 statt 60,5 Prozent.': BILD_ZELLSTUDIE_QIONE,
    'Ruhig schlafen, egal was unter dir liegt.': BILD_SCHLAF_QIONE,
  },
  pjdz538hgs0: {
    '84,7 statt 60,5 Prozent.': BILD_ZELLSTUDIE_QIONE,
    'Den ganzen Tag bei dir.': {
      url: CDN + 'qb-produkt-trage-bereich--r2-qione-2-pro-n2--8035de6e389f.jpg',
      altText: 'Frau im weißen Hemd mit dem QiOne® 2 Pro an der Kette',
    },
    'Ruhig schlafen, egal was unter dir liegt.': BILD_SCHLAF_QIONE,
  },
  qibracelet: {
    'Das QiBracelet® schützte im Labor fünf von fünf Zelltypen.': {
      url: CDN + 'qb-produktseite-stimmen--zellvideo-poster-bracelet-study-1x1-de--f625cf3d49ae.jpg',
      altText: 'Zellen unter dem Mikroskop aus der QiBracelet® Laborstudie: ohne Schutz und mit GitterChip®',
    },
    'Am Handgelenk so stark wie der QiOne® 2 Pro am Hals.': {
      url: CDN + 'QiBracelet1.webp',
      altText: 'QiBracelet®: offener Armreif aus Chirurgenstahl',
    },
    'Ruhig schlafen, egal wo du bist.': {
      url: CDN + '2023-03-01-qiblanco-milva-martin-1020791_1_0f03ee06-6ad1-4997-9182-3685335eb04c.webp',
      altText: 'Paar liegt entspannt im Bett',
    },
  },
  'qihome-air': {
    'Einmal hinstellen, und es wirkt im ganzen Raum.': {
      url: CDN + 'qb-produkt-trage-bereich--qihome-air-g3-tisch--2c60cfbc3ea5.jpg',
      altText: 'QiHome® Air auf einem langen Holztisch im Wohnraum',
    },
    'Im Labor regenerieren Nervenzellen mit dem QiHome® Air um 53,3 % stärker.': {
      url: CDN + 'qb-studien--e0005-deckblatt--56291027b5c1.png',
      altText: 'Titelseite der Publikation im Journal of Neurodegenerative Diseases',
    },
    'Ruhig schlafen, egal was unter dem Haus liegt.': {
      url: CDN + '16-L1011283_fa25da2a-e5f4-433b-be0c-bc8f109beed4.png',
      altText: 'QiHome® Air auf dem Nachttisch neben dem Bett',
    },
  },
};

/*
 * BOX- UND SCHLUSS-BANNER-BILD DER DEAL-SEITEN (EL-20261128-e9f6b23e, Regel 3 „kein Bild
 * doppelt“): „What's in the Box“ zeigte das Gold-Bild aus der Galerie, das Schluss-Banner
 * dasselbe noch einmal. Jetzt fest je Seite: Box = Produktfoto mit Siegel, Schluss-Banner =
 * echtes Foto mit dem Produkt DIESER Seite, das sonst nirgends auf der Seite steht.
 */
const BILD_QIONE_SIEGEL = {
  url: CDN + 'QiOne1.webp',
  altText: 'QiOne® 2 Pro Anhänger aus Chirurgenstahl mit Dartsch-Siegel',
};
export const BF_FEST_BILDER = {
  '8kendiw34hd': {
    box: BILD_QIONE_SIEGEL,
    schluss: {
      url: CDN + 'qb-produkt-trage-bereich--trage-qione-2-pro-3--c6eca9d7102d.jpg',
      altText: 'Lachender Mann mit dem QiOne® 2 Pro an der Kette',
    },
  },
  pjdz538hgs0: {
    box: BILD_QIONE_SIEGEL,
    schluss: {
      url: CDN + 'qb-produkt-trage-bereich--r2-qione-2-pro-n1--4bb68ac74b99.jpg',
      altText: 'Mann im offenen Leinenhemd mit dem QiOne® 2 Pro an der Kette',
    },
  },
  qibracelet: {
    box: {url: CDN + 'QiBracelet2.webp', altText: 'QiBracelet® in Draufsicht mit Seriennummer und Dartsch-Siegel'},
    schluss: {
      url: CDN + 'qb-produkt-trage-bereich--r2-qibracelet-n1--84705b657bd4.jpg',
      altText: 'Lachende Frau im weißen Hemd mit dem QiBracelet® am Handgelenk',
    },
  },
  'qihome-air': {
    box: {url: CDN + 'QiHome1.webp', altText: 'QiHome® Air von vorn mit Dartsch-Siegel'},
    schluss: {
      url: CDN + 'qb-produkt-trage-bereich--qihome-air-cafe-n3--e08aa28c86af_11dd8c52-14fc-4bc7-89c4-2026482c4ef1.jpg',
      altText: 'Mann arbeitet am Schreibtisch, vorn steht der QiHome® Air',
    },
  },
  // Kakao-Seite: oben das Set-Bild, unten ein echtes Foto einer Tasse Crystal Cacao.
  'bundle-1x-awake-1x-create': {
    schluss: {url: CDN + 'kakao-snippet.jpg', altText: 'Hand hält eine Tasse Crystal Cacao® mit Milchschaum'},
  },
};

/** Festes Bild „box“ oder „schluss“ einer Deal-Seite (null = keins festgelegt). */
export function bfFestBild(seite, art) {
  return BF_FEST_BILDER[seite?.basis]?.[art] ?? null;
}

/** Kapitel einer Deal-Seite mit festen Section-Bildern (ohne Eintrag: kein Bild). */
export function bfSectionBilderSetzen(kapitel, basis) {
  const karte = BF_SECTION_BILDER[basis] ?? {};
  return (kapitel ?? []).map((k) => ({...k, bild: karte[k?.titel] ?? null}));
}

const dateiName = (u) => String(u ?? '').split('?')[0].split('/').pop();

/** Dateinamen der Section-Bilder einer Deal-Seite (für die Galerie: nie doppelt). */
export function bfSectionBildNamen(basis) {
  const fest = Object.values(BF_FEST_BILDER[basis] ?? {});
  return new Set([...Object.values(BF_SECTION_BILDER[basis] ?? {}), ...fest].map((b) => dateiName(b.url)));
}

/** Kachel-Gruppen der Galerie, in der Reihenfolge von bf-deals. */
export const BF_DEALS = [
  {
    id: '2x-qione-2-pro',
    name: '2x QiOne® 2 Pro',
    rabatt: '−500 €',
    preis: 1976,
    uvp: 2476,
    bild: BF_GOLD_BILDER['2x-qione-2-pro'],
    bildAlt: 'Zwei QiOne® 2 Pro Anhänger nebeneinander',
    seite: '8kendiw34hd',
    link: '/cart/39680087326790:2',
  },
  {
    id: 'qione-2-pro-necklace',
    name: 'QiOne® 2 Pro + Necklace',
    rabatt: '−250 €',
    preis: 1082,
    uvp: 1332,
    bild: BF_GOLD_BILDER['qione-2-pro-necklace'],
    bildAlt: 'QiOne® 2 Pro Anhänger mit Kette',
    seite: 'pjdz538hgs0',
    // Je Kettenlänge (cm) EINE Bündel-Variante, ALLE fünf Längen (Elina
    // EL-20261112-5f5fab2e): welche Länge die Seite zeigt, entscheidet allein der
    // Bestand der Kettenvariante (availableForSale, Kette mit inventoryPolicy
    // DENY = Bestand > 0). Ausverkaufte Längen blendet die Seite aus.
    // SEIT 27.11.2026 BÜNDEL STATT ZWEI ZEILEN + CODE (Elina EL-20261126-5537ae30,
    // GO zu Umbau A aus EL-20261126-50ef3ad9; Beleg #13643: Pro ohne Kette): der
    // Knopf legt das native Shopify-Bündel 734husd8hh („Sale: QiOne® 2 Pro +
    // Necklace“, 1.082 €, ohne Code) in der gewählten Länge in den Warenkorb.
    // Komponenten je Variante: QiOne 2 Pro 2222 + Kette 5555–5559 (qione-kette);
    // Lager und Monta bekommen die Einzelteile, Shopify zieht beide Bestände ab.
    // Vorher: '/cart/39680087326790:1,<Kette>:1' + BF26-PRO-13GLX (Rückweg: git revert).
    linkJeLaenge: {
      40: '/cart/53739513512204:1',
      45: '/cart/53739513544972:1',
      50: '/cart/53739513577740:1',
      60: '/cart/53739513610508:1',
      75: '/cart/53739513643276:1',
    },
    // OHNE KETTE · MIT BAUMWOLLBAND (Christian 30.11.2026, Job 20261130-prio1-bf-
    // bundle-variante-ohne-kette-baumwollband-minus-50-eur-60-usd-de-us): eine
    // weitere Karte neben den Längen, 50 € unter dem Deal-Preis. Sie bleibt
    // wählbar, wenn keine Kettenlänge mehr lieferbar ist, und ist dann
    // vorausgewählt. Warenkorb: der Originalartikel QiOne® 2 Pro (die
    // Baumwollbänder liegen ab Werk in seiner Box) plus Stück-Code
    // BF26-BAND-K7Q4M (−206 € auf 1.238 €), den nur der Server setzt
    // (bf-deal-codes.server.js, Kennung `id`). Eine Variante im Bündel
    // 734husd8hh ging nicht: das Bündel gehört der Shopify-Bundles-App, ihre
    // Komponenten lassen sich über unseren Schreibweg nicht setzen.
    ohneKette: {
      id: 'qione-2-pro-baumwollband',
      wert: 'ohne',
      titel: 'Ohne Kette',
      name: 'Ohne Kette · mit Baumwollband',
      preis: 1032,
      uvp: 1238,
      link: '/cart/39680087326790:1',
      box: 'Baumwollband',
      boxBild: {
        url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/box-baumwollband.webp?v=1793303086',
        alt: 'Schwarzes Baumwollband für den QiOne® 2 Pro, aufgerollt und geknotet',
      },
      // GALERIE BEI „OHNE KETTE“ (Challenger-Befund chm-20261130-15074b2c-r3): das Gold-Bild
      // zeigt den QiOne an der Stahlkette. Ist „Ohne Kette“ gewählt (bei nur „Ohne Kette“
      // lieferbar die Vorwahl), eröffnet die Galerie mit diesem Produktfoto des QiOne® 2 Pro
      // ohne Kette, derselbe Schalter wie Überschrift und Kaufleiste. Es steht sonst nirgends
      // auf der Seite (Box und Zusammenfassung zeigen QiOne1.webp, EL-20261128-e9f6b23e).
      // Shopify-Master 2056 px. Rückweg: Eintrag löschen.
      galerieBild: {
        url: CDN + 'QiOne2.webp?v=1732874829',
        altText: 'QiOne® 2 Pro Anhänger aus Chirurgenstahl in Schrägansicht',
        width: 2056,
        height: 2056,
      },
      // TEXTE DER SEITE BEI „OHNE KETTE“ (Challenger-Befund chm-20261130-15074b2c-r1,
      // Nachbau -nb1): ist die Wahl „Ohne Kette“, nennt die Seite keine Kette mehr
      // (Kopfzeile, Zusammenfassung über dem Kaufknopf); ist keine Länge lieferbar,
      // wird der Längen-Schritt zum Band-Schritt ohne Maßband und Grenzregel.
      // Kundentext über den Skill qiblanco-texte 2.0.0, Akte dec907aa89c2bcc5.
      produkt: 'QiOne® 2 Pro',
      kurzzeile: '2. Generation · mit schwarzem Baumwollband',
      schritt: {auszeichnung: 'Band.', titel: 'Am Baumwollband trägst du ihn den ganzen Tag um den Hals.'},
      summeTitel: 'Dein QiOne® 2 Pro mit Baumwollband.',
      // NUR OHNE KETTE LIEFERBAR (Challenger-Befund chm-20261130-15074b2c-r2): Überschrift,
      // Kaufleiste und Schluss-Banner nennen `produkt` statt „+ Necklace“, der Banner den
      // Preis der Wahl; diese Einträge fallen weg, weil sie eine Kette im Paket versprechen
      // (Länge, Set-Preis mit Kette, Tragen an der Kette, Kette aus demselben Stahl).
      ausblenden: {
        faq: ['Welche Länge passt zu mir?', 'Warum kostet das Set {preis}?', 'Wie trage ich den QiOne® 2 Pro?'],
        wissen: ['Den ganzen Tag bei dir.'],
        fakten: ['Kette und Gehäuse sind aus demselben Stahl. Er läuft nicht an.'],
      },
    },
  },
  {
    id: 'qibracelet',
    name: 'QiBracelet®',
    rabatt: '−200 €',
    preis: 1378,
    uvp: 1578,
    bild: BF_GOLD_BILDER.qibracelet,
    // Das frühere Deal-Bild (helles Shop-Foto) fällt auf der Deal-Seite weg (Elina EL-20261111-83f5cc6d).
    altBild: 'QiBracelet1.webp',
    bildAlt: 'QiBracelet® Armreif',
    seite: '687ghgf4ed',
    // Je Variante (Shopify-Varianten-Nummer von qibracelet S/M/L).
    linkJeVariante: {
      43666904056076: '/cart/43666904056076:1',
      43666904088844: '/cart/43666904088844:1',
      43673322160396: '/cart/43673322160396:1',
    },
  },
  {
    id: 'qihome-air',
    name: 'QiHome® Air',
    rabatt: '−400 €',
    preis: 4583,
    uvp: 4983,
    bild: BF_GOLD_BILDER['qihome-air'],
    altBild: 'QiHome1.webp',
    bildAlt: 'QiHome® Air',
    seite: '56huz67dds',
    link: '/cart/32238705967174:1',
  },
  {
    id: 'kakao',
    name: 'Crystal Cacao · Awake & Create',
    rabatt: '−76 €',
    preis: 76,
    uvp: 152,
    bild: BF_GOLD_BILDER['kakao-awake-create'],
    bildAlt: 'Crystal Cacao Awake und Create, zwei Kakao-Packungen im Set',
    // EINE Kakao-Deal-Seite mit Set-Wahl (Elina EL-20261111-fa47cfd9, Dauerregel deal-seiten-regel).
    seite: 'j7hcyb802kn',
  },
];

/*
 * KAKAO: EINE DEAL-SEITE MIT SET-WAHL (Elina EL-20261111-fa47cfd9, GO 11.11.2026).
 * /products/j7hcyb802kn zeigt die drei Sets als Pillen; Bild, Preis und
 * Warenkorb-Link folgen dem gewählten Set. ?set=<id> wählt beim Laden vor
 * (serverseitig, Bild und Link stimmen schon im HTML). Ohne Parameter oder bei
 * unbekanntem Wert: das erste Set. Preise wörtlich: je Set 76 € statt 152 €
 * (kauf 2, zahl 1), Links aus Elinas gemessener Liste (Kasse = 76 €).
 *
 * SEIT 24.11.2026 OHNE CODE (Christian: „USA-Shop ist jetzt ideal gelöst. Auch
 * ohne, dass irgendein Spezialrabatt angezeigt wird“): der Knopf legt je Set
 * ein eigenes natives Bundle zu 76 € (Vergleichspreis 152 €) in den Warenkorb,
 * Handles awcr37shyj / aw783hfn / 37cr378n (kryptisch, versteckt, ohne
 * Kollektion; Komponenten Awake 6668 / Create 6666 wie die übrigen Bundles).
 * Vorher: Set-Produkt zu 122 € plus Code BF26-KAKAO-NKSKX (−46 €). Die Zeile ist
 * keine Set-Zeile der Kakao-Normalform (Handle nicht in KAKAO_ZEILEN): Menge 1
 * je Bundle, Plus und Minus ein ganzes Bundle. Nach BF (30.11.) gehen die drei
 * Bundles zurück in den Entwurf (Rückweg im Job
 * 20261124-prio1-de-shop-bundles-wie-us-zaehler-1-ohne-rabattcode-warenkorb-flackern).
 */
export const BF_KAKAO_SEITE = 'j7hcyb802kn';
export const BF_KAKAO_SETS = [
  {
    id: 'create-awake',
    // Eigenes BF-Bundle (natives Shopify-Bundle, 76 € statt 152 €, ohne Code; Christian 24.11.2026 „wie US“).
    variante: '54552762614028',
    pille: '1x Awake + 1x Create',
    name: 'Crystal Cacao 1x Awake + 1x Create',
    basis: 'bundle-1x-awake-1x-create',
    bild: BF_GOLD_BILDER['kakao-awake-create'],
    bildAlt: 'Crystal Cacao Awake und Create, je eine Packung',
    link: 'https://crystal-cacao.com/cart/54540698485004:1,44685294567692:1',
  },
  {
    id: '2x-awake',
    // Eigenes BF-Bundle (natives Shopify-Bundle, 76 € statt 152 €, ohne Code; Christian 24.11.2026 „wie US“).
    variante: '54552759697676',
    pille: '2x Awake',
    name: 'Crystal Cacao 2x Awake',
    basis: 'bundle-2x-awake',
    bild: BF_GOLD_BILDER['kakao-2x-awake'],
    bildAlt: 'Zwei Packungen Crystal Cacao Awake',
    link: 'https://crystal-cacao.com/cart/54540698485004:2',
  },
  {
    id: '2x-create',
    // Eigenes BF-Bundle (natives Shopify-Bundle, 76 € statt 152 €, ohne Code; Christian 24.11.2026 „wie US“).
    variante: '54552759140620',
    pille: '2x Create',
    name: 'Crystal Cacao 2x Create',
    basis: 'mengenrabatt-2x',
    bild: BF_GOLD_BILDER['kakao-2x-create'],
    bildAlt: 'Zwei Packungen Crystal Cacao Create',
    link: 'https://crystal-cacao.com/cart/44685294567692:2',
  },
];

/** Set zu einer id; unbekannt oder leer = das erste Set (1x Awake + 1x Create). */
export function bfKakaoSet(id) {
  return BF_KAKAO_SETS.find((s) => s.id === id) ?? BF_KAKAO_SETS[0];
}

/** Adresse der Kakao-Deal-Seite mit Set-Vorwahl (für bf-deals, Mails, Ads). */
export function bfKakaoPfad(setId, el = null) {
  const q = new URLSearchParams({set: bfKakaoSet(setId).id});
  if (el) q.set('el', el);
  return `/products/${BF_KAKAO_SEITE}?${q.toString()}`;
}

/*
 * WEITERLEITUNGEN DER ALTEN KAKAO-ADRESSEN (Elina EL-20261111-fa47cfd9, Punkt 3),
 * nur bis BF_DEAL_ENDE, 302 (vorübergehend), mit passender Set-Vorwahl. Alle
 * Abfrageparameter (el, utm_*, fbclid, markt ...) kommen mit; `set` setzt die
 * Tabelle. `nurEuro`: bundle-2x-awake und mengenrabatt-2x sind die normalen
 * Kakao-Set-Seiten. Sie leiten nur im Euro-Markt weiter (dort gilt der Code);
 * in jedem anderen Markt und nach dem 30.11. zeigen sie ihre normale Seite.
 * Die übrigen Adressen sind reine Deal-Adressen ohne eigene Seite.
 */
export const BF_KAKAO_UMLEITUNGEN = {
  awcr37shyj: {set: 'create-awake'},
  aw783hfn: {set: '2x-awake'},
  '37cr378n': {set: '2x-create'},
  'crystal-cacao-angebot': {set: 'create-awake'},
  'bundle-2x-awake': {set: '2x-awake', nurEuro: true},
  'mengenrabatt-2x': {set: '2x-create', nurEuro: true},
};

/**
 * Ziel der Weiterleitung einer alten Kakao-Adresse, nur im Zeitfenster.
 * @returns {{pfad: string, nurEuro: boolean} | null}
 */
export function bfKakaoUmleitung(handle, requestUrl, jetzt = Date.now()) {
  const u = BF_KAKAO_UMLEITUNGEN[handle];
  if (!u || !bfDealZeitAktiv(jetzt)) return null;
  const q = new URLSearchParams({set: u.set});
  let alt;
  try {
    alt = new URL(requestUrl).searchParams;
  } catch {
    alt = new URLSearchParams();
  }
  alt.forEach((wert, schluessel) => {
    if (schluessel !== 'set') q.append(schluessel, wert);
  });
  return {pfad: `/products/${BF_KAKAO_SEITE}?${q.toString()}`, nurEuro: Boolean(u.nurEuro)};
}

/**
 * Deal-Seiten: Handle unter /products/ -> Deal. `basis` ist das Produkt, dessen
 * Seite gerendert wird, `art` die Fassung (alpha-angebot, alpha-qibracelet,
 * alpha-qihome, standard).
 */
// 8kendiw34hd und pjdz538hgs0 haben eigene Routen (products.8kendiw34hd.jsx,
// products.pjdz538hgs0.jsx); die leihen die Deal-Fassung von jhsdhze783 bzw.
// 734husd8hh. Ihr Eintrag hier macht sie zum Klickziel von bf-deals und der
// Galerie (Elina EL-20261111-cc43922e: Bild, Titel und „Jetzt kaufen“ führen auf
// 8kendiw34hd / pjdz538hgs0). jhsdhze783 / 734husd8hh bleiben als Mail-Adressen.
export const BF_DEAL_SEITEN = {
  '8kendiw34hd': {deal: '2x-qione-2-pro', basis: '8kendiw34hd', art: 'alpha-angebot'},
  pjdz538hgs0: {deal: 'qione-2-pro-necklace', basis: 'pjdz538hgs0', art: 'alpha-angebot'},
  jhsdhze783: {deal: '2x-qione-2-pro', basis: '8kendiw34hd', art: 'alpha-angebot'},
  '734husd8hh': {deal: 'qione-2-pro-necklace', basis: 'pjdz538hgs0', art: 'alpha-angebot'},
  '687ghgf4ed': {deal: 'qibracelet', basis: 'qibracelet', art: 'alpha-qibracelet'},
  '56huz67dds': {deal: 'qihome-air', basis: 'qihome-air', art: 'alpha-qihome'},
  // Kakao: EINE Seite mit Set-Wahl (Elina EL-20261111-fa47cfd9). Die früheren drei Kakao-Deal-Adressen
  // awcr37shyj / aw783hfn / 37cr378n leiten bis BF_DEAL_ENDE auf sie weiter (BF_KAKAO_UMLEITUNGEN).
  [BF_KAKAO_SEITE]: {
    deal: 'kakao',
    basis: 'bundle-1x-awake-1x-create',
    art: 'kakao-sets',
    name: 'Crystal Cacao · Kauf 2, zahl 1',
  },
};

/** true, solange die BF-Codes gelten (Ende 03.12.2026 23:59 Berlin, Verlängerung EL-20261125-af020142). */
export function bfDealZeitAktiv(jetzt = Date.now()) {
  return jetzt <= Date.parse(BF_DEAL_ENDE);
}

/**
 * Deal-Seite zu einem Handle, nur im Zeitfenster; sonst null.
 * @returns {{handle: string, deal: string, basis: string, art: string} | null}
 */
export function bfDealSeite(handle, jetzt = Date.now()) {
  const s = BF_DEAL_SEITEN[handle];
  if (!s || !bfDealZeitAktiv(jetzt)) return null;
  return {handle, ...s};
}

/*
 * DEAL-SEITEN IN JEDEM LAND (Elina EL-20261113-5ea5fb42, Notfall 13.11.2026):
 * Die Deal-Seiten hingen am Euro-Markt. Wer aus CH, GB, US, Asien usw. kam
 * (Shopify-Markt nach Standort), bekam auf 8kendiw34hd, pjdz538hgs0 und
 * j7hcyb802kn ein 404 und auf 687ghgf4ed und 56huz67dds die Weiterleitung
 * auf die normale Produktseite. Gemessen 13.11. mit ?markt=CH/GB/TH/US/ID.
 * Deshalb laufen Deal-Adressen im Aktionszeitraum immer im Markt DE (EUR),
 * egal woher der Besuch kommt, auch mit ?markt=… und für die .data-Abrufe
 * der Seitennavigation. Die Kasse folgt weiter der Lieferadresse.
 */
const BF_DEAL_PFAD = /^\/products\/([^/.?#]+)(?:\.data)?\/?$/;

/** true = Deal-Adresse im Aktionszeitraum, der Markt wird auf DE gesetzt. */
export function bfDealPfadImDeutschShop(requestUrl, jetzt = Date.now()) {
  let pfad;
  try {
    pfad = new URL(requestUrl).pathname;
  } catch {
    return false;
  }
  const m = BF_DEAL_PFAD.exec(pfad);
  if (!m) return false;
  let handle;
  try {
    handle = decodeURIComponent(m[1]).toLowerCase();
  } catch {
    return false;
  }
  // Nur echte Deal-Adressen. Die alten Kakao-Adressen leiten ohnehin weiter;
  // bundle-2x-awake und mengenrabatt-2x bleiben außerhalb des Euro-Markts
  // normale Set-Seiten (BF_KAKAO_UMLEITUNGEN, nurEuro).
  return Boolean(bfDealSeite(handle, jetzt));
}

export function bfDeal(id) {
  return BF_DEALS.find((d) => d.id === id) ?? null;
}

/**
 * Preis und Streichpreis des Deals in die Produktdaten schreiben (Loader), damit
 * jede Stelle der Seite, die aus Shopify liest (Preiszeile, Raten, Bezahlart,
 * Zusammenfassung, Kaufleiste, FAQ), denselben BF-Preis nennt. Nur in Euro:
 * die BF-Codes gelten im Global Deutsch-Shop in EUR, eine Fremdwährung behält
 * ihren Shopify-Preis.
 */
export function bfDealPreiseSetzen(product, seite) {
  const deal = seite ? bfDeal(seite.deal) : null;
  if (!product || !deal) return product;
  // Jede Variante im Baum, auch die in options[].optionValues[].firstSelectableVariant
  // und adjacentVariants: die Größenwahl liest dort, und nach einem Wechsel darf
  // kein Shopify-Preis des Basisprodukts auftauchen.
  const neu = (wert, tiefe = 0) => {
    if (tiefe > 8 || wert === null || typeof wert !== 'object') return wert;
    if (Array.isArray(wert)) return wert.map((x) => neu(x, tiefe + 1));
    const kopie = {};
    for (const [k, v] of Object.entries(wert)) kopie[k] = neu(v, tiefe + 1);
    if (kopie.price?.amount !== undefined && kopie.price?.currencyCode === 'EUR') {
      kopie.price = {...kopie.price, amount: String(deal.preis)};
      kopie.compareAtPrice = {amount: String(deal.uvp), currencyCode: 'EUR'};
    }
    return kopie;
  };
  return neu(product);
}

/**
 * Gilt die Deal-Fassung für den Markt dieses Abrufs? Die BF-Codes und Links
 * gelten im Deutsch-Shop in Euro. In einem anderen Markt (z. B. USA, USD)
 * bleibt alles wie vor dem Deal: die Bundle-Adressen antworten 404 (Shopify-
 * Weiterleitung), 8kendiw34hd/pjdz538hgs0 zeigen ihre normale Seite.
 */
export function bfDealMarktPasst(product) {
  const c =
    product?.selectedOrFirstAvailableVariant?.price?.currencyCode ??
    product?.variants?.nodes?.[0]?.price?.currencyCode ??
    null;
  return c === 'EUR';
}

function variantenNummer(gid) {
  const m = /(\d+)$/.exec(String(gid ?? ''));
  return m ? m[1] : null;
}

/**
 * Warenkorb-Link des Deals zu den Zeilen des Kaufknopfs. null = für diese Wahl
 * gibt es keinen Deal-Link (z. B. ausverkaufte Kettenlänge): dann ist der
 * Knopf gesperrt, nie der normale Warenkorb des Basisprodukts.
 */
export function bfDealLink(seite, lines) {
  const deal = seite ? bfDeal(seite.deal) : null;
  if (!deal) return null;
  if (seite.link) return seite.link;
  const zeile = Array.isArray(lines) ? lines[0] : null;
  if (deal.linkJeVariante) {
    return deal.linkJeVariante[variantenNummer(zeile?.merchandiseId)] ?? null;
  }
  if (deal.linkJeLaenge) {
    const attr = (zeile?.attributes ?? []).find((a) => a.key === 'Kettenlänge');
    if (deal.ohneKette && attr?.value === deal.ohneKette.wert) return deal.ohneKette.link;
    const cm = attr ? Number.parseInt(attr.value, 10) : NaN;
    return deal.linkJeLaenge[cm] ?? null;
  }
  return deal.link ?? null;
}

/*
 * WARENKORB STATT KASSE (Elina EL-20261112-5c71f6ff, GO 12.11.2026): der Kaufknopf
 * der Deal-Seite legt den Deal in den Warenkorb. Deals sind kombinierbar; die
 * BF-Codes setzt der Server (routes/cart.jsx, bf-deal-codes.server.js) beim
 * Hinzufügen dazu, nie der Browser, und nur, wenn das Merkmal bfDeal mitkommt
 * (Rabatt nur über den Deal-Weg). Jede Deal-Zeile trägt das Merkmal _bf_deal,
 * damit Deals im Warenkorb getrennte Zeilen bleiben.
 */
export const BF_DEAL_MERKMAL = '_bf_deal';

function zeilenAusLink(link, dealId) {
  const m = /\/cart\/([0-9:,]+)/.exec(String(link ?? ''));
  if (!m) return [];
  return m[1]
    .split(',')
    .map((teil) => teil.split(':'))
    .filter(([id]) => /^\d+$/.test(id))
    .map(([id, menge]) => ({
      merchandiseId: `gid://shopify/ProductVariant/${id}`,
      quantity: Number.parseInt(menge ?? '1', 10) || 1,
      attributes: [{key: BF_DEAL_MERKMAL, value: dealId}],
    }));
}

/**
 * Warenkorbzeilen des Deals zur Wahl des Kaufknopfs (gleiche Wahl wie
 * bfDealLink). Leer = für diese Wahl kein Deal (z. B. ausverkaufte Länge).
 */
export function bfDealZeilen(seite, lines) {
  const deal = seite ? bfDeal(seite.deal) : null;
  if (!deal) return [];
  return zeilenAusLink(bfDealLink(seite, lines), bfDealKennung(seite, lines));
}

/** Ist die Wahl „Ohne Kette · mit Baumwollband“? (Zeilenattribut Kettenlänge = ohneKette.wert) */
export function bfOhneKetteGewaehlt(seite, lines) {
  const deal = seite ? bfDeal(seite.deal) : null;
  if (!deal?.ohneKette) return false;
  const zeile = Array.isArray(lines) ? lines[0] : null;
  const attr = (zeile?.attributes ?? []).find((a) => a.key === 'Kettenlänge');
  return attr?.value === deal.ohneKette.wert;
}

/**
 * Kennung, unter der der Server die BF-Codes setzt und die Zeile ihr Merkmal
 * _bf_deal trägt: die Deal-Kennung, bei „Ohne Kette“ die eigene (eigener Code).
 */
export function bfDealKennung(seite, lines) {
  const deal = seite ? bfDeal(seite.deal) : null;
  if (!deal) return null;
  return bfOhneKetteGewaehlt(seite, lines) ? deal.ohneKette.id : deal.id;
}

/**
 * Preis und Streichpreis der Wahl „Ohne Kette“ zum angezeigten Deal-Preis.
 * Euro zum Deal-Preis: die Beträge aus den Daten (1.032 / 1.238 €). Anderes
 * Land (Warenkorb-Betrag in Landeswährung): im selben Verhältnis, auf die
 * ganze Einheit gerundet; die Kasse rechnet den Code selbst.
 */
export function bfOhneKettePreis(deal, preis, streich, waehrung) {
  const o = deal?.ohneKette;
  if (!o || !(preis > 0)) return {preis, streich};
  if (waehrung === 'EUR' && preis === deal.preis) return {preis: o.preis, streich: o.uvp};
  const f = (x, a, b) => Math.round((x * a) / b);
  return {preis: f(preis, o.preis, deal.preis), streich: streich ? f(streich, o.uvp, deal.uvp) : null};
}

/** Warenkorbzeile eines Kakao-Sets (Set-Produkt, Menge 1). */
export function bfKakaoZeilen(setId) {
  const set = bfKakaoSet(setId);
  return set.variante
    ? [
        {
          merchandiseId: `gid://shopify/ProductVariant/${set.variante}`,
          quantity: 1,
          attributes: [{key: BF_DEAL_MERKMAL, value: 'kakao'}],
        },
      ]
    : [];
}

/** BF-Gold-Bild einer Deal-Seite (Kakao: das Bild des Sets der Seite). */
export function bfDealBild(seite) {
  const deal = seite ? bfDeal(seite.deal) : null;
  if (!deal) return null;
  return {url: seite.bild ?? deal.bild, altText: seite.bildAlt ?? deal.bildAlt};
}

/**
 * BF-Gold-Bild als erstes Bild der Deal-Seite (Elina EL-20261111-a9af196f): vorn
 * in product.images und als Bild der gewählten Variante (die Standard-Seite
 * zeigt selectedOrFirstAvailableVariant.image als Hauptbild). `filter` darf
 * Produktfotos aussortieren (z. B. unscharfe auf der Angebotsfassung).
 */
export function bfDealBildSetzen(product, seite, filter = null) {
  const b = bfDealBild(seite);
  const nodes = product?.images?.nodes;
  if (!b?.url || !Array.isArray(nodes)) return product;
  const vorn = {
    id: `bf-deal-bild-${seite.handle ?? seite.deal}`,
    url: b.url,
    altText: b.altText,
    width: BF_GOLD_KANTE,
    height: BF_GOLD_KANTE,
  };
  const alt = bfDeal(seite.deal)?.altBild;
  const sectionBilder = bfSectionBildNamen(seite.basis);
  const rest = (filter ? nodes.filter(filter) : nodes).filter(
    (n) =>
      n?.url !== b.url &&
      !(alt && String(n?.url ?? '').split('?')[0].endsWith('/' + alt)) &&
      !sectionBilder.has(dateiName(n?.url)),
  );
  const variante = (v) => (v && typeof v === 'object' ? {...v, image: vorn} : v);
  // Das frühere Deal-Bild auch in Varianten-Bildern (Größenwahl, Nachbarvarianten) durch das Gold-Bild ersetzen,
  // damit es nach einem Größenwechsel nicht zurückkommt.
  const tausch = (wert, tiefe = 0) => {
    if (!alt || tiefe > 8 || wert === null || typeof wert !== 'object') return wert;
    if (Array.isArray(wert)) return wert.map((x) => tausch(x, tiefe + 1));
    if (typeof wert.url === 'string' && wert.url.split('?')[0].endsWith('/' + alt)) return vorn;
    const kopie = {};
    for (const [k, v] of Object.entries(wert)) kopie[k] = tausch(v, tiefe + 1);
    return kopie;
  };
  const neu = tausch(product);
  return {
    ...neu,
    images: {...product.images, nodes: [vorn, ...rest]},
    selectedOrFirstAvailableVariant: variante(neu.selectedOrFirstAvailableVariant),
  };
}

/** Galerie-Kacheln ohne den aktuellen Deal. */
export function andereDeals(seite) {
  return BF_DEALS.filter((d) => d.id !== seite?.deal);
}

/*
 * KACHEL-LINK DER GALERIE „Sieh dir unsere anderen Deals an“ (Elina EL-20261128-f9205aa3):
 * jede Kachel verlinkt genau wie der Newsletter (mail-manager bf-serie-inhalte.json, Feld
 * „seite“): Deal-Seite + Deal-Parameter el=BF2025, beim Kakao mit Set-Vorwahl create-awake
 * (wie die Deal-Übersicht bf-deals). Bild, Titel und Knopf nehmen dieselbe Adresse.
 */
export const BF_DEAL_EL = 'BF2025';
export function bfKachelPfad(d) {
  if (d.seite === BF_KAKAO_SEITE) return bfKakaoPfad('create-awake', BF_DEAL_EL);
  return `/products/${d.seite}?el=${BF_DEAL_EL}`;
}

/*
 * COUNTDOWN-LOGIK DER BF-SEITEN DE (Elina EL-20261112-5c71f6ff, GO 12.11.2026), EINE Stelle für
 * rote Leiste der Deal-Seiten, großen Countdown auf bf-deals und Pre-Access (hier in bf-deals-daten.js):
 *   vor 13.11.2026 18:00 Berlin            „Pre-Sale startet in …“  (Ziel 13.11. 18:00, passend zur ersten Mail;
 *                                           Korrektur Elina EL-20261112-6b5fe5df, vorher 00:00)
 *   ab 13.11. 18:00 bis 26.11. 23:59 Berlin „Pre-Sale endet in …“    (Ziel 27.11. 00:00 = Ende 26.11. 23:59)
 *   ab 27.11.2026 00:00 Berlin              „Black Friday endet in …“ (Ziel 01.12. 00:00 = Ende 30.11. 23:59)
 *   ab 01.12.2026 00:00 Berlin              „Verlängert, endet in …“  (Ziel 04.12. 00:00 = Ende 03.12. 23:59;
 *                                           Elina EL-20261125-af020142, Verlängerung analog Vorjahr)
 *   danach                                  kein Countdown
 * Testzeit auf allen Seiten: ?pab_jetzt=<ISO>.
 */
export const BF_PRESALE_START = '2026-11-13T17:00:00Z';
export const BF_PRESALE_ENDE = '2026-11-26T23:00:00Z';
export const BF_SALE_ENDE = '2026-11-30T23:00:00Z';
export const BF_VERL_ENDE = '2026-12-03T23:00:00Z';

export const BF_PHASEN = [
  {
    id: 'vorher',
    bis: BF_PRESALE_START,
    titel: 'Pre-Sale startet in',
    datum: 'Freitag, 13. November 2026 · 18:00 Uhr',
    satz: 'Pre-Sale startet am 13.11.2026 um 18:00 Uhr',
  },
  {
    id: 'presale',
    bis: BF_PRESALE_ENDE,
    titel: 'Pre-Sale endet in',
    datum: 'Donnerstag, 26. November 2026 · 23:59 Uhr',
    satz: 'Pre-Sale endet am 26.11.2026 um 23:59 Uhr',
  },
  {
    id: 'sale',
    bis: BF_SALE_ENDE,
    titel: 'Black Friday endet in',
    datum: 'Montag, 30. November 2026 · 23:59 Uhr',
    satz: 'Black Friday endet am 30.11.2026 um 23:59 Uhr',
  },
  {
    id: 'verlaengert',
    bis: BF_VERL_ENDE,
    titel: 'Verlängert, endet in',
    datum: 'Donnerstag, 3. Dezember 2026 · 23:59 Uhr',
    satz: 'Verlängert bis 03.12.2026 um 23:59 Uhr',
  },
];

/** Phase zum Zeitpunkt (ms) oder null nach dem Sale-Ende. */
export function bfPhase(jetzt) {
  return BF_PHASEN.find((p) => jetzt < Date.parse(p.bis)) ?? null;
}

/** Restsekunden bis zum Ziel der Phase (nie negativ). */
export function bfRestSekunden(phase, jetzt) {
  return phase ? Math.max(0, Math.floor((Date.parse(phase.bis) - jetzt) / 1000)) : 0;
}
