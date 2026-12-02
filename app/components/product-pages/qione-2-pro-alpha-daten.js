/*
 * DATENSTELLE der QiOne-2-Pro-Kaufseite im Konfigurator (Alpha-Vorlage).
 * Schnittstelle: claude-jobs/20261027-GROSSJOB-apple-konfigurator-qione-qihome-
 * qibracelet-ab/s05/SCHNITTSTELLE.md. Das Gerüst ist product-pages/AlphaVorlage.jsx,
 * die Slots stehen in AlphaVorlageSlots.jsx; hier steht nur, was die Seite
 * hineingibt.
 *
 * STAND s06 (2026-10-28): die neuen Texte der A-Fassung, wörtlich aus
 * s03/texte-qione-2-pro.json (r4 final: PR + Sales frei, Challenger s11
 * gegengeprüft). Nicht umformuliert. Wo ein s03-Feld auf zwei Felder der
 * Vorlage verteilt wird (Überschrift = Auszeichnung + Titel), ist der Wortlaut
 * an der Satzgrenze geteilt. Gitterchip® statt ™ (main #1071, Christian
 * 28.10.2026 „ja Gitterchip machen wir ab jetzt überall mit ®“). Die alten
 * Texte bleiben in B (/products/qione-2-pro-b).
 *
 * PREISE stehen hier NICHT: Gerät und Ketten kommen aus Shopify (Seite und
 * Kasse nennen dieselbe Zahl). `{preis}` füllt die Route aus Shopify,
 * `{rate12}` die Vorlage (Hausformel ceil(Preis / 12), nur Markt DE).
 */

/*
 * Band oben (wie /products/qi-alpha „Kohärentes Licht / - Ultra High Vibe
 * Mode -“): s03 kopf.overline als Titel, kopf.modus als Unterzeile, dazu die
 * vorhandene 360-Grad-Drehung des QiOne® 2 Pro (Produkt360Video, Ersatzbild
 * zuerst, nie Schwarz).
 */
export const BAND = {
  titel: 'Kohärentes Wasser',
  unter: '- Always On Mode -',
  drehung: 'qione',
};

export const PRODUKT = {
  // overline/modus stehen im Band darüber (einmal, nicht doppelt).
  overline: null,
  modus: null,
  name: 'QiOne® 2 Pro',
  claim: 'Lifetime Wearable',
  kurzzeile: '2. Generation · 8× so viel Leistungsvolumen wie der QiOne® 1',
  // Elinas Kernpunkte (EL-20261027-c05a2273, „von Elina entschieden“).
  // Punkt 1 seit 02.11.2026 (Christian: „statt persönliches Wachstum mal
  // gesteigerte Zellleistung“), Job 20261102-prio2-startseite-qione-header-
  // leistung-statt-vererben-pr-manager. Reihenfolge Zelle · Schutz · Quantenfeld;
  // Zeichen 'kraft' (Blitz) aus den Faktenkacheln der Vorlage.
  punkte: [
    {zeichen: 'kraft', text: 'Gesteigerte Zellleistung'},
    {zeichen: 'schutz', text: 'Schutz vor E-Smog, 5G & 6G'},
    {zeichen: 'quantenfeld', text: 'Gesteigerte Anbindung zum Quantenfeld'},
  ],
  // Kundenfrage Nr. 1 „Welches passt zu mir?“ (s02, Anna 24 von 106): Weg
  // zum Vergleich weiter unten (id in der Route). Ein Textlink, kein Knopf.
  vergleichLink: {text: 'Welches passt zu mir? Modelle vergleichen', href: '#geraetevergleich'},
  herkunft: ['Designed in Germany.', 'Made in Germany.'],
};

/* Shopify führt nur „Default Title“: der Schritt Variante entfällt. */
export const VARIANTE = null;

