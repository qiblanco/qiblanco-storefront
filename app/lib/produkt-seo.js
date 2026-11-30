/**
 * Meta-Beschreibungen und Open-Graph-Signale der Produktseiten (DACH).
 *
 * Reine Datenfabrik ohne React-Import (Node-unit-testbar, wie app/lib/seo.js
 * und app/lib/entity-schema.js).
 *
 * WARUM ES DIESE DATEI GIBT (Befund SEO-2026-W33 L6/L3, am 2026-08-14 an der
 * Live-Auslieferung nachgemessen): alle sieben Produktrouten trugen einen
 * korrekten Canonical, aber KEINE `meta description` und NULL og-Tags. Für
 * eine Suchmaschine heißt das: sie reimt sich das Snippet aus dem Seitentext
 * selbst zusammen; für jedes soziale Netzwerk heißt es, dass es beim Teilen
 * selbst entscheidet, was erscheint. Das sind die Umsatzseiten — die Stelle,
 * an der ein zusammengereimtes Snippet am teuersten ist.
 *
 * WARUM NEBEN app/lib/seo.js UND NICHT DARIN:
 * seo.js liefert die Canonical-Bausteine und wird außerdem von
 * pages.support/impressum/agb/datenschutz/teilnahmebedingungen importiert.
 * `support` hat einen etablierten Formate-Beleg-Ordner, und hb-deploy Gate 12
 * blockt im Modus FORMATE_GATE_REICHWEITE=beleg genau für solche Seiten. Eine
 * Änderung an seo.js würde diese fremden, völlig unbeteiligten Seiten in die
 * Prüfmenge ziehen. Diese Datei wird ausschließlich von den Produktrouten
 * importiert; ihre Import-Closure sind damit die Produktseiten selbst.
 *
 * WER SIE VON EINER FREMDEN ROUTE IMPORTIERT, ZIEHT DEREN SEITE IN DIE
 * CLOSURE. Das ist gewollt und der Grund, warum hier kein Sammel-Helper
 * entstehen soll.
 *
 * ZUR SPRACHE DER TEXTE — das ist ein Chesterton-Zaun, keine Stilfrage:
 * Die Live-Produktseiten formulieren durchgehend "reduziert die Auswirkungen
 * von E-Smog" und "unterstützt ein Umfeld, das ... ermöglicht" — also über
 * das UMFELD, nie als Wirkzusage am Körper. Diese Bauweise ist der
 * Claim-Korridor (HWG §3/§11), und die Beschreibungen hier übernehmen sie
 * wörtlich statt sie zu "verbessern". Bei den Kakao-Sorten gilt zusätzlich
 * die Health-Claims-Verordnung (EU 1924/2006): dort steht bewusst NUR
 * Produktbeschaffenheit (Bio-Zertifikat, Sortenprofil, Geschmack) und KEINE
 * gesundheitsbezogene Angabe — der L-Tryptophan-/Theobromin-Gehalt der
 * Seite ist eine Nährwertangabe und trägt keinen zugelassenen Claim.
 *
 * KUNDENSPRACHE (SSoT kaufueberzeugung/kanon): Einstieg mit dem Wort des
 * Kunden — Schutz, E-Smog, Strahlung, Raum. NICHT mit "kohärentes Wasser":
 * dieser Begriff stammt aus unserem Marketing und wird von Kunden nur
 * zurückgespiegelt, wenn wir ihn zuerst benutzt haben.
 */

// Bewusst RELATIV statt über den '~'-Alias: der Alias wird nur von Vite
// aufgelöst, nicht von Node. Der hermetische Test (node --test, ohne Bundler)
// könnte diese Datei sonst gar nicht laden.
import {absoluteCanonical} from './seo.js';
import {brotkrumeSchema, produktSchema} from './produkt-schema.js';
import {teilenBild} from './teilen-vorschau.js';

