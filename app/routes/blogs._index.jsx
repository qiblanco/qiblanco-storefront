import {Link, useLoaderData} from 'react-router';
import {getPaginationVariables} from '@shopify/hydrogen';
import {PaginatedResourceSection} from '~/components/PaginatedResourceSection';
import {noindexHeader, noindexMeta} from '~/lib/seo';
import {BLOG_BESTAND_FRAGMENT, hatArtikel} from '~/lib/blog-bestand';
import blogStyles from '~/styles/blog.css?url';

// Dasselbe Blatt wie auf /blogs/wissen und auf der Beitragsseite. Diese
// Route hatte bis hierher GAR KEIN eigenes Stylesheet — ihre Klassen lagen
// als Skelett-Reste im globalen Blatt. Ein zweites Blog-Blatt bringt den
// zweiten Bruch; es gibt genau eines.
export const links = () => [{rel: 'stylesheet', href: blogStyles}];

/**
 * NICHT IM INDEX (AI-CEO-Entscheid schaltstelle:task:d7e2f41b61bf88ab,
 * 2026-12-22): die Übersicht trägt 120 Zeichen Inhalt, kein Kunde erreicht
 * sie (0 eingehende Links, nicht in der Sitemap), Google kennt sie nicht
 * (GSC 2026-12-23: „URL ist Google nicht bekannt", 0 Impressionen). Die
 * Blogs selbst (/blogs/wissen …) bleiben indexierbar. Deshalb hier weder
 * canonical noch og/JSON-LD: ENTWEDER noindex ODER Sichtbarkeits-Signale
 * (Hausregel ~/lib/seo). Kein robots.txt-Disallow dazu, sonst liest der
 * Crawler das noindex nie. Sichtbar ändert sich nichts.
 * Rückweg: diesen Commit zurückdrehen (`hb-deploy revert`).
 * @type {MetaFunction<typeof loader>}
 */
export const meta = () => [
  {title: 'Wissen — Übersicht | Qi Blanco'},
  noindexMeta(),
];

/** Zweite, vom HTML unabhängige Sperre desselben Signals. */
export const headers = () => noindexHeader();

/**
 * @param {LoaderFunctionArgs} args
 */
export async function loader(args) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  return {...deferredData, ...criticalData};
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 * @param {LoaderFunctionArgs}
 */
async function loadCriticalData({context, request}) {
  const paginationVariables = getPaginationVariables(request, {
    pageBy: 10,
  });

  const [{blogs}] = await Promise.all([
    context.storefront.query(BLOGS_QUERY, {
      variables: {
        ...paginationVariables,
      },
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  // Blogs OHNE Artikel werden hier NICHT verlinkt.
  //
  // Das ist kein kosmetischer Nachzug, sondern der zweite Pflichtteil des
  // 301-Fixes: `storefrontRedirect` lebt in `server.js` und sieht nur echte
  // Dokument-Anfragen. Ein Klick von hier aus ist eine Client-Navigation,
  // also ein Data-Request — der 404 der Ziel-Route landete dann in der
  // ErrorBoundary statt in der Weiterleitung, und der Kunde saehe einen
  // Fehler, wo ein Crawler sauber umgeleitet wird.
  //
  // Gefiltert wird der ANGEZEIGTE Knoten-Satz, die Cursor bleiben
  // unangetastet: `pageInfo` gehört der echten Verbindung, und eine
  // gefaelschte Seiten-Info wäre schlimmer als eine kuerzere Seite.
  return {
    blogs: {
      ...blogs,
      nodes: (blogs?.nodes ?? []).filter(hatArtikel),
    },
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

export default function Blogs() {
  /** @type {LoaderReturnData} */
  const {blogs} = useLoaderData();

  return (
    <div className="blog-wissen">
      <div className="blogs">
        <h1>Wissen</h1>
        <p className="blog-einleitung">
          Fachartikel zum Thema Gesundheit.
        </p>
        {/* Die Kacheln tragen dieselbe Klasse wie auf der Beitragsübersicht,
            damit ein Besucher zwischen den beiden Seiten keinen Wechsel des
            Seitentyps bemerkt — das ist der Maßstab dieses Umbaus. */}
        <PaginatedResourceSection connection={blogs} resourcesClassName="blog-grid">
            {({node: blog}) => (
              <div className="blog-article" key={blog.handle}>
                <Link prefetch="intent" to={`/blogs/${blog.handle}`}>
                  <div className="blog-article-text">
                    <h3>{blog.title}</h3>
                    <span className="blog-article-mehr" aria-hidden="true">
                      Zu den Beiträgen
                    </span>
                  </div>
                </Link>
              </div>
            )}
        </PaginatedResourceSection>
      </div>
    </div>
  );
}

// NOTE: https://shopify.dev/docs/api/storefront/latest/objects/blog
const BLOGS_QUERY = `#graphql
  query Blogs(
    $country: CountryCode
    $endCursor: String
    $first: Int
    $language: LanguageCode
    $last: Int
    $startCursor: String
  ) @inContext(country: $country, language: $language) {
    blogs(
      first: $first,
      last: $last,
      before: $startCursor,
      after: $endCursor
    ) {
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
      nodes {
        title
        handle
        seo {
          title
          description
        }
        ...BlogBestand
      }
    }
  }
  ${BLOG_BESTAND_FRAGMENT}
`;

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
