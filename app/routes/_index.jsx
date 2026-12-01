import {redirect, useLoaderData} from 'react-router';
import {HomepageSections} from '~/components/homepage/HomepageSections';
import externeStimmenStyles from '~/styles/externe-stimmen.css?url';
import {canonicalLink, absoluteCanonical} from '~/lib/seo';
import {entityGraph} from '~/lib/entity-schema';
import {MARKENBILD} from '~/lib/teilen-vorschau';
import startseiteStyles from '~/styles/startseite.css?url';
import {entscheideSeitenExperiment} from '~/lib/experiment-weiche.server';
import {appleSeiteLaden} from '~/lib/apple-seiten';
import {StartseiteApple} from '~/components/apple-seite/startseite/StartseiteApple';
import {startseiteProdukte} from '~/components/apple-seite/startseite/startseite-preise';

/**
 * Die beiden Scope-CSS-Dateien dieser Route — EINE links()-Ausfuhr, weil ein
 * Modul nur eine haben darf. Bis 2026-09-10 standen hier zwei getrennte
 * `export function links()`: die Token-Schicht (PR #281, gebaut am 01.09.) und
 * das Abschnitts-CSS „Externe Stimmen" (später auf main entstanden). Beide
 * für sich richtig, zusammen ein doppelter Export — der Dev-Server gab darauf
 * HTTP 500 bei jedem Aufruf. Ein Rebase, der sauber durchläuft, heißt nicht,
 * dass die Datei danach gültig ist.
 *
 * Bewusst NUR hier geladen und auf .home gescoped — app.css ist global und
 * trägt jede Änderung auf alle Routen mit. Begründung im Kopf der CSS-Datei.
 * REIHENFOLGE: die Token-Schicht steht ZULETZT, damit sie bei gleicher
 * Spezifität gewinnt — sie ist die vereinheitlichende Ebene der Seite.
 */
export function links() {
  return [
    {rel: 'stylesheet', href: externeStimmenStyles},
    {rel: 'stylesheet', href: startseiteStyles},
  ];
}

/**
 * Titel der Startseite — der wichtigste einzelne Titel der Domain, weil er
 * die Marken-Suche „Qi Blanco" bedient.
 *
 * Gemessen am 2026-08-15 war er 84 Zeichen lang und endete auf
 * „ - Qi Blanco UG (haftungsbeschränkt)". Google kappt bei rund 60 Zeichen:
 * die Rechtsform war im Suchergebnis also ohnehin abgeschnitten und kostete
 * nur Platz — sichtbar blieb ein Titel, der mitten im Firmennamen endete.
 *
 * Entfernt ist deshalb NUR die Rechtsform (gleiche Begründung wie an MARKE in
 * app/lib/produkt-seo.js: kein Suchwert, und „Qi Blanco" ist die Schreibweise
 * von Organization-Schema und Wikidata Q141070656). Der übrige Wortlaut
 * bleibt bewusst unverändert — er ist gewachsene Marken-Ansprache und nicht
 * Gegenstand dieser technischen Hygiene. Ergebnis: 49 Zeichen, vollständig
 * sichtbar.
 */
const TITEL = 'Qi Blanco - Life Technology - Jetzt kennenlernen.';

/**
 * Meta-Beschreibung der Startseite.
 *
 * Gemessen am 2026-08-14 hatte die Startseite ÜBERHAUPT KEINE Beschreibung —
 * Google reimt sich das Snippet dann aus dem Seitentext zusammen.
 *
 * Bewusst in KUNDENSPRACHE (Strahlung, Schlaf, Energie) statt im Fachbegriff
 * „kohärentes Wasser": laut Kaufüberzeugungs-Kanon suchen Kunden mit den
 * eigenen Wörtern und spiegeln den Fachbegriff nur zurück, wenn wir ihn
 * zuerst benutzen. Bewusst OHNE Wirkungs-/Heilaussage — „rund um" ist
 * thematisch, nicht kausal —, weil der Auftrag das für die L6-Texte
 * ausdrücklich verlangt. 151 Zeichen, unter der Snippet-Kappung von ~155.
 */
