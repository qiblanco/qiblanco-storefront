/*
 * APPLE-FASSUNG /pages/qibracelet-details (Grossjob 20261029-GROSSJOB-alle-
 * shop-seiten-apple-niveau-ausser-seo-geo, s05). Erklärt das Gerät, die
 * Kaufseite /products/qibracelet verkauft es; jeder Kaufknopf mit Preis.
 *
 * Texte: Bestand der live Apple-Kaufseite (product-pages/qibracelet-alpha-
 * daten.js, PR + Sales frei), Kopfzeile der heutigen Seite („Tragbares
 * Hightech mit messbaren Effekten auf Zellebene“). Kein Preisanker.
 */

const CDN = 'https://cdn.shopify.com/s/files/1/0279/3095/1750';

export const KAUFSEITE = '/products/qibracelet';

const BILD = Object.freeze({
  qibracelet: {
    url: `${CDN}/files/qb-video360-ersatzbild--360-qibracelet-winkel--a26b001f0816.jpg?v=1790809401`,
    // 360-Grad-Drehung an dieser Stelle (AsBild -> Produkt360Video), das Bild bleibt Ersatzbild.
    drehung: 'qibracelet',
    alt: 'QiBracelet® aus Chirurgenstahl mit goldenem Gitterchip®',
    breite: 1080,
    hoehe: 1080,
  },
  wasser: {
    url: `${CDN}/files/2025-05-qiblanco-canggu-1054658.jpg?v=1762974785`,
    alt: 'Arm mit QiBracelet® am Handgelenk über dunklem Wasser',
    breite: 3500,
    hoehe: 2336,
  },
  gravur: {
    url: `${CDN}/files/QiBracelet2.webp?v=1732874909`,
    alt: 'QiBracelet® in Draufsicht mit Seriennummer und Gravur Made in Germany',
    breite: 2056,
    hoehe: 2056,
  },
  pool: {
    url: `${CDN}/files/2025-05-qiblanco-canggu-06482_77a81201-88cb-4974-9f34-5e02555464df.jpg?v=1762974851`,
    alt: 'Verschränkte Hände über einem Pool, beide Handgelenke mit QiBracelet®',
    breite: 3500,
    hoehe: 2333,
  },
});