/**
 * Markenname für den Titel-Suffix im Suchergebnis.
 *
 * WARUM OHNE RECHTSFORM (gemessen 2026-08-15 an der Live-Auslieferung):
 * 18 der 72 DACH-URLs trugen den Suffix "| Qi Blanco UG (haftungsbeschränkt)",
 * darunter JEDE Produktseite. Das sind 24 Zeichen, die im Suchergebnis den
 * Platz des Produktnamens wegnehmen — "Crystal Cacao® Create & Awake – Bio |
 * Qi Blanco UG (haftungsbeschränkt)" stand bei 75 Zeichen und wurde von
 * Google abgeschnitten. Niemand sucht nach "UG (haftungsbeschränkt)".
 *
 * Die Rechtsform ist an keiner Stelle als Pflicht im Titel dokumentiert; die
 * Impressumspflicht erfüllt die Impressumsseite, und die trägt sie
 * unverändert weiter. Kanonischer Markenname der Storefront ist "Qi Blanco"
 * (devlog D-081) — dieselbe Schreibweise, die das Organization-Schema und der
 * Wikidata-Eintrag Q141070656 führen. Genau diese Gleichheit ist der Zweck:
 * eine Marke, die in Titel, Schema und Wikidata identisch heißt, ist für
 * Google EINE Entität statt dreier Schreibweisen.
 *
 * WARUM HIER UND NICHT IN seo.js: siehe Kopf dieser Datei — seo.js wird von
 * pages.support/impressum/agb/… importiert und zöge diese unbeteiligten
 * Seiten in die Gate-12-Prüfmenge.
 */
export const MARKE = 'Qi Blanco';

/**
 * Beschreibung je Produktpfad.
 *
 * Der Schlüssel ist exakt der Pfad, der auch an canonicalLink() geht — so kann
 * eine Route nicht versehentlich die Beschreibung einer anderen ziehen.
 *
 * NICHT enthalten ist `/products/zeremonie-kakao`: diese URL antwortet live
 * mit HTTP 301 auf /products/crystal-cacao-create (am 2026-08-14 gemessen).
 * Eine Beschreibung dort wäre wirkungslos, weil die Seite nie ausgeliefert
 * wird — sie zu setzen würde einen Vollzug vortäuschen, den es nicht gibt.
 */
