import {useState} from 'react';
import {useLoaderData} from 'react-router';
import {AddToCartButton} from '~/components/AddToCartButton';
import {useAside} from '~/components/Aside';
import {canonicalLink, absoluteCanonical} from '~/lib/seo';
import {MARKE} from '~/lib/seiten-seo';
import seelengespraechStyles from '~/styles/seelengespraech.css?url';

/**
 * /pages/seelengespraech — „Mein Seelengespräch mit dir“: Ticket für 50 Minuten
 * mit Anna Bauer, 50 Euro (Christian 28.12.2026, Job 20261228-prio1-
 * seelengespraech-mit-anna-ticket-50-euro-seite-pdf-mail).
 *
 * UNGELISTET: Anna gibt den Link selbst weiter. noindex (Meta und Kopfzeile),
 * in seo.js als klasse 'vorab' geführt (nicht in Sitemap, nicht auf
 * /pages/uebersicht), nirgends verlinkt. Das Ticket-Produkt steht in Shopify auf
 * UNLISTED: kaufbar, aber nicht in Suche, Kollektionen oder Empfehlungen.
 * Rückweg: Produkt auf DRAFT (seelengespraech/src/produkt.py status DRAFT), dann
 * zeigt die Seite „Gerade gibt es keine Tickets.“
 *
 * NACH DEM KAUF: shared-state/seelengespraech erzeugt Ticketnummer und PDF aus
 * dem Bestellereignis des Shops; Annas Liste steht im Dashboard.
 *
 * TEXT: Annas eigene, veröffentlichte Sätze; Quelle je Satz in quellen.md im
 * Job-Ordner. LINKVORSCHAU: og:image ist Annas Foto, damit ein weitergeleiteter
 * Link in WhatsApp ihr Gesicht zeigt.
 */
const PFAD = '/pages/seelengespraech';
const TITEL = 'Mein Seelengespräch mit dir';
const BESCHREIBUNG = 'Für dein Gespräch nehme ich mir 50 Minuten Zeit. Anna';
const FOTO =
  'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-seelengespraech--anna-bauer-seelengespraech--375938e136cf_05131efb-11f2-4ea3-ac76-b30f67d4cd71.jpg?v=1798436331';
const FOTO_ALT = 'Anna Bauer sitzt auf dem Sofa und lächelt in die Kamera';
const HOECHSTENS = 5;

export function links() {
  return [{rel: 'stylesheet', href: seelengespraechStyles}];
}

export const headers = () => ({'X-Robots-Tag': 'noindex, nofollow'});

/** @type {import('react-router').MetaFunction<typeof loader>} */
export const meta = () => [
  {title: `${TITEL} | ${MARKE}`},
  {name: 'description', content: BESCHREIBUNG},
  {name: 'robots', content: 'noindex,nofollow'},
  canonicalLink(PFAD),
  {property: 'og:type', content: 'website'},
  {property: 'og:site_name', content: MARKE},
  {property: 'og:locale', content: 'de_DE'},
  {property: 'og:title', content: TITEL},
  {property: 'og:description', content: BESCHREIBUNG},
  {property: 'og:url', content: absoluteCanonical(PFAD)},
  {property: 'og:image', content: FOTO},
  {property: 'og:image:width', content: '772'},
  {property: 'og:image:height', content: '965'},
  {property: 'og:image:alt', content: FOTO_ALT},
];

/**
 * Preis in der Währung des Landes, wie ihn Warenkorb und Kasse zeigen (der Shop
 * rechnet 50 € außerhalb des Euro-Raums um). Glatte Beträge ohne Nachkommastellen.
 * @param {{amount: string, currencyCode: string}} preis
 */
function preisText({amount, currencyCode}) {
  const zahl = Number(amount);
  const text = zahl.toLocaleString('de-DE', {
    minimumFractionDigits: Number.isInteger(zahl) ? 0 : 2,
  });
  return `${text} ${currencyCode === 'EUR' ? '€' : currencyCode}`;
}