/*
 * KETTE (Christian Z6 „man qione 2 pro könnte man auch gleich die Kette mit
 * verkaufen“; Elina Punkt 6). SEIT 29.11.2026 NECKLACE 2 (Christian: „Necklace 1
 * aus dem Shop raus … beim QiOne 2 Pro macht man nur die Metallvarianten zur
 * Auswahl, die 5 Längen, so wie es bisher halt auch war … Lieferdatum offiziell
 * März 2027“, Job 20261129-prio1-necklace1-raus-necklace2-zum-qione2pro-…).
 * Ein Produkt `necklace-2` trägt beide Metalle; `material` wählt die Varianten
 * (Chirurgenstahl 40/45/50/60/75 cm, Vollgold 45/50/60 cm laut Shopify).
 * Gerät und Kette gehen in EINER LinesAdd-Aktion in den Warenkorb; die
 * Kettenzeile trägt den Lieferhinweis (Warenkorb, Kasse, Bestellmail). Der
 * QiOne® 2 Pro geht sofort raus, die Kette folgt (Teillieferung,
 * versanddienstmeister/bin/vdm_teilversand.py).
 * Rückweg Necklace 1: handle 'qione-kette', ohne material/attribute, KETTE_GOLD
 * sichtbar false (git revert dieses Commits).
 */
const laengenSpanne = (cm) =>
  cm.length > 1 ? `${cm[0]} bis ${cm[cm.length - 1]} cm` : `${cm[0]} cm`;

const KETTE_LIEFERUNG = [{key: 'Lieferbar', value: 'März 2027, kommt separat'}];

export const KETTE = {
  handle: 'necklace-2',
  material: /chirurgenstahl|surgical steel/i,
  auszeichnung: 'Kette.',
  titel: 'Necklace 2 für deinen QiOne® 2 Pro.',
  zeile:
    'Chirurgenstahl oder 750er ethisches Vollgold. Dein QiOne® 2 Pro kommt sofort, die Kette im März 2027.',
  ohne: {
    titel: 'Ohne Kette',
    text: 'Das Baumwollband liegt bei.',
  },
  // Kachelname aus der Länge der Shopify-Variante („Chirurgenstahl / 45 cm“ -> 45 cm).
  name: (cm) => `${cm} cm Chirurgenstahl`,
  box: (cm) => `Necklace 2, ${cm} cm Chirurgenstahl (Lieferung März 2027)`,
  attribute: KETTE_LIEFERUNG,
  /*
   * MATERIAL-AUSWAHL wie beim Qi Alpha (Christian 29.11.2026, Nachtrag 2:
   * „mit Baumwollband ist Standard. Dann als zweites ist eben mit
   * Chirurgenstahl und dann mit ethisches Vollgold. Und da steht dann schon
   * wie gewohnt ab“). Job 20261129-prio1-necklace1-…-r2-material-auswahl-…
   * Die „ab“-Beträge rechnet die Vorlage aus den Shopify-Preisen der
   * lieferbaren Längen (nichts neu bepreist). Rückweg: Feld entfernen, dann
   * zeigt die Vorlage wieder die flache Kettenwahl.
   */
  materialAuswahl: {
    auszeichnung: 'Material.',
    titel: 'Am Baumwollband oder an Necklace 2.',
    zeile: 'Das Baumwollband ist immer dabei. Necklace 2 ist ideal geeignet für Qi Alpha® und QiOne® 2 Pro.',
    band: {
      titel: 'Baumwollband',
      text: 'Standard, ohne Kette.',
      preis: 'inklusive',
      bild: {
        url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/box-baumwollband.webp?v=1793303086',
        alt: 'Schwarzes Baumwollband für den QiOne® 2 Pro, aufgerollt und geknotet',
      },
    },
    // Längenspanne aus den lieferbaren Shopify-Varianten (cm aufsteigend).
    stahl: {titel: 'Chirurgenstahl', text: (cm) => `Necklace 2, ${laengenSpanne(cm)}.`},
    gold: {titel: 'Ethisches Vollgold', text: (cm) => `Necklace 2, 750er Gold, ${laengenSpanne(cm)}.`},
    laengeTitel: 'Wähle die Länge.',
    vorwahlCm: 60,
    hinweis: 'Kette: Lieferung März 2027. Dein QiOne® 2 Pro kommt sofort, die Kette separat.',
  },
  bilder: [
    {
      url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/necklace-2-stahl-3-ganze-kette.jpg?v=1793799944',
      alt: 'Necklace 2 aus Chirurgenstahl, ganze Kette mit Karabinerverschluss',
    },
    {
      url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/necklace-2-stahl-1-verschluss.jpg?v=1793799931',
      alt: 'Necklace 2 aus Chirurgenstahl, Verschluss mit 6-facher Laserung',
    },
  ],
};

