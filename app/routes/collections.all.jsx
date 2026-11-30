import {useLoaderData} from 'react-router';
import {getPaginationVariables} from '@shopify/hydrogen';
import {PaginatedResourceSection} from '~/components/PaginatedResourceSection';
import {ProductItem} from '~/components/ProductItem';
import {
  absoluteCanonical,
  canonicalLink,
  istNichtIndexierbaresProdukt,
} from '~/lib/seo';
import {istVorlageOhneIndexwert} from '~/lib/vorlagen-ohne-indexwert';
import {ohneAusgeschlossene} from '~/lib/such-ausschluss';
import {kollektionSignale, teilbild} from '~/lib/kollektion-seo';
import {MARKENBILD} from '~/lib/teilen-vorschau';
import {appleSeiteLaden} from '~/lib/apple-seiten';
import {AppleSeite} from '~/components/apple-seite/AppleSeite';
import {AppleAnna} from '~/components/apple-seite/AppleSektionen';
import kollektionAppleStyles from '~/styles/kollektion-apple.css?url';

/**
 * @type {MetaFunction<typeof loader>}
 */
export const meta = ({data}) => {
  // Stand vorher: `Hydrogen | Products` — der Vorgabewert des Hydrogen-Starters,
  // englisch UND mit dem Namen des Frameworks im Browser-Tab der deutschen
  // Storefront (live nachgemessen 2026-08-22: <title>Hydrogen | Products</title>).
  // Muster wie bei cart.jsx und den übrigen Routen: "<Seite> | Qi Blanco".
  //
  // Selbst-canonical (s04, 2026-08-26): `/collections/all` ist die echte
  // Kategorieübersicht des Shops und bleibt indexierbar. Die beiden
  // Shopify-Eigenkollektionen mit demselben Inhalt (`frontpage`, `products`)
  // bekommen stattdessen noindex — siehe NICHT_INDEXIERBARE_KOLLEKTIONEN in
  // ~/lib/seo. Bewusst KEIN canonical von dort hierher: noindex plus fremdes
  // canonical sind widersprüchliche Signale.
  //
  // Wie in `collections.$handle.jsx` sammelt der canonical die cursor-basierte
  // Paginierung bewusst ein — die Cursor-Parameter sind opake, alternde Zeiger
  // auf dieselbe Produktmenge, keine eigenständigen Seiten.
  //
  // OG UND STRUKTURIERTE DATEN (s04 des Grossjobs 20260911-…-auffindbarkeit):
  // diese Seite ist die echte Kategorieuebersicht des Shops und trug bis
  // hierher weder Teilen-Bild noch strukturierte Daten. Sie ist eine
  // CollectionPage wie jede andere — nur ohne Shopify-Kollektion dahinter,
  // weshalb es hier kein `collection.image` gibt und das Teilbild aus dem
  // ersten Produkt kommt.
  const produkte = data?.products?.nodes ?? [];
  const titel = 'Alle Produkte | Qi Blanco';
  return [
    {title: titel},
    canonicalLink('/collections/all'),
    ...kollektionSignale({
      pfad: '/collections/all',
      titel,
      name: 'Alle Produkte',
      // Link-Vorschau r2 (Christian 30.11.2026, PR-Manager letztes Wort): das
      // erste Produkt der Seite lieferte ein altes 600x600-Bild des QiOne der
      // ersten Generation. Beim Teilen zeigt die Übersicht jetzt das Markenbild
      // 1200x630 (QiOne® 2 Pro im goldenen Lichtfeld) aus ~/lib/teilen-vorschau.
      // Rückweg: diese Zeile wieder auf teilbild({erstesProdukt: …}) stellen.
      bild: MARKENBILD,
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
      // nicht Sache dieses Baus. (Überholt 12.11.2026: Elinas Dauerregel
      // EL-20261111-fa47cfd9 hat entschieden, der Loader filtert das Raster
      // jetzt mit ohneAusgeschlossene. Dieser Filter bleibt für die übrigen
      // noindex-Produkte, die im Raster stehen dürfen.) Eine ItemList darf eine TEILMENGE des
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
      ersteSeite: !data?.products?.pageInfo?.hasPreviousPage,
    }),
  ];
};

/**
 * @param {LoaderFunctionArgs} args
 */
export async function loader(args) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  return {
    ...deferredData,
    ...criticalData,
    appleSeite: appleSeiteLaden(args.context, 'collections-all'),
  };
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 * @param {LoaderFunctionArgs}
 */
async function loadCriticalData({context, request}) {
  const {storefront} = context;
  const paginationVariables = getPaginationVariables(request, {
    pageBy: 8,
  });

  const [{products}] = await Promise.all([
    storefront.query(CATALOG_QUERY, {
      // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
      // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
      // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
      // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
      // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
      cache: storefront.CacheShort(),
      variables: {...paginationVariables},
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);
  // AUSSCHLUSS IM RASTER (Elina EL-20261111-fa47cfd9, 12.11.2026): dieselbe
  // Liste wie in Suche und collections.$handle. Bis hierher stand der Satz
  // oben am ItemList-Filter, die Angebots-Bundles aus dem Raster zu nehmen,
  // wäre eine Produktentscheidung; Elinas Dauerregel hat sie getroffen:
  // Deal-Seiten hängen in keiner Kollektion. Sie bleiben über ihre Adresse
  // kaufbar. Preis des Nachfilterns: eine Seite zeigt dann 6 statt 8.
  if (products && Array.isArray(products.nodes)) {
    return {products: {...products, nodes: ohneAusgeschlossene(products.nodes)}};
  }
  return {products};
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
  const {appleSeite} = useLoaderData();
  if (!appleSeite?.an || !appleSeite.seite) return <AlleProdukteInhalt />;
  return (
    <>
      <link rel="stylesheet" href={kollektionAppleStyles} />
      <AppleSeite seite={appleSeite.seite}>
        <AlleProdukteInhalt />
        <AppleAnna />
      </AppleSeite>
    </>
  );
}

function AlleProdukteInhalt() {
  /** @type {LoaderReturnData} */
  const {products} = useLoaderData();

  return (
    <div className="collection">
      <h1>Alle Produkte</h1>
      <PaginatedResourceSection
        connection={products}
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
    </div>
  );
}

const COLLECTION_ITEM_FRAGMENT = `#graphql
  fragment MoneyCollectionItem on MoneyV2 {
    amount
    currencyCode
  }
  fragment CollectionItem on Product {
    id
    handle
    title
    featuredImage {
      id
      altText
      url
      width
      height
    }
    priceRange {
      minVariantPrice {
        ...MoneyCollectionItem
      }
      maxVariantPrice {
        ...MoneyCollectionItem
      }
    }
    # Streichpreis auf der Kachel (Christian 29.11.2026), nur wenn gepflegt.
    variants(first: 1) {
      nodes {
        price {
          ...MoneyCollectionItem
        }
        compareAtPrice {
          ...MoneyCollectionItem
        }
      }
    }
  }
`;

// NOTE: https://shopify.dev/docs/api/storefront/latest/objects/product
const CATALOG_QUERY = `#graphql
  query Catalog(
    $country: CountryCode
    $language: LanguageCode
    $first: Int
    $last: Int
    $startCursor: String
    $endCursor: String
  ) @inContext(country: $country, language: $language) {
    products(first: $first, last: $last, before: $startCursor, after: $endCursor) {
      nodes {
        ...CollectionItem
      }
      pageInfo {
        hasPreviousPage
        hasNextPage
        startCursor
        endCursor
      }
    }
  }
  ${COLLECTION_ITEM_FRAGMENT}
`;

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
