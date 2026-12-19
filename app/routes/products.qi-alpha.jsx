import {redirect, useLoaderData} from 'react-router';
import {getSelectedProductOptions} from '@shopify/hydrogen';
import {PRODUCT_QUERY} from '~/lib/qioneProductQuery';
import {TheAlphaShop} from '~/components/campaign/TheAlphaShop';
import {
  KOPF,
  STAHLKETTE_QUERY,
} from '~/components/campaign/the-alpha-shop-daten';
import shopStyles from '~/styles/the-alpha-produkt.css?url';
import wissenStyles from '~/styles/the-alpha-shop.css?url';
import faqStyles from '~/styles/the-alpha-faq.css?url';
// Fenster der geteilten Zahlung (Grossjob 20261027-qi-alpha-geteilte-
// zahlung-10000-raten-rest-sofort, s03): eigene Datei, Portal an <body>.
import teilzahlungStyles from '~/styles/qi-alpha-teilzahlung.css?url';
import rechtszeileStyles from '~/styles/qi-alpha-rechtszeile.css?url';
import {QiAlphaRechtsZeile} from '~/components/campaign/QiAlphaRechtsZeile';
import {TheAlphaWissen} from '~/components/the-alpha-shop/TheAlphaWissen';
import {TheAlphaFaq} from '~/components/campaign/TheAlphaFaq';
import {vergebeneNummern} from '~/components/campaign/the-alpha-kauf-laden';
import {produktMeta, MARKE} from '~/lib/produkt-seo';
import {istVorschauNoindex} from '~/lib/vorschau-noindex';
import {teilenSatz} from '~/lib/teilen-vorschau';
import {QM_ADDONS_QUERY, QM_HANDLES} from '~/lib/qi-master-addons';

/** Der kanonische Pfad dieser Kaufseite (Christian Z4, 25.10.2026). */
/*
 * UMZUG QI ALPHA (Christian 27.10.2026, Z1: „Und den Link ändern wir auch
 * wieder von The Alpha in Qi Alpha“; Job 20261027-prio1-umzug-the-alpha-zu-
 * qi-alpha-links-name). Bis dahin stand diese Seite unter /products/the-alpha.
 */
const THE_ALPHA_PDP_PFAD = '/products/qi-alpha';