export const PRODUKT_BESCHREIBUNGEN = {
  // GEO-Maßnahme M1, Welle 2 (2026-11-07, Job 20261107-geo-sageo-m1-welle2-
  // qione-familie): die QiOne-Familie war 28 Tage die Kontrollgruppe (Arm B).
  // Arm A lag danach in der Search Console nicht unter ihr (Impressionen
  // x0,91 gegen x0,79, Klicks 9 -> 15 gegen 41 -> 44, je 25 Tage vor und
  // nach dem Livegang), also gilt dieselbe Regel jetzt auch hier:
  // Kundenwort vorn, danach nur, was die Seite sichtbar trägt („Schutz vor
  // E-Smog, 5G & 6G", „Anhänger zum Tragen um den Hals", „20 Tage zu Hause
  // testen"). Vorfassung: „E-Smog ist überall, wo du bist — der QiOne® 2
  // Pro auch. …" (Vorher-Abzug im Job-Ordner).
  '/products/qione-2-pro':
    'Schutz vor E-Smog und 5G am Hals: Der QiOne® 2 Pro reduziert mit ' +
    'Gitterchip® die Auswirkungen von Elektrosmog. Du testest ihn 20 Tage ' +
    'zu Hause.',
  // GEO-Maßnahme M1 (2026-10-10, Job 20261010-geo-sageo-m1-kundenwortschatz-
  // strukturfelder-de-us): QiBracelet und QiHome Air sind Arm A, die
  // QiOne-Familie darüber und darunter ist für 28 Tage die Kontrollgruppe
  // und bleibt wortgleich. Grundlage: SAGEO Arena (arXiv 2602.12187) — die
  // KI-Websuche findet Seiten zuerst über Titel, Meta-Beschreibung und
  // JSON-LD; Alltagswörter darin heben die Trefferquote, Fachwörter senken
  // sie. Darum steht das Kundenwort (Schutz, E-Smog, Elektrosmog, 5G) vorn
  // und danach nur Angaben, die die Seite selbst sichtbar trägt: Material,
  // Größen S/M/L bzw. 160 m Radius und Eiche, „20 Tage zu Hause testen".
  // Vorfassung: „Schutz, den man nicht sieht: …" bzw. „Ein Gitterchip™ für
  // den ganzen Raum: …" (Vorher-Abzug im Job-Ordner).
  '/products/qibracelet':
    'Schutz vor E-Smog und 5G am Handgelenk: Der QiBracelet® reduziert mit ' +
    'Gitterchip® die Auswirkungen von Elektrosmog. Chirurgenstahl, S, M oder L, ' +
    '20 Tage testen.',
  '/products/qihome-air':
    'Schutz vor E-Smog und 5G fürs ganze Zuhause: Das QiHome® Air ist auf einen ' +
    'Radius von bis zu 160 m ausgelegt. Chirurgenstahl, deutsche Eiche, 20 Tage ' +
    'testen.',
  // QiMaster (2026-09-10, Job 20260910-BAU-qi-master-…, Christian-Auftrag
  // CW-20260910-0e45045b): Produkt liegt als DRAFT in Shopify; die Zeile
  // wirkt erst, wenn Christian es aktiviert. Nur Beschaffenheit, keine
  // Wirkzusage — derselbe Korridor wie die sechs Eintraege darueber.
  //
  // DIE GOLD-AUSSAGE WECHSELT DEN GEGENSTAND (Christian 2026-09-22): von Kette
  // und Verschluss auf den Gitterchip. Bis dahin stand hier „Kette und
  // Verschluss aus 750er Gold". GEFUNDEN HAT DAS DIE PROBE, NICHT DIE SUCHE:
  // der erste Durchgang dieses Auftrags zog die abgelöste Aussage an ihren
  // drei Fundstellen im Fliesstext mit und übersah diese hier, weil eine
  // Meta-Beschreibung in keiner Komponente steht. Sie ist trotzdem
  // kundensichtbar — sie ist der Satz im Suchergebnis. Wer hier etwas
  // ändert, ändert nicht die Seite, sondern das, was über sie im Netz
  // steht, und die beiden driften ohne Nachzug auseinander.
  // Seit 2026-10-17 unter /products/qi-alpha (Christian: „es heißt nun Qi
  // Alpha"), seit 2026-10-26 unter /products/the-alpha (Christian Z4 vom
  // 25.10.: „wir gehen im link weg von qi-alpha hin zu the alpha"); beide
  // alten Pfade sind 301-Hüllen und brauchen keine Meta.
  // Seit 27.10.2026 wieder /products/qi-alpha (Umzug Qi Alpha).
  '/products/qi-alpha':
    'Qi Alpha®: Alpha Serie, limitiert auf 111 Stück. \u201eThe One Eye\u201c: ein Naturdiamant, ' +
    'Gitterchip® der zweiten Generation, eigene Goldlegierung. 20 Tage risikofrei.',
  // M1 Welle 2 (2026-11-07): Kundenwort „Kette" vorn, danach die Angaben der
  // Seite (Chirurgenstahl 316L, 1,6 mm, Karabinerverschluss, Längen 40 bis
  // 75 cm, Made in Germany, 20 Tage zu Hause testen). Dieselbe Form trägt die
  // US-Kette seit 07.10. Vorfassung: „Die passende Kette für deinen QiOne® 2
  // Pro: hochwertig verarbeitet und angenehm zu tragen, …".
  '/products/qione-kette':
    'Kette für deinen QiOne® 2 Pro aus Chirurgenstahl 316L, 1,6 mm, mit ' +
    'Karabinerverschluss. Fünf Längen von 40 bis 75 cm, Made in Germany, ' +
    '20 Tage testen.',
  '/products/necklace-2':
    'Necklace 2, ideal geeignet für Qi Alpha® und QiOne® 2 Pro: 750er ethisches Vollgold ' +
    'oder Chirurgenstahl, 6-fache Laserung am Verschluss. Lieferung März 2027.',
  '/products/crystal-cacao-awake':
    'Crystal Cacao® Awake: Zeremonie-Kakao in Bio-Qualität (DE-ÖKO-006), sanft ' +
    'im Sortenprofil und vollmundig im Geschmack. Für deine besondere Kakao-Zeit.',
  '/products/crystal-cacao-create':
    'Crystal Cacao® Create: Zeremonie-Kakao in Bio-Qualität (DE-ÖKO-006) mit dem ' +
    'kräftigsten Sortenprofil — intensiv und vollmundig im Geschmack.',
  // DIE VIER BUNDLES (2026-09-06). Sie laufen NICHT über produktMeta(), sondern
  // über die Sammelroute products.$handle.jsx — die Karte ist trotzdem hier
  // richtig und nicht in einem zweiten Modul: sie ist die eine Stelle, an der
  // eine Produktbeschreibung je Pfad steht, und ein zweiter Ort dafür wäre
  // genau die Zweiteilung, die bei der Product-Auszeichnung schon einmal die
  // sechs wichtigsten Seiten übersprungen hat (PR #217).
  // Gegen die Storefront-API gemessen führen alle vier weder `seo.description`
  // noch einen `description`-Body. Beschrieben wird nur, WAS im Bundle ist und
  // WOHER der Kakao kommt (belegt auf /pages/was-ist-zeremonie-kakao) — keine
  // Wirkzusage, wie bei den sechs Einträgen darüber auch.
  // HERKUNFT JE SORTE (2026-10-05, Folgeauftrag standardsatz-quellen-drift):
  // Awake kommt aus dem Piura-Tal, Create aus den Bergwäldern des Departamento
  // Amazonas — SSoT ist SORTEN.<sorte>.herkunft in crystal-cacao-node
  // app/lib/sorten-profil.js. Bis heute trugen ALLE Bundles das Piura-Tal, auch
  // die reinen Create-Sets. Gemischte Sets nennen deshalb keine einzelne Region.
  '/products/bundle-2x-awake':
    'Crystal Cacao® Awake – Bio im 2er-Bundle: Zeremonie-Kakao aus dem Piura-Tal ' +
    'in Peru, schonend kalt verarbeitet.',
  '/products/bundle-3x-awake':
    'Crystal Cacao® Awake – Bio im 3er-Bundle: Zeremonie-Kakao aus dem Piura-Tal ' +
    'in Peru, schonend kalt verarbeitet.',
  '/products/mengenrabatt-2x':
    'Crystal Cacao® Create – Bio im 2er-Bundle: ' +
    'Zeremonie-Kakao aus den Bergwäldern des peruanischen Departamento ' +
    'Amazonas, schonend kalt verarbeitet.',
  '/products/mengenrabatt-3x-create':
    'Crystal Cacao® Create – Bio im 3er-Bundle: ' +
    'Zeremonie-Kakao aus den Bergwäldern des peruanischen Departamento ' +
    'Amazonas, schonend kalt verarbeitet.',
  // Die drei gemischten Sets (2026-09-30, Elina EL-20260930-9c7bdd63), gleiche
  // Bauart wie die vier darüber.
  '/products/bundle-1x-awake-1x-create':
    'Crystal Cacao® Awake und Create – Bio im gemischten 2er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-2x-awake-1x-create':
    'Crystal Cacao® 2x Awake und 1x Create – Bio im gemischten 3er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-1x-awake-2x-create':
    'Crystal Cacao® 1x Awake und 2x Create – Bio im gemischten 3er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  // Die Sets mit 4 bis 7 Packungen (2026-09-30, Grossjob kakao-partnercodes-
  // alle-mengen s02), gleiche Bauart und derselbe Satz wie darüber.
  '/products/bundle-4x-awake':
    'Crystal Cacao® Awake, Bio im 4er-Set mit vier Packungen: ' +
    'Zeremonie-Kakao aus dem Piura-Tal in Peru, schonend kalt verarbeitet.',
  '/products/bundle-3x-awake-1x-create':
    'Crystal Cacao® 3x Awake und 1x Create, Bio im gemischten 4er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-2x-awake-2x-create':
    'Crystal Cacao® 2x Awake und 2x Create, Bio im gemischten 4er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-1x-awake-3x-create':
    'Crystal Cacao® 1x Awake und 3x Create, Bio im gemischten 4er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-4x-create':
    'Crystal Cacao® Create, Bio im 4er-Set mit vier Packungen: ' +
    'Zeremonie-Kakao aus den Bergwäldern des peruanischen Departamento ' +
    'Amazonas, schonend kalt verarbeitet.',
  '/products/bundle-5x-awake':
    'Crystal Cacao® Awake, Bio im 5er-Set mit fünf Packungen: ' +
    'Zeremonie-Kakao aus dem Piura-Tal in Peru, schonend kalt verarbeitet.',
  '/products/bundle-4x-awake-1x-create':
    'Crystal Cacao® 4x Awake und 1x Create, Bio im gemischten 5er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-3x-awake-2x-create':
    'Crystal Cacao® 3x Awake und 2x Create, Bio im gemischten 5er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-2x-awake-3x-create':
    'Crystal Cacao® 2x Awake und 3x Create, Bio im gemischten 5er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-1x-awake-4x-create':
    'Crystal Cacao® 1x Awake und 4x Create, Bio im gemischten 5er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-5x-create':
    'Crystal Cacao® Create, Bio im 5er-Set mit fünf Packungen: ' +
    'Zeremonie-Kakao aus den Bergwäldern des peruanischen Departamento ' +
    'Amazonas, schonend kalt verarbeitet.',
  '/products/bundle-6x-awake':
    'Crystal Cacao® Awake, Bio im 6er-Set mit sechs Packungen: ' +
    'Zeremonie-Kakao aus dem Piura-Tal in Peru, schonend kalt verarbeitet.',
  '/products/bundle-5x-awake-1x-create':
    'Crystal Cacao® 5x Awake und 1x Create, Bio im gemischten 6er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-4x-awake-2x-create':
    'Crystal Cacao® 4x Awake und 2x Create, Bio im gemischten 6er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-3x-awake-3x-create':
    'Crystal Cacao® 3x Awake und 3x Create, Bio im gemischten 6er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-2x-awake-4x-create':
    'Crystal Cacao® 2x Awake und 4x Create, Bio im gemischten 6er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-1x-awake-5x-create':
    'Crystal Cacao® 1x Awake und 5x Create, Bio im gemischten 6er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-6x-create':
    'Crystal Cacao® Create, Bio im 6er-Set mit sechs Packungen: ' +
    'Zeremonie-Kakao aus den Bergwäldern des peruanischen Departamento ' +
    'Amazonas, schonend kalt verarbeitet.',
  '/products/bundle-7x-awake':
    'Crystal Cacao® Awake, Bio im 7er-Set mit sieben Packungen: ' +
    'Zeremonie-Kakao aus dem Piura-Tal in Peru, schonend kalt verarbeitet.',
  '/products/bundle-6x-awake-1x-create':
    'Crystal Cacao® 6x Awake und 1x Create, Bio im gemischten 7er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-5x-awake-2x-create':
    'Crystal Cacao® 5x Awake und 2x Create, Bio im gemischten 7er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-4x-awake-3x-create':
    'Crystal Cacao® 4x Awake und 3x Create, Bio im gemischten 7er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-3x-awake-4x-create':
    'Crystal Cacao® 3x Awake und 4x Create, Bio im gemischten 7er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-2x-awake-5x-create':
    'Crystal Cacao® 2x Awake und 5x Create, Bio im gemischten 7er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-1x-awake-6x-create':
    'Crystal Cacao® 1x Awake und 6x Create, Bio im gemischten 7er-Set: ' +
    'Zeremonie-Kakao aus zwei Anbaugebieten im Norden Perus, schonend kalt verarbeitet.',
  '/products/bundle-7x-create':
    'Crystal Cacao® Create, Bio im 7er-Set mit sieben Packungen: ' +
    'Zeremonie-Kakao aus den Bergwäldern des peruanischen Departamento ' +
    'Amazonas, schonend kalt verarbeitet.',
};

