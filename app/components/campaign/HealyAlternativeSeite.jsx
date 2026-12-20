import {Link} from 'react-router';
import {useLpPreis, waehrungVon} from '~/lib/lp-preis';
import {usePreisMitStreichVon} from '~/components/reusables/PreisMitStreich';
import {bruttoAnzeige, formatPreis} from '~/lib/markt-pricing';
import {absoluteCanonical} from '~/lib/seo';
import {isoMitZone} from '~/lib/datum';
import {KOERPER_SPERRE, istSchemaSicher} from '~/lib/koerpersperre';

/**
 * /pages/healy-alternative — „Was ist eine gute Alternative zu Healy?"
 *
 * Auftrag: GEO-Grossjob 20261007-GROSSJOB-geo-manager-chatgpt-perplexity-grok-
 * gemini-sichtbarkeit, Segment s04 (Christian, 07.10.2026: „Vergleichs- bzw.
 * Alternativseiten … faktisch und fair, keine Herabsetzung, Kritik an uns nach
 * außen nie zitieren"). Die Antwort steht im ersten Absatz: so schneiden
 * Antwortsysteme Texte in zitierbare Stücke.
 *
 * HAUPTBEGRIFF „Healy Alternative" (seit 2026-11-10, SEO-Maßnahmen L22 und
 * L26 M-SP-20261017-healy-alternative in EINEM Eingriff, Job seo-2026-w46-
 * l22-healy-alternative-75f9): Titel, H1, meta description und erster Satz
 * führen ihn vorn, in der Schreibweise, in der gesucht wird. Gemessen vor dem
 * Umbau (Search Console, Seite x Suchanfrage, 09.10.-06.11.2026): einziger
 * sichtbarer Begriff „healy alternative", 2 Impressionen auf Platz 6,0, also
 * nicht in den Top 3. Die Frage „Was ist eine gute Alternative zu Healy?"
 * bleibt als erste Antwort im ersten Absatz und in den Fragen.
 *
 * QUELLE JE ZEILE: jede Tabellenzelle verweist auf ihren Eintrag in QUELLEN
 * (Feld `quellen` je Zeile, 1-basiert wie die sichtbare Nummerierung).
 * Wer QUELLEN umsortiert, zieht die Nummern in VERGLEICH nach.
 *
 * INHALT UND DARSTELLUNG IN EINER DATEI, mit Absicht: hb-deploy Gate 2 gibt
 * app/data/ nur je Datei frei (ALLOW_GLOB), die Freigabezeile läge in
 * homepage-bauer/config/deploy.conf und damit außerhalb des Mutationsgebiets.
 * app/components/campaign/* ist frei. Wer den Inhalt nach app/data/ zieht,
 * braucht dort zuerst die Zeile.
 *
 * QUELLEN DER AUSSAGEN:
 *  - Healy: NUR Healys eigener Shop eu.healy.shop/de, abgerufen 2026-10-07
 *    (Belege im Segmentordner segmente/s04/belege/healy-quellen-*.json),
 *    erneut abgerufen 2026-12-20 (Textauszüge in claude-jobs/seo-2026-w51-
 *    l22-healy-alternative-75f9-seite-auf-platz-4-20-mit-nac/quellen/q1-q7.txt):
 *    Preise, Gerätedaten, Lieferumfang, Abo, Rückgabe und Startseite
 *    unverändert bestätigt. Nur die Kasse (Quelle 6, Empfehlungslink) bleibt
 *    auf dem Stand vom 2026-10-07 (`STAND_KASSE`): mit leerem Warenkorb leitet
 *    sie heute auf den Warenkorb um, die Angabe war nicht neu abrufbar.
 *    Gerätart, App, Lieferumfang, Preisrahmen, Abo, Rückgabe, Vertriebsweg.
 *    Keine Wertung, keine Aussage über Healys Wirkung, keine Indikationen.
 *  - Qi Blanco: _design/gorgias-fact-gate/fakten-basis.yaml (Fakten zu
 *    Rückgabe, Haltbarkeit, Material, Wasser, Sauna, gleicher Wirkung von
 *    QiOne und QiBracelet, QiHome Air ohne Strom und mit 160 m Radius) und
 *    STUDIEN_FAKTENBLATT.md (e0001, e0004).
 *  - Preise: live aus der Storefront-API (mmLadeProdukte im Loader der Route),
 *    nie als Literal. Healy-Preise: der Healy Shop Europa zeigt je Land die
 *    Steuer des Abrufers (unserem Server in Finnland 25,5 %); die Seite nennt
 *    sie mit 19 % gerechnet, alle vier Editionen ergeben dann glatte Beträge
 *    (Discover 864,79 -> 820, Obsidian 4.793,26 -> 4.545). Der Rechenweg steht
 *    sichtbar in der Quellenzeile unter der Tabelle.
 *
 * FRAGEN AUS DER GOOGLE-SUCHE (2026-12-20, Job seo-2026-w51-l22-healy-
 * alternative-75f9): Google zeigt zu „Healy Alternative" unter „Ähnliche
 * Fragen" „Wie viel kostet ein Healy?", „Wo kann ich Healy kaufen?" und
 * „Welche Wirkung hat der Healy?" (Erhebung 2026-12-17). Die ersten beiden
 * und „Was ist das Healy Frequenzgerät?" stehen wörtlich in `fragen()`,
 * belegt aus Healys Shop. Die Wirkungsfrage beantwortet die Seite nicht
 * (siehe oben: keine Aussage über Healys Wirkung). Abnahmeprobe:
 * claude-jobs/<Job>/vertrag/probe_healy_paa.py.
 *
 * WER DEN TEXT ÄNDERT, ZIEHT `GEAENDERT` NACH. Wer eine Healy-Angabe ändert,
 * ruft sie neu bei Healy ab und zieht `STAND` und das Abrufdatum der Quelle mit.
 */