/*
 * SEIT 2026-10-26 (Segment s12): /products/the-alpha zeigt die NEUE Shopseite
 * nach Christians Figma-Spalte und der Apple-Kaufseite (Z9: „so habe im
 * gleichen link nochmal einen neue shopseite gebaut, sie soll sehr nahe an dem
 * hier gebaut werden aber eben nur mit den inhalten die ich definiert habe“).
 * Seite: components/campaign/TheAlphaShop.jsx, Daten the-alpha-shop-daten.js,
 * Stil styles/the-alpha-produkt.css. Die bisherige Kaufseite (QiOneBuyBox +
 * QiMaster-Sektionen) lebt unverändert als B-Fassung unter
 * /products/the-alpha-b (products.the-alpha-b.jsx, Christian Z10). Rückweg:
 * den Default-Export unten wieder auf die Fassung aus products.the-alpha-b.jsx
 * setzen (oder hb-deploy revert des s12-PR). Was unten über BuyBox, Add-ons
 * und Steuerhinweis steht, gilt seitdem für die B-Fassung.
 *
 * Organische Produktseite /products/the-alpha — seit 2026-10-26. Christian am
 * 25.10.2026 (Z4): „d.h. wir gehen im link weg von qi-alpha hin zu the alpha"
 * (Grossjob 20261025-prio1-the-alpha-landingpage-figma-vorlage-a-server-b-ki-c,
 * Segment s06). Der Produktname bleibt „Qi Alpha", nur die Adresse wechselt.
 * /products/qi-alpha und /products/qi-master sind 301-Hüllen auf diesen Pfad,
 * je in EINEM Sprung. Andere Schreibweisen (/products/The-Alpha) treffen diese
 * Route, weil React Router die Schreibweise nicht unterscheidet; der Loader leitet
 * sie per 301 auf die kleine Schreibweise.
 *
 * Bis 2026-10-26 /products/qi-alpha, bis 2026-10-17 /products/qi-master. Christian am 2026-10-17: „ja bitte auch die
 * Shopseite und das Produkt. es heißt nun Qi Alpha" (Grossjob
 * 20261017 zum neuen Namen, Segment s02). Der alte Pfad ist eine 301-Hülle (products.qi-master.jsx). Interne
 * Bezeichner (QiMaster.jsx, qm-*-Klassen, qi-master-*-Dateien) bleiben.
 *
 * HANDLE-TOLERANT (s02 bis s09): der Shopify-Handle wechselt erst in s09
 * von `qi-master` auf `qi-alpha`. Bis dahin lädt der Loader erst `qi-alpha`
 * und, wenn es das nicht gibt, `qi-master`. Nach s09 trifft schon die erste
 * Abfrage; der zweite Handle ist dann nur noch Rückweg und kann gehen.
 *
 * Ursprung: QiMaster, „der QiOne mit Diamant" (Christian-Auftrag
 * 2026-09-10, CW-20260910-0e45045b).
 *
 * PFAD: Christian nannte gesprochen „/shop/qi-master". Das Hausmuster für
 * Kaufseiten ist /products/<handle> (qione-2-pro, qibracelet, qihome-air,
 * qione-kette); einen /shop/-Pfad gibt es in dieser Storefront nicht. Die
 * Seite folgt dem Muster — der Unterschied steht im RESULT des Auftrags.
 *
 * BAUFORM: analog zur organischen QiOne-2-Pro-PDP (products.qione-2-pro.jsx):
 * geteilte QiOneBuyBox (Query-SSoT PRODUCT_QUERY, Varianten-/Preis-/ATC-Logik
 * identisch) + Sektionen unterhalb in product-pages/QiMaster.jsx.
 *
 * ZAHLEN AM PRODUKT: die BuyBox läuft bewusst OHNE Sternzeile, ohne Nutzer-
 * zahl und ohne „Bestseller"-Label — der QiMaster ist neu, hat diese Zahlen
 * nicht, und eine geliehene Zahl wäre eine erfundene.
 *
 * ZAHLEN AN DER MARKE — hier stand bis 2026-09-10 das Gegenteil des
 * Gerenderten, und der Kommentar war die Stelle, an der man die Claims-Lage
 * nachliest: die geteilten Bausteine <GoogleRezensionenBereich/> („Über
 * 14.000 zufriedene Kunden") und <UpsellLineUp/> bringen MARKENWEITE Zahlen
 * mit und rendern sie auch auf dieser Seite — genauso wie auf
 * /products/qione-2-pro. Sie behaupten nichts über den QiMaster, und sie
 * bleiben, weil der Auftrag ausdrücklich dieselben Bausteine verlangt.
 * NACHZUG 2026-09-21: <UpsellLineUp/> trug bis dahin zusätzlich die Zeile
 * „Über 300 neue Nutzer im Monat". Christian hat sie ersatzlos streichen
 * lassen (Job 20260921, "300 neue Nutzer ersatzlos streichen"); der
 * Baustein bringt seitdem nur noch die Revolutions-Zeile mit. Die
 * 14.000er-Zahl ist davon NICHT berührt — sie ist eine andere Aussage. Dass markenweiter Sozialbeweis auf einer brandneuen
 * Produktseite wie Produktbeweis gelesen werden kann, ist als offene Frage
 * an Christian ausgewiesen (RESULT) — nicht still entschieden.
 *
 * VEROEFFENTLICHUNG: der Knopf liegt bei Christian. Das Produkt liegt in
 * Shopify als DRAFT; die Storefront-API liefert dafür null, der Loader
 * antwortet 404 — auch nach einem Merge dieser Route bleibt die Seite
 * unerreichbar, bis das Produkt auf ACTIVE steht und dem Kanal „Main Qi
 * Blanco Storefront" zugeordnet ist. Der Rückweg ist derselbe Schalter.
 *
 * TRACKING: KEIN Pixel-Code hier (0-Pixel-Regel, D-006) — ViewContent feuert
 * aus <Analytics.ProductView> in der geteilten QiOneBuyBox, AddToCart als
 * Cart-Event; die Identitaets-Keys laufen über app/lib/checkout-tracking.js
 * und werden von dieser Route nicht beruehrt.
 */

