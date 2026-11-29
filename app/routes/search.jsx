import {useLoaderData} from 'react-router';
import {getPaginationVariables, Analytics} from '@shopify/hydrogen';
import {SearchForm} from '~/components/SearchForm';
import {SearchResults} from '~/components/SearchResults';
import {getEmptyPredictiveSearchResult} from '~/lib/search';
import {ohneAusgeschlossene} from '~/lib/such-ausschluss';
import {noindexMeta, noindexHeader} from '~/lib/seo';
import sucheStyles from '~/styles/suche.css?url';
import {appleSeiteLaden} from '~/lib/apple-seiten';
import {AppleSeite} from '~/components/apple-seite/AppleSeite';
import {AppleAnna} from '~/components/apple-seite/AppleSektionen';
import sucheAppleStyles from '~/styles/suche-apple.css?url';

/**
 * Scope-CSS der Suchflaeche (Token-Satz: Typo-Skala 1.25, 8pt-Grid,
 * zwei Radien, Button-Token). Bis zum 2026-09-13 hatte `.search` keine
 * einzige Regel -- die Ueberschrift stand ohne Container bei x=0.
 */
export function links() {
  return [{rel: 'stylesheet', href: sucheStyles}];
}

/**
 * DIESE SEITE GEHÖRT NICHT IN DEN INDEX (Job 20260912-sieben-indexierbare-
 * seiten-ohne-sitemap-und-ohne-auszeichnung-prio22).
 *
 * Die Frage stand VOR dem Markup und ist gegen die Auszeichnung entschieden:
 * eine interne Suchergebnisseite ist der Lehrbuchfall für duennen und
 * doppelten Inhalt. Jede Anfrage ist eine eigene URL (`?q=...`), der URL-Raum
 * ist damit unbegrenzt, und eigenen Inhalt hat die Seite keinen -- sie zeigt
 * ein Formular und eine Trefferliste, die woanders steht. Ihr ein Teilbild zu
 * geben haette sie erst recht indexierbar gemacht.
 *
 * GEMESSEN am 2026-09-12: /search lieferte auf BEIDEN Laeden HTTP 200 ohne
 * robots-meta, ohne Canonical, ohne og:image und ohne strukturierte Daten --
 * und stand in keiner Sitemap. Der Crawler erreicht sie über die Kopfzeile.
 *
 * KEIN CANONICAL DANEBEN: `noindex` und ein Canonical sind widersprueckliche
 * Signale. Die Regel steht wortgleich im Kopf von app/lib/seo.js
 * (NICHT_INDEXIERBARE_KOLLEKTIONEN, "WARUM noindex UND KEIN canonical").
 *
 * ZWEI LAGEN, HAUSMUSTER "Gurt und Hosenträger": `noindexMeta()` im
 * HTML-head und `noindexHeader()` als X-Robots-Tag -- der zweite greift auch
 * bei einem Bot, der den head nicht parst.
 *
 * @type {MetaFunction}
 */
export const meta = () => {
  return [{title: `Qi Blanco | Suche`}, noindexMeta()];
};

/**
 * Die ZWEITE, vom HTML unabhaengige Sperre desselben Signals. Wortgleich aus
 * `noindexHeader()` -- ein zweiter Wortlaut wäre ein zweiter Wartungspunkt
 * ohne Nutzen.
 */
export const headers = () => noindexHeader();

/**
 * @param {LoaderFunctionArgs}
 */
export async function loader({request, context}) {
  const url = new URL(request.url);
  const isPredictive = url.searchParams.has('predictive');
  const searchPromise = isPredictive
    ? predictiveSearch({request, context})
    : regularSearch({request, context});

  searchPromise.catch((error) => {
    console.error(error);
    return {term: '', result: null, error: error.message};
  });

  const ergebnis = await searchPromise;
  if (isPredictive) return ergebnis;
  return {...ergebnis, appleSeite: appleSeiteLaden(context, 'search')};
}

/**
 * Renders the /search route
 */
export default function SearchPage() {
  /** @type {LoaderReturnData} */
  const {type, term, result, error, appleSeite} = useLoaderData();
  if (type === 'predictive') return null;

  const inhalt = <SucheInhalt term={term} result={result} error={error} />;
  if (!appleSeite?.an || !appleSeite.seite) return inhalt;
  return (
    <>
      <link rel="stylesheet" href={sucheAppleStyles} />
      <AppleSeite seite={appleSeite.seite}>
        {inhalt}
        <AppleAnna />
      </AppleSeite>
    </>
  );
}