export const QIBRACELET_DETAILS = Object.freeze([
  {
    art: 'hero',
    bildZuerst: true,
    overline: 'QiBracelet® im Detail',
    titel: 'Tragbares Hightech mit messbaren Effekten auf Zellebene',
    unter: 'Den ganzen Tag an deinem Handgelenk, mit derselben Leistung wie der QiOne® 2 Pro.',
    bild: BILD.qibracelet,
    cta: {text: 'Jetzt kaufen', href: KAUFSEITE},
  },
  {
    art: 'fakten',
    titel: 'Einmal kaufen. Für ein Leben gebaut.',
    kacheln: [
      {zahl: 'Jahrzehnte', titel: 'Lebensdauer', satz: 'Ohne Akku und ohne Elektronik.'},
      {zahl: '316L', titel: 'Material', satz: 'Implantatstahl aus der Orthopädie.'},
      {zahl: '750er', titel: 'Gold im Gitterchip®', satz: 'Von Goldschmieden von Hand vollendet.'},
    ],
  },
  {
    art: 'kapitel',
    etikett: 'Zelle',
    titel: 'Das QiBracelet® schützte im Labor fünf von fünf Zelltypen.',
    absaetze: [
      'Prof. Dr. Peter C. Dartsch hat fünf Zelltypen im Labor unter oxidativen Stress gesetzt, einmal mit und einmal ohne QiBracelet®. Mit dem Armband überlebten alle fünf besser.',
      'Bei Leberzellen lag der Schutz bei 47,3 %.',
    ],
    quellen: [
      'Peter C. Dartsch: Protective Effect of the QiBracelet® Against Oxidative Stress. Applied Cell Biology 12(1), 2024. DOI 10.53043/2320-1991.acb12001.',
    ],
    link: {text: 'Alle Studien ansehen', href: '/pages/studien'},
  },
  {
    art: 'band',
    etikett: 'Gitterchip®',
    titel: 'Am Handgelenk so stark wie der QiOne® 2 Pro am Hals.',
    text: [
      'Im Ende des Reifs sitzt der Gitterchip® aus 750er Gold.',
      'Er ist rund 10 % stärker gebaut als im QiOne® 2 Pro, weil dein Handgelenk weiter von deiner Körpermitte entfernt ist. So kommt bei dir dieselbe Wirkung an.',
    ],
    bild: BILD.gravur,
  },
  // KUNDENFRAGE (KI-Lernschleife, Job 20261130-ki-lernschleife-bau-us-3ea509):
  // DE-Gegenstück zu „Qi Blanco bracelet“ (Suchanfrage „qi blanco bracelet“,
  // frageseite:us-bracelet) auf qi-blanco.com/pages/page-qibracelet
  // (Regel R3: DE zuerst, US spiegelt). Text über den Skill qiblanco-texte
  // 2.0.1, Akte 1efa9058236446ce. Jede Angabe steht schon auf dieser Seite:
  // 316L/750er/Jahrzehnte (fakten), 10 % stärker (band Gitterchip®),
  // Sauna/Meer/Pool (band Alltag), Seriennummer + Made in Germany (BILD.gravur).
  // Wirkkette nach G75 (EL-20261201-dfd9af1d). Keine Zahl aus Studien, keine Preise.
  {
    art: 'frage',
    anker: 'qi-blanco-armband',
    titel: 'Qi Blanco Armband',
    antwort: 'Das Armband von Qi Blanco heißt QiBracelet®: ein Reif, den du Tag und Nacht trägst.',
    absaetze: [
      'Der Reif ist aus 316L, dem Implantatstahl der Orthopädie. Im Ende sitzt der Gitterchip® aus 750er Gold, von Goldschmieden von Hand vollendet.',
      'Er erzeugt ein statisches Feld, in dem sich dein Zellwasser geordnet und kohärent aufbaut. Es legt sich als geladene Schicht um jede Zelle und macht sie widerstandsfähiger gegen äußere Einwirkungen. Weil das Handgelenk weiter von der Körpermitte entfernt liegt, ist der Chip hier rund 10 % stärker gebaut als im QiOne® 2 Pro. So kommt dieselbe Wirkung an.',
      'Ohne Akku und Elektronik gibt es nichts zu laden, und der Reif ist für Jahrzehnte gebaut. Du behältst ihn auch in Sauna, Meer oder Pool an, und auf dem Reif findest du Seriennummer und Gravur Made in Germany.',
    ],
  },
  // KUNDENFRAGE (KI-Lernschleife, Job 20261123-ki-lernschleife-bau-dach-bd394f):
  // DE-Gegenstück zu „How does an EMF protection bracelet actually protect you?“
  // auf qi-blanco.com/pages/page-qibracelet (Regel R3: DE zuerst, US spiegelt).
  // Zahlen je mit Fundstelle: e0001 /pages/studie-immunzellen 60,5/84,7 %,
  // e0002 /pages/studie-darmbarriere 6,0/72,6 % (beide QiOne® 2 Pro, wie
  // qione-2-pro-details-daten.js), e0003 /pages/studie-oxidativer-stress
  // (QiBracelet®, Wasserstoffperoxid, kein Handy: e0003 misst keinen
  // Elektrosmog-Schutz, deshalb steht das Armband nur mit seiner eigenen
  // Studie und dem Gitterchip® im Satz).
  // Ohne Forschernamen im Fließtext, damit der US-Spiegel dieselbe Aussage trägt
  // (Elina EL-20261112-0a9978b4: Global Englisch-Shop nennt keine Forscher).
  // Kein Link auf die Bewertungsseite (WEGLINK R3, Christian 28.09.2026).
  // Challenger cm-20261123T121824-e102e1 (Job 20261123-m4d-challenger-e102e1-qibracelet-text):
  // „menschliche Zellen“ gestrichen (e0002 IPEC-J2 Schwein; e0003 Hund, Mensch, Schwein, Mensch, Maus),
  // Satz „In Zellstudien puffert diese geordnete Schicht …“ gestrichen (die Studien messen
  // Zellreaktionen, nicht die Ordnung des Wassers), „Dichte“ -> „Dichtigkeit“ (TEER),
  // 10-%-Angabe hier nicht wiederholt (ohne Fundstelle im Bestand; Band oben unverändert),
  // „Das Ergebnis ist deutlich.“ gestrichen (Schutzeffekt e0003 reicht von 3,9 % bis 47,3 %).
  {
    art: 'frage',
    anker: 'armband-schutz-elektrosmog',
    titel: 'Wie schützt dich ein Armband gegen Elektrosmog?',
    antwort:
      'Das QiBracelet® arbeitet mit dem Wasser in deinem Körper. Es blockiert kein Signal, und dein Handy funktioniert weiter.',
    absaetze: [
      'Viele Produkte gegen Elektrosmog wollen das Signal abschirmen. Eine Abschirmung, die stark genug dafür ist, nimmt aber auch dein Handy vom Netz. Mit dem QiBracelet® gehen wir deshalb einen anderen Weg.',
      'Im Reif sitzt der Gitterchip® aus 750er Gold. Er erzeugt ein statisches Feld, das an deinem Handgelenk ständig wirkt.',
      'Das Feld bringt die Wassermoleküle an deinen Zellen in den kohärenten Zustand, den Superzustand des Wassers.',
      'Was das bewirkt, haben wir im Labor an Zellen messen lassen.',
    ],
    teile: [
      {
        titel: 'Was gemessen ist',
        absaetze: [
          'Immunzellen: Menschliche Immunzellen standen vier Stunden lang unter Handystrahlung. Ohne Schutz behielten sie 60,5 % ihrer Abwehrleistung, mit einem QiOne® 2 Pro daneben waren es 84,7 %.',
          'Darmbarriere: Unter E-Smog hielt eine Schicht aus Darmzellen nur 6,0 % ihrer Dichtigkeit. Mit dem QiOne® 2 Pro waren es 72,6 %.',
          'Oxidativer Stress: Das QiBracelet® schützte im Labor alle fünf Zelltypen vor oxidativem Stress durch Wasserstoffperoxid. Mit dem Armband überlebten mehr Zellen.',
          'Im QiBracelet® sitzt der Gitterchip® des QiOne® 2 Pro.',
        ],
      },
    ],
    quellen: [
      {text: 'Studie Immunzellen: Abwehrzellen unter Handystrahlung (2021)', href: '/pages/studie-immunzellen'},
      {text: 'Studie Darmbarriere: Darmzellen unter Handystrahlung (2021)', href: '/pages/studie-darmbarriere'},
      {text: 'Studie oxidativer Stress: fünf Zelltypen mit dem QiBracelet® (2024)', href: '/pages/studie-oxidativer-stress'},
    ],
  },
  {
    art: 'band',
    etikett: 'Alltag',
    titel: 'Sauna, Meer, Pool. Du legst es nie ab.',
    text: [
      'Das QiBracelet® trägst du Tag und Nacht. So wirkt es auch, während du schläfst.',
    ],
    bild: BILD.pool,
  },
  // UNTERFRAGE (SERP-Test m09, Typ D2, Job 20261221-serp-test-m09-bracelet-details-d2):
  // Größe und Passform fehlten hier. Text über den Skill qiblanco-texte 2.1.2,
  // Akte 12db8e382ff03ee6. Größen, Messweg und Grenzregel wie VARIANTE auf der Kaufseite
  // (product-pages/qibracelet-alpha-daten.js, der Test hält beide gleich).
  // Anteile: Bestellungen Global Deutsch-Shop 2022 bis 22.12.2026 ohne Stornos, je 100.
  // Stimme: wörtlich aus lib/googleReviewsCurated.js, Quelle benannt wie auf der Kaufseite.
  {
    art: 'frage',
    anker: 'qibracelet-aufbau-und-passform',
    titel: 'Wie ist das QiBracelet® gemacht, und passt es mir?',
    antwort:
      'Das QiBracelet® ist ein offener Reif. Du drückst ihn mit beiden Händen enger oder weiter, bis er gut an deinem Handgelenk sitzt. Er besteht aus 316L, dem Implantatstahl der Orthopädie, und im Ende liegt der Gitterchip® aus 750er Gold.',
    teile: [
      {
        titel: 'So misst du dein Handgelenk',
        absaetze: [
          'Du brauchst nur ein Lineal. Leg es an der breitesten Stelle an, da, wo du auf beiden Seiten die Knöchel spürst, und lies die Breite auf den halben Zentimeter genau ab.',
        ],
      },
      {
        titel: 'Welche Größe dir passt',
        absaetze: [
          'Es gibt den Reif in S, M und L, für Handgelenke von 4,5 bis 7,5 cm Breite. Bei 4,5 bis 5 cm passt dir S, bei 6 cm M und bei 7 bis 7,5 cm L. Du liegst mit 5,5 oder 6,5 cm dazwischen? Dann nimm die kleinere Größe, so sitzt er schön eng.',
        ],
      },
      {
        titel: 'Welche Größen andere tragen',
        absaetze: [
          'Ein schmales Handgelenk ist ganz üblich: Größe S wird bei uns fast so oft bestellt wie M. Von 100 QiBracelet®, die von 2022 bis Dezember 2026 auf qiblanco.com bestellt wurden, sind 40 in S, 44 in M und 16 in L.',
        ],
      },
      {
        titel: 'Google-Bewertung, Dezember 2025',
        absaetze: [
          '„Für mich persönlich war das Bracelet die bessere Wahl, da es für mich persönlich praktischer ist und perfekt zu meinem Alltag passt.“',
        ],
      },
    ],
  },
  {
    art: 'cta',
    titel: '20 Tage zu Hause testen.',
    text: 'Passt es nicht, bekommst du den vollen Kaufpreis zurück.',
    cta: {text: 'Jetzt kaufen', href: KAUFSEITE},
  },
  {art: 'anna'},
]);