export const PFAD = '/pages/healy-alternative';
const VEROEFFENTLICHT = '2026-10-07';
const GEAENDERT = '2026-12-20';
const STAND = '20. Dezember 2026';
/** Die Kasse (Quelle 6) war am 20.12. nicht neu abrufbar, ihre Angabe bleibt auf dem ersten Abruf. */
const STAND_KASSE = '7. Oktober 2026';

export const SEITE = {
  pfad: PFAD,
  titel: 'Healy Alternative ohne Akku und App: der Vergleich | Qi Blanco',
  vorspann: 'Healy im Vergleich',
  h1: 'Healy Alternative ohne Akku und App',
  beschreibung:
    'Healy Alternative ohne Akku und ohne App: der QiOne® 2 Pro. Du hängst ihn um und trägst ihn Tag und Nacht, auch unter der Dusche und in der Sauna.',
  antwort: [
    'Eine Healy Alternative, die du einfach umhängst: Der QiOne® 2 Pro von Qi Blanco braucht keinen Akku und keine App. Er ist ein Anhänger aus Chirurgenstahl mit einem Chip aus 750er Gold, und du trägst ihn Tag und Nacht.',
    'Healy ist ein kleines Gerät mit Akku für Mikrostrom-Frequenz-Programme. Du steuerst es über eine App auf dem Smartphone und wählst dort ein Programm aus.',
    'Viele, die nach einer Alternative zu Healy suchen, fragen nach Schutz vor Strahlung von Handy, WLAN und 5G und nach mehr Energie. Mehr als 14.000 Menschen tragen heute einen QiOne®, und in 171 ausgewerteten Erfahrungsberichten ging es am häufigsten um mehr Ruhe, tieferen Schlaf und mehr Energie.',
  ],
  veroeffentlicht: isoMitZone(VEROEFFENTLICHT),
  geaendert: isoMitZone(GEAENDERT),
};

/**
 * PLATZ FÜR CHRISTIANS WORTLAUT (Marken-Stimme v2, Landeseiten: „baue Platz
 * für seinen Wortlaut und ersetze ihn nie"). Leer, bis er einspricht; dann
 * {text, quelle} eintragen, die Seite zeigt ihn unter der Antwort. Nie einen
 * Satz erfinden.
 */
export const STIMME = null;

/**
 * Die Vergleichstabelle. `qione` = null heißt: der Wert kommt live (Preis).
 * `quellen`: Nummern in QUELLEN (1-basiert) je Spalte.
 */