/**
 * Route-gebundenes Stylesheet (Muster zweifel-beleg.css / qione-2-pro-shop.css):
 * die Token-Schicht der Seite, damit app.css unangetastet bleibt.
 */
export function links() {
  return [
    // Poster des 360-Grad-Loops im schwarzen Band (s07-r2): es steht im ersten
    // Fenster, also früh laden, damit beim Laden das Gerät statt Schwarz steht.
    {rel: 'preload', as: 'image', href: KOPF.loop.poster, fetchPriority: 'high'},
    {rel: 'stylesheet', href: shopStyles},
    {rel: 'stylesheet', href: wissenStyles},
    {rel: 'stylesheet', href: faqStyles},
    {rel: 'stylesheet', href: teilzahlungStyles},
    {rel: 'stylesheet', href: rechtszeileStyles},
  ];
}

/**
 * @type {MetaFunction<typeof loader>}
 */
export const meta = ({data}) => {
  // VORSCHAU-NOINDEX (Christian 23.10.2026, Liste app/lib/vorschau-noindex.js):
  // solange der Pfad dort steht, trägt die Seite das noindex AUCH im HTML,
  // nicht nur als X-Robots-Tag aus entry.server.jsx (Hausmuster D-006 „Gurt
  // und Hosenträger"), und wie products.$handle.jsx nur Titel + noindex,
  // kein canonical daneben. Grund am 2026-10-25 gemessen: die Zufahrts-
  // prüfung (src/seiten_zufahrt.py) liest nur den HTML-Kopf und hielt die
  // Seite für indexierbar. Der Eintrag raus = alles unten gilt wieder, die
  // Liste bleibt die einzige Stelle.
  if (istVorschauNoindex(THE_ALPHA_PDP_PFAD)) {
    return [
      {title: `${data?.product?.title ?? 'Qi Alpha®'} | ${MARKE}`},
      // Statisch, nicht noindexMeta(): das Zufahrts-Gate (hb-deploy) liest
      // das Literal in meta() und erspart dann den Zufahrts-Beleg.
      {name: 'robots', content: 'noindex,nofollow'},
      // Link-Vorschau r2 (Christian 30.11.2026, PR-Manager letztes Wort): ohne
      // og:image fiel WhatsApp auf das Favicon zurück, also auf das Logo. Jetzt die
      // Qi-Alpha-Karte 1200x630 plus Titel; Beschreibung = Bestandstext der Qi-Alpha-
      // Seite (pages.Qi-Alpha.jsx). Kein canonical, noindex bleibt.
      // Rückweg: diese Zeile entfernen.
      ...teilenSatz(THE_ALPHA_PDP_PFAD, {
        titel: `${data?.product?.title ?? 'Qi Alpha®'} | ${MARKE}`,
        beschreibung:
          'Qi Alpha® mit Diamant, Limited First Edition: 111 Stück, jedes mit eigener Nummer der Alpha-Serie. Jetzt exklusiv reservieren.',
        typ: 'product',
      }),
    ];
  }
  return produktMeta({
    // Der Strukturknoten (Product-@id, url, Brotkrumen) baut seine Adresse aus
    // dem HANDLE. Bis zum s09-Handle-Wechsel heißt der in Shopify noch
    // `qi-master`, und die Auszeichnung zeigte auf die 301-Hülle statt auf
    // diese Seite. Sie folgt deshalb dem Pfad dieser Route, nicht Shopify.
    produkt: data?.product && {...data.product, handle: 'qi-alpha'},
    marktLand: data?.marktLand,
    pfad: THE_ALPHA_PDP_PFAD,
    titel: `${data?.product?.title ?? 'Qi Alpha®'} | ${MARKE}`,
    bildUrl:
      data?.product?.selectedOrFirstAvailableVariant?.image?.url ??
      data?.product?.images?.nodes?.[0]?.url,
  });
};

