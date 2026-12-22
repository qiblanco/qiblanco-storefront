import {FrageSeite} from '~/components/campaign/FrageSeite';
import fragenStyles from '~/styles/fragen.css?url';
import {canonicalLink, absoluteCanonical} from '~/lib/seo';
import {seiteFuer} from '~/data/fragen';
import {frageSchema} from '~/lib/fragen-schema';
import {MARKE, brotkrume, kurzName, teilbildTags} from '~/lib/seiten-seo';
import {isoMitZone} from '~/lib/datum';

const PFAD = '/pages/wie-schuetzt-ein-armband-vor-elektrosmog';
// EIN Traeger für die Adresse: der Slug wird abgeleitet, nicht danebengeschrieben.
const SLUG = PFAD.slice('/pages/'.length);

/**
 * /pages/wie-schuetzt-ein-armband-vor-elektrosmog — die Frage „Wie schützt dich ein Armband gegen Elektrosmog?".
 *
 * Auftrag zs-seo-ki-eigenanteil-20261222, Hypothese GS-331: eine eigene Seite je
 * Frage, Antwort zuerst, Studien am Ende. Zugleich die deutsche Vorlage für den
 * 1:1-Spiegel im Global Englisch-Shop („How does an EMF protection bracelet
 * actually protect you?"). Der Text steht in app/data/fragen.js, die Darstellung
 * in FrageSeite.jsx; diese Datei trägt keinen Inhalt. Grundlage ist der
 * freigegebene Abschnitt zum Armband auf /pages/qibracelet-details.
 */
const SEITE = seiteFuer(SLUG);
if (!SEITE) {
  // FAIL-LOUD AN DER RICHTIGEN STELLE. Faehrt jemand diese Frage aus
  // app/data/fragen.js heraus, wäre die stille Variante eine leere Seite mit
  // HTTP 200 — erreichbar und inhaltslos, also genau der Zustand, den der
  // Wissens-Blog monatelang hatte. Ein Fehler beim Rendern ist laut und trifft
  // nur diese eine Route.
  throw new Error(
    `Frageseite "${SLUG}" fehlt in app/data/fragen.js. ` +
      'Route und Datenmodul sind auseinandergelaufen.',
  );
}

const TITEL = 'Wie schützt dich ein Armband gegen Elektrosmog? | Qi Blanco';
const BESCHREIBUNG =
  'Der Gitterchip® im QiBracelet® erzeugt ein statisches Feld. ' +
  'Darin ordnet sich dein Zellwasser und legt sich als geladene Schicht um jede Zelle.';

/**
 * DATUM ALS KONSTANTE, NICHT ALS LAUFZEIT-UHR: ein `dateModified`, das sich bei
 * jedem Abruf bewegt, behauptet eine Pflege, die nicht stattfindet.
 * WER DEN TEXT DIESER SEITE AENDERT, ZIEHT `GEAENDERT` NACH — und den
 * `lastmod`-Wert in NUR_ROUTE_SEITEN im selben Commit.
 */
const VEROEFFENTLICHT = '2026-12-22';
const GEAENDERT = '2026-12-22';

export function links() {
  return [{rel: 'stylesheet', href: fragenStyles}];
}

/** @type {MetaFunction} */
export const meta = () => {
  const schema = frageSchema(SEITE, {
    datePublished: isoMitZone(VEROEFFENTLICHT),
    dateModified: isoMitZone(GEAENDERT),
  });
  return [
    {title: TITEL},
    {name: 'description', content: BESCHREIBUNG},
    canonicalLink(PFAD),
    ...teilbildTags(PFAD),
    {property: 'og:type', content: 'article'},
    {property: 'og:title', content: TITEL},
    {property: 'og:description', content: BESCHREIBUNG},
    {property: 'og:url', content: absoluteCanonical(PFAD)},
    {property: 'og:site_name', content: MARKE},
    ...(schema ? [{'script:ld+json': schema}] : []),
    // Brotkrume Startseite -> diese Seite (GEO-Seitenregel R6,
    // schema_pflicht.frageseite), aus der gemeinsamen Fabrik.
    {
      'script:ld+json': brotkrume({
        url: absoluteCanonical(PFAD),
        name: kurzName(TITEL),
      }),
    },
  ];
};

export default function FrageRoute() {
  return <FrageSeite seite={SEITE} />;
}

/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