export const VERGLEICH = [
  {
    id: 'bauart',
    merkmal: 'Bauart',
    healy: 'Kleines Gerät mit Akku für Mikrostrom-Frequenz-Programme, Healy Discover 55 × 57 × 13 mm und 32 g.',
    qione: 'Anhänger aus 316L-Chirurgenstahl mit Gitterchip® aus 750er Gold, ohne Elektronik.',
    quellen: {healy: [2], qione: [8]},
  },
  {
    id: 'anwendung',
    merkmal: 'Anwendung',
    healy: 'Du wählst ein Programm in der Healy-App, es wird auf das Gerät übertragen, und du stellst die Intensität ein.',
    qione: 'Nichts einzustellen und nichts zu bedienen.',
    quellen: {healy: [3], qione: [8]},
  },
  {
    id: 'tragen',
    merkmal: 'Tragen',
    healy: 'Healy beschreibt sein Gerät als kompakt, tragbar und leicht. Zu Healy Discover gehören Anschlusskabel, Klebeelektroden und zwei Armbänder.',
    qione: 'Als Anhänger an jeder Stelle am Körper, Tag und Nacht, auch beim Duschen, Schwimmen und in der Sauna.',
    quellen: {healy: [2, 7], qione: [8]},
  },
  {
    id: 'strom',
    merkmal: 'Strom und App',
    healy: 'Healy Discover mit Akku (145 mAh), Laden per Micro-USB, Steuerung über die Healy-App für Apple und Android.',
    qione: 'Kein Akku, kein Laden, keine App.',
    quellen: {healy: [2], qione: [8]},
  },
  {
    id: 'preis',
    merkmal: 'Preis',
    healy: 'Editionen ab 820 € (Healy Discover), die größte ab 4.545 € (Healy Obsidian), mit 19 % Mehrwertsteuer. Weitere Programmgruppen einzeln oder im Monatsabo.',
    qione: null,
    quellen: {healy: [1, 4], qione: [8]},
  },
  {
    id: 'kauf',
    merkmal: 'Kauf',
    healy: 'Im Healy Shop Europa. Zum Kauf brauchst du dort einen Empfehlungslink, Healy hilft bei der Suche nach einem Sponsor.',
    qione: 'Direkt bei Qi Blanco im Online-Shop.',
    quellen: {healy: [6], qione: [8]},
  },
  {
    id: 'frist',
    merkmal: 'Rückgabe',
    healy: '14 Tage Widerruf ab Erhalt, in Deutschland werden 5 € Rücksendekosten abgezogen.',
    qione: '20 Tage ab Ankunft, du bekommst den vollen Kaufpreis zurück.',
    quellen: {healy: [5], qione: [12]},
  },
  {
    id: 'belege',
    merkmal: 'Belege',
    healy: 'Healy nennt mehr als 20 abgeschlossene Studien zu Healy und MagHealy.',
    qione: 'Fünf veröffentlichte Arbeiten des Dartsch Scientific Instituts, davon vier Zellstudien im Labor.',
    quellen: {healy: [7], qione: [11]},
  },
];

/** „Für wen passt was?" Healy zuerst, fair und in Healys eigenen Begriffen. */
export const WAHL = [
  {
    id: 'healy',
    titel: 'Healy',
    text: 'Healy passt zu dir, wenn du gern mit dem Smartphone arbeitest und Programme selbst auswählst. Dein Paket kannst du später um weitere Programmgruppen erweitern, einzeln oder im Abo.',
  },
  {
    id: 'qione',
    titel: 'QiOne® 2 Pro',
    handle: 'qione-2-pro',
    text: 'Der QiOne® 2 Pro passt zu dir, wenn du nichts bedienen willst. Du hängst ihn um und trägst ihn beim Duschen, beim Sport und nachts. Er ist robust und für Jahrzehnte gebaut.',
    linktext: 'Zum QiOne® 2 Pro',
    haupt: true,
  },
  {
    id: 'qibracelet',
    titel: 'QiBracelet®',
    handle: 'qibracelet',
    text: 'Das QiBracelet® passt zu dir, wenn du lieber etwas am Handgelenk trägst. Es hat dieselbe Leistung wie der QiOne® 2 Pro und ist für den größeren Abstand zur Körpermitte rund 10 Prozent stärker gebaut.',
    linktext: 'Zum QiBracelet®',
  },
  {
    id: 'qihome',
    titel: 'QiHome® Air',
    handle: 'qihome-air',
    text: 'Das QiHome® Air passt zu dir, wenn du deine Räume einbeziehen willst. Es ist ideal für Schlafzimmer und Büro, braucht keinen Strom und ist auf einen Radius von bis zu 160 Metern ausgelegt.',
    linktext: 'Zum QiHome® Air',
  },
];

