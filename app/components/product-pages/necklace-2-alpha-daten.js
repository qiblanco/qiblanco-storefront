/*
 * DATENSTELLE der Kaufseite /products/necklace-2 (Necklace 2 für Qi Alpha®
 * und QiOne® 2 Pro; Christian 04.11.2026, Job 20261104-prio5-neues-produkt-necklace-2).
 * TEXTE NEUTRAL SEIT 29.11.2026 (Christian: „bei Necklace 2 stört mich …, dass
 * da Logo von Qi Alpha und sowas draufsteht. Das einfach nicht erwähnen …
 * ideal geeignet für Qi Alpha und QiOne 2 Pro … keinen Schwerpunkt setzen“;
 * „Das Lieferdatum ist jetzt offiziell März 2027“). Kein Logo-Bezug, kein
 * Vergleich mit Necklace 1 (ausverkauft), beide Geräte gleichwertig.
 * Gerüst: product-pages/AlphaVorlage.jsx. Neu ist die STUFEN-WAHL: erst das
 * Material, dann die Länge, die es in diesem Material gibt.
 *
 * Wortlaut Christian: „Logo auf dem Verschluss“, „6-fache Laserung am
 * Verschluss“, „sehr stabil“, „sehr langlebig“, „ideal für den Qi Alpha“.
 * Beilage: Dem Qi Alpha® liegt ein Necklace 2 in 60 cm bei, das Material dieser
 * Beilage ist nicht genannt und steht darum nicht hier. Necklace 1 (bisherige
 * QiOne-Kette) hat weder Logo noch Laserung.
 * Durchmesser und Stahlsorte stehen hier nicht: sie sind für diese Kette nicht
 * genannt. PREISE und Längen kommen aus Shopify.
 */
const GOLD = '750er ethisches Vollgold';
const STAHL = 'Chirurgenstahl';

export const BAND = null;

export const PRODUKT = {
  overline: null,
  modus: null,
  name: 'Necklace 2 für Qi Alpha® und QiOne® 2 Pro',
  claim: 'Ideal geeignet für Qi Alpha® und QiOne® 2 Pro.',
  kurzzeile: '750er ethisches Vollgold oder Chirurgenstahl',
  punkte: [
    {zeichen: 'wellen', text: 'Ideal geeignet für Qi Alpha® und QiOne® 2 Pro'},
    {zeichen: 'schutz', text: '6-fache Laserung am Verschluss'},
    {zeichen: 'material', text: 'Sehr stabil und sehr langlebig'},
    {zeichen: 'neu', text: 'Lieferung März 2027'},
  ],
  vergleichLink: null,
  herkunft: ['Designed in Germany.', 'Made in Germany.'],
};

const LAENGEN = {
  '40 cm': {zeile: 'Eng am Hals'},
  '45 cm': {zeile: 'Am Schlüsselbein'},
  '50 cm': {zeile: 'Knapp unter dem Schlüsselbein'},
  '60 cm': {zeile: 'Auf dem Brustbein'},
  '75 cm': {zeile: 'Lang, gut über der Kleidung'},
};

const ZEILEN_GEMEINSAM = [
  'Versicherter Versand, ab 99 € in Deutschland kostenlos',
  '20 Tage zu Hause testen, voller Kaufpreis zurück',
];

export const VARIANTE = {
  // Vorwahl wie beim Qi Alpha®: 60 cm.
  start: {Material: GOLD, Länge: '60 cm'},
  bildZurWahl: (bild, wahl) =>
    wahl?.Material === GOLD
      ? (bild?.altText ?? '').includes('Vollgold')
      : (bild?.altText ?? '').includes(STAHL),
  stufen: [
    {
      option: 'Material',
      name: 'material',
      auszeichnung: 'Material.',
      titel: 'Wähle dein Metall.',
      werte: {
        [GOLD]: {
          zeile: 'Lieferung März 2027',
          liefertext: 'Vorbestellung: Lieferung März 2027',
          zusammenfassung: ['Vorbestellung: Lieferung März 2027', ...ZEILEN_GEMEINSAM],
          zeilenAttribute: [{key: 'Lieferbar', value: 'März 2027'}],
        },
        [STAHL]: {
          zeile: 'Lieferung März 2027',
          liefertext: 'Vorbestellung: Lieferung März 2027',
          zusammenfassung: ['Vorbestellung: Lieferung März 2027', ...ZEILEN_GEMEINSAM],
          zeilenAttribute: [{key: 'Lieferbar', value: 'März 2027'}],
        },
      },
    },
    {
      option: 'Länge',
      name: 'laenge-kette',
      auszeichnung: 'Länge.',
      titel: 'Wähle, wo sie liegen soll.',
      anleitung:
        'Leg ein Maßband locker um deinen Hals und lass es so tief fallen, wie dein Qi Alpha® oder QiOne® 2 Pro liegen soll. Die Zahl an dieser Stelle ist deine Länge.',
      vorwahl: '60 cm',
      werte: LAENGEN,
      grenzregel: 'Zwischen zwei Längen? Nimm die kürzere. Dann liegt er nah an der Haut.',
    },
  ],
};

