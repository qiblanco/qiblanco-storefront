/*
 * Texte, Bilder und Werte von /pages/geldhelden (GeldheldenApple.jsx).
 *
 * TEXTE: Skill qiblanco-texte, Akten im RESULT des Auftrags 20261229-prio1-
 * landingpage-geldhelden-qione-2-pro-podcast-rabattcode. Jede Aussage mit
 * Quelle: aussagen.md in dessen Auftragsordner (dort stehen auch die Sätze,
 * die wir NICHT sagen, mit Grund).
 */
import {PRODUKT_VIDEOS} from '../../../data/produkt-videos.js';

const CDN = 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files';
const FILM = PRODUKT_VIDEOS['qione-2-pro'].videos.find((v) => v.id === 'gitterchip-in-aktion');

export const KNOPF = 'In den Warenkorb';

export const KOPF = {
  overline: 'Für Hörer der Geldhelden',
  titel: 'Die meisten reden über Strahlung. Du tust was.',
  unter: 'Der QiOne® 2 Pro ist ein Anhänger mit einem Chip aus einer Goldlegierung, der deine Zellen widerstandsfähiger macht, während dein Handy ganz normal weiterfunkt.',
  preiszeile: 'Dein Geldhelden-Code ist schon abgezogen.',
  // Freigegebenes Grundmodell als 360-Grad-Drehung, das Bild bleibt Ersatzbild.
  bild: {
    url: `${CDN}/qb-video360-ersatzbild--360-qione-front-1440--f0024fcab5ec.jpg?v=1793414659`,
    drehung: 'qione',
    alt: 'QiOne® 2 Pro von vorn, Gehäuse aus Chirurgenstahl mit goldenem Gitterchip®',
    breite: 1440,
    hoehe: 1440,
  },
};

export const GESCHICHTE = {
  etikett: 'Dipl.-Ing. Christian Bernd Bauer',
  titel: 'Ein Router, 50 Zentimeter neben dem Kopf',
  absaetze: [
    'Der große WLAN-Router hängt in Christians Büro. Er arbeitet sieben Jahre in der Entwicklung für Autoindustrie und Luftfahrt, drei Jahre leitet er die Abteilung. Dann bricht seine Leistung ein, und die freie Zeit am Abend braucht er, um sich zu erholen.',
    'Er kauft, was es gibt, und testet alles an sich selbst. Manches macht einen Unterschied, vieles nicht. Er sucht so lange nach dem gemeinsamen Nenner, bis er ihn 2018 auf einem Ärztekongress in Baden-Baden im Wasser findet. Daraus wird später der Anhänger QiOne®.',
  ],
  bild: {
    url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-geldhelden--geldhelden-interview-christian--689ecbf25151_0931666d-8dd1-4de5-87c2-224b3e5e1713.jpg?v=1798546213',
    alt: 'Christian Bauer im Gespräch mit den Geldhelden, er trägt den QiOne® 2 Pro',
    breite: 800,
    hoehe: 800,
  },
};

export const PODCAST = {
  etikett: 'Das Geldhelden-Interview',
  // Marcos Frage im Wortlaut (Interview, YouTube 13:51).
  titel: '„Was genau hast du getan?“',
  clip: {
    mp4: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-geldhelden--geldhelden-interview-ausschnitt-herkunft-schnitt-kamera-1280x720--18d1cad40fd1.mp4?v=1798551306',
    poster: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-geldhelden--geldhelden-interview-beide--4b9699bc763b.jpg?v=1798549086',
    titel: 'Ausschnitt aus dem Geldhelden-Interview',
    zeile: 'Marco Lachmann-Anke von den Geldhelden fasst Christians Antwort in eigenen Worten zusammen.',
  },
  folge: {
    id: 'BQxzbXqREWE',
    poster: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-geldhelden--geldhelden-interview-folge--775aa2062db3.jpg?v=1798546230',
    titel: 'Die ganze Folge, 41 Minuten',
    text: 'Auf Koh Phangan reden die beiden 41 Minuten über den Router im Büro, geordnetes Wasser und unseren Gitterchip®. Und Christian erzählt, warum er seine sichere Stelle aufgegeben hat.',
  },
};

export const WIRKUNG = {
  etikett: 'So wirkt er',
  titel: 'Das Handy funkt weiter, deine Zellen halten mehr aus',
  film: {mp4: FILM.mp4, poster: FILM.poster, breite: 1920, hoehe: 1080},
  schritte: [
    {titel: 'Gold macht ein ruhiges Feld', text: 'Der Gitterchip® im QiOne® 2 Pro besteht aus einer Goldlegierung. Sein statisches Feld braucht keinen Strom. Es ist ruhig und dauerhaft, wie bei einem Magneten.'},
    {titel: 'Dein Wasser ordnet sich', text: '99 von 100 Molekülen in deinem Körper sind Wasser. Im Feld des Gitterchips® ordnet sich das Wasser in deinen Zellen. Fachleute nennen es kohärentes Wasser.'},
    {titel: 'Deine Zellen werden robuster', text: 'Das geordnete Wasser legt sich als geladene Schicht um jede Zelle. So steckt sie Einflüsse von außen besser weg. Abgeschirmt wird nichts, du telefonierst wie immer.'},
  ],
};

/*
 * Werte wie /pages/qione-2-pro-details, am Original der Studien nachgelesen
 * (aussagen.md Gruppe 3). `kontrolle` = Zellen ganz ohne Strahlung.
 * Geschlossene Lücke = 100 minus offene Fläche (43,7 / 14,5 / 13,8 %).
 */