/**
 * Die Beschreibung eines Produktpfads. Unbekannter Pfad -> undefined, damit
 * der Aufrufer den Descriptor weglassen kann statt einen leeren zu rendern:
 * ein leeres `content` ist für eine Suchmaschine schlechter als gar keins,
 * weil es eine gepflegte Angabe vortäuscht.
 * @param {string} pfad
 * @returns {string|undefined}
 */
export function produktBeschreibung(pfad) {
  return PRODUKT_BESCHREIBUNGEN[pfad];
}

/**
 * Titel je Produktpfad — NUR dort gesetzt, wo der Produktname allein die
 * Suchabsicht nicht trifft. Unbekannter Pfad -> undefined, dann bleibt es
 * beim bisherigen `Produktname | Marke` der Route.
 *
 * WARUM ES DIESEN ÜBERSCHREIBER GIBT (Befund s02 des Grossjobs
 * 20260831-…-warum-ranken-kritiker… (s02), an der Live-SERP gemessen):
 * Auf der Suche nach „QiOne 2 Pro" — unserem eigenen Produktnamen — stand am
 * 2026-08-24 auf den Plätzen 1 und 3 je ein GEBRAUCHTWAREN-Marktplatz
 * (kleinanzeigen.de, ebay.de), und unsere Produktseite war in den erfassten
 * neun Zeilen nicht dabei. Wer diese Suche tippt, kennt das Produkt bereits;
 * er ist nicht auf der Suche nach einer Erklärung, sondern nach einer
 * Bezugsquelle, der er trauen kann.
 *
 * Der bisherige Titel „QiOne® 2 Pro | Qi Blanco" ist 24 Zeichen lang und
 * beantwortet diese Frage nicht: er wiederholt nur, wonach gesucht wurde.
 * Google zeigt rund 60 Zeichen — die übrigen 36 standen ungenutzt leer,
 * während der Wettbewerb auf derselben Seite „gebraucht" und „Privatverkauf"
 * schreibt. Der neue Titel besetzt genau den Unterschied, den ein
 * Marktplatz-Treffer nicht bieten kann: Bezug beim Hersteller und
 * Risikoumkehr.
 *
 * ZUR SPRACHE — beide Zusätze sind BELEGT, nicht erfunden: „20 Tage
 * risikofrei" steht wörtlich als H2 auf der Produktseite selbst und trägt
 * eine eigene Seite (/pages/das-20-tage-versprechen); „Original vom
 * Hersteller" ist eine Herkunftsaussage über den Vertriebsweg und keine
 * Wirkzusage — der Claim-Korridor des Dateikopfs bleibt damit unberührt.
 * Die Risikoumkehr ist zugleich das für DACH gemessene Closer-Thema
 * (SSoT kaufueberzeugung/kanon: Rückgabe/20-Tage-Test/Garantie, n=22).
 * @type {Record<string, string>}
 */