/** @param {import('react-router').LoaderFunctionArgs} args */
export async function loader({context}) {
  const {product} = await context.storefront.query(TICKET_QUERY, {
    cache: context.storefront.CacheShort(),
  });
  const variante = product?.variants?.nodes?.[0];
  return {
    ticket: variante?.availableForSale
      ? {id: variante.id, preis: preisText(variante.price)}
      : null,
  };
}

/** @param {string|undefined} preis */
const schritte = (preis = '50 €') => [
  [
    'Ticket kaufen',
    `Für ${preis} bekommst du ein Ticket und damit 50 Minuten mit mir.`,
  ],
  [
    'PDF bekommen',
    'Nach dem Bezahlen kommt es als PDF per Mail, deine Ticketnummer steht drauf.',
  ],
  [
    'Mir schreiben',
    'Meine Adresse findest du auf dem Ticket. Schick mir deine Ticketnummer und wann du Zeit hast, dann klären wir auch, ob wir telefonieren oder uns sehen.',
  ],
];

/** @param {{ticket: {id: string}}} props */
function Kauf({ticket}) {
  const {open} = useAside();
  const [menge, setMenge] = useState(1);
  return (
    <div className="sg__kauf">
      <label className="sg__menge">
        Anzahl
        <select value={menge} onChange={(e) => setMenge(Number(e.target.value))}>
          {Array.from({length: HOECHSTENS}, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>
      <AddToCartButton
        lines={[{merchandiseId: ticket.id, quantity: menge}]}
        onClick={() => open('cart')}
      >
        Ticket in den Warenkorb
      </AddToCartButton>
    </div>
  );
}

export default function Seelengespraech() {
  const {ticket} = useLoaderData();
  return (
    <div className="sg">
      <section className="sg__inhalt sg__kopf">
        <figure className="sg__foto">
          <img
            src={`${FOTO}&width=720`}
            srcSet={`${FOTO}&width=480 480w, ${FOTO}&width=720 720w, ${FOTO} 772w`}
            sizes="(min-width: 900px) 360px, min(100vw - 32px, 384px)"
            width="772"
            height="965"
            alt={FOTO_ALT}
            fetchPriority="high"
          />
        </figure>
        <div>
          <h1>{TITEL}</h1>
          <p>
            Manchmal sitze ich in einer Runde, alle reden und lachen, und ich
            mache innerlich zu. Meine Seele ist dann gar nicht richtig da. Und
            trotzdem erzähle ich wieder vom letzten Urlaub, damit es bloß nicht
            „zu tief“ wird.
          </p>
          <p>
            Ich glaube, das kennen viele. Sie tragen Fragen mit sich herum, für
            die im Alltag kein Platz ist, und genau darüber möchte ich mit dir
            sprechen. Oft heißt es, das sei „zu viel“. Dabei fühle ich mich
            Menschen gerade dann nah, wenn sie davon erzählen.
          </p>
          <p>Für dein Gespräch nehme ich mir 50 Minuten Zeit.</p>
          <p>Anna</p>
        </div>
      </section>

      <section className="sg__ablauf">
        <div className="sg__inhalt">
          <h2>So läuft es ab</h2>
          <div className="sg__schritte">
            {schritte(ticket?.preis).map(([titel, satz], i) => (
              <div key={titel}>
                <span className="sg__nr">{i + 1}</span>
                <h3>{titel}</h3>
                <p>{satz}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sg__inhalt sg__ticket">
        <h2>50 Minuten mit mir</h2>
        {ticket ? (
          <>
            <p className="sg__preis">
              {ticket.preis} <span>je Ticket</span>
            </p>
            <Kauf ticket={ticket} />
          </>
        ) : (
          <p>Gerade gibt es keine Tickets.</p>
        )}
      </section>
    </div>
  );
}

const TICKET_QUERY = `#graphql
  query SeelengespraechTicket(
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    product(handle: "seelengespraech") {
      variants(first: 1) {
        nodes {
          id
          availableForSale
          price {
            amount
            currencyCode
          }
        }
      }
    }
  }
`;