export const STUDIEN = {
  etikett: 'An Zellen gemessen',
  titel: 'Das Handy sendet. Diese Zellen halten stand.',
  text: 'Vier Stunden stehen Zellen neben einem sendenden Handy, mal mit QiOne® 2 Pro, mal ohne. Mit ihm halten sie deutlich mehr aus. Und eine Lücke schließen sie dann so gut wie Zellen, die gar keine Strahlung abbekommen.',
  ohne: 'Ohne QiOne® 2 Pro',
  mit: 'Mit QiOne® 2 Pro',
  werte: [
    {titel: 'So weit schließen Zellen eine Lücke', ohne: 56.3, mit: 85.5, kontrolle: 86.2},
    {titel: 'So dicht hält die Zellschicht', ohne: 6, mit: 72.6, kontrolle: 100},
    {titel: 'So viel leisten Immunzellen', ohne: 60.5, mit: 84.7, kontrolle: 100},
  ],
  hinweis: 'Der Strich zeigt Zellen ganz ohne Strahlung.',
  link: {text: 'Fünf Studien im Original lesen', href: '/pages/studien'},
};

export const VORTEILE = {
  titel: 'Was du am QiOne® 2 Pro hast',
  bild: {
    url: `${CDN}/qb-produkt-trage-bereich--trage-qione-2-pro-3--c6eca9d7102d.jpg`,
    alt: 'Lachender Mann im weißen T-Shirt, er trägt den QiOne® 2 Pro',
    zeile: 'Hier an eigener Kette getragen. Ein Baumwollband liegt bei.',
    breite: 1080,
    hoehe: 1350,
  },
  kacheln: [
    {titel: 'Du kommst zur Ruhe', satz: 'Unsere Träger kommen ruhiger durch den Tag und schlafen tiefer, das berichten sie am häufigsten. Viele spüren auch mehr Energie.'},
    {titel: 'Er gehört dir', satz: 'Du kaufst den QiOne® 2 Pro einmal, ohne Abo. Er arbeitet ohne Akku und ohne Elektronik und wird nie leer.'},
    {titel: 'Klein und wasserfest', satz: 'Sauna, Meer und Chlor macht er mit. Mit rund 20 mal 15 Millimetern passt er unters Hemd oder in die Hosentasche.'},
    {titel: 'In Bayern gefertigt', satz: 'Das Gehäuse ist aus Chirurgenstahl, und Goldschmiede vollenden jeden Anhänger von Hand.'},
  ],
};

/** Google-Bewertung im Wortlaut (öffentlich, 26.10.2025), Auslassung sichtbar. */
export const STIMME = {
  text: 'Als ich das erste Mal wieder im Großraumbüro war, habe ich den Unterschied deutlich gespürt. […] Fazit: Eine Investition, die kein Urlaub ersetzen kann.',
  quelle: 'Birgit Desire, Google-Bewertung',
};

export const ANGEBOT = {
  titel: 'Dein QiOne® 2 Pro.',
  text: 'Der Code GELDHELDEN kommt mit in den Warenkorb, abtippen musst du nichts. Ein Baumwollband ist dabei, du kannst den Anhänger also gleich tragen.',
  bild: {
    url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-qione-2-pro-frei-schraeg-v1-1024x1024.webp?v=1798699526',
    alt: 'QiOne® 2 Pro, leicht gedreht, mit goldenem Gitterchip®',
    breite: 1024,
    hoehe: 1024,
  },
  zusagen: [
    'Teste ihn 20 Tage zu Hause. Geld voll zurück, die Rücksendung zahlen wir.',
    'In Deutschland verschicken wir kostenlos und versichert.',
    'In Deutschland auch in 12 Raten mit 0 %, über PayPal oder Klarna.',
  ],
};

export const FRAGEN = [
  {
    f: 'Muss ich mein WLAN jetzt ausschalten?',
    a: 'Nein. Natürlich kannst du alle Strahlungsquellen rausnehmen, sagt Christian im Interview, aber es ist kein Muss mehr. Der QiOne® 2 Pro schirmt nichts ab, er stärkt deine Zellen.',
  },
  {
    f: 'Merke ich etwas davon?',
    a: 'Viele Träger erzählen von mehr Ruhe und tieferem Schlaf. Du hast 20 Tage Zeit und testest ihn bei dir zu Hause.',
  },
  {
    f: 'Wer hat das gemessen?',
    // Stand der fünf Arbeiten: /pages/studien (vier an Zellen, eine Auswertung von Erfahrungsberichten).
    a: 'In vier unserer Studien wurde an Zellen gemessen, die fünfte wertet Erfahrungsberichte von Trägern aus. Beauftragt und bezahlt haben wir alle fünf. Erschienen sind sie in Fachzeitschriften, und du kannst jede im Original lesen.',
  },
  {
    f: 'Was liegt im Paket?',
    a: 'Der QiOne® 2 Pro und ein Baumwollband, du kannst ihn also gleich umhängen. Wenn du lieber deine eigene Kette trägst, ziehst du sie durch die 2,5-mm-Öse.',
  },
  {
    f: 'Ich lebe nicht in Deutschland, liefert ihr trotzdem?',
    a: 'Ja, und innerhalb der EU ist der Versand kostenlos. In die Schweiz kostet er 21 €, Zoll und Einfuhrabgaben sind schon im Preis enthalten. Nach Thailand und in viele weitere Länder zahlst du 59 €, dort können Einfuhrabgaben dazukommen. Dein Geldhelden-Rabatt gilt überall genauso.',
  },
  {
    f: 'Wie kommt der Rabatt in den Warenkorb?',
    a: 'Ganz von selbst. Der Kaufknopf legt den QiOne® 2 Pro samt Code GELDHELDEN hinein, abtippen musst du nichts. Der Preis dort und in der Kasse ist derselbe wie hier.',
  },
];