const BESCHREIBUNG =
  'Qi Blanco® – Life Technology aus Deutschland. Rund um Strahlung, Schlaf und ' +
  'Energie im Alltag: QiOne® 2 Pro, QiBracelet, QiHome Air und Crystal Cacao®.';

/**
 * Link-Vorschau beim Teilen (WhatsApp, iMessage, Facebook), Stand 30.11.2026
 * (Christian: Produkt statt Logo; Sales-Manager, Designmeister, PR-Manager mit
 * letztem Wort). Eigene og-Zeilen, weil der PR-Manager „Jetzt kennenlernen" als
 * leere Floskel gestoppt hat; <title> und meta description (Suche) bleiben
 * unverändert. Text über den Skill qiblanco-texte (akte b34fdeb1c4efe60e),
 * Zahlen wie auf der Seite (4,8 Sterne, 14.000 aktive Nutzer, 20 Tage testen,
 * QiHome® Air 160 m).
 */
const TEILEN_TITEL = 'E-Smog- und 5G-Schutz für dich und dein Zuhause | Qi Blanco';
const TEILEN_BESCHREIBUNG =
  'Den QiOne® 2 Pro trägst du am Hals, der QiHome® Air schützt dein Zuhause ' +
  'auf 160 m, ganz ohne Strom. 4,8 Sterne, 14.000 Nutzer. 20 Tage testen oder Geld zurück.';

/**
 * @type {MetaFunction}
 */