/*
 * GOLD: dasselbe Produkt `necklace-2`, Material 750er ethisches Vollgold
 * (vorher vorbereitet und ausgeblendet, Elina Punkt 6).
 */
export const KETTE_GOLD = {
  sichtbar: true,
  handle: 'necklace-2',
  material: /vollgold|solid gold/i,
  name: (cm) => `${cm} cm 750er ethisches Vollgold`,
  box: (cm) => `Necklace 2, ${cm} cm 750er ethisches Vollgold (Lieferung März 2027)`,
  attribute: KETTE_LIEFERUNG,
  bilder: [
    {
      url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/necklace-2-gold-3-ganze-kette.jpg?v=1793799973',
      alt: 'Necklace 2 aus 750er ethischem Vollgold, ganze Kette mit Karabinerverschluss',
    },
    {
      url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/necklace-2-gold-1-verschluss.jpg?v=1793799960',
      alt: 'Necklace 2 aus 750er ethischem Vollgold, Verschluss mit 6-facher Laserung',
    },
  ],
};

/*
 * BEZAHLART (s03: drei Karten direkt / PayPal / Klarna). {rate12} setzt die
 * Logik aus dem Preis ein (ceil(Preis / 12), nur Markt DE, ab 500 €). Ohne
 * Ratenangebot bleibt nur „Direkt bezahlen“ und kein Raten-Titel.
 * `hinweis` ist der Kaufbox-Bestand (KaufZusage.jsx), s03 unverändert.
 */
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

/* Zusammenfassung mit EINEM Kaufknopf. Die 20 Tage stehen als dritte Zeile. */
export const ZUSAMMENFASSUNG = {
  auszeichnung: 'Dein neuer QiOne® 2 Pro.',
  titel: 'Genau so, wie du ihn willst.',
  zeilen: [
    'Kostenloser, versicherter Versand innerhalb Deutschlands',
    'Versand am nächsten Werktag',
    '20 Tage zu Hause testen, voller Kaufpreis zurück',
  ],
  knopf: 'In den Warenkorb legen',
  ruecknahme: null,
};

/*
 * What's in the Box: nur Bilder mit Bildunterschrift, keine Liste darunter
 * (Christian 29.10.2026 Z1 „ein foto erstellen des baumwollbandes und es dann
 * nicht mehr unten drunter anzeigen … wie beim qi braclet“). Das Gerät zeigt
 * die Vorlage selbst (erstes Shopify-Bild), die gewählte Kette ebenso. Das
 * Bandbild ist nach den Bestandsfotos gebaut (Job 20261029-apple-seiten-box-
 * foto-band-preisanker-weg-raten-mit-kette, Abgleich im RESULT).
 */
export const BOX = {
  titel: "What's in the Box",
  kacheln: [
    {
      name: 'Baumwollband',
      bild: {
        // Shopify-Files Global Deutsch-Shop (GL-PRO-0015: Medien aufs CDN), gid://shopify/MediaImage/77521064132876
        url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/box-baumwollband.webp?v=1793303086',
        alt: 'Schwarzes Baumwollband für den QiOne® 2 Pro, aufgerollt und geknotet',
      },
    },
  ],
};

/* Faktenkacheln (s03 kacheln: groß, Titel, Satz). */
/*
 * Karten-Bereich WIRKUNG statt LEBENSDAUER (Christian 16.11.2026 17:20: „ich
 * hätte gern, dass dieser Bereich für die Wirkung konzipiert wird, also was
 * erhält der Kunde?“). Vorn die Wirkung; Lebensdauer, Material, Stückzahl und
 * Herkunft bleiben als kleine Vertrauenszeile darunter (vertrauen), nicht
 * gelöscht. Job 20261116-prio2-produktseiten-wirkung-statt-lebensdauer-….
 */