/** Der Closer: was drin ist, was gemessen ist, und die Einladung. */
export const BELEG = {
  titel: 'Was im QiOne® 2 Pro steckt und was gemessen ist',
  material:
    'Im QiOne® 2 Pro steckt der Gitterchip® aus 750er Gold, den wir in Bayern selbst herstellen. Das Gehäuse ist aus 316L-Chirurgenstahl, wie man ihn für Implantate verwendet, und jeder QiOne® trägt seine eigene Seriennummer.',
  klasse: 'Im Labor an Zellkulturen gemessen',
  klasseErfahrung: 'Von Anwenderinnen und Anwendern berichtet',
  klasseErklaerung: 'Unsere Erklärung',
  studien:
    'Das Dartsch Scientific Institut von Prof. Dr. Peter C. Dartsch hat unsere Produkte in unserem Auftrag in fünf Arbeiten untersucht. Vier davon sind Zellstudien im Labor, die fünfte wertet 171 Erfahrungsberichte aus, und alle fünf sind in Fachzeitschriften erschienen.',
  zahl:
    'In der ersten Arbeit von 2021 wurden menschliche Immunzellen vier Stunden lang Handystrahlung ausgesetzt. Ihre Fähigkeit, Abwehr-Radikale zu bilden, sank auf 60,5 ± 3,9 Prozent der unbestrahlten Kontrolle. Lag ein QiOne® 2 Pro daneben, blieben 84,7 ± 7,0 Prozent erhalten.',
  erfahrung:
    'Viele unserer Kundinnen und Kunden erzählen von mehr Ruhe und mehr Energie im Alltag. In 171 ausgewerteten Erfahrungsberichten nannten sie am häufigsten mehr Ruhe und Gelassenheit sowie tieferen Schlaf, je in rund 20 Prozent der Berichte. Mehr Energie und Vitalität folgten mit rund 17 Prozent.',
  erklaerung:
    'Unsere Erklärung für das, was im Chip passiert, dreht sich um die Ordnung von Wasser, das sogenannte kohärente Wasser. Wir stellen sie als Hypothese vor, so wie es auch die Publikationen tun.',
  einladung:
    'Am besten probierst du es selbst aus. Trag den QiOne® 2 Pro 20 Tage, und wenn er nicht zu dir passt, bekommst du den vollen Kaufpreis zurück.',
};

/**
 * Häufige Fragen. `preis` ist der Anzeigepreis des QiOne® 2 Pro oder null
 * (Storefront-API nicht erreichbar): dann nennt die Antwort keinen Betrag,
 * statt einen alten zu raten.
 */