export const meta = ({matches}) => {
  // Logo aus den Shopify-Markendaten des root-Loaders. Fehlt es, lässt
  // organizationSchema() das Feld weg — ein leeres logo wäre ein kaputter
  // Knoten, kein neutraler. Defensiv gelesen: eine Formänderung der
  // Loader-Daten darf die Startseite nicht 500en.
  const marke = matches?.find((m) => m?.id === 'root')?.data?.header?.shop
    ?.brand;
  const logoUrl = marke?.logo?.image?.url || marke?.squareLogo?.image?.url;

  const descriptoren = [
    {title: TITEL},
    {name: 'description', content: BESCHREIBUNG},
    // Canonical als echtes <link> (tagName) und absolut — Begründung im Kopf
    // von app/lib/seo.js.
    canonicalLink('/'),
    // hreflang steht seit 2026-09-04 NICHT mehr hier, sondern zentral im
    // <head> von app/root.jsx — dort für alle 20 ausgezeichneten Seiten auf
    // einmal, statt je Route einmal. Bliebe dieser Aufruf stehen, trüge die
    // Startseite ihre drei Tags DOPPELT. Begründung im Kopf von
    // app/lib/hreflang.js und an der Einbaustelle in app/root.jsx.
    // Open Graph: gemessen 0 og-Tags auf allen Routen. Ohne sie entscheidet
    // das jeweilige Netzwerk selbst, was beim Teilen erscheint.
    {property: 'og:type', content: 'website'},
    {property: 'og:site_name', content: 'Qi Blanco'},
    {property: 'og:locale', content: 'de_DE'},
    {property: 'og:title', content: TEILEN_TITEL},
    {property: 'og:description', content: TEILEN_BESCHREIBUNG},
    {property: 'og:url', content: absoluteCanonical('/')},
    // og:image — als einziges og-Tag noch offen, nachdem PR #187 die übrigen
    // gesetzt hat. Ohne Bild wählt jedes Netzwerk beim Teilen selbst etwas
    // aus der Seite; bei uns hiess das: gar nichts.
    //
    // WARUM DIESES BILD (gemessen, nicht geraten):
    //   Shopify-Markenlogo  2000x703 RGBA, alpha_min=0 — das INVERTIERTE
    //     (weisse) Logo auf Transparenz. Netzwerke flachen Transparenz auf
    //     Weiss ab, es wäre also weiss auf weiss: unsichtbar. Deshalb NICHT
    //     das naheliegende logoUrl, obwohl es hier bereits aufgelöst vorliegt.
    //   Flaggschiff-Produktbild 1024x1024 RGBA — dunkles, kontrastreiches
    //     Objekt, das auf weissem Grund trägt. Quadratisch ist für og:image
    //     zulässig und wird von allen großen Netzwerken unterstuetzt.
    // Seit 30.11.2026 erledigt: das eigens gebaute 1200x630-Sharebild
    // (MARKENBILD aus app/lib/teilen-vorschau.js, QiOne® 2 Pro im goldenen
    // Lichtfeld, kein Logo) ersetzt das freigestellte 1024er-Produktfoto.
    {property: 'og:image', content: MARKENBILD.url},
    {property: 'og:image:type', content: 'image/jpeg'},
    {property: 'og:image:width', content: String(MARKENBILD.breite)},
    {property: 'og:image:height', content: String(MARKENBILD.hoehe)},
    // Alt-Text in Kundensprache (Schutz/Alltag), nicht im Fachbegriff.
    {property: 'og:image:alt', content: MARKENBILD.alt},
    // Twitter-Karte (PR-#103-Restposten, 2026-09-05). Live gemessen trug am
    // 2026-09-05 nur die Studien-Familie ein `twitter:card`; die Startseite
    // hatte einen vollständigen og-Satz INKLUSIVE Bild und trotzdem keine
    // Kartenangabe — beim Teilen entschied X/Twitter deshalb selbst, ob
    // überhaupt eine Karte entsteht.
    //
    // Deckung: `summary_large_image` ist hier zulässig, weil das og:image
    // direkt darüber unbedingt gesetzt ist (MARKENBILD, 1200x630, Begründung
    // oben) — die Zusage „großes Bild" hat also einen Träger. Titel und
    // Beschreibung kommen über den og-Fallback; eigene twitter:title/
    // twitter:description entstehen bewusst NICHT (zwei Quellen für denselben
    // Text driften auseinander).
    //
    // Bauform pro Route, NICHT site-weit in app/root.jsx wie in PR #103
    // entworfen: der Bestand setzt OG je Route (#187/#189), und ein zweiter
    // Emitter daneben erzeugt Duplikate — siehe den Absatz unter dieser Liste
    // über die beiden og:image aus #197/#198.
    {name: 'twitter:card', content: 'summary_large_image'},
    // Entitäts-Graph. react-router 7 rendert diesen Descriptor nativ als
    // <script type="application/ld+json"> und maskiert den Inhalt selbst.
    {'script:ld+json': entityGraph({logoUrl})},
  ];
  // HIER STAND EIN ZWEITES og:image (PR #197, Stufe S1), das dieselbe Luecke
  // schließen sollte wie das og:image oben aus PR #198 (Stufe S0.4). Beide
  // PRs aenderten diese Datei an VERSCHIEDENEN Zeilen, also mergte git sie
  // konfliktfrei — und die Startseite lieferte live ZWEI og:image-Tags aus.
  // Nachgemessen am 2026-08-14 nach beiden Merges: genau zwei.
  //
  // Behalten wurde das Produktbild, entfernt das Logo — nicht nach Vorrang,
  // sondern nach Messung: logoUrl zeigt auf 03_Logo_2020_INVERTED, 2000x703
  // RGBA mit alpha_min=0, also das WEISSE Logo auf Transparenz. Netzwerke
  // flachen Transparenz auf Weiss ab; als Share-Karte wäre es weiss auf
  // weiss und damit unsichtbar. Das Produktbild (1024x1024, dunkles Objekt)
  // trägt auf Weiss.
  //
  // Die Begründung von PR #197 bleibt sachlich richtig (Logo ist bereits
  // geladen, im Admin pflegbar, kann nicht verwaisen) — sie scheitert allein
  // an der Invertierung dieses konkreten Assets. Ein gepflegtes, deckendes
  // 1200x630-Sharebild wäre besser als beide; seit 30.11.2026 steht es oben
  // (MARKENBILD).
  return descriptoren;
};