export const FAKTEN = {
  ueberschrift: null,
  kacheln: [
    {
      icon: 'studie',
      zahl: '5',
      titel: 'Publizierte Peer-Review-Studien',
      satz: 'Von Fachleuten geprüft, in Fachzeitschriften erschienen.',
    },
    {
      icon: 'wellen',
      zahl: 'Wasserfest',
      titel: 'Du legst ihn nie ab',
      satz: 'Sauna, Meer, Chlor, Schweiß, Sonne: Dein QiOne® 2 Pro bleibt an dir. So wirkt er rund um die Uhr.',
    },
    {
      icon: 'kraft',
      zahl: '8×',
      // \u00a0: „1“ bleibt am Namen, kein Waisen-Umbruch im Kacheltitel (gemessen 1440 px).
      titel: 'Achtmal so viel Leistung wie der QiOne®\u00a01',
      // r2 17.11.2026 (Christian: AI-Sprache komplett raus; KI-Richter-Stellen ersetzt, Job 20261117-prio2-produktseiten-feedback-r2-alle-nachtraege-seit-16-11-umsetzen).
      satz: 'Für knapp den dreifachen Preis bekommst du achtmal so viel Leistungsvolumen wie beim QiOne® 1.',
    },
  ],
  vertrauen: {
    titel: 'Einmal kaufen. Für ein Leben gebaut.',
    zeilen: [
      {icon: 'dauer', text: 'Hält ein Leben lang. Kein Akku, keine Elektronik. Dein QiOne® 2 Pro wird nie leer.'},
      {icon: 'material', text: 'Gehäuse aus Chirurgenstahl. Gitterchip® aus einer eigenen 750er Goldlegierung.'},
      {icon: 'bayern', text: 'Gefertigt in Bayern. Goldschmiede vollenden jedes Detail von Hand.'},
    ],
  },
};

/* 20-Tage-Element: eine Zeile mit Zeichen, Details aufklappbar (s03 vertrauen). */
export const RISIKOFREI = {
  zeile: '20 Tage zu Hause testen. Passt er nicht, bekommst du den vollen Kaufpreis zurück.',
  details: ['Die 20 Tage beginnen, wenn er bei dir ankommt.', 'Die Rücksendung zahlen wir.'],
  // Kein Link auf /pages/neu-oder-gebraucht (Christian 28.09.2026, kein
  // Weglink von Kaufseiten; Grossjob 20260928-…-licht s14, weglink-sperre Gate 23).
};

/*
 * Slot „Modelle vergleichen“ (Gewinner Gerätevergleich, s02 Z40). Überschrift
 * = s03 kopf.vergleich_link („Welches passt zu mir?“), die Zeilen je Gerät
 * sind die s04-Zeilen der QiBracelet-Seite (PR + Sales frei), damit alle drei
 * Seiten dieselbe Sprache führen.
 */
export const VERGLEICH = {
  ueberschrift: 'Welches passt zu mir?',
  intro: null,
  zeilen: {
    'qione-2-pro': 'Am Hals. Unter oder über der Kleidung.',
    qibracelet: 'Am Handgelenk. Den ganzen Tag.',
    'qihome-air': 'Im Raum, für die ganze Familie.',
  },
};

/* Nutzen-Raster (s03 nutzen): vier Spalten im Slot „Wissen“, über dem Kapitel. */
export const NUTZEN = {
  ueberschrift: 'Ruhe, die du immer bei dir trägst.',
  spalten: [
    {
      etikett: 'Technologie',
      titel: 'Er wirkt, immer.',
      text: 'Im Kern sitzt der Gitterchip® 2.0 aus einer eigenen 750er Goldlegierung. Wassermoleküle in seiner Nähe gehen in den kohärenten Zustand über. Das hat starke Vorteile für dein Körperwasser.',
    },
    {
      etikett: 'Wissenschaft',
      titel: 'Im Labor bleiben Immunzellen mit dem QiOne® 2 Pro stark.',
      text: 'Prof. Dr. Peter C. Dartsch hat menschliche Immunzellen im Labor vier Stunden lang mit Handystrahlung belastet. Ungeschützt fiel ihre Abwehrleistung auf 60,5 Prozent. Mit dem QiOne® 2 Pro hielt sie 84,7 Prozent.',
      link: {text: 'Zur Studie', href: '/pages/studie-immunzellen'},
    },
    {
      etikett: 'Erfahrungen',
      titel: 'Endlich wieder durchschlafen.',
      text: 'Das schreiben Menschen, die den QiOne® 2 Pro tragen. Viele erzählen auch von mehr Ruhe und mehr Energie.',
      // {sterne}: Google-Note live (useGoogleRating, wie der Preisanker).
      // Rendert als GoogleZitat „4,8 ★★★★★ G“ (Standard 17.11.2026).
      link: {text: '{sterne} ★ bei Google', href: 'google'},
    },
    {
      etikett: 'Service',
      // anna: Lichtkern-Kugel davor, Kugel und Titel öffnen Annas Chat (Christian 12.11.2026).
      anna: true,
      titel: 'Eine Frage? Frag Anna.',
      text: 'Anna antwortet dir sofort im Chat. Per E-Mail antwortet dir unser Team persönlich, werktags.',
    },
  ],
};

