import {redirect, useLoaderData} from 'react-router';
import {GeldheldenApple} from '~/components/apple-seite/lp/GeldheldenApple';
import {appleSeiteLaden} from '~/lib/apple-seiten';
import {GELDHELDEN_SEITE} from '~/lib/geldhelden';
import {SITZUNGS_COOKIE_ZEILE} from '~/lib/sitzungs-cookie';
import {teilenSatz} from '~/lib/teilen-vorschau';

const TITEL = 'Für Hörer der Geldhelden: QiOne® 2 Pro | Qi Blanco';
const BESCHREIBUNG =
  'Der Anhänger aus dem Geldhelden-Interview. Dein Code ist schon eingerechnet.';

/*
 * /pages/geldhelden: Kaufseite für Hörer der Geldhelden, ein Produkt (QiOne® 2
 * Pro), Partnercode schon eingerechnet (Christian 29.12.2026). Ersetzt die
 * Paketseite /pages/exclusive-solutions. EIN Schalter ('geldhelden' in
 * lib/apple-seiten.js) führt beide Adressen: an = diese Seite, die alte leitet
 * hierher; aus = die alte Seite, diese leitet dorthin. Den Rückweg stellt der
 * Rückweg-Unterbefehl von homepage-bauer/bin/apple-seite (Seite geldhelden).
 * Partnerseite: noindex, nicht in Menü, Suche und Sitemap.
 */
export const meta = () => [
  {title: TITEL},
  {name: 'description', content: BESCHREIBUNG},
  {name: 'robots', content: 'noindex,nofollow'},
  // Vorschau beim Teilen (WhatsApp, Telegram): das QiOne® 2 Pro. noindex bleibt.
  ...teilenSatz('/pages/geldhelden', {titel: TITEL, beschreibung: BESCHREIBUNG}),
];

// Der Sitzungs-Cookie hält Hörer außerhalb Europas auch hinter unseren Links
// (Studien, Warenkorb) im deutschen Shop: nur er kennt den Partnercode.
export const headers = () => ({
  'X-Robots-Tag': 'noindex, nofollow',
  'Set-Cookie': SITZUNGS_COOKIE_ZEILE,
});

export async function loader({context, request}) {
  const appleSeite = appleSeiteLaden(context, GELDHELDEN_SEITE);
  if (!appleSeite.an) {
    throw redirect(`/pages/exclusive-solutions${new URL(request.url).search}`, 302);
  }
  const {product} = await context.storefront.query(GELDHELDEN_PRODUKT_QUERY, {
    cache: context.storefront.CacheShort(),
  });
  return {appleSeite, product};
}

export default function GeldheldenRoute() {
  const {appleSeite, product} = useLoaderData();
  return <GeldheldenApple seite={appleSeite.seite} product={product} />;
}

const GELDHELDEN_PRODUKT_QUERY = `#graphql
  query GeldheldenProdukt($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    product(handle: "qione-2-pro") {
      id
      handle
      title
      vendor
      variants(first: 10) {
        nodes {
          id
          title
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