export const PRODUKT_TITEL = {
  // ABGELÖST 2026-11-07 (GEO-Maßnahme M1, Welle 2): wie beim QiBracelet
  // eine Zeile tiefer. Der Name bleibt im Titel und trifft die Suche nach
  // „QiOne 2 Pro" weiter; vorn steht jetzt die Frage, mit der neue Besucher
  // und die KI-Websuche kommen. „20 Tage testen" steht in der
  // Meta-Beschreibung, die Risikoumkehr bleibt im Suchergebnis. Vorfassung:
  // „QiOne® 2 Pro kaufen — 20 Tage risikofrei | Qi Blanco".
  '/products/qione-2-pro': `Anhänger gegen E-Smog und 5G: QiOne® 2 Pro | ${MARKE}`,
  // QiOne-Kette (M1 Welle 2): bisher galt der Rohtitel „Necklace für QiOne® |
  // Qi Blanco" der Route. Kunden schreiben „Kette"; „Chirurgenstahl 316L"
  // steht sichtbar auf der Seite.
  '/products/qione-kette': `Kette aus Chirurgenstahl: Necklace für QiOne® | ${MARKE}`,
  // QiBracelet, ergänzt 2026-09-11 (Segment s03 des Großjobs
  // 20260911-BAU-produktnamen-bespielen-…): DIESELBE Mechanik wie eine Zeile
  // darüber, an derselben Stelle gemessen. Search Console, Fenster
  // 2026-06-13..2026-09-10: „qi bracelet" 45 Impressionen, 3 Klicks,
  // Position 8,8 — und der bisherige Titel „QiBracelet® | Qi Blanco" ist
  // 24 Zeichen lang, wiederholt nur die Suchanfrage und lässt die übrigen
  // rund 36 sichtbaren Zeichen leer. Wer diesen Namen tippt, kennt das
  // Produkt und sucht eine Bezugsquelle, der er trauen kann.
  //
  // BEIDE ZUSÄTZE SIND FÜR DIESES PRODUKT EINZELN NACHGEMESSEN, nicht aus
  // der Schwesterzeile übernommen (2026-09-11 am ausgelieferten HTML von
  // /products/qibracelet): „20 Tage" steht dort fünfmal, darunter als eigene
  // H2 „QiBracelet® – 20 Tage erleben. Ohne Risiko, mit vollem
  // Tragekomfort!" und im Fließtext „innerhalb von 20 Tagen unkompliziert
  // zurückgeben und erhältst den vollen Kaufpreis zurück". Eine
  // Bestands-Zusage gilt je PRODUKT, nicht je Shop — sie ungeprüft
  // mitzunehmen war der Fehler des Kakao-Versandzusagen-Falls.
  //
  // KEINE Wirkzusage, der Claim-Korridor des Dateikopfs bleibt unberührt:
  // „kaufen" ist die Suchabsicht, „20 Tage risikofrei" die Risikoumkehr —
  // das für DACH gemessene Closer-Thema (SSoT kaufueberzeugung/kanon,
  // Rückgabe/20-Tage-Test/Garantie, n=22).
  //
  // SCHREIBWEISE: sichtbar bleibt die Marken-Schreibung „QiBracelet®". Die
  // real gesuchte Getrenntschreibung „Qi Bracelet" gehört NICHT in einen
  // kundensichtbaren Titel, sondern in `alternateName` des Produktknotens —
  // siehe `suchformen()` in app/lib/produkt-schema.js.
  //
  // ABGELÖST 2026-10-10 (GEO-Maßnahme M1, siehe PRODUKT_BESCHREIBUNGEN): der
  // Titel oben beantwortete die Suche nach dem NAMEN. Die KI-Websuche und die
  // meisten neuen Besucher kommen mit der FRAGE — „Armband gegen Elektrosmog",
  // „5G Schutz Armband" — und der Name allein trifft sie nicht. US führt
  // dieses Muster seit 2026-09-28 („QiBracelet® – EMF Protection Bracelet").
  // „20 Tage testen" zieht in die Meta-Beschreibung um, die Risikoumkehr
  // bleibt also im Suchergebnis stehen. „Schutz vor E-Smog & 5G" steht
  // wörtlich auf der Seite, der Titel sagt nicht mehr als sie.
  '/products/qibracelet': `Armband gegen E-Smog und 5G: QiBracelet® | ${MARKE}`,
  // QiHome Air (2026-10-10, M1): bisher galt hier der Rohtitel
  // „QiHome® Air | Qi Blanco" aus Shopify. „gesamtes Zuhause" und „Schutz vor
  // E-Smog & 5G" stehen sichtbar auf der Seite.
  '/products/qihome-air': `E-Smog-Schutz fürs ganze Zuhause: QiHome® Air | ${MARKE}`,
};