export function fragen(preis) {
  return [
    {
      id: 'healy-oder-qi-blanco',
      q: 'Healy oder Qi Blanco: was ist besser?',
      a: 'Das hängt davon ab, wie du es nutzen willst. Healy passt, wenn du gern Programme in einer App auswählst und damit Anwendungen durchführst. Der QiOne® 2 Pro von Qi Blanco passt, wenn du etwas tragen willst, das ohne Akku und ohne Folgekosten auskommt und dich den ganzen Tag begleitet.',
    },
    {
      id: 'unterschied',
      q: 'Was ist der Unterschied zwischen Healy und dem QiOne® 2 Pro?',
      a: 'Healy ist ein kleines Gerät mit Akku für Mikrostrom-Frequenz-Programme. Du wählst die Programme in einer App aus, zum Lieferumfang gehören Anschlusskabel, Klebeelektroden und Armbänder. Der QiOne® 2 Pro ist ein Anhänger aus Chirurgenstahl mit einem Chip aus 750er Gold, er hat keine Elektronik, und du trägst ihn einfach den ganzen Tag.',
    },
    {
      id: 'was-ist-healy',
      q: 'Was ist das Healy Frequenzgerät?',
      a: 'Healy ist ein kleines Gerät von Healy World. Es gibt Mikrostrom-Frequenzprogramme ab und wird über die Healy App auf dem Smartphone gesteuert, ob Apple oder Android, verbunden per Bluetooth. Der Strom gelangt über Klebeelektroden oder ein Armband an deine Haut. Healy Discover ist 55 × 57 × 13 mm groß und wiegt 32 g. Im Akku stecken 145 mAh, dazu kommen mehr als 60 Programme in 7 Gruppen. Unser QiOne® 2 Pro kommt ganz ohne Strom, Akku und App aus.',
    },
    {
      id: 'preis',
      q: 'Wie viel kostet ein Healy?',
      a:
        'Ein Healy kostet je nach Edition zwischen 820 € und 4.545 €. Am günstigsten ist Healy Discover mit 820 €, es folgen Healy Evolve mit 1.610 € und Healy Pro mit 2.600 €, ganz oben liegt Healy Obsidian mit 4.545 €. ' +
        `Der Healy Shop Europa zeigte uns am ${STAND} finnische Mehrwertsteuer, also haben wir auf 19 % deutsche umgerechnet. ` +
        'Weitere Programmgruppen gibt es einzeln oder im Monatsabo ab 15,47 €. ' +
        (preis
          ? `Der QiOne® 2 Pro kostet ${preis}, einmal bezahlt und ohne Folgekosten.`
          : 'Den QiOne® 2 Pro bezahlst du einmal und ohne Folgekosten, den Preis nennt seine Produktseite.'),
    },
    {
      id: 'healy-kaufen',
      q: 'Wo kann ich Healy kaufen?',
      a: "Healy kaufst du im eigenen Online-Shop des Herstellers, dem Healy Shop Europa unter eu.healy.shop. Dort gibt es Healy Discover, Healy Evolve, Healy Pro und Healy Obsidian, dazu die Programmgruppen. Widerrufsrecht: 14 Tage ab Erhalt. Unseren QiOne® 2 Pro gibt's direkt bei uns auf qiblanco.com, mit 20 Tagen Rückgabe ab Ankunft.",
    },
    {
      id: 'aufladen',
      q: 'Muss man den QiOne® 2 Pro aufladen?',
      a: 'Nein. Der QiOne® 2 Pro hat keinen Akku und keine Elektronik und braucht deshalb nie eine Steckdose. Er hat auch keine Verschleißteile, und es kommen keine Folgekosten auf dich zu.',
    },
    {
      id: 'duschen-sauna',
      q: 'Kann ich mit dem QiOne® 2 Pro duschen und in die Sauna?',
      a: 'Ja. Wasser, Chlor, Meerwasser und Schweiß machen ihm nichts aus, du trägst ihn beim Duschen, Schwimmen und in der Sauna. In der Sauna kann sich das Metall erhitzen. Am Körper getragen bleibt der QiOne® 2 Pro auf Körpertemperatur, frei in der heißen Luft wird er unangenehm heiß.',
    },
    {
      id: 'zwanzig-tage',
      q: 'Wie lange kann ich den QiOne® 2 Pro zurückgeben?',
      a: 'Du hast 20 Tage ab Ankunft der Lieferung. Passt er nicht zu dir, bekommst du den vollen Kaufpreis zurück, ohne Angabe von Gründen.',
    },
    {
      id: 'studien',
      q: 'Gibt es Studien zum QiOne® 2 Pro?',
      a: 'Ja. Das Dartsch Scientific Institut von Prof. Dr. Peter C. Dartsch hat unsere Produkte in unserem Auftrag in fünf Arbeiten untersucht. Vier davon sind Zellstudien im Labor, die fünfte wertet 171 Erfahrungsberichte aus, und alle fünf sind in Fachzeitschriften erschienen.',
    },
    {
      id: 'herstellung',
      q: 'Wo wird der QiOne® 2 Pro hergestellt?',
      a: 'In Bayern. Wir entwickeln und fertigen den QiOne® 2 Pro dort vollständig, und auch den Gitterchip® aus 750er Gold stellen wir selbst her. Jeder QiOne® trägt seine eigene Seriennummer.',
    },
  ];
}

