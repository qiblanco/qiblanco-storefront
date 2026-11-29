import {redirect} from 'react-router';
// `data` umbenannt importiert: der meta()-Export destrukturiert selbst ein
// Argument namens `data` und würde den Import sonst beschatten (Muster aus
// `pages.$handle.jsx`).
import {data as mitHeadern, useLoaderData} from 'react-router';
import {getPaginationVariables, Analytics} from '@shopify/hydrogen';
import {PaginatedResourceSection} from '~/components/PaginatedResourceSection';
import {redirectIfHandleIsLocalized} from '~/lib/redirect';
import {ProductItem} from '~/components/ProductItem';
import {ohneAusgeschlossene} from '~/lib/such-ausschluss';
import {
  absoluteCanonical,
  canonicalLink,
  istNichtIndexierbareKollektion,
  istNichtIndexierbaresProdukt,
  noindexHeader,
  noindexMeta,
} from '~/lib/seo';
import {beschreibungTags} from '~/lib/seiten-beschreibung';
import {istVorlageOhneIndexwert} from '~/lib/vorlagen-ohne-indexwert';
import {kollektionSignale, teilbild} from '~/lib/kollektion-seo';
import {appleSeiteLaden, appleSeiteFuerPfad} from '~/lib/apple-seiten';
import {AppleSeite} from '~/components/apple-seite/AppleSeite';
import {AppleAnna} from '~/components/apple-seite/AppleSektionen';
import kollektionAppleStyles from '~/styles/kollektion-apple.css?url';

/**
 * @type {MetaFunction<typeof loader>}
 */