/* Slot „Wissen“ (Qi-Alpha-Stil). `bild`: Index des Shopify-Produktbilds. */
export const WISSEN = {
  kapitel: [
    {
      etikett: 'Erdstrahlung',
      titel: 'Ruhig schlafen, egal was unter dir liegt.',
      absaetze: [
        // s09-r2 (Christian Zy 29.10.2026, s09-r2: keine Angst-Sprache, kein Zurueckschrecken): der Satz über flachen Schlaf
        // und schweren Morgen ist gestrichen, der Block nennt nur noch den Zustand.
        // r2 17.11.2026 (Christian: AI-Sprache komplett raus; KI-Richter-Stellen ersetzt, Job 20261117-prio2-produktseiten-feedback-r2-alle-nachtraege-seit-16-11-umsetzen).
        'Zu Handy und WLAN kommt Erdstrahlung aus Wasseradern, Gesteinsbrüchen und Gitternetzen dazu.',
        'Der QiOne® 2 Pro bringt das Wasser in deinem Körper in den kohärenten Zustand, Tag und Nacht, egal wo dein Bett steht.',
      ],
      bild: 1,
    },
  ],
  studien: null,
};

/*
 * Weltrekord (s03 weltrekord): „Weltrekordhalter im Kraftsport“ ohne Zahl,
 * bis Christian Z49 beantwortet (Rückfrage 2026-10-27, Empfehlung ohne Zahl).
 * Video über die Fassade YoutubeIframe (kein Player vorab, kein Schwarz).
 */
export const WELTREKORD = {
  siegel: 'Weltrekordhalter im Kraftsport',
  titel: 'Frank Delventhal sagt Danke.',
  text: 'Er bog 16 mm Rundstahl über seinen Nasenrücken. Er sprengte eine Kette fünfmal mit dem Brustkorb. Hör selbst, wofür er dankt.',
  quellen: [
    {
      text: 'Weltrekord Nasenbiegen 16 mm (YouTube, Hamburg Kettlebell Club)',
      href: 'https://www.youtube.com/watch?v=c2hmIX75nmA',
    },
    {
      text: 'Weltrekord Kettensprengen 5× (YouTube, Hamburg Kettlebell Club)',
      href: 'https://www.youtube.com/watch?v=XrLInrRwWk0',
    },
  ],
  video: 'ugzSE3UXno4',
  videoTitel: 'Weltrekordhalter Frank Delventhal spricht über seine Erfahrungen mit dem QiOne®',
};

/*
 * Slot „Stimmen“: Überschrift = s03 „{sterne} ★ bei Google“ (Link auf
 * Google), darunter echte Google-Bewertungen zum QiOne® 2 Pro im Wortlaut
 * (s02/quellen/bewertungen-auszug.txt, Google, 5 Sterne). Nur Sätze, die kein
 * anderes Gerät nennen und für sich allein stehen.
 */
export const STIMMEN_GOOGLE = {
  ueberschrift: '{bewertung} ★ bei Google',
  note: '4,8',
  instagram: 'Auf Instagram.',
  stimmen: [
    {
      text: 'In herausfordernden Momenten fasse ich den QiOne kurz an und schon kehrt Ruhe ein.',
      quelle: 'Google-Bewertung, Oktober 2026',
    },
    {
      text: 'Insgesamt fühle ich mich ausgeglichener, entspannter und mehr bei mir.',
      quelle: 'Google-Bewertung, Oktober 2026',
    },
    {
      text: 'Seit ich den QiOne®2Pro trage, habe ich mehr Klarheit bei Entscheidungen und fühle mich selbstsicherer.',
      quelle: 'Google-Bewertung, November 2025',
    },
  ],
};
/* Daten-Slot STIMMEN der Vorlage bleibt leer: die Route gibt den Slot herein. */
export const STIMMEN = null;