export const QUELLEN = [
  {titel: 'Healy Wellness Editionen, Preise', von: 'Healy World', url: 'https://eu.healy.shop/de/produkt-kategorie/healy-editionen/'},
  {titel: 'Healy Discover: Lieferumfang, Technische Daten, Abonnement', von: 'Healy World', url: 'https://eu.healy.shop/de/produkt/healy-discover/'},
  {titel: 'Healy für ganzheitliche Gesundheit: Gerät, App und Programmgruppen', von: 'Healy World', url: 'https://eu.healy.shop/de/healy-for-holistic-health/'},
  {titel: 'Healy Programmgruppen, Preise im Abo', von: 'Healy World', url: 'https://eu.healy.shop/de/produkt-kategorie/programmgruppen/'},
  {titel: 'Healy Rückgaberecht', von: 'Healy World', url: 'https://eu.healy.shop/de/rueckgaberecht/'},
  {titel: 'Healy Kasse: Kauf mit Empfehlungslink', von: 'Healy World', url: 'https://eu.healy.shop/de/checkout/', abgerufen: STAND_KASSE},
  {titel: 'Healy World Startseite: Angabe zu den Studien, Gerät kompakt und tragbar', von: 'Healy World', url: 'https://eu.healy.shop/de/'},
  {titel: 'QiOne® 2 Pro: Material, Tragen und Preis', von: 'Qi Blanco', to: '/products/qione-2-pro'},
  {titel: 'Studie Immunzellen, Japan Journal of Medicine 2021, DOI 10.31488/JJM.165', von: 'Dartsch Scientific Institut', to: '/pages/studie-immunzellen'},
  {titel: 'Studie Nutzererfahrung, Advances in Bioengineering & Biomedical Science Research 2024', von: 'Dartsch Scientific Institut', to: '/pages/studie-nutzererfahrung'},
  {titel: 'Alle fünf Arbeiten im Überblick', von: 'Qi Blanco', to: '/pages/studien'},
  {titel: 'Häufige Fragen: Rückgabe in 20 Tagen', von: 'Qi Blanco', to: '/pages/faq'},
];

/* ======================================================================== */
/* PREIS UND STRUKTURIERTE DATEN                                            */
/* ======================================================================== */

/**
 * Preis für die Antworten (Fragen und Schema): derselbe Kassenbetrag wie auf
 * der Seite (bruttoAnzeige, Land aus dem Loader). NUR in Euro: US-Besucher und
 * damit US-Crawler (GPTBot, ClaudeBot) bekommen vom Shop Dollarpreise
 * (FREIGESCHALTETE_MAERKTE enthält US); in einer deutschen Antwort nennt die
 * Seite dann keinen Betrag. Fehlt das Produkt, ist der Preis null.
 */
export function preisFuerSchema(products, land = 'DE', handle = 'qione-2-pro') {
  const p = (products || []).find((x) => x?.handle === handle);
  if (!p || waehrungVon(p) !== 'EUR') return null;
  return formatPreis(bruttoAnzeige(p.priceRange.minVariantPrice.amount, handle, 'EUR', land), 'EUR');
}

/**
 * GL-SPR-0008 an der Stelle, an der Text maschinenlesbar wird: dieselbe
 * Körpersperre wie auf den Wasser-Seiten, aus app/lib/koerpersperre.js (ein
 * Vokabular, keine zweite Liste). app/lib/faq-schema.js passt hier nicht: sein
 * Deny-Netz sperrt /koh(ä|ae)rent/ und /energetisch/ und würde Fragen zu
 * Healys „bioenergetischem Feld" oder zum kohärenten Wasser still verschlucken.
 * Trifft die Sperre, fehlt die Frage im Schema, und die Probe des Segments
 * (S3: FAQPage trägt so viele Fragen wie die Seite zeigt) meldet es.
 *
 * NICHT SCHMALER, obwohl die Seite über ein fremdes Gerät spricht (geprüft
 * 2026-11-13, Auftrag 20261113-koerpersperre-healy-zweite-kopie): die Quellen-
 * regel oben schließt jede Aussage über Healys Wirkung und jede Indikation aus.
 * Ein Satz wie „Healy-Programme helfen deinem Körper beim Entgiften" gehört
 * deshalb so wenig ins Schema wie eine Zusage über den QiOne®. Die eigene
 * Abschrift von 2026-10-07 hatte sechs der damals acht Wasser-Muster, ohne
 * genannten Grund, und ließ den Entgiften-Satz durch. Gemessen an allen 153
 * Textblättern dieser Datei trifft die gemeinsame Sperre keinen; die FAQPage
 * trägt vorher wie nachher alle acht Fragen mit demselben JSON.
 */
export {KOERPER_SPERRE, istSchemaSicher};