export const meta = ({data, params}) => {
  // Stand vorher: `Hydrogen | <Name> Collection` — der Vorgabewert des
  // Hydrogen-Starters. Er stand auf JEDER Kollektionsseite im Browser-Tab und
  // in der Google-Trefferzeile: der Name des Frameworks und das englische Wort
  // "Collection" neben einem deutschen Kollektionsnamen (live gemessen
  // 2026-08-22: <title>Hydrogen | Digitale Kurse Collection</title>).
  // Muster wie cart.jsx und collections.all.jsx: "<Seite> | Qi Blanco".
  const tags = [{title: `${data?.collection.title ?? 'Kollektion'} | Qi Blanco`}];

  // ENTWEDER noindex ODER canonical (s04, 2026-08-26) — dieselbe Regel wie in
  // `pages.$handle.jsx` und `pages.uebersicht.jsx`. Die Liste steht in
  // ~/lib/seo, damit sie nicht neben einer zweiten in der Sitemap-Route driftet.
  // Dazu die leeren Vorlagen-Kollektionen (GEO M3, 2026-10-10), Liste in
  // ~/lib/vorlagen-ohne-indexwert: erreichbar, aber nicht im Index.
  if (
    istNichtIndexierbareKollektion(params?.handle) ||
    istVorlageOhneIndexwert('collections', params?.handle)
  ) {
    tags.push(noindexMeta());
    return tags;
  }

  // WARUM DER canonical DIE PAGINIERUNG BEWUSST EINSAMMELT: `absoluteCanonical`
  // wirft Query und Hash weg, `/collections/x?cursor=…&direction=next` zeigt
  // also auf `/collections/x`. Für die verbreitete `?page=N`-Paginierung wäre
  // das falsch (Google rät ausdrücklich davon ab, Seite 2 auf Seite 1 zu
  // kanonisieren). Hydrogen paginiert hier aber CURSOR-basiert: die Parameter
  // sind opake Zeiger, dieselbe Produktmenge ist über beliebig viele
  // verschiedene Cursor-URLs erreichbar, und ein Cursor altert mit dem
  // Sortiment. Ein Selbst-canonical je Cursor-URL würde also unbegrenzt viele
  // fast gleiche URLs in den Index einladen — genau der Fall, für den es
  // canonical gibt.
  if (params?.handle) tags.push(canonicalLink(`/collections/${params.handle}`));

  // SNIPPET-VORGABE. Diese Route gab bis hierher gar keine `description` aus.
  // Gemessen am 2026-09-06 gegen die Storefront-API führen von den vier
  // indexierbaren Kollektionen DREI — `blackfriday-sale-artikel`,
  // `digitale-kurse`, `valentinstag-angebote` — NULL Produkte und haben weder
  // `seo.description` noch einen `description`-Body. Für eine leere Seite lässt
  // sich keine Beschreibung schreiben, die ihren Inhalt trifft; sie bekommen
  // deshalb bewusst keine (Begründung an KOLLEKTION_BESCHREIBUNGEN). Der
  // eigentliche Befund dort ist die leere, indexierbare Seite — er gehört in
  // einen eigenen Vorgang und wird nicht mit einem Text zugedeckt.
  const pfad = `/collections/${params.handle}`;
  const roh =
    data?.collection?.seo?.description || data?.collection?.description;
  tags.push(...beschreibungTags(pfad, roh));

  // OG UND STRUKTURIERTE DATEN (s04 des Grossjobs 20260911-…-auffindbarkeit).
  // Vollzensus am 2026-09-12: ALLE elf Kollektions-URLs trugen kein og:image
  // und keine strukturierten Daten — die einzige Routenklasse des Shops ohne
  // jedes Signal. Steht bewusst NACH dem noindex-Ausstieg oben: eine Seite,
  // die nicht in den Index soll, braucht kein Teilen-Bild (Regel ENTWEDER
  // noindex ODER Sichtbarkeits-Signale).
  //
  // DIE ItemList FÜHRT DIE PRODUKTE DIESER SEITE, nicht die der Kollektion:
  // `nodes` ist der cursor-paginierte Ausschnitt, den die Seite auch rendert.
  // Auf Folgeseiten entsteht deshalb keine Liste — Begründung an
  // kollektionSignale().
  const produkte = data?.collection?.products?.nodes ?? [];
  return tags.concat(
    kollektionSignale({
      pfad,
      titel: tags[0]?.title,
      name: data?.collection?.title,
      // DERSELBE TEXT WIE IN `name=description`, aus DERSELBEN Funktion:
      // stünden hier zwei Wege zum selben Text, zeigte ein geteilter Link
      // früher oder später etwas anderes als das Suchergebnis.
      beschreibung: beschreibungTags(pfad, roh)[0]?.content,
      bild: teilbild({
        kollektionsBild: data?.collection?.image,
        erstesProdukt: produkte[0],
        name: data?.collection?.title,
      }),
      // KEIN AUSGESCHLOSSENES PRODUKT IN DER ItemList (Befund einer
      // unabhaengigen Gegenpruefung, 2026-09-12): /collections/all nannte auf
      // Position 7 und 8 die Handles pjdz538hgs0 und 8kendiw34hd — beide
      // tragen live `noindex,nofollow`, haben keinen canonical und stehen in
      // keiner Sitemap. Das neue Markup fuehrte Crawler also aktiv auf Seiten,
      // die wir gerade ausgeschlossen haben.
      //
      // DER FEHLER WAR EINE ASYMMETRIE, KEIN UEBERSEHENES DETAIL: für
      // KOLLEKTIONEN war derselbe Filter erkannt, begründet und gebaut
      // (collections._index.jsx); für PRODUKTE wurde der Gedanke nicht zu
      // Ende geführt, obwohl ~/lib/seo `istNichtIndexierbaresProdukt` fertig
      // exportiert. Wer eine Regel an einer Achse anwendet, wendet sie an
      // JEDER Achse derselben Liste an.
      //
      // WARUM HIER NUR DIE ItemList GEFILTERT WIRD UND NICHT AUCH DIE
      // GERENDERTE LISTE — anders als bei den Kollektionen auf
      // collections._index.jsx: dort waren die Ausgeschlossenen
      // Shopify-Verwaltungskollektionen ohne Kundennutzen, hier sind es echte
      // Angebots-Bundles, die ein Kunde über einen Direktlink kaufen können
      // soll. Sie aus dem Raster zu nehmen, wäre eine Produktentscheidung und
      // nicht Sache dieses Baus. Eine ItemList darf eine TEILMENGE des
      // Sichtbaren nennen — sie darf nur nichts nennen, was es nicht gibt oder
      // was ausgeschlossen ist.
      eintraege: produkte
        .filter(
          (p) =>
            !istNichtIndexierbaresProdukt(p.handle) &&
            // Vorlagen ohne Indexwert (GEO M3, 2026-10-10): sie bleiben im
            // Raster kaufbar, die ItemList nennt sie wie jedes noindex nicht.
            !istVorlageOhneIndexwert('products', p.handle),
        )
        .map((p) => ({
          url: absoluteCanonical(`/products/${p.handle}`),
          name: p.title,
        })),
      ersteSeite: !data?.collection?.products?.pageInfo?.hasPreviousPage,
    }),
  );
};