/**
 * @param {LoaderFunctionArgs} args
 */
export async function loader(args) {
  // EINE Schreibweise: /products/The-Alpha und /products/THE-ALPHA treffen
  // diese Route (Schreibweise egal) und gehen in einem Sprung hierher, die
  // Query bleibt (UTM, Click-IDs, Varianten-Parameter).
  const url = new URL(args.request.url);
  if (url.pathname !== THE_ALPHA_PDP_PFAD) {
    throw redirect(`${THE_ALPHA_PDP_PFAD}${url.search}`, 301);
  }
  const deferredData = loadDeferredData(args);
  const criticalData = await loadCriticalData(args);
  return {...deferredData, ...criticalData};
}

/**
 * Erst `qi-alpha`, sonst `qi-master` (QM_HANDLES, Reihenfolge tragend).
 * @param {LoaderFunctionArgs['context']['storefront']} storefront
 * @param {Request} request
 */
async function ladeQiAlpha(storefront, request) {
  for (const handle of QM_HANDLES) {
    const {product} = await storefront.query(PRODUCT_QUERY, {
      // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
      // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
      // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
      // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
      // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
      cache: storefront.CacheShort(),
      variables: {
        handle,
        selectedOptions: getSelectedProductOptions(request),
      },
    });
    if (product?.id) return {product, handle};
  }
  return {product: null, handle: QM_HANDLES[0]};
}

/**
 * @param {LoaderFunctionArgs} args
 */
async function loadCriticalData({context, request}) {
  const {storefront} = context;

  const [{product}, addonDaten, stahlDaten] = await Promise.all([
    ladeQiAlpha(storefront, request),
    // DIE ADD-ONS UNTER DEM KAUFKNOPF (Christian 2026-09-24): Wunschnummer
    // und Goldkette sind eigene Shopify-Produkte (lib/qi-master-addons.js).
    // FAIL-SOFT: fehlt eines (noch nicht veröffentlicht) oder scheitert die
    // Abfrage, entfällt nur der Bereich — die Kaufseite selbst bleibt heil.
    // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
    // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
    // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
    // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
    // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
    storefront.query(QM_ADDONS_QUERY, {cache: storefront.CacheShort()}).catch(() => null),
    // Inklusive Stahlkette als eigene 0-€-Zeile (EL-20261030-ae569366),
    // fail-soft wie die Add-ons: fehlt sie, bleibt die alte 60-cm-Karte.
    // PREIS FRISCH, nicht streichen: ohne `cache` nimmt Hydrogen CacheDefault
    // (SWR 24 h), dann zeigt die Seite nach einer Preis- oder Kursaenderung bis
    // zu 24 h den alten Betrag (PL 13.10.: Seite 4.861 zl, Kasse 4.847 zl).
    // Grossjob 20261004-GROSSJOB-preisanzeige-netto-brutto-rundung-alle-shops-waehrungen s09;
    // Probe homepage-bauer/pruefungen/probe_preisabfrage_cache_kurz.py.
    storefront.query(STAHLKETTE_QUERY, {cache: storefront.CacheShort()}).catch(() => null),
  ]);

  if (!product?.id) {
    // Hausmuster (products.qione-2-pro.jsx:70, products.$handle.jsx:220): kein
    // Produkt -> 404. Für den QiMaster ist das der REGELFALL, nicht der
    // Ausnahmefall: solange Christian das Produkt nicht auf ACTIVE schaltet,
    // liefert die Storefront-API null, und diese Route bleibt unerreichbar.
    // HIER STAND BIS 2026-09-10 EINE VORSCHAU-FIXTURE. Sie hat genau diesen
    // Zweig abgefangen und die Seite MIT ERFUNDENEN DATEN ausgeliefert — im
    // heutigen DRAFT-Zustand also immer. Ein Merge davon haette die Seite
    // öffentlich gemacht, obwohl Kopfkommentar und RESULT 404 zusagten.
    // Die Vorschau läuft seitdem über vorschau-fixture.sh im Jobordner
    // (schaltet lokal ein und wieder aus), nie über committeten Code.
    throw new Response(null, {status: 404});
  }

  // HIER STAND BIS 2026-10-26 redirectIfHandleIsLocalized(request, {handle,
  // data: product}). Der Pfad /products/the-alpha enthält keinen Shopify-
  // Handle mehr; die Funktion hätte bei abweichendem Handle nichts ersetzt
  // und trotzdem auf dieselbe Adresse umgeleitet, also einen Kreis gebaut.

  // HIER STAND BIS ZUM 22.09.2026 DIE VORVERKAUFSTREPPE (`treppe:
  // treppeRechnen(preisstufen)`). Christian hat sie an diesem Tag ersatzlos
  // abgelöst: kein laufender Vorverkauf, kein Rabatt, der Preis ist fixiert.
  // Der Loader rechnet deshalb keine Stufe mehr — auch nicht „nur für die
  // Daten": was der Loader liefert, steht im ausgelieferten Stream, und eine
  // Treppe dort wäre ausgeliefert, auch wenn sie niemand sieht. Der Text an
  // ihrer Stelle kommt zur Bauzeit aus app/data/qi-master-wortlaut.json
  // (QiMasterWortlaut) und braucht keinen Loader.
  return {
    product,
    // Markt-Land für die Produkt-Auszeichnung: `meta()` hat keinen Kontext,
    // und der ausgezeichnete Preis muss derselbe sein wie der sichtbare
    // (AT 20 statt 19 %). Job 20260913-at-paketkarte-rechnet-19-prozent-
    // kasse-nimmt-20-prio8.
    marktLand: storefront.i18n.country,
    addons: {
      // Neuer Handle zuerst, alter als Rückfall (s09 wechselt ihn).
      wunschnummer: addonDaten?.wunschnummerNeu ?? addonDaten?.wunschnummer ?? null,
      kette: addonDaten?.ketteNeu ?? addonDaten?.kette ?? null,
      stahlkette: stahlDaten?.stahlkette ?? null,
    },
  };
}