export const KETTE = null;
export const KETTE_GOLD = null;

export const BEZAHLART = {
  auszeichnung: 'Bezahlart.',
  titel: 'Zahle direkt oder bequem in Raten.',
  titelDirekt: null,
  optionen: [
    {id: 'direkt', titel: 'Direkt bezahlen', zeile: 'Einmal zahlen, fertig.'},
    {id: 'paypal', titel: 'PayPal Ratenzahlung', zeile: '12 × {rate12} € im Monat'},
    {id: 'klarna', titel: 'Klarna Ratenzahlung', zeile: '12 × {rate12} € im Monat'},
  ],
  hinweis: 'In 12 Raten à {rate12} € zahlen, mit 0 % Finanzierung mit PayPal und Klarna.',
};

export const ZUSAMMENFASSUNG = {
  auszeichnung: 'Dein Necklace 2.',
  titel: 'Bereit für deinen Qi Alpha® oder QiOne® 2 Pro.',
  zeilen: ZEILEN_GEMEINSAM,
  knopf: 'Vorbestellen',
  ruecknahme: null,
};

/* Box nur mit Bild und Bildunterschrift (Christian 29.10.2026). Seit 29.11.2026 steht die ganze Kette
   je Metall als Bild 1 (Hauptmotiv ohne Logo, Nachtrag Christian), daher Bild 1. */
export const BOX = {
  titel: "What's in the Box",
  haupt: 'Necklace 2',
  bild: 0,
  kacheln: [],
};

export const FAKTEN = {
  ueberschrift: null,
  kacheln: [
    {
      icon: 'kraft',
      zahl: '6-fach',
      titel: 'Gelasert am Verschluss',
      satz: 'Sehr stabil und sehr langlebig.',
    },
    {
      icon: 'material',
      zahl: '2',
      titel: 'Metalle zur Wahl',
      satz: '750er ethisches Vollgold oder Chirurgenstahl.',
    },
    {
      // Zeichen neu statt wellen (Zeichen-Prüfung 16.11.2026: Wellen stehen sonst für Wasserfest).
      icon: 'neu',
      zahl: 'März',
      titel: 'Lieferung im März 2027',
      satz: 'Jetzt vorbestellen, geliefert wird im März 2027.',
    },
  ],
};

export const RISIKOFREI = {
  zeile: '20 Tage zu Hause testen. Passt sie nicht, bekommst du den vollen Kaufpreis zurück.',
  details: ['Die 20 Tage beginnen, wenn sie bei dir ankommt.'],
};

export const WISSEN = null;
export const STIMMEN = null;
export const VERGLEICH = null;

export const FAQ = {
  ueberschrift: 'Deine Fragen zur Kette.',
  fragen: [
    {
      f: 'Wann wird meine Kette geliefert?',
      a: 'Im März 2027, in beiden Metallen. Bestellst du sie mit einem QiOne® 2 Pro, kommt dein QiOne® 2 Pro sofort und die Kette separat im März 2027. Versandkosten zahlst du nur einmal.',
    },
    {
      f: 'Welche Längen gibt es?',
      a: 'In 750er ethischem Vollgold 45, 50 und 60 cm. In Chirurgenstahl 40, 45, 50, 60 und 75 cm.',
    },
    {
      f: 'Passt die Kette zu meinem Gerät?',
      a: 'Ja. Necklace 2 ist ideal geeignet für Qi Alpha® und QiOne® 2 Pro.',
    },
    {
      f: 'Liegt dem Qi Alpha® eine Kette bei?',
      a: 'Ja. Dem Qi Alpha® liegt ein Necklace 2 in 60 cm bei.',
    },
  ],
};