function SucheInhalt({term, result, error}) {
  return (
    <div className="search">
      <section className="search__inhalt" aria-labelledby="suche-titel">
        <p className="search__kicker">Shop durchsuchen</p>
        <h1 id="suche-titel">Suche</h1>
        <p className="search__lead">
          Ein Wort genügt: Produkt, Thema oder Beschwerde.
        </p>

        <SearchForm className="search__form">
          {({inputRef}) => (
            <>
              <label className="search__label" htmlFor="suche-feld">
                Suchbegriff
              </label>
              <div className="search__zeile">
                <input
                  className="search__feld"
                  defaultValue={term}
                  id="suche-feld"
                  name="q"
                  placeholder="Zum Beispiel: Schlaf"
                  ref={inputRef}
                  type="search"
                />
                <button className="search__knopf" type="submit">
                  Suchen
                </button>
              </div>
            </>
          )}
        </SearchForm>

        {error ? (
          <p className="search__fehler" role="alert">
            {error}
          </p>
        ) : null}

        {!term || !result?.total ? (
          <SearchResults.Empty term={term} />
        ) : (
          <div className="search__treffer">
            <SearchResults result={result} term={term}>
              {({articles, pages, products, term}) => (
                <div>
                  <SearchResults.Products products={products} term={term} />
                  <SearchResults.Pages pages={pages} term={term} />
                  <SearchResults.Articles articles={articles} term={term} />
                </div>
              )}
            </SearchResults>
          </div>
        )}
      </section>
      <Analytics.SearchView data={{searchTerm: term, searchResults: result}} />
    </div>
  );
}

/**
 * Regular search query and fragments
 * (adjust as needed)
 */
const SEARCH_PRODUCT_FRAGMENT = `#graphql
  fragment SearchProduct on Product {
    __typename
    handle
    id
    publishedAt
    tags
    title
    trackingParameters
    vendor
    selectedOrFirstAvailableVariant(
      selectedOptions: []
      ignoreUnknownOptions: true
      caseInsensitiveMatch: true
    ) {
      id
      image {
        url
        altText
        width
        height
      }
      price {
        amount
        currencyCode
      }
      compareAtPrice {
        amount
        currencyCode
      }
      selectedOptions {
        name
        value
      }
      product {
        handle
        title
      }
    }
  }
`;

const SEARCH_PAGE_FRAGMENT = `#graphql
  fragment SearchPage on Page {
     __typename
     handle
    id
    title
    trackingParameters
  }
`;

const SEARCH_ARTICLE_FRAGMENT = `#graphql
  fragment SearchArticle on Article {
    __typename
    handle
    id
    title
    trackingParameters
  }
`;

const PAGE_INFO_FRAGMENT = `#graphql
  fragment PageInfoFragment on PageInfo {
    hasNextPage
    hasPreviousPage
    startCursor
    endCursor
  }
`;

// NOTE: https://shopify.dev/docs/api/storefront/latest/queries/search
export const SEARCH_QUERY = `#graphql
  query RegularSearch(
    $country: CountryCode
    $endCursor: String
    $first: Int
    $language: LanguageCode
    $last: Int
    $term: String!
    $startCursor: String
  ) @inContext(country: $country, language: $language) {
    articles: search(
      query: $term,
      types: [ARTICLE],
      first: $first,
    ) {
      nodes {
        ...on Article {
          ...SearchArticle
        }
      }
    }
    pages: search(
      query: $term,
      types: [PAGE],
      first: $first,
    ) {
      nodes {
        ...on Page {
          ...SearchPage
        }
      }
    }
    products: search(
      after: $endCursor,
      before: $startCursor,
      first: $first,
      last: $last,
      query: $term,
      sortKey: RELEVANCE,
      types: [PRODUCT],
      unavailableProducts: HIDE,
    ) {
      nodes {
        ...on Product {
          ...SearchProduct
        }
      }
      pageInfo {
        ...PageInfoFragment
      }
    }
  }
  ${SEARCH_PRODUCT_FRAGMENT}
  ${SEARCH_PAGE_FRAGMENT}
  ${SEARCH_ARTICLE_FRAGMENT}
  ${PAGE_INFO_FRAGMENT}
`;

/**
 * Regular search fetcher
 * @param {Pick<
 *   LoaderFunctionArgs,
 *   'request' | 'context'
 * >}
 * @return {Promise<RegularSearchReturn>}
 */
async function regularSearch({request, context}) {
  const {storefront} = context;
  const url = new URL(request.url);
  const variables = getPaginationVariables(request, {pageBy: 8});
  const term = String(url.searchParams.get('q') || '');

  // Search articles, pages, and products for the `q` term
  const {errors, ...rohItems} = await storefront.query(SEARCH_QUERY, {
    // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
    // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
    // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
    // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
    // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
    cache: storefront.CacheShort(),
    variables: {...variables, term},
  });

  if (!rohItems) {
    throw new Error('No search data returned from Shopify API');
  }

  // Such-Ausschluss: kaufbar bleiben, aber nicht mehr gefunden werden.
  // Muss VOR der total-Berechnung greifen, sonst zählt die Seite Treffer,
  // die sie gar nicht zeigt (und der Leerzustand kippt nie).
  const items = {
    ...rohItems,
    products: {
      ...rohItems.products,
      nodes: ohneAusgeschlossene(rohItems.products?.nodes),
    },
  };

  const total = Object.values(items).reduce(
    (acc, {nodes}) => acc + nodes.length,
    0,
  );

  const error = errors
    ? errors.map(({message}) => message).join(', ')
    : undefined;

  return {type: 'regular', term, error, result: {total, items}};
}