/**
 * Der Titel eines Produktpfads, falls überschrieben.
 * @param {string} pfad
 * @returns {string|undefined}
 */
export function produktTitel(pfad) {
  return PRODUKT_TITEL[pfad];
}

/**
 * Vollständige meta-Descriptor-Liste einer Produktroute: Titel, Beschreibung,
 * Canonical und Open Graph in EINEM Aufruf.
 *
 * Bewusst hier gebündelt statt in jeder Route einzeln aufgezählt: sonst
 * driften die Routen auseinander, und genau diese Drift war der Ausgangs-
 * befund (jede Route trug ihren Canonical, keine eine Beschreibung).
 *
 * PRODUKT-AUSZEICHNUNG (seit 2026-08-15): Wird `produkt` mitgegeben, hängt
 * diese Funktion zusätzlich den schema.org-Product-Knoten an. Gemessen am
 * 2026-08-15 trug KEINE der 17 DACH-Produkt-URLs eine Product-Auszeichnung,
 * während alle 6 US-Produktseiten sie tragen — ohne sie kann Google auf den
 * Umsatzseiten weder Preis noch Verfügbarkeit als Rich Result zeigen.
 *
 * Der Parameter ist OPTIONAL, und das ist Absicht: die sechs Flaggschiff-
 * Routen haben eigene Route-Dateien, der Rest des Sortiments läuft über
 * `products.$handle.jsx`. Genau diese Zweiteilung hat beim ersten Anlauf
 * (PR #217) dazu geführt, dass die Auszeichnung überall ANKAM, nur nicht auf
 * den sechs wichtigsten Seiten. Ein optionaler Parameter lässt jede Route
 * einzeln nachziehen, ohne die anderen zu brechen.
 *
 * @param {{pfad: string, titel: string, bildUrl?: string, produkt?: object}} args
 * @returns {Array<object>} meta-Descriptoren für react-router 7
 */