function loadDeferredData() {
  return {};
}

export default function Product() {
  /** @type {LoaderReturnData} */
  // `reservierung` liefert nur der Spiegel für reservierte Nummern
  // (products.qi-alpha-reserviert.$schluessel.jsx, gleiche Seite, gleicher
  // Code); hier ist es immer undefined.
  const {product, addons, reservierung} = useLoaderData();
  // FAQ „Bereits vergeben sind …“ aus dem echten Stand (Elina 19.12.2026,
  // EL-20261216-2b00bfa3), derselbe wie im Nummernraster der Kaufbox.
  const vergeben = vergebeneNummern(
    addons,
    product?.selectedOrFirstAvailableVariant,
  );
  // Unter „What's in the Box“: Wissens-Strecke und Fragen (Christian
  // 26.10.2026, Z150–Z208; Grossjob 20261026-…-premium-gestaltung, s07).
  // Dazwischen die Anmeldung zum Live am 08.11. (Christian 25.10.2026: „Es
  // soll auf der qi alpha seite unteen eine anmeldungs möglciheite geben für
  // das Live mit Christian“). Sie steht VOR den Fragen, weil die Seite nach
  // dem Anna-Hinweis endet (Christian 28.10.2026 Z17) und von hier kein Link
  // wegführt (Z13); das Formular sendet per fetcher an /pages/live.
  // Rechtszeile am Seitenende (Elina 30.10.2026, EL-20261030-ae569366): die
  // Funnel-Seite hat keinen Hausfuß (Christian 28.10. Z17), das Impressum
  // muss trotzdem erreichbar sein.
  return (
    <>
      <TheAlphaShop
        product={product}
        addons={addons}
        reservierung={reservierung ?? null}
        nachDerBox={
          <>
            <TheAlphaWissen />
            <TheAlphaFaq ton="hell" vergeben={vergeben} />
          </>
        }
      />
      <QiAlphaRechtsZeile seite="kauf" />
    </>
  );
}

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