export function strukturierteDaten(preis) {
  const url = absoluteCanonical(PFAD);
  const qiBlanco = {'@type': 'Organization', name: 'Qi Blanco', url: absoluteCanonical('/')};
  const artikel = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#artikel`,
    headline: SEITE.h1,
    description: SEITE.beschreibung,
    abstract: SEITE.antwort[0],
    inLanguage: 'de-DE',
    url,
    mainEntityOfPage: url,
    datePublished: SEITE.veroeffentlicht,
    dateModified: SEITE.geaendert,
    author: qiBlanco,
    publisher: qiBlanco,
    about: [
      {'@type': 'Thing', name: 'Healy'},
      {'@type': 'Thing', name: 'QiOne® 2 Pro', url: absoluteCanonical('/products/qione-2-pro')},
    ],
    citation: QUELLEN.map((q) => ({
      '@type': 'CreativeWork',
      name: q.titel,
      publisher: {'@type': 'Organization', name: q.von},
      url: q.url || absoluteCanonical(q.to),
    })),
  };
  const sicher = fragen(preis).filter((f) => istSchemaSicher(`${f.q}\n${f.a}`));
  const faq = sicher.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        '@id': `${url}#fragen`,
        inLanguage: 'de-DE',
        mainEntity: sicher.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: {'@type': 'Answer', text: f.a},
        })),
      }
    : null;
  return [artikel, faq].filter(Boolean);
}

/* ======================================================================== */
/* DARSTELLUNG                                                              */
/* ======================================================================== */

/**
 * Quellverweis in einer Tabellenzelle: „Quelle 2" bzw. „Quellen 2, 3", jede
 * Nummer springt auf ihren Eintrag in der Quellenliste (id quelle-N).
 */
function ZellQuelle({nummern = []}) {
  if (!nummern.length) return null;
  return (
    <span className="hea__zquelle">
      {nummern.length > 1 ? 'Quellen ' : 'Quelle '}
      {nummern.map((n, i) => (
        <span key={n}>
          {i ? ', ' : null}
          <a href={`#quelle-${n}`}>{n}</a>
        </span>
      ))}
    </span>
  );
}

/**
 * TRACKING-NAHT: keine Cookies, kein neuer Identitäts- oder Tracking-Schlüssel,
 * kein eigener Pixel. Die Knöpfe führen per <Link> auf die Kaufseiten; die
 * R1/R2/R3-Kette hängt pfad-agnostisch im root-Layout. Externe Links (Healy)
 * öffnen mit rel="noopener noreferrer nofollow".
 */