/**
 * @param {LoaderFunctionArgs} args
 */
export async function loader(args) {
  // SEITEN-EXPERIMENT start-e1-gs081 (Christian 06.10.2026): 15 % der Besucher sehen
  // die Rookie-Seite /pages/start-b, stabil je Besucher, ohne Speicher auf dem Gerät.
  // Diese Seite selbst bleibt unverändert; Begründung in experiment-weiche.server.js.
  const exp = entscheideSeitenExperiment(args.request, args.context.env, 'start-e1-gs081');
  if (exp) throw redirect(exp.ziel, {status: 302, headers: {'Cache-Control': 'no-store'}});

  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // APPLE-FASSUNG (Grossjob 20261029 alle-shop-seiten-apple-niveau, s04):
  // Schalter APPLE_SEITE_STARTSEITE; mit Schalter an laufen die Preise der
  // Kaufknöpfe parallel zu den kritischen Daten (fail-closed, siehe
  // startseite-preise.js). Die Weiche oben bleibt vor dem ersten await und
  // unverändert.
  const appleSeite = appleSeiteLaden(args.context, 'startseite');

  // Await the critical data required to render initial state of the page
  const [criticalData, produkte] = await Promise.all([
    loadCriticalData(args),
    appleSeite?.an ? startseiteProdukte(args.context) : [],
  ]);

  return {...deferredData, ...criticalData, appleSeite, produkte};
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 * @param {LoaderFunctionArgs}
 */
async function loadCriticalData({context}) {
  const [{collections}] = await Promise.all([
    context.storefront.query(FEATURED_COLLECTION_QUERY),
    // Add other queries here, so that they are loaded in parallel
  ]);

  return {
    featuredCollection: collections.nodes[0],
  };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 * @param {LoaderFunctionArgs}
 */
function loadDeferredData({context}) {
  // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
  // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
  // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
  // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
  // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
  const recommendedProducts = context.storefront
    .query(RECOMMENDED_PRODUCTS_QUERY, {cache: context.storefront.CacheShort()})
    .catch((error) => {
      // Log query errors, but don't throw them so the page can still render
      console.error(error);
      return null;
    });

  return {
    recommendedProducts,
  };
}

export default function Homepage() {
  // Loader/meta/Queries bleiben bewusst unangetastet (never-break); die
  // Startseiten-Sektionen sind in HomepageSections extrahiert, damit die
  // Ad-Landingpages exakt denselben DOM rendern.
  //
  // Apple-Fassung (s04): mit Schalter an Arm A von start-e1-gs081 im
  // Baukasten (components/apple-seite/startseite/), aus = HomepageSections
  // unverändert (C, Rückweg: Befehl zurück in homepage-bauer/bin/apple-seite, Seite startseite).
  const {appleSeite, produkte} = useLoaderData();
  return appleSeite?.an ? <StartseiteApple seite="startseite" produkte={produkte} /> : <HomepageSections />;
}

const FEATURED_COLLECTION_QUERY = `#graphql
  fragment FeaturedCollection on Collection {
    id
    title
    image {
      id
      url
      altText
      width
      height
    }
    handle
  }
  query FeaturedCollection($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    collections(first: 1, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...FeaturedCollection
      }
    }
  }
`;

const RECOMMENDED_PRODUCTS_QUERY = `#graphql
  fragment RecommendedProduct on Product {
    id
    title
    handle
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    featuredImage {
      id
      url
      altText
      width
      height
    }
  }
  query RecommendedProducts ($country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: 4, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        ...RecommendedProduct
      }
    }
  }
`;

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('storefrontapi.generated').FeaturedCollectionFragment} FeaturedCollectionFragment */
/** @typedef {import('storefrontapi.generated').RecommendedProductsQuery} RecommendedProductsQuery */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