/**
 * @param {LoaderFunctionArgs} args
 */
export async function loader(args) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  // Apple-Fassung nur für Kollektionen mit eigener Zeile in app/lib/apple-seiten.js.
  const payload = {
    ...deferredData,
    ...criticalData,
    appleSeite: appleSeiteLaden(
      args.context,
      appleSeiteFuerPfad(`/collections/${args.params?.handle}`),
    ),
  };

  // Zweite Hälfte des noindex-Doppelgates (Hausmuster D-006): greift auch bei
  // einem Bot, der den HTML-head nicht parst. `data()` greift NUR im
  // noindex-Fall; alle übrigen Kollektionen geben unverändert das nackte
  // Objekt zurück. Gegenprobe zur Header-Kette steht in `pages.$handle.jsx`:
  // `app/root.jsx` exportiert kein `headers`, die CSP-Header setzt
  // `entry.server.jsx` ausserhalb der Routen-Kette — es geht nichts verloren.
  if (
    istNichtIndexierbareKollektion(args.params?.handle) ||
    istVorlageOhneIndexwert('collections', args.params?.handle)
  ) {
    return mitHeadern(payload, {headers: noindexHeader()});
  }

  return payload;
}

/**
 * Reicht ausschließlich das X-Robots-Tag des Loaders durch und erbt sonst
 * unverändert, was der Elternbaum liefert. Bewusst NICHT `loaderHeaders` als
 * Ganzes: das machte auch jeden künftigen Loader-Header (Cache-Control,
 * Set-Cookie) ungeprüft zum Dokument-Header.
 * @type {HeadersFunction}
 */
export const headers = ({loaderHeaders, parentHeaders}) => {
  const kopf = new Headers(parentHeaders);
  const robots = loaderHeaders?.get('X-Robots-Tag');
  if (robots) kopf.set('X-Robots-Tag', robots);
  return kopf;
};

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 * @param {LoaderFunctionArgs}
 */
