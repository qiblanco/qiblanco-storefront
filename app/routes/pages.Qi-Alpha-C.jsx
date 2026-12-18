import {redirect} from 'react-router';
import TheAlphaVarianteB from '~/components/campaign/TheAlphaVarianteB';
import {TheAlphaArm} from '~/components/campaign/TheAlphaArm';
import {THE_ALPHA_LIVE_ANMELDUNG_STIL} from '~/components/campaign/TheAlphaLiveAnmeldung';
import {canonicalLink} from '~/lib/seo';
import theAlphaPremiumStyles from '~/styles/the-alpha-premium.css?url';
import varianteBStyles from '~/styles/the-alpha-variante-b.css?url';

/*
 * /pages/The-Alpha-C — Variante B (Server-Fassung) der The-Alpha-Seite
 * (Grossjob 20261025-prio1-the-alpha-landingpage-figma-vorlage-a-server-b-ki-c,
 * s04). Adresse nach KONZEPT Abschnitt 2: A = /pages/The-Alpha, C (KI) =
 * /pages/The-Alpha-B (Christian Z6), B (Server) = /pages/The-Alpha-C.
 *
 * TESTARM: noindex,nofollow (meta + X-Robots-Tag; der Pfad steht zusätzlich
 * in app/lib/vorschau-noindex.js), canonical auf sich selbst, nicht in der
 * Sitemap, kein Menüeintrag. Verkehr bekommt die Seite über die A/B/C-Weiche
 * (s07, lib/experiment-weiche.server.js im Loader von A).
 *
 * SEIT 26.10.2026 (Grossjob 20261026-prio1-the-alpha-variante-a-designmeister-
 * premium-gestaltung, s02): B erzählt Christians Film-Geschichte wie A, auf
 * dem geteilten Gerüst (the-alpha-premium.css) plus Varianten-Stil
 * (the-alpha-variante-b.css, Scope data-the-alpha-premium='b').
 *
 * GROß/KLEIN wie A: jede andere Schreibweise -> 301 auf /pages/The-Alpha-C,
 * die Abfrage bleibt erhalten.
 *
 * PREIS: steht nicht auf der Film-Seite. Die Schluss-Szene endet mit dem
 * roten Knopf; Preis und Details zeigt die Shopseite (Christian, Nachtrag
 * 27.10.2026 ~21:40 Bangkok).
 *
 * TRACKING: kein Pixel-Code hier, kein neuer Schlüssel. Die Live-Anmeldung
 * sendet an die bestehende Action von /pages/live.
 * RÜCKWEG: hb-deploy revert des Merge-Commits (Seite antwortet dann 404).
 */

/** Film-Seite: ohne Shop-Kopf, Ankündigungsband, Fuß und AI Anna (root.jsx
 * istFilmSeite; Christian 27.10.2026, Z275–Z279). */
export const handle = {filmSeite: true};

/*
 * UMZUG QI ALPHA (Christian 27.10.2026, Z1: „Und den Link ändern wir auch
 * wieder von The Alpha in Qi Alpha“; Job 20261027-prio1-umzug-the-alpha-zu-
 * qi-alpha-links-name). Bis dahin stand diese Seite unter /pages/The-Alpha-C.
 */

const KANON_PFAD = '/pages/Qi-Alpha-C';

export function links() {
  return [
    {rel: 'stylesheet', href: theAlphaPremiumStyles},
    {rel: 'stylesheet', href: THE_ALPHA_LIVE_ANMELDUNG_STIL},
    {rel: 'stylesheet', href: varianteBStyles},
  ];
}

/** @type {MetaFunction} */
export const meta = () => [
  {title: 'Qi Alpha®, Limited First Edition 111/111 | Qi Blanco'},
  {
    name: 'description',
    content:
      // Bis 23.11.2026 stand hier zusätzlich „Live-Vorstellung mit Christian
      // am 8. November.“; der Termin ist vorbei (Job 20261123-qi-alpha-lp-c-
      // meta-ohne-live-termin, Launch-Register qi-master, Baustein lp).
      // „20 Tage ab Erhalt testen“ wörtlich wie die Schwesterseite /pages/Qi-Alpha-B.
      'Qi Alpha® mit Diamant, Limited First Edition: 111 Stück mit eigener Nummer, 10.639 €, ' +
      '20 Tage ab Erhalt testen, Versand im Januar 2027.',
  },
  {name: 'robots', content: 'noindex,nofollow'},
  {property: 'og:title', content: 'Qi Alpha®, Limited First Edition 111/111'},
  {
    property: 'og:image',
    content:
      'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qi-alpha-01-front.jpg?v=1792849253',
  },
  canonicalLink(KANON_PFAD),
];

/** @type {HeadersFunction} */
export const headers = () => ({'X-Robots-Tag': 'noindex, nofollow'});

/** @param {LoaderFunctionArgs} args */
export async function loader({request}) {
  const url = new URL(request.url);
  const pfad = url.pathname.replace(/\/+$/, '');
  if (pfad !== KANON_PFAD) {
    throw redirect(`${KANON_PFAD}${url.search}`, 301);
  }
  return null;
}

export default function TheAlphaCRoute() {
  // A/B/C-TEST the-alpha-abc-e1 (s07): Arm B meldet sich und merkt sich für die Bestellung.
  return (
    <>
      <TheAlphaArm arm="b" />
      <TheAlphaVarianteB />
    </>
  );
}

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @typedef {import('react-router').HeadersFunction} HeadersFunction */
/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