export function HealyAlternativeSeite({products = []}) {
  const {preisLabelVon} = useLpPreis();
  // Preisschild mit Streichpreis rechts (Karte, Vergleichstabelle), nur bei gepflegtem
  // höherem Vergleichspreis (PreisMitStreich, Christian 29.11.2026); sonst byte-gleich.
  const preisMitStreichVon = usePreisMitStreichVon();
  const produktVon = (handle) => products.find((x) => x?.handle === handle);
  const preisVon = (handle) => {
    const p = produktVon(handle);
    return p ? preisLabelVon(p) : null;
  };
  const schildVon = (handle) => {
    const p = produktVon(handle);
    return p ? preisMitStreichVon(p) : null;
  };
  const preis = preisVon('qione-2-pro');
  const preisSchild = schildVon('qione-2-pro');
  const qione = products.find((x) => x?.handle === 'qione-2-pro');
  const preisEuro = qione && waehrungVon(qione) === 'EUR' ? preis : null;

  return (
    <div className="hea">
      <section className="hea__kopf" data-section="hea-kopf">
        <div className="hea__inhalt">
          <p className="hea__vorspann">{SEITE.vorspann}</p>
          <h1>{SEITE.h1}</h1>
          {SEITE.antwort.map((absatz, i) => (
            <p className={i === 0 ? 'hea__lead' : undefined} key={absatz.slice(0, 24)}>
              {absatz}
            </p>
          ))}
          {STIMME?.text ? (
            <blockquote className="hea__stimme">
              <p>{STIMME.text}</p>
              <p className="hea__quelle">{STIMME.quelle}</p>
            </blockquote>
          ) : null}
        </div>
      </section>

      <section data-section="hea-vergleich" id="vergleich">
        <div className="hea__inhalt hea__inhalt--breit">
          <h2>Healy und QiOne® 2 Pro im Vergleich</h2>
          <p className="hea__einleitung">
            Die Angaben zu Healy stammen aus dem Shop von Healy World, abgerufen am {STAND}, die Angabe
            zum Kauf am {STAND_KASSE}.
          </p>
          <table className="hea__tabelle">
            <thead>
              <tr>
                <th scope="col">
                  <span className="hea__nur-lesbar">Merkmal</span>
                </th>
                <th scope="col">Healy</th>
                <th scope="col">QiOne® 2 Pro</th>
              </tr>
            </thead>
            <tbody>
              {VERGLEICH.map((z) => (
                <tr key={z.id}>
                  <th scope="row">{z.merkmal}</th>
                  <td data-label="Healy">
                    {z.healy}
                    <ZellQuelle nummern={z.quellen.healy} />
                  </td>
                  <td data-label="QiOne® 2 Pro">
                    {z.qione ??
                      (preisSchild ? (
                        <>
                          {preisSchild} einmalig, ohne Folgekosten.
                        </>
                      ) : (
                        'Einmal bezahlt, ohne Folgekosten.'
                      ))}
                    <ZellQuelle nummern={z.quellen.qione} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="hea__quelle">
            Quellen zu Healy sind sieben Seiten von eu.healy.shop, abgerufen am {STAND}, die Kasse am{' '}
            {STAND_KASSE}. Die Healy-Preise
            sind mit 19 % deutscher Mehrwertsteuer gerechnet. Der Shop zeigte bei unserem Abruf Preise mit
            25,5 % finnischer Steuer, bei Healy Discover 864,79 € mit 175,71 € Steuer. Den Preis des
            QiOne® 2 Pro nennt unser Shop tagesaktuell.
          </p>
        </div>
      </section>

      <section className="hea__wahl" data-section="hea-wahl" id="wer-passt">
        <div className="hea__inhalt">
          <h2>Healy oder Qi Blanco: für wen passt was?</h2>
          <ul className="hea__karten">
            {WAHL.map((k) => {
              const p = k.handle ? schildVon(k.handle) : null;
              return (
                <li className="hea__karte" key={k.id} id={`wahl-${k.id}`}>
                  <h3>{k.titel}</h3>
                  <p>{k.text}</p>
                  {k.handle ? (
                    <p className="hea__karte-fuss">
                      {p ? <span className="hea__preis">{p}</span> : null}
                      <Link
                        className={k.haupt ? 'hea__knopf' : 'hea__weiter'}
                        data-qa={k.haupt ? 'cta' : undefined}
                        to={`/products/${k.handle}`}
                      >
                        {k.linktext}
                      </Link>
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section data-section="hea-beleg" id="belege">
        <div className="hea__inhalt">
          <h2>{BELEG.titel}</h2>
          <p>{BELEG.material}</p>
          <h3 className="hea__klasse">{BELEG.klasse}</h3>
          <p>{BELEG.studien}</p>
          <p>{BELEG.zahl}</p>
          <p className="hea__quelle">
            Quelle: <Link to="/pages/studie-immunzellen">Studie Immunzellen</Link>, Japan Journal of
            Medicine, 2021, DOI 10.31488/JJM.165. <Link to="/pages/studien">Alle fünf Arbeiten</Link>
          </p>
          <h3 className="hea__klasse">{BELEG.klasseErfahrung}</h3>
          <p>{BELEG.erfahrung}</p>
          <p className="hea__quelle">
            Quelle: <Link to="/pages/studie-nutzererfahrung">Studie Nutzererfahrung</Link>, 171
            Erfahrungsberichte, 2024
          </p>
          <h3 className="hea__klasse">{BELEG.klasseErklaerung}</h3>
          <p>
            {BELEG.erklaerung}{' '}
            <Link to="/pages/was-ist-kohaerentes-wasser">Was kohärentes Wasser ist</Link>
          </p>
          <div className="hea__handlung">
            <p>{BELEG.einladung}</p>
            <Link className="hea__knopf" data-qa="cta" to="/products/qione-2-pro">
              QiOne® 2 Pro ansehen
            </Link>
          </div>
        </div>
      </section>

      <section className="hea__fragen-teil" data-section="hea-fragen" id="fragen">
        <div className="hea__inhalt">
          <h2>Häufige Fragen</h2>
          <dl className="hea__fragen">
            {fragen(preisEuro).map((f) => (
              <div className="hea__frage" key={f.id} id={f.id}>
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section data-section="hea-quellen" id="quellen">
        <div className="hea__inhalt">
          <h2>Quellen</h2>
          <ol className="hea__quellen">
            {QUELLEN.map((q, i) => (
              <li key={q.titel} id={`quelle-${i + 1}`}>
                {q.url ? (
                  <a href={q.url} target="_blank" rel="noopener noreferrer nofollow">
                    {q.titel}
                  </a>
                ) : (
                  <Link to={q.to}>{q.titel}</Link>
                )}
                {q.url ? `, ${q.von}, abgerufen am ${q.abgerufen || STAND}` : `, ${q.von}`}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