/*
 * Zeile unter den Fragen: interner Weg auf den Ratgeber /pages/elektrosmog-schutz-schmuck
 * (Christian 14.11.2026 „ranken wir … durch geilen Inhalt?“, Repair r2 Punkt 5, Rang 0
 * CW-20261202-596a30e3; Job 20261115-seo-kaufbegriffe-r2-dach-produktlinks). Steht unter
 * den Kundenfragen, nie in Kaufbox, Hero oder Kaufleiste. Text über den Skill qiblanco-texte
 * (Akte 3a3b8650580fc3c7; Vorfassung d4939285eaf989e5 vom KI-Klang-Richter als umständlich gewarnt). Gerendert in der Route als `nachsatz` von AlphaFaqMitRate.
 * Rückweg: diesen Export und das Prop in der Route entfernen.
 */
export const RATGEBER_HINWEIS = {
  vor: 'Das Armband ist rund 10 % stärker gebaut und wirkt so genau wie der Anhänger. Nimm, was zu dir passt:',
  linkText: 'Elektrosmog-Schutz als Schmuck im Überblick',
  nach: '.',
  href: '/pages/elektrosmog-schutz-schmuck',
};

export const FAQ = {
  ueberschrift: 'Deine Fragen zum QiOne® 2 Pro.',
  fragen: [
    {
      f: 'Welches passt zu mir: QiOne® 2 Pro, QiBracelet® oder QiHome® Air?',
      a: 'Der QiOne® 2 Pro ist für dich, wenn du deinen Schutz den ganzen Tag am Körper tragen willst, an der Kette um den Hals. Das QiBracelet® bringt dieselbe Wirkung ans Handgelenk. Das QiHome® Air ordnet dein ganzes Zuhause, bis 160 m im Umkreis.',
    },
    {
      f: 'Warum kostet der QiOne® 2 Pro {preis}?',
      a: 'Du kaufst ihn einmal und trägst ihn jahrzehntelang. Sein Gitterchip® entsteht in unserer Fertigung in Bayern, aus einer eigenen 750er Goldlegierung. Sein Gehäuse ist aus Chirurgenstahl. Goldschmiede vollenden jedes Detail von Hand. Gegenüber dem QiOne® 1 hat er achtmal so viel Leistungsvolumen, zum knapp dreifachen Preis. In Raten zahlst du 12 × {rate12} €, mit 0 % Finanzierung über PayPal oder Klarna.',
    },
    {
      f: 'Wie trage ich den QiOne® 2 Pro?',
      a: 'Du trägst ihn, wo du willst: an der Kette um den Hals oder in der Hosentasche, nah am Körper. Manche erleben die ersten Tage als intensiv. Dann trag ihn über der Kleidung oder leg ihn nachts ab, bis du dich an ihn gewöhnt hast. Seine Öse misst 2,5 mm, Necklace 2 passt dazu.',
    },
    {
      f: 'Kann ich den QiOne® 2 Pro an meiner eigenen Kette tragen?',
      a: "Ja, der QiOne® 2 Pro hält an jeder Kette, die durch seine Öse passt. Wir empfehlen eine Kette mit Unterbrechern statt einer durchgehend geschlossenen Metallkette. Im März 2027 kommt unsere Necklace 2 aus ethischem 750er Vollgold oder Chirurgenstahl. Bis dahin tut's das mitgelieferte Baumwollband.",
    },
    {
      f: 'Kann ich ihn zurückgeben, wenn er nicht zu mir passt?',
      a: 'Ja. Du testest ihn 20 Tage zu Hause, ab dem Tag, an dem er bei dir ankommt. Passt er nicht, schickst du ihn kostenlos zurück. Du bekommst den vollen Kaufpreis erstattet.',
    },
    {
      f: 'Wie lange hält der QiOne® 2 Pro?',
      a: 'Jahrzehnte. Ohne Akku und ohne Elektronik gibt es nichts, das leer wird. Du trägst ihn, solange du willst.',
    },
    {
      f: 'Wie funktioniert der QiOne®?',
      a: 'Über ein statisches Feld. Die Goldatome im Gitterchip® stehen in fester Ordnung und erzeugen dieses Feld. In ihm bilden Wassermoleküle mehr Wasserstoffbrücken. So entsteht kohärentes Wasser, in der Forschung EZ-Wasser genannt. Das geschieht in deinem Körper, solange du ihn trägst.',
    },
  ],
};