/**
 * Predictive search query and fragments
 * (adjust as needed)
 */
const PREDICTIVE_SEARCH_ARTICLE_FRAGMENT = `#graphql
  fragment PredictiveArticle on Article {
    __typename
    id
    title
    handle
    blog {
      handle
    }
    image {
      url
      altText
      width
      height
    }
    trackingParameters
  }
`;

const PREDICTIVE_SEARCH_COLLECTION_FRAGMENT = `#graphql
  fragment PredictiveCollection on Collection {
    __typename
    id
    title
    handle
    image {
      url
      altText
      width
      height
    }
    trackingParameters
  }
`;

const PREDICTIVE_SEARCH_PAGE_FRAGMENT = `#graphql
  fragment PredictivePage on Page {
    __typename
    id
    title
    handle
    trackingParameters
  }
`;

const PREDICTIVE_SEARCH_PRODUCT_FRAGMENT = `#graphql
  fragment PredictiveProduct on Product {
    __typename
    id
    title
    handle
    tags
    trackingParameters
    selectedOrFirstAvailableVariant(
      selectedOptions: []
      ignoreUnknownOptions: true
      caseInsensitiveMatch: true
    ) {
      id
      image {
        url
        altText
        width
        height
      }
      price {
        amount
        currencyCode
      }
      compareAtPrice {
        amount
        currencyCode
      }
    }
  }
`;

const PREDICTIVE_SEARCH_QUERY_FRAGMENT = `#graphql
  fragment PredictiveQuery on SearchQuerySuggestion {
    __typename
    text
    styledText
    trackingParameters
  }
`;

// NOTE: https://shopify.dev/docs/api/storefront/latest/queries/predictiveSearch
const PREDICTIVE_SEARCH_QUERY = `#graphql
  query PredictiveSearch(
    $country: CountryCode
    $language: LanguageCode
    $limit: Int!
    $limitScope: PredictiveSearchLimitScope!
    $term: String!
    $types: [PredictiveSearchType!]
  ) @inContext(country: $country, language: $language) {
    predictiveSearch(
      limit: $limit,
      limitScope: $limitScope,
      query: $term,
      types: $types,
    ) {
      articles {
        ...PredictiveArticle
      }
      collections {
        ...PredictiveCollection
      }
      pages {
        ...PredictivePage
      }
      products {
        ...PredictiveProduct
      }
      queries {
        ...PredictiveQuery
      }
    }
  }
  ${PREDICTIVE_SEARCH_ARTICLE_FRAGMENT}
  ${PREDICTIVE_SEARCH_COLLECTION_FRAGMENT}
  ${PREDICTIVE_SEARCH_PAGE_FRAGMENT}
  ${PREDICTIVE_SEARCH_PRODUCT_FRAGMENT}
  ${PREDICTIVE_SEARCH_QUERY_FRAGMENT}
`;

/**
 * Predictive search fetcher
 * @param {Pick<
 *   ActionFunctionArgs,
 *   'request' | 'context'
 * >}
 * @return {Promise<PredictiveSearchReturn>}
 */
async function predictiveSearch({request, context}) {
  const {storefront} = context;
  const url = new URL(request.url);
  const term = String(url.searchParams.get('q') || '').trim();
  const limit = Number(url.searchParams.get('limit') || 10);
  const type = 'predictive';

  if (!term) return {type, term, result: getEmptyPredictiveSearchResult()};

  // Predictively search articles, collections, pages, products, and queries (suggestions)
  const {predictiveSearch: rohItems, errors} = await storefront.query(
    PREDICTIVE_SEARCH_QUERY,
    {
      // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
      // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
      // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
      // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
      // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
      cache: storefront.CacheShort(),
      variables: {
        // customize search options as needed
        limit,
        limitScope: 'EACH',
        term,
      },
    },
  );

  if (errors) {
    throw new Error(
      `Shopify API errors: ${errors.map(({message}) => message).join(', ')}`,
    );
  }

  if (!rohItems) {
    throw new Error('No predictive search data returned from Shopify API');
  }

  // Derselbe Ausschluss wie in regularSearch — wer nur die Ergebnisseite
  // filtert, lässt die Dublette in der Vorschlagsliste stehen.
  const items = {
    ...rohItems,
    products: ohneAusgeschlossene(rohItems.products),
  };

  const total = Object.values(items).reduce(
    (acc, item) => acc + item.length,
    0,
  );

  return {type, term, result: {items, total}};
}

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @typedef {import('react-router').ActionFunctionArgs} ActionFunctionArgs */
/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('~/lib/search').RegularSearchReturn} RegularSearchReturn */
/** @typedef {import('~/lib/search').PredictiveSearchReturn} PredictiveSearchReturn */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