async function loadCriticalData({context, params, request}) {
  const {handle} = params;
  const {storefront} = context;
  const paginationVariables = getPaginationVariables(request, {
    pageBy: 8,
  });

  if (!handle) {
    throw redirect('/collections');
  }

  const [{collection}] = await Promise.all([
    storefront.query(COLLECTION_QUERY, {
      // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
      // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
      // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
      // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
      // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
      cache: storefront.CacheShort(),
      variables: {handle, ...paginationVariables},
      // Add other queries here, so that they are loaded in parallel
    }),
  ]);

  if (!collection) {
    throw new Response(`Collection ${handle} not found`, {
      status: 404,
    });
  }

  // The API handle might be localized, so redirect to the localized handle
  redirectIfHandleIsLocalized(request, {handle, data: collection});

  // SICHTBARKEIT GETRENNT VOM STEUERTRÄGER (Job 20260924-kakao-adfiefiale-
  // kasse-19-statt-7-prozent). In Shopify hängt der ermäßigte Steuersatz
  // für Lebensmittel an der Kollektion zeremonie-kakao: DE 7, AT 10, NL 9,
  // FR 5,5, BE 6, IT 10 Prozent, je Land ein Override. Am 2026-09-10 wurde die
  // Dublette crystal-cacao-adfiefiale aus dieser Kollektion genommen, damit sie
  // nicht mehr im Kollektionsraster steht. Das nahm den Steuersatz mit: die
  // Kasse verlangte 19 statt 7 Prozent, gemessen 84,53 statt 76,00 Euro.
  // Deshalb entscheidet die Kollektion nicht mehr über die Sichtbarkeit.
  // Dieselbe Ausschlussliste wie in der Suche filtert jetzt auch das Raster.
  // Ein Produkt kann so in der Steuer-Kollektion bleiben und trotzdem
  // unsichtbar sein. Der Filter greift VOR meta(): die ItemList nennt nur, was
  // die Seite zeigt. Preis des Nachfilterns: eine Seite zeigt dann 7 statt 8.
  const produkte = collection.products;
  if (produkte && Array.isArray(produkte.nodes)) {
    return {
      collection: {
        ...collection,
        products: {...produkte, nodes: ohneAusgeschlossene(produkte.nodes)},
      },
    };
  }

  return {
    collection,
  };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 * @param {LoaderFunctionArgs}
 */
function loadDeferredData({context}) {
  return {};
}

export default function Collection() {
  /** @type {LoaderReturnData} */
  const {collection, appleSeite} = useLoaderData();
  if (!appleSeite?.an || !appleSeite.seite) return <KollektionInhalt collection={collection} />;
  return (
    <>
      <link rel="stylesheet" href={kollektionAppleStyles} />
      <AppleSeite seite={appleSeite.seite}>
        <KollektionInhalt collection={collection} />
        <AppleAnna />
      </AppleSeite>
    </>
  );
}

function KollektionInhalt({collection}) {
  return (
    <div className="collection">
      <h1>{collection.title}</h1>
      <p className="collection-description">{collection.description}</p>
      <PaginatedResourceSection
        connection={collection.products}
        resourcesClassName="products-grid"
      >
        {({node: product, index}) => (
          <ProductItem
            key={product.id}
            product={product}
            loading={index < 8 ? 'eager' : undefined}
          />
        )}
      </PaginatedResourceSection>
      <Analytics.CollectionView
        data={{
          collection: {
            id: collection.id,
            handle: collection.handle,
          },
        }}
      />
    </div>
  );
}

const PRODUCT_ITEM_FRAGMENT = `#graphql
  fragment MoneyProductItem on MoneyV2 {
    amount
    currencyCode
  }
  fragment ProductItem on Product {
    id
    handle
    title
    # tags: für den Tag-Weg von ~/lib/such-ausschluss (qb-nicht-suchbar).
    tags
    featuredImage {
      id
      altText
      url
      width
      height
    }
    priceRange {
      minVariantPrice {
        ...MoneyProductItem
      }
      maxVariantPrice {
        ...MoneyProductItem
      }
    }
    # Streichpreis auf der Kachel (Christian 29.11.2026), nur wenn gepflegt.
    variants(first: 1) {
      nodes {
        price {
          ...MoneyProductItem
        }
        compareAtPrice {
          ...MoneyProductItem
        }
      }
    }
  }
`;

// NOTE: https://shopify.dev/docs/api/storefront/2022-04/objects/collection
const COLLECTION_QUERY = `#graphql
  ${PRODUCT_ITEM_FRAGMENT}
  query Collection(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
    $first: Int
    $last: Int
    $startCursor: String
    $endCursor: String
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      # BEWUSST GEHOLT, OBWOHL ES HEUTE IMMER null IST: am 2026-09-12 über die
      # Storefront-API gemessen führt KEINE der neun Kollektionen ein eigenes
      # Bild. Ohne dieses Feld bliebe die erste Stufe von teilbild() dauerhaft
      # tot; mit ihm wirkt ein in Shopify hinterlegtes Kollektionsbild ohne
      # Code-Aenderung.
      image {
        id
        url
        altText
        width
        height
      }
      seo {
        description
      }
      products(
        first: $first,
        last: $last,
        before: $startCursor,
        after: $endCursor
      ) {
        nodes {
          ...ProductItem
        }
        pageInfo {
          hasPreviousPage
          hasNextPage
          endCursor
          startCursor
        }
      }
    }
  }
`;

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
