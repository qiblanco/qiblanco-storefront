/*
 * LOADER DER BF-DEAL-SEITEN DE (Elina EL-20261111-aff06215). Die Deal-Adresse
 * lädt das Basisprodukt (die Bundle-Produkte bleiben Entwurf/archiviert,
 * EL-20261111-9065b985) in der Apple-/Alpha-Fassung, wie Elina sie kennt, und
 * setzt Preis/Streichpreis aus bf-deals-daten.js. Antwort 200 unter der
 * Deal-Adresse selbst, damit Shopifys Weiterleitung (storefrontRedirect, nur
 * bei 404) nicht greift.
 */
import {ladeProduktSeite} from '~/lib/produkt-seite-laden.server';
import {PRODUCT_QUERY as QIONE_QUERY} from '~/lib/qioneProductQuery';
import {PRODUCT_QUERY as QIBRACELET_QUERY} from '~/components/product-pages/QiBraceletSeite';
import {PRODUCT_QUERY as QIHOME_QUERY} from '~/components/product-pages/QiHomeAirSeite';
import * as DATEN_8K from '~/components/product-pages/8kendiw34hd-alpha-daten';
import * as DATEN_PJDZ from '~/components/product-pages/pjdz538hgs0-alpha-daten';
import * as DATEN_QIBRACELET from '~/components/product-pages/qibracelet-alpha-daten';
import * as DATEN_QIHOME from '~/components/product-pages/qihome-air-alpha-daten';
import {andereDeals, bfDeal, bfDealBildSetzen, bfDealMarktPasst, bfDealPreiseSetzen} from '~/components/black-friday-2026/bf-deals-daten';
import {nurOhneKetteLieferbar} from '~/components/product-pages/alpha-vorlage-logik';
import {
  bfDealLandesPreis,
  bfDealLandesPreise,
  bfDealLandesPreiseSetzen,
} from '~/components/black-friday-2026/bf-deal-landespreis.server';
import {resolveCountry} from '~/lib/markt-pricing';

/*
 * BILDER DER DEAL-SEITE: vorn steht das BF-Gold-Bild des Deals (bf-deals-daten.js
 * BF_GOLD_BILDER, Elina EL-20261111-a9af196f), auf jeder Fassung. Auf der
 * Angebotsfassung (2x QiOne, QiOne + Necklace) fallen Produktfotos unter
 * MIN_KANTE weg: gemessen 11.11.2026 (hb-formate, products-8kendiw34hd) wird
 * 2xQiOne2Pro.png (737 px) ab 600 px Breite hochskaliert und ist sichtbar
 * unscharf. Die normalen Produktseiten behalten ihre Bilder.
 */
const MIN_KANTE = 1600;
const scharf = (b) => !(Number(b?.width) > 0) || Number(b.width) >= MIN_KANTE;

const ALPHA = {
  '8kendiw34hd': {query: QIONE_QUERY, daten: DATEN_8K},
  pjdz538hgs0: {query: QIONE_QUERY, daten: DATEN_PJDZ},
  qibracelet: {query: QIBRACELET_QUERY, daten: DATEN_QIBRACELET},
  'qihome-air': {query: QIHOME_QUERY, daten: DATEN_QIHOME},
};

/**
 * Loaderdaten der Alpha-Fassung einer Deal-Seite. `seite` aus bfDealSeite().
 * Der Gerätevergleich entfällt (er nennt die normalen Preise).
 * null = Markt ohne Deal (nicht Euro): der Aufrufer nimmt den Weg wie vorher.
 */
export async function ladeBfDealAlpha(args, seite) {
  const a = ALPHA[seite.basis];
  if (!a) throw new Response(null, {status: 404});
  // eslint-disable-next-line no-unused-vars
  const {vergleichsPreise: _weg, ...daten} = await ladeProduktSeite(args, {
    handle: seite.basis,
    query: a.query,
    daten: a.daten,
    konfigurator: true,
  });
  if (!bfDealMarktPasst(daten.product)) return null;
  // Land des Besuchers (Geo bzw. ?markt), nicht der Markt DE, in dem die
  // Deal-Adresse lädt (lib/context.js): dort rechnen Warenkorb und Kasse.
  // Außerhalb von DE nennt die Seite den Warenkorb-Betrag des Landes
  // (bf-deal-landespreis.server.js); null = Euro-Preis wie bisher.
  // Die Galerie „andere Deals“ auf derselben Seite nennt ihre Preise im selben Land.
  const land = resolveCountry(args.request);
  const [landesPreis, landesPreise] = await Promise.all([
    bfDealLandesPreis(args.context?.storefront, seite, land),
    bfDealLandesPreise(
      args.context?.storefront,
      andereDeals(seite).map((d) => d.id),
      land,
    ),
  ]);
  // Tab-Titel (Challenger-Befund chm-20261130-15074b2c-r3): ist nur „Ohne Kette“
  // lieferbar, nennt er den kaufbaren Inhalt (ohneKette.produkt) statt „+ Necklace“,
  // dieselbe Rechnung wie Fragen, Wissen und Schluss-Banner. Adresse bleibt.
  const ohne = bfDeal(seite.deal)?.ohneKette ?? null;
  const titel = nurOhneKetteLieferbar(daten.ketten?.stahl, a.daten?.KETTE_IM_SET, ohne) ? ohne.produkt : null;
  const mitTitel = titel ? {...seite, titel} : seite;
  return {
    ...daten,
    product: bfDealLandesPreiseSetzen(
      bfDealPreiseSetzen(
        bfDealBildSetzen(daten.product, seite, seite.art === 'alpha-angebot' ? scharf : null),
        seite,
      ),
      landesPreis,
    ),
    bfDealSeite:
      landesPreis || Object.keys(landesPreise).length
        ? {...mitTitel, landesPreis, landesPreise}
        : mitTitel,
  };
}