export function produktMeta({pfad, titel, bildUrl, produkt, marktLand}) {
  const beschreibung = produktBeschreibung(pfad);
  // Der Überschreiber gewinnt, wenn es einen gibt — sonst bleibt es exakt
  // beim Titel der Route. Bewusst hier und nicht in der Route: sonst trägt
  // jede der sechs Flaggschiff-Routen ihre eigene Titel-Logik, und genau
  // diese Drift war der Ausgangsbefund dieser Datei.
  const titelEffektiv = produktTitel(pfad) ?? titel;
  const url = absoluteCanonical(pfad);
  const descriptoren = [
    {title: titelEffektiv},
    // Canonical als echtes <link> (tagName) und absolut — Begründung im Kopf
    // von app/lib/seo.js. Hier NICHT über canonicalLink(), weil derselbe
    // absoluteCanonical()-Wert unten auch als og:url gebraucht wird und zwei
    // getrennte Aufrufe auseinanderlaufen könnten.
    {tagName: 'link', rel: 'canonical', href: url},
    {property: 'og:type', content: 'product'},
    {property: 'og:site_name', content: 'Qi Blanco'},
    {property: 'og:locale', content: 'de_DE'},
    // Muss dem <title> folgen, nicht dem Routen-Rohwert: sonst zeigt ein
    // geteilter Link etwas anderes als das Suchergebnis — dieselbe
    // Zwei-Versprechen-Falle, die unten für die Beschreibung benannt ist.
    {property: 'og:title', content: titelEffektiv},
    {property: 'og:url', content: url},
  ];
  if (beschreibung) {
    // Die Beschreibung steht an ZWEI Stellen (name=description und
    // og:description) und muss identisch sein: ein Netzwerk, das beim Teilen
    // etwas anderes zeigt als die Suchmaschine, erzeugt zwei Versprechen.
    descriptoren.splice(1, 0, {name: 'description', content: beschreibung});
    descriptoren.push({property: 'og:description', content: beschreibung});
  }
  // Link-Vorschau 1200x630 je Produkt (Christian 30.11.2026, ~/lib/teilen-
  // vorschau): gibt es für den Pfad eine eigene Karte, gewinnt sie vor dem
  // quadratischen Shopify-Produktbild; sonst bleibt alles wie bisher.
  const karte = teilenBild(pfad);
  if (karte) {
    descriptoren.push(
      {property: 'og:image', content: karte.url},
      {property: 'og:image:width', content: String(karte.breite)},
      {property: 'og:image:height', content: String(karte.hoehe)},
      {property: 'og:image:alt', content: karte.alt},
      {name: 'twitter:image', content: karte.url},
      {name: 'twitter:card', content: 'summary_large_image'},
    );
  } else if (bildUrl) {
    descriptoren.push({property: 'og:image', content: bildUrl});
    // Twitter-Karte. Sie steht ABSICHTLICH in derselben Bedingung wie das
    // og:image und nicht daneben: `summary_large_image` sagt einem Netzwerk
    // zu, dass ein großes Bild folgt. Ohne og:image wäre das eine Zusage
    // ohne Deckung, und die Karte fällt beim Teilen auf einen nackten Link
    // zurück — schlechter als gar keine Kartenangabe.
    //
    // Titel, Beschreibung und Bild kommen über den og-Fallback, den X/Twitter
    // dokumentiert; es entstehen bewusst KEINE eigenen `twitter:title`/
    // `twitter:description`-Tags. Zwei Quellen für denselben Text driften
    // auseinander, und dann zeigt ein geteilter Link etwas anderes als das
    // Suchergebnis — dieselbe Zwei-Versprechen-Falle, die oben schon für
    // Beschreibung und Titel benannt ist.
    //
    // BAUFORM (die Korrektur an PR #103, 2026-09-05): #103 sagte site-weite
    // Default-OG/Twitter-Tags in app/root.jsx zu. Der Bestand setzt OG heute
    // PRO ROUTE, und das ist die jüngere, bewusste Entscheidung (#187/#189).
    // Ein zusätzlicher site-weiter Emitter neben den Route-Emittern erzeugt
    // Duplikate — genau das ist auf der Startseite schon einmal passiert
    // (zwei og:image aus #197 und #198, konfliktfrei gemergt, live doppelt).
    descriptoren.push({name: 'twitter:card', content: 'summary_large_image'});
  }
  // react-router 7 rendert diesen Descriptor nativ als
  // <script type="application/ld+json"> und maskiert den Inhalt selbst.
  // produktSchema() gibt null zurück, wenn Preis oder Titel fehlen — dann
  // entsteht bewusst KEIN Knoten: ein unvollständiges Element steht dauerhaft
  // als Fehler in der Search Console, ein fehlendes bewirkt nur nichts.
  // DER MARKT MUSS MIT: produktSchema rechnet den Bruttopreis, und der Satz
  // hängt am Markt (AT 20 statt 19 %). Ohne diesen Parameter zeichnete diese
  // Datei am 2026-09-13 auf allen sieben Flaggschiff-Routen den deutschen
  // Preis aus, waehrend die Seite darunter den oesterreichischen zeigte --
  // dieselbe Klasse wie der Anlassfall selbst, nur einen Aufrufer weiter.
  const schema = produkt ? produktSchema(produkt, marktLand) : null;
  if (schema) {
    descriptoren.push({'script:ld+json': schema});
  }
  // Brotkrume als EIGENER ld+json-Knoten neben dem Product-Knoten (die
  // Auslieferung trägt schon heute zwei getrennte Blöcke — Product und
  // FAQPage, live gemessen 2026-09-05). Bewusst NICHT in den Product-Knoten
  // hineingefaltet: BreadcrumbList ist kein Produktfeld.
  //
  // Die Bedingung ist absichtlich `produkt` und nicht `schema`: die fünf
  // Handles ohne Preisnachweis bekommen kein Product-JSON-LD, aber sehr wohl
  // eine Brotkrume — Begründung an brotkrumeSchema() in produkt-schema.js.
  const brotkrume = produkt ? brotkrumeSchema(produkt) : null;
  if (brotkrume) {
    descriptoren.push({'script:ld+json': brotkrume});
  }
  return descriptoren;
}
