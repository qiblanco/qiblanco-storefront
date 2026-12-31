import {
  Children,
  createContext,
  isValidElement,
  startTransition,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {Analytics, getShopAnalytics, useNonce} from '@shopify/hydrogen';
import {
  Outlet,
  useRouteError,
  isRouteErrorResponse,
  useRouteLoaderData,
  useMatches,
  useLocation,
  Links,
  Meta,
  Scripts,
  ScrollRestoration,
} from 'react-router';
import {FOOTER_QUERY, HEADER_QUERY} from '~/lib/fragments';
import {rueckfallBildTags} from '~/lib/teilen-vorschau';
// Designstandard qiblanco-dach als Rollen-Tokens (--qb-*). ERZEUGT mit
// `design-meister/bin/designstandard erzeuge --marke qiblanco-dach --format css`
// — nie von Hand ändern, Werte nur im Standard (YAML). Steht als ERSTES
// Stylesheet: die Datei deklariert nur Custom Properties, und jede Hand-
// Datei dahinter (qb-tokens.css, app.css) behält bei gleichem Namen das
// letzte Wort. Gemessen 16.10.2026: jede Rolle, die der Standard NEU
// einführt, hatte bis dahin 0 Verwendungen — das Einbinden allein ändert
// kein Pixel. Erster Nutzer: der Kaufblock (qb-kaufblock.css).
import designstandardStyles from '~/styles/designstandard-dach.css?url';
import resetStyles from '~/styles/reset.css?url';
// Ebenenleiter, Randabstands-Form und Mindest-Tippziel als :root-Tokens.
// ERZEUGT aus der SSoT (design-meister db/webdesign/web-soll.yaml, Abschnitt
// overlay_ordnung) mit `design-meister/bin/overlay-ordnung css` — nie von Hand
// aendern, sonst laufen Regelwerk und Stylesheet auseinander. Steht bewusst
// VOR app.css: die Datei deklariert nur Custom Properties und ueberschreibt
// nichts, und so ist im Head auf einen Blick sichtbar, woher die Zahlen
// kommen, die weiter unten benutzt werden.
import overlayOrdnungStyles from '~/styles/overlay-ordnung.css?url';
// Baukasten qb-tokens (Großjob-Segment s02, PR #573): die gemeinsame
// Token-Wurzel für Farbe, Typo-Skala, Sektionsabstand und Radius, aus der
// Startseite gezogen. Anwendungsregel:
// homepage-bauer/baukasten/qb-tokens/README.md.
//
// WARUM GLOBAL UND NICHT JE ROUTE: die Datei deklariert ausschließlich
// Custom Properties auf :root und überschreibt nichts — eine Seite, die
// keinen --qb-Token benutzt, sieht davon baulich nichts. Je Route geladen
// wäre sie dagegen genau der stille Fehler, gegen den sie gebaut ist: ein
// Token aus einem route-lokalen :root ist auf jeder anderen Route
// UNDEFINIERT, und `var(--qb-akzent)` fällt dann still in Vererbung
// zurück. Dasselbe Muster und derselbe Grund wie bei overlay-ordnung.css
// darüber.
//
// UND DER KONKRETE FALL, DER :root VERLANGT: die Seiten-Blöcke
// `body:has(.ue)` / `body:has(.k)` / `body:has(.st)` (uebersicht.css,
// konto.css, studien.css) liegen AUSSERHALB ihres eigenen Seiten-Scopes und
// konnten deshalb bisher nur Literale benutzen — ein seitenlokales
// var(--ue-akzent) ist dort leer. `--qb-akzent` steht auf :root (= html),
// und body liegt innerhalb html: erst dadurch sind diese Stellen überhaupt
// migrierbar.
//
// Steht bewusst VOR app.css, damit im Head sichtbar bleibt, woher die Werte
// kommen, die weiter unten benutzt werden.
import qbTokensStyles from '~/styles/qb-tokens.css?url';
import appStyles from '~/styles/app.css?url';
import preisSchildStyles from '~/styles/preis-schild.css?url';
import redesign3themenStyles from '~/styles/redesign-3themen.css?url';
// Baukasten qb-swipetab: global eingebunden, weil er an mehreren Stellen
// wiederverwendbar sein soll. Wirkt ausschließlich innerhalb von .qb-swipetab —
// eine Seite ohne den Baustein sieht davon baulich nichts.
import qbSwipetabStyles from '~/styles/qb-swipetab.css?url';
// Baukasten qb-balkendiagramm (Studien-Balkendiagramm): global wie qb-swipetab,
// wirkt ausschließlich innerhalb von .qb-balkendiagramm.
import qbBalkendiagrammStyles from '~/styles/qb-balkendiagramm.css?url';
// Baukasten Kaufblock (reusables/Kaufblock.jsx): global wie qb-swipetab, wirkt
// ausschließlich innerhalb von .qb-kaufblock. Global statt per links() je
// Route aus demselben Grund wie bei den Rechtstexten: ein Baustein, dessen
// Stil man je Seite nachtragen muss, steht irgendwann ungestaltet da.
import qbKaufblockStyles from '~/styles/qb-kaufblock.css?url';
// Dokument-/Rechtstext-Seiten (Impressum, Datenschutz, AGB, Widerruf,
// Teilnahmebedingungen, /policies/*): nach demselben Muster global geladen.
// Wirkt ausschließlich innerhalb von .rs-doc — eine Seite ohne diese Klasse
// sieht davon baulich nichts. Bewusst NICHT per links() je Route: genau das
// "daran denken müssen" hat die ungestalteten Rechtsseiten erzeugt.
import rechtstextStyles from '~/styles/rechtstext.css?url';
// Global geladen wie qb-swipetab: ein Route-eigenes links() zoege jede
// nutzende Route in den Design-Gate-Diff. Alles ist auf .eu-gwl gescopt.
import euGewaehrleistungStyles from '~/styles/eu-gewaehrleistung.css?url';
// Typo-Tokens der zwei Kakao-Kaufseiten (/products/crystal-cacao-awake|-create).
// Global geladen wie qb-swipetab/rechtstext/eu-gewaehrleistung und ausschließlich
// auf .kk-*-Klassen wirksam — eine Seite ohne diese Klassen sieht davon nichts.
import kakaoKaufseiteStyles from '~/styles/kakao-kaufseite.css?url';
// Kassen-Rückkehr-Leiste (GS-090): global wie eu-gewaehrleistung, weil die
// Leiste aus root.jsx heraus auf / UND /pages/start-b (beide Arme von
// start-e1-gs081) erscheint; ein Route-eigenes links() deckte nur einen Arm.
import kassenRueckkehrLeisteStyles from '~/styles/kassen-rueckkehr-leiste.css?url';
// Eigener Kopf der Qi-Alpha-Kaufseite (Christian 28.10.2026 Z13, Grossjob
// 20261028-qi-alpha-kopf-99-…, s04): global wie die Kassen-Rückkehr-Leiste,
// weil das Layout ihn rendert, nicht die Route. Wirkt ausschließlich auf .qfk
// und main[data-qa-funnel]; jede andere Seite sieht davon nichts.
import qiAlphaFunnelKopfStyles from '~/styles/qi-alpha-funnel-kopf.css?url';
// Cookie-Hinweis als kompakter Dialog statt Vorhang (Christian 22.08.2026,
// repair-Fall 609089): global, weil Cookiebot den Hinweis auf jeder Seite
// einblendet. Wirkt ausschließlich auf #cookiebanner — Begründung, Maße und
// Rückweg stehen in der Datei selbst.
import consentDialogStyles from '~/styles/consent-dialog.css?url';
import einwilligungStyles from '~/styles/einwilligung.css?url';
// Gold-Knöpfe Variante B (Lichtkante + Glanz), Christian 12.11.2026, Job
// 20261112-prio1-gold-knoepfe-variante-b-lichtkante-glanz-beide-shops-live.
// Steht HINTER <Links />, damit auch Routen-CSS die Lichtkante nicht still
// überschreibt; die Datei setzt nur Licht (Schatten, Glanz), nie Farbe oder
// Größe. Rückweg: diesen Import und den <link> unten entfernen.
import goldKnopfBStyles from '~/styles/gold-knopf-b.css?url';
// Fuß-Zeile Land/Sprache · Währung (Teil 1), nach gold-knopf-b geladen
// (Job 20261122-prio1-shop-design-header-...).
import landWaehrungStyles from '~/styles/land-waehrung.css?url';
// Kopf-Knöpfe einheitlich (Menü, Flagge, Währung, Konto, Warenkorb), Teil 2
// des Jobs 20261122-prio1-shop-design-header-..., nach land-waehrung geladen.
import kopfKnoepfeStyles from '~/styles/kopf-knoepfe.css?url';
import {starteUmbruchSchutz} from '~/components/reusables/produktnamen-umbruch';
// „Mehr erfahren“ = Pfeil-Link (Knopf-Strategie K5, Variante A), Christian
// 12.11.2026, Job 20261112-prio1-mehr-erfahren-pfeil-link-variante-a-beide-shops-live.
// Steht als letzte Datei HINTER <Links />, damit Seiten-CSS den Kasten nicht
// zurueckholt. Neue Seiten: Klasse pfeil-link. Rueckweg: Import + <link> entfernen.
import mehrErfahrenAStyles from '~/styles/mehr-erfahren-a.css?url';
import {hreflangLinks} from '~/lib/hreflang';
import {PageLayout} from './components/PageLayout';
import '@fontsource-variable/open-sans';
// Dieselbe Datei, die die Zeile darüber per @font-face einbindet (latin,
// variable Strichstärke). Vite gibt beiden Verweisen denselben Asset-Namen,
// die Vorladung in links() trifft also genau den Abruf der @font-face-Regel.
import openSansLatinWoff2 from '@fontsource-variable/open-sans/files/open-sans-latin-wght-normal.woff2?url';
import LoadingBar from './components/LoadingBar';
import {MetaPixel} from './components/MetaPixel';
import {MetaAbschnittPixel} from './components/MetaAbschnittPixel';
import {META_ABSCHNITT_MODUS} from '~/lib/meta-abschnitt';
import {QpxCommerce} from './components/QpxCommerce';
import {UpPromoteTracking} from './components/UpPromoteTracking';
import {isQiblancoProductionHost} from '~/lib/checkout-tracking';
import {strictRegions} from '~/lib/consent-policy';
import {
  shopifyDarfTracken,
  useShopifyTrackingTor,
} from '~/lib/shopify-tracking-tor';
import {publicSkript} from '~/lib/public-skript';
import {
  ladeGoogleRating,
  GOOGLE_RATING_FALLBACK_VOLL,
} from '~/lib/googleRating.server';
import {redirect} from 'react-router';
import {pruefeAdWeiche} from '~/lib/ad-weiche.server';
import {
  salesbotWidgetOrigin,
  istSalesbotDeutscherShop,
} from '~/lib/salesbot-widget';
import {qpxBasisEndpoint} from '~/components/reusables/dienst-domain';
import {SalesbotWidget} from './components/SalesbotWidget';
import {
  preismodusStand,
  rootDatenGesehen,
  rootDatenZuAlt,
  setzePreismodus,
} from '~/lib/preismodus';
import {DialogSignal} from './components/DialogSignal';
import {EinstiegSeitenaufruf} from './components/EinstiegSeitenaufruf';
import {KassenRueckkehrLeiste} from './components/KassenRueckkehrLeiste';
import {KaufknopfChatSignal} from './components/KaufknopfChatSignal';
import {Einwilligungshinweis} from './components/Einwilligungshinweis';
import {
  AppleStilImKopf,
  rechtsseiteStilKopf,
} from './components/apple-seite/stil-kopf';
import {
  cookieAusHeader,
  leseEinwilligung,
  motorFuer,
  spracheFuer,
  wahlGilt,
} from '~/lib/einwilligung-schalter';
import {EINWILLIGUNG_FASSUNG} from '~/lib/einwilligung-texte';
import {freischaltungsDaten, ladeLeistenWahl} from '~/lib/qi-alpha-freischaltung';
import {ladeAktion, AKTION_MESSFIXTUR_NAME} from '~/lib/aktions-leiste';
import {istMessfixtur} from '~/lib/coming-home-live.server';
/**
 * This is important to avoid re-fetching root queries on sub-navigations
 * @type {ShouldRevalidateFunction}
 */
export const shouldRevalidate = ({formMethod, currentUrl, nextUrl}) => {
  // PREISMODUS (s02 Grossjob 20260924-kasse-zeigt-bruttopreise-...): der
  // Client kennt den Modus nur aus den root-Daten. Ohne Altersdeckel rechnete
  // ein vor dem Kipp geöffneter Tab bei jeder Client-Navigation mit dem alten
  // Modus weiter (brutto-Preis x 1,19 = 1.294 statt 1.087, gefunden vom
  // unabhängigen Prüfer). Deshalb werden die root-Daten höchstens
  // PREISMODUS_MAX_ALTER_MS alt, dann einmal neu geladen.
  if (rootDatenZuAlt()) return true;
  // revalidate when a mutation is performed e.g add to cart, login...
  if (formMethod && formMethod !== 'GET') return true;

  // revalidate when manually revalidating via useRevalidator
  if (currentUrl.toString() === nextUrl.toString()) return true;

  // Defaulting to no revalidation for root loader data to improve performance.
  // When using this feature, you risk your UI getting out of sync with your server.
  // Use with caution. If you are uncomfortable with this optimization, update the
  // line below to `return defaultShouldRevalidate` instead.
  // For more details see: https://remix.run/docs/en/main/route/should-revalidate
  return false;
};

/**
 * WARENKORB-FEHLERTEXT AM PERMALINK (F-3008, Vorgang EL-20261127-8fe7809a):
 * cart.$lines.jsx wirft sein 410 mit der Kopfzeile x-qb-cart-fehler. Die
 * Fehlergrenze dieser Route ist die ErrorBoundary HIER, und React Router nimmt
 * von der Antwort einer Fehlergrenze ohne headers()-Export nur die
 * Set-Cookie-Zeilen mit (lokal gemessen: 410 ohne Kopfzeile). Diese Funktion
 * gibt genau das weiter, was ohne sie galt (`new Headers(parentHeaders)`;
 * die Cookies hängt React Router danach selbst an), plus diese EINE
 * Kopfzeile, wenn die Fehlerantwort sie trägt. Alle übrigen Antworten
 * bleiben Byte für Byte gleich. Name wie FEHLER_KOPF in
 * lib/cart-fehlertext.server.js (hier als Literal: root.jsx läuft auch im
 * Browser). RÜCKWEG: diese Funktion löschen.
 * @type {HeadersFunction}
 */
export const headers = ({parentHeaders, errorHeaders}) => {
  const kopf = new Headers(parentHeaders);
  const fehler = errorHeaders?.get?.('x-qb-cart-fehler');
  if (fehler) kopf.set('x-qb-cart-fehler', fehler);
  return kopf;
};

/**
 * The main and reset stylesheets are added in the Layout component
 * to prevent a bug in development HMR updates.
 *
 * This avoids the "failed to execute 'insertBefore' on 'Node'" error
 * that occurs after editing and navigating to another page.
 *
 * It's a temporary fix until the issue is resolved.
 * https://github.com/remix-run/remix/issues/9242
 */
export function links() {
  return [
    // SCHRIFT VORLADEN, ALLE SEITEN (Job 20261124-schrift-vorladen-global-
    // deutsch-shop, devlog homepage-bauer F-3002): ohne diese Zeile fordert der
    // Browser Open Sans erst beim ersten Layout an, also nach allen
    // Stylesheets. Kam die Schrift danach, stand der Text zuerst in der
    // breiteren Ersatzschrift und brach beim Tausch neu um (gemessen 24.11.:
    // QiBracelet-Hero 31 px bei 1440, Sprechstunde-Absatz 77 -> 51 px bei
    // 414). Vorher stand die Zeile nur in qiBraceletSeiteLinks().
    // Rückweg: diesen Eintrag und den Import oben entfernen.
    {
      rel: 'preload',
      as: 'font',
      type: 'font/woff2',
      href: openSansLatinWoff2,
      crossOrigin: 'anonymous',
    },
    {
      rel: 'preconnect',
      href: 'https://cdn.shopify.com',
    },
    {
      rel: 'preconnect',
      href: 'https://shop.app',
    },
  ];
}

/**
 * @param {LoaderFunctionArgs} args
 */
export async function loader(args) {
  // AD-TRAFFIC-WEICHE (Auftrag 20260724-ads-umleiten-schlafzellen-v2, Christian
  // 2026-07-24): erkannter Paid-Klick (utm_medium=paid / gclid & Co., Vetos +
  // Ausschluesse in ad-weiche.server.js) landet auf JEDER Route serverseitig
  // 302 auf LP A — vor jeder Datenarbeit; organischer Traffic kostet nichts.
  const adWeicheZiel = await pruefeAdWeiche(args.request);
  if (adWeicheZiel) {
    throw redirect(adWeicheZiel, {
      status: 302,
      headers: {'Cache-Control': 'no-store'},
    });
  }

  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page.
  // Parallel statt nacheinander (Maßnahme M1 des Ladezeiten-Grossjobs, Stand
  // 02.11.2026): an einer ruhigen Kante kostete jeder Cache-Fehlschlag einen
  // eigenen Rundweg zur Storefront-API (DE 82 ms, TH 261 ms). Fehlerverhalten
  // wie zuvor: die Kopfzeile darf werfen, die Bewertung fällt auf den
  // Schnappschuss zurück, die Leiste wirft nie.
  // Messfixtur des Formate-Prüfers nur auf der lokalen Bank (Kopf
  // x-hbfmt-messfixtur an localhost; app/lib/coming-home-live.server.js):
  // die zeitgesteuerte Aktions-Leiste bleibt dort aus, damit Gate 12 nicht
  // an jeder Aktion kippt. Auf Oxygen immer false.
  const aktionMessfixtur = istMessfixtur(args.request);
  const [criticalData, googleRating, leistenWahl, lokalisierung, aktion] = await Promise.all([
    loadCriticalData(args),
    ladeGoogleRating(args.context).catch(() => ({
      ...GOOGLE_RATING_FALLBACK_VOLL,
    })),
    ladeLeistenWahl(args.context.storefront),
    // Währungs-Auswahl im Kopf/Fuß: welche Währungen Shopify Markets diesem
    // Shop anbietet und welche gerade gilt (CacheLong, wirft nie; ohne
    // Antwort zeigt die Auswahl die vier Kernwährungen, land-waehrung.js).
    args.context.storefront
      .query(LOKALISIERUNG_QUERY, {cache: args.context.storefront.CacheLong()})
      .then((d) => d?.localization ?? null)
      .catch(() => null),
    // Aktions-Leiste ganz oben (Black Friday, Pre-Sale; Metafeld
    // qb_kopfleiste.aktion, app/lib/aktions-leiste.js). Wirft nie.
    // Messfixtur der lokalen Bank (Gate 12): fester Zustand „keine Aktion“.
    ladeAktion(args.context.storefront, {messfixtur: aktionMessfixtur}),
  ]);

  const {storefront, env} = args.context;

  // EINWILLIGUNGS-MOTOR (Grossjob Cookiebot-Ablösung, BAUVERTRAG Abschnitt 1):
  // seit 11.11.2026 gibt es nur noch den eigenen Hinweis. Cookiebot und die
  // Überschreibung ?qb_einwilligung=cookiebot sind ausgebaut (Job
  // 20261111-cookiebot-code-entfernen-drei-laeden-nach-7-stabilen-tagen);
  // motorFuer liefert immer 'eigen'.
  const cookieHeader = args.request.headers.get('Cookie') || '';
  const einwilligungsMotor = motorFuer(args.request.url, cookieHeader);
  const einwilligung =
    einwilligungsMotor.motor === 'eigen'
      ? {
          einwilligung: {
            motor: 'eigen',
            sprache: spracheFuer(
              new URL(args.request.url).pathname,
              args.request.headers.get('Accept-Language') || '',
            ),
            entschieden: wahlGilt(
              leseEinwilligung(cookieAusHeader(cookieHeader)),
              EINWILLIGUNG_FASSUNG,
            ),
          },
        }
      : {};

  const antwort = {
    lokalisierung,
    ...einwilligung,
    ...deferredData,
    ...criticalData,
    // Sitewide dynamische Google-Gesamtbewertung + neueste 5-Sterne-Reviews
    // (Fix v2 Punkt 5; Repair 2026-07-31): fail-safe, 6h gecacht (Business-
    // API-Export, seit 01.12.2026 ohne Reputon), fällt auf den Notfall-
    // Schnappschuss zurück (nie 500en/erfinden).
    googleRating,
    isProductionHost: isQiblancoProductionHost(args.request.url),
    // Qi-Alpha-Freischaltung 01.11.2026 10:11Z: Serverzeit dieser Antwort,
    // damit nie die Kunden-Uhr entscheidet (app/lib/qi-alpha-freischaltung.js).
    // Dazu die Banner-WAHL der Startseite aus dem Shop-Metafeld
    // qb_kopfleiste.startseite (umschaltbar ohne Deploy).
    qiAlphaFreischaltung: {
      ...freischaltungsDaten({
        env,
        istProduktion: isQiblancoProductionHost(args.request.url),
      }),
      ...leistenWahl,
      aktion,
    },
    aktionMessfixtur,
    enableTrackingInPreview: env.PUBLIC_ENABLE_TRACKING_IN_PREVIEW === 'true',
    // Region-aware Consent-Policy (Job 20260718): Oxygen-Geo-Land + Streng-
    // Regionen-Konfig als data-Attribute an den Client (tracker/qpx-loader).
    // Ohne PUBLIC_CONSENT_STRICT_REGIONS bleibt clientseitig ALLES beim
    // strengsten Consent-Verhalten (fail-closed, s. consent-policy.js).
    // Seit Job 20260724 (Consent-Mode-v2 EWR/UK-Floor): der Client bekommt
    // die AUFGELÖSTE Liste (Env vereinigt mit EEA_UK_STRICT_FLOOR), nicht
    // die rohe Env — so erben alle Client-Skripte den Floor automatisch.
    buyerCountry: args.request.headers.get('oxygen-buyer-country') || '',
    consentStrictRegions: strictRegions(env).join(','),
    // First-Party-Pixel (qpx): lädt NUR, wenn der Receiver-Endpoint gesetzt ist
    // (Rollout-Schalter; ohne env-Variable ist das Verhalten unverändert).
    qpxEndpoint: env.PUBLIC_QPX_ENDPOINT || '',
    // Cookielose BASIS-Ebene (einwilligungsfrei): lädt NUR, wenn der Basis-
    // Endpoint gesetzt ist (eigener Rollout-Schalter, Default leer = aus).
    // Bewusst UNABHÄNGIG vom Cookiebot-Consent (setzt keine Cookies/kein
    // localStorage/keine persistente ID) — Go-live = diese env + Server
    // (PIXEL_BASIS_MODE=on + Caddy /b), beides Christian-Hand.
    // Eigene Domain statt sslip (components/reusables/dienst-domain.js, 2026-10-30).
    qpxBasisEndpoint: qpxBasisEndpoint(env),
    // Eigener Sales-Chat-Assistent (s05): der Origin des Bots. Default ist
    // der in s03 scharf geschaltete Edge, `PUBLIC_SALESBOT_WIDGET_ORIGIN=off`
    // schaltet ab (lib/salesbot-widget.js). Dieser Wert sagt NUR, OB der
    // Assistent verfügbar ist — WO er erscheint, entscheidet der
    // `handle`-Export der Route, nicht dieser Loader (siehe Layout).
    salesbotWidgetOrigin: salesbotWidgetOrigin(env),
    // Gewählte Seitensprache/Locale des geladenen Shops
    // (storefront.i18n.language; context.js: konstant 'DE' = deutschsprachiger
    // DACH-Storefront). Steuert die store-weite Chat-Weiche AI-Anna vs Gorgias
    // nach dem SHOP, NICHT nach der Besucher-IP (Weichen-Korrektur 2026-07-31).
    storefrontSprache: storefront.i18n.language,
    // DAS AUFGELOESTE MARKT-LAND, EINMAL UND FÜR ALLE ANZEIGEN (Job
    // 20260913-at-paketkarte-rechnet-19-prozent-kasse-nimmt-20-prio8).
    // `resolveCountry` läuft in lib/context.js und war danach nur im
    // Hydrogen-Kontext sichtbar; jede Preisanzeige hat den Markt aus der
    // WAEHRUNG geraten und lag in AT deshalb um einen Prozentpunkt zu
    // niedrig. Hier steht derselbe Wert, den auch `consent.country` und die
    // @inContext-Queries benutzen -- eine Quelle, kein zweiter Schluss.
    marktLand: storefront.i18n.country,
    // PREISMODUS netto|brutto (Grossjob 20260924-kasse-zeigt-bruttopreise-wie-
    // produktseite-prio10, s02). Gelesen in lib/context.js VOR diesem Loader
    // (Metafeld qb_preis.modus); hier nur an den Client gereicht, damit die
    // Hydration mit demselben Modus rechnet wie der Server.
    preismodus: args.context.preismodus ?? preismodusStand(),
    // Sicherheitsmeister Verhaltens-Token (T2): das uniforme First-Party-
    // Snippet lädt NUR bei SM_VERHALTEN=on (eigener Rollout-Schalter,
    // Default aus = Verhalten unverändert). An ALLE Besucher identisch
    // ausgeliefert (Anti-Cloaking-Leitplanke).
    smVerhaltenAktiv: env.SM_VERHALTEN === 'on',
    publicStoreDomain: env.PUBLIC_STORE_DOMAIN,
    shop: getShopAnalytics({
      storefront,
      publicStorefrontId: env.PUBLIC_STOREFRONT_ID,
    }),
    consent: {
      checkoutDomain: env.PUBLIC_CHECKOUT_DOMAIN,
      storefrontAccessToken: env.PUBLIC_STOREFRONT_API_TOKEN,
      withPrivacyBanner: false,
      // localize the privacy banner
      country: args.context.storefront.i18n.country,
      language: args.context.storefront.i18n.language,
    },
  };
  return antwort;
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 * @param {LoaderFunctionArgs}
 */
async function loadCriticalData({context}) {
  const {storefront} = context;

  const [header] = await Promise.all([
    storefront.query(HEADER_QUERY, {
      cache: storefront.CacheLong(),
      variables: {
        headerMenuHandle: 'main-menu', // Adjust to your header menu handle
      },
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  return {header};
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 * @param {LoaderFunctionArgs}
 */
function loadDeferredData({context}) {
  const {storefront, customerAccount, cart} = context;

  // defer the footer query (below the fold)
  const footer = storefront
    .query(FOOTER_QUERY, {
      cache: storefront.CacheLong(),
      variables: {
        footerMenuHandle: 'footer', // Adjust to your footer menu handle
      },
    })
    .catch((error) => {
      // Log query errors, but don't throw them so the page can still render
      console.error(error);
      return null;
    });
  return {
    cart: cart.get(),
    isLoggedIn: customerAccount.isLoggedIn(),
    footer,
  };
}

/**
 * Teilt die Ausgabe von react-routers <Meta /> in "gehört in den <head>" und
 * "gehört in den <body>".
 *
 * WARUM ES DAS GIBT: unter den meta-Descriptoren einer Route ist
 * `{'script:ld+json': schema}` — react-router rendert daraus ein
 * <script type="application/ld+json">. Auf der Produktseite sind das drei
 * Stück, und sie waren nach dem Vorlauf-Fix das ERSTE <script> des Dokuments.
 * Genau davor hängt Cookiebot seine zwei eigenen Skripte ein (Begründung und
 * Herstellerquelle stehen im <body>-Kommentar unten), und alles dahinter
 * verschiebt sich — Reacts Hydration bricht auf jeder Seite.
 *
 * WIE: <Meta /> ist eine schlichte Funktionskomponente, die ein Fragment
 * zurueckgibt, dessen children genau die gerenderten Descriptoren sind
 * (Renderschleife: tagName -> title -> charset -> script:ld+json -> Fallback
 * `createElement('meta', ...)`, nachgelesen in den dist-Chunks von
 * node_modules/react-router). Sie wird hier DIREKT aufgerufen statt als
 * Element gerendert; ihre Hooks sind reine Context-Lesezugriffe und laufen
 * dabei im Slot der aufrufenden Komponente. Der Aufruf steht deshalb
 * UNBEDINGT und an fester Stelle — eine bedingte Ausfuehrung würde die
 * Hook-Reihenfolge zwischen zwei Renderdurchlaeufen verschieben.
 *
 * TITEL, BESCHREIBUNG, CANONICAL UND OG BLEIBEN IM <head>. Verlegt wird
 * ausschließlich, was als <script> herauskommt. JSON-LD im <body> ist für
 * Google gültig (die Auszeichnung wird im ganzen Dokument gelesen).
 *
 * FAIL-SAFE AUF DIE FORM, NICHT AUF DEN AUFRUF: geprueft wird der
 * Rueckgabewert. Liefert ein kuenftiges react-router kein Element mit
 * `props.children` mehr, faellt die Funktion auf das heutige Verhalten
 * zurück — <Meta /> komplett im <head>, also hoechstens der alte Defekt,
 * nie eine fehlende Auszeichnung. Ein try/catch um den AUFRUF wäre hier
 * falsch: braeche Meta() mitten in seinen Hooks ab, wäre die Hook-Reihenfolge
 * dieses Durchlaufs bereits zerstört, und der Fang würde den Schaden
 * verdecken statt ihn zu verhindern.
 *
 * Der Rueckfall ist KEIN theoretischer Zweig: `react-router` steht in
 * package.json mit Caret (^7.9.2), package*.json liegt im Hard-Deny des
 * Deploy-Wegs und kann von hier aus nicht gepinnt werden. Die Absicherung
 * gegen ein Upgrade ist deshalb dieser Rueckfall plus
 * homepage-bauer/pruefungen/probe_head_ohne_react_skript.py.
 *
 * @param {React.ReactElement} metaElement Ausgabe von Meta()
 * @returns {{kopf: React.ReactNode, körper: React.ReactNode}}
 */
function metaAufteilen(metaElement) {
  const kinder =
    metaElement && metaElement.props && 'children' in metaElement.props
      ? Children.toArray(metaElement.props.children)
      : null;
  if (!kinder) return {kopf: <Meta />, körper: null};

  const kopf = [];
  const körper = [];
  for (const kind of kinder) {
    if (isValidElement(kind) && kind.type === 'script') körper.push(kind);
    else kopf.push(kind);
  }
  return {kopf, körper};
}

/**
 * @param {{children?: React.ReactNode}}
 */
export function Layout({children}) {
  const nonce = useNonce();
  const {pathname} = useLocation();
  /** @type {RootLoader} */
  const data = useRouteLoaderData('root');
  const shouldLoadThirdPartyScripts =
    data?.isProductionHost || data?.enableTrackingInPreview;
  // Motor 'eigen': eigener Hinweis + /qb-einwilligung.js statt Cookiebot.
  // Unabhängig vom Produktions-Gate, damit Vorschau und Sicht-Tor ihn sehen;
  // die Tracker selbst bleiben hinter shouldLoadThirdPartyScripts.
  const einwilligungEigen = data?.einwilligung?.motor === 'eigen';
  const isTrackingPreview =
    Boolean(data?.enableTrackingInPreview) && !data?.isProductionHost;

  // ── WEICHE FÜR DEN EIGENEN CHAT-ASSISTENTEN (s05) ────────────────────────
  // Christians Vorgabe: der Assistent läuft ausschließlich auf der Route,
  // die ihn anfordert (heute /pages/chat-bot) — überall sonst bleibt Gorgias
  // unangetastet. Die Route erklärt das selbst über ihren `handle`-Export:
  //
  //     export const handle = {salesbotWidget: true};
  //
  // WARUM AUS DEN MATCHES UND NICHT AUS DEM ROOT-LOADER: `shouldRevalidate`
  // oben gibt für Sub-Navigationen bewusst `false` zurück — der Root-Loader
  // läuft bei Client-Navigation NICHT neu. Ein Loader-Feld wäre also nach dem
  // ersten Seitenaufruf eingefroren (Assistent würde bei SPA-Navigation auf
  // die Testseite fehlen und auf fremden Seiten hängenbleiben). `handle` kommt
  // aus den Matches und ist damit bei JEDER Navigation aktuell — und root.jsx
  // braucht keinen hartcodierten Pfad.
  //
  // SERVERSEITIG: die Matches stehen schon beim SSR fest, der Loader-Tag ist
  // deshalb auf fremden Seiten gar nicht erst im HTML — nicht bloß per CSS
  // versteckt.
  const matches = useMatches();
  const salesbotSeite = (matches || []).some(
    (match) => match?.handle?.salesbotWidget === true,
  );
  // FILM-SEITEN (Christian 27.10.2026, Z275–Z279 zum Qi-Alpha-Film): „Und AI
  // Anna und das normale banner muss komplett weg“. Eine Route, die
  // `export const handle = {filmSeite: true}` trägt, bekommt weder Shop-Kopf
  // noch Ankündigungsband noch Fuß noch den Assistenten — nicht versteckt,
  // sondern nicht gerendert (auch der Loader-Tag fehlt im HTML). Merkmal aus
  // den Matches wie salesbotWidget oben, kein Pfad hier.
  const filmSeite = istFilmSeite(matches);
  // APPLE-RECHTSSEITE: TOKEN-CSS IM KOPF (Flanke #172, Job 20261029-GROSSJOB-
  // alle-shop-seiten-apple-niveau-ausser-seo-geo-s12-b172). Die Rechtsseiten
  // luden rechtsseite-apple.css und apple-seite.css als zwei <link> im Körper,
  // weil links() einer Route die Loaderdaten (Schalter A/C) nicht kennt. Die
  // Matches kennen sie. Gemessen an /pages/agb: Kopf gegen Körper −40 ms LCP
  // nach Dokumentende (Mobilprofil, 13 von 16 Runden schneller); an einer
  // Nicht-Rechtsseite (partner-details) ohne Wirkung, darum nur diese Routen
  // (Liste und Bedingung in components/apple-seite/stil-kopf.js). C-Seiten und alle
  // übrigen A-Seiten: leere Liste, HTML unverändert. Die Links stehen NACH
  // <Links />, also an derselben Stelle der Kaskade wie vorher im Körper.
  const rechtsseitenStil = rechtsseiteStilKopf(matches);

  // ── HYDRATIONS-SIGNAL ────────────────────────────────────────────────────
  // Dieser Effekt läuft NACH dem Hydration-Commit — das ist seine Definition,
  // und deshalb ist er hier das Messgerät und keine Schätzung. (Die
  // Einschub-Weiche ist seit 11.11.2026 mit Cookiebot ausgebaut; das Signal
  // bleibt für weitere Leser stehen.) Die Weiche parkte Cookiebots Banner nur
  // bis zu diesem Moment am body-Ende und schiebt ihn danach auf body-Index 0
  // zurück, wo er hingehört: die Tab-Reihenfolge folgt der Dokumentreihenfolge,
  // am Ende wäre die Einwilligung mit der Tastatur nicht mehr erreichbar
  // (gemessen: Tab 1/2/3/5 gegen keinen Treffer in 60 Tabs).
  //
  // UNBEDINGT und an fester Stelle, wie metaAufteilen weiter unten: die
  // Hook-Reihenfolge darf zwischen zwei Renderdurchläufen nicht wandern.
  // Leere Abhängigkeitsliste — das Signal gilt dem ERSTEN Commit, nicht jedem
  // Rerender; bei Client-Navigation ist längst hydriert.
  useEffect(() => {
    window.__qbHydriert = true;
    document.dispatchEvent(new Event('qb:hydriert'));
  }, []);

  // Produktnamen und Zahl + Einheit nie trennen (geschützte Leerzeichen),
  // erst nach der Hydration, damit Server- und Client-Text gleich sind
  // (components/reusables/produktnamen-umbruch.js). Unbedingt, feste Stelle.
  useEffect(() => starteUmbruchSchutz(document), []);

  // UNBEDINGT und an fester Stelle — die Hooks von Meta() laufen im Slot
  // dieser Komponente, ihre Reihenfolge darf zwischen zwei Renderdurchlaeufen
  // nicht wandern. Begründung vollstaendig über `metaAufteilen`.
  const {kopf: metaKopf, körper: metaRumpf} = metaAufteilen(Meta());
  // Jede Seite hat ein Vorschaubild: fehlt der Route das og:image, kommt hier
  // das Teilbild des Pfads oder das Markenbild (lib/teilen-vorschau.js).
  // Liefert metaAufteilen seinen Rückfall (kein Feld), bleibt es beim Bestand.
  const vorschauRueckfall = Array.isArray(metaKopf)
    ? rueckfallBildTags(
        metaKopf.map((kind) => (isValidElement(kind) ? kind.props : null)),
        matches?.[matches.length - 1]?.pathname,
      )
    : [];
  // STORE-WEITER GO-LIVE DACH (Christian-Freigabe 2026-07-31): in DE/AT/CH
  // rendert der Assistent auf JEDER Seite und verdrängt dort Gorgias; USA und
  // alle Nicht-DACH-Regionen bleiben unverändert auf Gorgias (istSalesbotDach-
  // Region ist fail-closed, s. lib/salesbot-widget.js). Die Region kommt aus
  // dem Root-Loader-Feld `buyerCountry` (Oxygen-Geo-Header, EINMAL pro Dokument
  // aufgelöst) — anders als der pro-Navigation wechselnde `handle` ist die
  // Region über die Session konstant, das eingefrorene Loader-Feld ist hier
  // also KORREKT (kein shouldRevalidate-Problem wie beim handle).
  //
  // Die Testseite /pages/chat-bot (handle.salesbotWidget) bleibt ZUSÄTZLICH
  // erhalten, damit Christians Prüf-Route regionsunabhängig funktioniert.
  const salesbotDeutscherShop = istSalesbotDeutscherShop(
    data?.storefrontSprache,
  );
  const salesbotAktiv =
    Boolean(data?.salesbotWidgetOrigin) &&
    !filmSeite &&
    (salesbotSeite || salesbotDeutscherShop);

  // Client: den Preismodus des Servers übernehmen, BEVOR ein Kind rechnet
  // (Eltern rendern vor Kindern). Auf dem Server hat lib/context.js ihn schon
  // gesetzt. Ohne Loader-Daten (Fehlerseite) bleibt der Modul-Stand.
  if (typeof window !== 'undefined' && data?.preismodus?.modus) {
    setzePreismodus(data.preismodus.modus, data.preismodus.quelle);
    rootDatenGesehen(data.preismodus);
  }

  const faviconUrl =
    data?.header?.shop?.brand?.squareLogo?.image?.url ||
    data?.header?.shop?.brand?.logo?.image?.url;

  return (
    <html
      lang="de"
      data-qiblanco-tracking-preview={isTrackingPreview ? 'true' : undefined}
      data-qb-region={data?.buyerCountry || undefined}
      data-qb-consent-strict={data?.consentStrictRegions || undefined}
      data-qb-preismodus={data?.preismodus?.modus || undefined}
      data-qb-preismodus-quelle={data?.preismodus?.quelle || undefined}
      data-qb-meta-abschnitt={META_ABSCHNITT_MODUS}
    >
      <head>
        <meta charSet="utf-8" />
        {/* viewport-fit=cover: erst damit liefert iOS env(safe-area-inset-*)
            einen Wert. Ohne den Zusatz rechnet jede feste Kauf-Leiste mit 0,
            und im WhatsApp-/Instagram-Browser und bei eingeklappter
            Safari-Leiste lag der Knopf unter dem Home-Balken (Christian
            22.11.2026: „Unten die Knöpfe sind abgeschnitten“). */}
        <meta
          name="viewport"
          content="width=device-width,initial-scale=1,viewport-fit=cover"
        />
        {/*
          Nutzungsvorbehalt / TDM reservation (W3C TDMRep), Job 20260729-anti-
          scraping-s04. Dritter Träger neben /.well-known/tdmrep.json und
          robots.txt (beide seit PR #141 live) und Gegenstück zur Prosa-Klausel
          im Impressum (PR #142), die diese maschinenlesbare Erklärung
          ausdrücklich NENNT — Deklaration muss dem realen Bestand entsprechen.
          Der HTML-meta-Träger war im Konzept mitgeplant, fehlte aber real:
          das Live-HTML hatte 0 Treffer. Bewusst hier und NICHT als sitewide
          HTTP-Header: der gehörte nach entry.server.jsx (nicht in ALLOW_GLOB)
          und ließe sich ohne Oxygen-Preview nicht verifizieren.
        */}
        <meta name="tdm-reservation" content="1" />
        {/*
          hreflang-Naht DACH <-> USA — ZENTRAL HIER UND NICHT JE ROUTE.

          WARUM ZENTRAL: die Gegenseite (us-qiblanco-2024,
          snippets/qb-seo-hreflang.liquid) ist EIN Snippet im <head> ihres
          Layouts, das für JEDE Seite dieselbe Tabelle befragt. Läge unsere
          Hälfte in zwanzig einzelnen Routen, wäre die Menge der ausgezeichneten
          Seiten auf beiden Seiten nur so lange gleich, wie niemand eine Route
          vergisst — und ein hreflang, das nur eine Seite ausspricht, wird von
          Google vollständig verworfen. Hier ist die Deckungsgleichheit BAULICH,
          nicht durch Sorgfalt hergestellt: beide Seiten fragen dieselbe Tabelle,
          jede auf ihrer Plattform, an genau einer Stelle.

          Die Tabelle selbst steht in keiner der beiden: sie ist generiert aus
          homepage-bauer/shop-switch/shop-mapping.yaml (SSoT). Kennt sie den
          Pfad nicht, kommt eine leere Liste — dann steht hier nichts, und das
          ist die richtige Antwort. Eine geratene Zuordnung wäre schlechter als
          keine (Begründung im Kopf von app/lib/hreflang.js).

          Vorbild für die Platzierung ist das tdm-reservation-meta darüber:
          eine sitewide Kopfzeile gehört in dieses Layout, nicht in jede Route.
        */}
        {hreflangLinks(pathname).map((l) => (
          <link
            key={l.hrefLang}
            rel={l.rel}
            hrefLang={l.hrefLang}
            href={l.href}
          />
        ))}
        {faviconUrl && <link rel="icon" href={faviconUrl} />}
        <link rel="stylesheet" href={designstandardStyles}></link>
        <link rel="stylesheet" href={resetStyles}></link>
        <link rel="stylesheet" href={overlayOrdnungStyles}></link>
        <link rel="stylesheet" href={qbTokensStyles}></link>
        <link rel="stylesheet" href={appStyles}></link>
        <link rel="stylesheet" href={preisSchildStyles}></link>
        <link rel="stylesheet" href={redesign3themenStyles}></link>
        <link rel="stylesheet" href={qbSwipetabStyles}></link>
        <link rel="stylesheet" href={qbBalkendiagrammStyles}></link>
        <link rel="stylesheet" href={qbKaufblockStyles}></link>
        <link rel="stylesheet" href={rechtstextStyles}></link>
        <link rel="stylesheet" href={euGewaehrleistungStyles}></link>
        <link rel="stylesheet" href={kakaoKaufseiteStyles}></link>
        <link rel="stylesheet" href={kassenRueckkehrLeisteStyles}></link>
        <link rel="stylesheet" href={qiAlphaFunnelKopfStyles}></link>
        <link rel="stylesheet" href={consentDialogStyles}></link>
        {einwilligungEigen && (
          <link rel="stylesheet" href={einwilligungStyles}></link>
        )}
        {metaKopf}
        {vorschauRueckfall.map((m) => (
          <meta key={m.property || m.name} {...m} />
        ))}
        <Links />
        {rechtsseitenStil.map((href) => (
          <link key={href} rel="stylesheet" href={href} />
        ))}
        <link rel="stylesheet" href={goldKnopfBStyles}></link>
        <link rel="stylesheet" href={mehrErfahrenAStyles}></link>
        <link rel="stylesheet" href={landWaehrungStyles}></link>
        <link rel="stylesheet" href={kopfKnoepfeStyles}></link>
        {/* Messfixtur der lokalen Bank (Gate 12): Beleg-Marke, kein Pixel. */}
        {data?.aktionMessfixtur ? (
          <meta name="qb-messfixtur" data-messfixtur={AKTION_MESSFIXTUR_NAME} />
        ) : null}
      </head>
      <body>
        {einwilligungEigen && (
          <Einwilligungshinweis
            sprache={data.einwilligung.sprache}
            entschieden={data.einwilligung.entschieden}
          />
        )}
        {/*
          HIER STEHT ALLES, WAS REACT ALS <script> RENDERT — UND ZWAR BEWUSST
          IM <body> UND NICHT IM <head>.

          Cookiebot lädt seine zwei eigenen Skripte (configuration.js und
          uc.js?...&init=false) zur Laufzeit nach und hängt sie so ein
          (Herstellerquelle uc.js, am 2026-09-13 gelesen):

              var h = document.getElementsByTagName("script")[0];
              h && h.parentNode ? h.parentNode.insertBefore(s, h)
                                : document.head.appendChild(s);

          Ziel ist also das ERSTE <script> des GANZEN DOKUMENTS, und eingefuegt
          wird in DESSEN Elternknoten. Steht dort ein von React gerenderter
          Knoten, verschieben sich alle Geschwister dahinter — und genau die
          hydriert React. Ergebnis: "Minified React error #418" vielfach plus
          #423, auf jeder Seite des Ladens (live gemessen 2026-09-13: 6 von 9
          Browserlaeufen, /search und Produktseite je 3 von 3).

          Der Vorlauf-Job hat den Cookiebot-Loader aus Reacts Baum genommen
          (cookiebotBootstrap oben). Das senkte die Rate, beseitigte sie aber
          nicht: das erste head-Skript war danach ein von React gerendertes
          JSON-LD, und der Bootstrap selbst war ebenfalls ein React-<script>
          im <head>. Erst wenn im <head> KEIN von React gerendertes <script>
          mehr steht, ist Cookiebots eigener, per DOM ans head-Ende
          angehaengter Tag das erste Skript des Dokuments — dann landet der
          Einschub am head-ENDE und es verschiebt sich nichts mehr.

          WARUM DAS AN DER AUSFUEHRUNGSREIHENFOLGE NICHTS AENDERT: alle Loader
          sind `defer`. Ein defer-Skript läuft nach dem Parsen in
          Dokumentreihenfolge, unabhängig davon, ob es im <head> oder im
          <body> steht. Die Reihenfolge UNTEREINANDER ist hier unveraendert,
          und der Block steht weiterhin VOR <Scripts /> — also vor dem
          react-router-Bundle, genau wie vorher.

          WARUM AM ANFANG DES <body> UND NICHT AM ENDE: der Cookiebot-Bootstrap
          ist ein INLINE-Skript und läuft beim Parsen. An dieser Stelle wird
          er unmittelbar nach dem </head> ausgefuehrt — praktisch derselbe
          Zeitpunkt wie vorher als letztes head-Kind. Am Seitenende stuende die
          Einwilligung sichtbar spaeter zur Verfuegung.

          Vor jeder Aenderung hier messen:
          homepage-bauer/pruefungen/probe_hydration_cookiebot_naht.py
          homepage-bauer/pruefungen/probe_head_ohne_react_skript.py
        */}
        {/*
          FASSUNG IM src: public/ wird mit cache-control max-age=31536000
          ausgeliefert, unter festem Namen. Ohne neuen URL behält ein
          wiederkehrender Besucher die alte Datei bis zu ein Jahr.
          publicSkript() hängt ?v=<sha256-8 des Inhalts> an, beim Build
          berechnet (scripts/public-skript-version.mjs) — niemand zählt
          von Hand hoch. Das gilt auch für /qiblanco-qpx.js: der Loader
          liest den versionierten URL aus data-qpx-src.
          Wache: homepage-bauer/pruefungen/probe_public_skripte_version.py
        */}
        {/*
          Motor 'eigen': HALTEPUNKT FÜR DEN ERSTEN FRAME (Grossjob Cookiebot-
          Ablösung s06-r2, gemessen am 2026-10-26 auf ax41, Produktseite
          1440x900, Daten unter claude-jobs/<Grossjob>/gegenprobe/laeufe/r2/).

          Ein Inline-Skript, das nichts tut, ausser DA zu stehen. Ein vom Parser
          gefundenes Inline-Skript wartet, bis alle render-blockierenden
          Stylesheets geladen sind (im <head> stehen rund zwanzig). Solange hält
          der Parser hier an; danach läuft es, und der Browser zeichnet den
          ersten Frame über das bis hierhin gelesene Teildokument.

          Ohne diesen Halt liest der Parser die ganze Seite (Produktseite rund
          440 KB HTML), während er auf das CSS wartet. Der erste Frame muss dann
          Stil und Layout für das GANZE Dokument rechnen: in der Chromium-Spur
          (n=6 je Motor, Median) Layout 556 gegen 340 ms, 6864 gegen 2190
          Layout-Objekte. Motor cookiebot hatte einen Halt nebenbei: sein
          Bootstrap (cookiebotBootstrap) ist ein Inline-Skript im <body>, nach
          den defer-Skripten und vor dem Seiteninhalt. Auf der Produktseite
          (Desktop 1440x900, n=12) holte der Halt den Rückstand des Motors eigen
          weitgehend auf (erstes Bild gepaart -316 ms); das zusätzliche CSS und
          das Zeichnen des Hinweises waren es nicht (je eine Grösse einzeln
          geprüft). Auf der Startseite ist seine Wirkung bei Einbau noch nicht
          gemessen.

          Leer darf es nicht sein: ein Inline-Skript ohne Text wird vom Parser
          übersprungen und hält nicht. Von React gerendert (wie der Bootstrap),
          damit die Hydration den Knoten kennt; ein am Baum vorbei eingefügter
          Knoten an dieser Stelle zerlegte sie (109 x #418/#423 im Versuch).

          Vor jeder Änderung hier messen:
          claude-jobs/<Grossjob>/gegenprobe/diag/ab_einzelgroesse.py
          (Varianten cb_doc, e_doc, e_doc_halt) und gegenprobe/ladezeit.py.
        */}
        {einwilligungEigen && (
          <script
            nonce={nonce}
            suppressHydrationWarning
            dangerouslySetInnerHTML={{__html: '/* qb: erster Frame */'}}
          />
        )}
        {/* Motor 'eigen': die Cookiebot-Attrappe muss stehen, bevor ein
            Leser läuft — deshalb das ERSTE defer-Skript. */}
        {einwilligungEigen && (
          <script
            src={publicSkript('/qb-einwilligung.js')}
            nonce={nonce}
            defer
            suppressHydrationWarning
          />
        )}
        {shouldLoadThirdPartyScripts && (
          <>
            <script
              src={publicSkript('/qiblanco-tracker.js')}
              nonce={nonce}
              defer
              suppressHydrationWarning
            />
            <script
              src={publicSkript('/qiblanco-google-tracking.js')}
              nonce={nonce}
              defer
              suppressHydrationWarning
            />
            {/*
              UpPromote-Affiliate-Basis-Code (Third-Party-Store): Queue +
              upTag-Stub + die zwei config-Werte (myshopify_domain, linker zur
              Checkout-Domain). Inert — setzt nichts auf dem Endgerät und sendet
              nichts, deshalb steht er hier ungegatet neben den anderen
              First-Party-Skripten.
              Das einwilligungspflichtige collect.js von uppromote.com steht
              BEWUSST NICHT als eigener Tag hier: ein fester Tag würde bei JEDEM
              Seitenaufruf laden, auch ohne Einwilligung. Es wird von
              <UpPromoteTracking /> unten hinter demselben Cookiebot-
              Marketing-Tor wie das Meta-Pixel nachgeladen.
            */}
            <script
              src={publicSkript('/qiblanco-uppromote-tracker.js')}
              nonce={nonce}
              defer
              suppressHydrationWarning
            />
            {/*
              GORGIAS-CHAT ENTFERNT (Christian 2026-07-31, Weichen-Korrektur):
              Auf dem deutschsprachigen DACH-Storefront läuft AI-Anna store-weit
              für ALLE Besucher; der Gorgias-Chat-Loader ist hier dauerhaft raus
              (nicht nur unterdrückt). Rollback = git revert dieses Merges;
              PUBLIC_SALESBOT_WIDGET_ORIGIN=off schaltet AI-Anna ab, bringt den
              Gorgias-Chat NICHT zurück (entfernt). Der separate US-/englische
              Store (us-qiblanco-2024) behält seinen Gorgias-Chat — anderes Repo.
              Der Gorgias CONVERT-Loader ist seit 2026-09-27 ebenfalls raus.
            */}
            {/*
              GORGIAS-MAILTO-REPLACE ENTFERNT (2026-09-09, Job
              20260909-storefront-hydrationsfehler...-prio25). Der Loader
              ersetzte mailto:-Links durch ein Gorgias-Kontaktformular. Beides
              spricht dagegen, ihn hier zu halten:
              (1) Auf DACH ist der Gorgias-Chat seit 2026-07-31 entfernt
                  (Kommentar oben) — dieser Loader ist ein Rest dieses Stacks.
              (2) Die EINZIGEN mailto:-Links dieses Shops stehen auf
                  Pflichtangaben-Seiten (Impressum, AGB, Datenschutz,
                  Widerruf). Die "Adresse der elektronischen Post" (§ 5 DDG)
                  durch ein Dritt-Webformular zu ersetzen, ist dort nicht
                  gewollt — der mailto:-Link IST die geschuldete Angabe.
              Messbar war er außerdem tot: der Abruf endet in einem
              Cloudflare-Challenge (403, cross-origin-resource-policy:
              same-origin) und damit in
              net::ERR_BLOCKED_BY_RESPONSE.NotSameOrigin. ACHTUNG, ehrlich:
              dieser 403 gilt für die bot-geprüfte Server-IP; für echte
              Besucher ist er NICHT belegt. Der Ausbau steht deshalb auf (1)
              und (2), nicht auf der Messung.
              Rückweg: git revert dieses Commits.
            */}
            {/*
              GORGIAS-CONVERT-LOADER ENTFERNT (2026-09-27, Job
              20260927-update-gorgias-aufgeben-eigenbau-und-erfahrungsseite-
              freigegeben-s02). Christian hat Gorgias am 2026-09-27
              aufgegeben (Eigenbau AI Anna); das Konto ist seit 2026-08-29
              deaktiviert. Der Loader (content.9gtb.com/loader.js) lud auf
              JEDER Seite ein 199-KB-Bundle, ohne Shop-Kennung
              (CONVERT_SHOP_NAME/REVENUE_ADDON_ID leer), ohne DOM, ohne
              Cookies — gemessen am Live-Stand, er tat nichts für uns.
              Die CSP-Einträge der Convert-Familie (9gtb.com, 9gti.com,
              gorgias-convert.com) sind in app/entry.server.jsx mit raus.
              Probe: homepage-bauer/pruefungen/probe_gorgias_convert_loader_tot.py
              Rückweg: git revert dieses Commits.
            */}
            {data?.qpxEndpoint ? (
              <script
                src={publicSkript('/qiblanco-qpx-loader.js')}
                data-qpx-src={publicSkript('/qiblanco-qpx.js')}
                data-qpx-endpoint={data.qpxEndpoint}
                nonce={nonce}
                defer
                suppressHydrationWarning
              />
            ) : null}
            {data?.qpxBasisEndpoint ? (
              // Cookielose Basis-Ebene: BEWUSST direkt (nicht über den
              // Consent-Loader) — einwilligungsfrei, setzt nichts auf dem
              // Endgerät. Ohne PUBLIC_QPX_BASIS_ENDPOINT rendert nichts.
              <script
                src={publicSkript('/qiblanco-qpx-basis.js')}
                data-qpx-basis-endpoint={data.qpxBasisEndpoint}
                nonce={nonce}
                defer
                suppressHydrationWarning
              />
            ) : null}
            {data?.smVerhaltenAktiv ? (
              // Sicherheitsmeister Verhaltens-Token (T2): first-party,
              // an ALLE Besucher identisch (Anti-Cloaking-Leitplanke).
              // Setzt genau EIN Sicherheits-Cookie (qb_vt, 24 h, kein
              // Tracking/keine ID) — als technisch notwendig markiert
              // (data-cookieconsent="ignore", Cookiebot-Auto-Modus).
              // Ohne SM_VERHALTEN=on rendert nichts.
              <script
                src="/qb-verhalten.js"
                data-cookieconsent="ignore"
                nonce={nonce}
                defer
                suppressHydrationWarning
              />
            ) : null}
          </>
        )}
        {/*
          EIGENER SALES-CHAT-ASSISTENT (s05) — BEWUSST AUSSERHALB des
          shouldLoadThirdPartyScripts-Blocks darüber.

          Jenes Gate ist `isProductionHost || enableTrackingInPreview` und
          schützt DRITT-Anbieter-Tracking (Cookiebot, Gorgias, Meta, qpx). Der
          Assistent ist unser EIGENER Dienst: er setzt im Eltern-Dokument
          keinen Cookie, liest keinen, und trägt seine Einwilligung selbst IM
          iframe (Zustimmungs-Screen vor dem ersten Modell-Aufruf, nicht vor
          dem iframe-Load). Stünde er im Gate, wäre er auf jedem Preview-Host
          und auf localhost unsichtbar — die Seite liesse sich dann vor dem
          Go-live nicht prüfen.
        */}
        {salesbotAktiv && (
          <SalesbotWidget
            origin={data.salesbotWidgetOrigin}
            nonce={nonce}
            sprache={data?.storefrontSprache}
          />
        )}
        {metaRumpf}
        {/* Setzt `data-dialog-offen` am <html>, solange eine modale Flaeche
            offen ist. Daran hängt die Unterdrueckung des Chat-Widgets in
            app.css — die Naht zwischen Storefront und qi-salesbot. Rendert
            nichts und steht deshalb bewusst ohne Bedingung hier: die
            Unterdrueckung muss auch dann greifen, wenn das Widget erst per
            Client-Navigation dazukommt. */}
        <DialogSignal />
        {/* Setzt das Attribut data-chat-deckt-kaufknopf am <html>, solange das
            geschlossene Chat-Widget einen Kaufknopf überdeckt (vierter Fall
            desselben Leitsatzes, Begründung in der Komponente). Ohne
            Bedingung aus demselben Grund wie DialogSignal. */}
        <KaufknopfChatSignal />
        <LoadingBar />
        <AppleStilImKopf.Provider value={rechtsseitenStil.length > 0}>
          {data ? (
            <AnalytikNachHydration data={data} filmSeite={filmSeite}>
              {children}
            </AnalytikNachHydration>
          ) : (
            children
          )}
        </AppleStilImKopf.Provider>
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

/**
 * React #421: Shopifys Analytik startet erst, wenn jede Suspense-Grenze der Hülle hydriert ist.
 *
 * REGEL VON REACT 18.3.1 (updateDehydratedSuspenseComponent): eine noch nicht hydrierte Grenze,
 * die ein Update aus einem Vorfahren sieht, wird verworfen und im Client neu gebaut; außerhalb
 * einer Transition meldet React dabei #421. Ein geänderter Kontextwert markiert JEDE solche
 * Grenze unter seinem Provider, auch ohne Leser darin. Vier hängen hier an gestreamten Daten:
 * Warenkorb-Schublade, Anmeldestand, Warenkorb-Zähler, Fuß.
 *
 * DAS AUSLÖSENDE UPDATE steht in fremdem Code. `Analytics.Provider` (@shopify/hydrogen) führt
 * `Promise.resolve(shop).then(setShop)` aus, danach Warenkorb, Ladezustand und Einwilligung:
 * alles Zustandswechsel außerhalb jeder Transition, jeder mit neuem Kontextwert. Kommt `shop`,
 * bevor alle vier Grenzen fertig sind, fallen sie um. Das trifft Wiederkehrer, weil bei ihnen die
 * gespeicherte Wahl `montieren` sofort wahr macht. Ein `startTransition` nur um unser eigenes
 * `setHydriert` (Stand F-2372) reichte nicht: es umschließt das Prop, nicht Hydrogens `setShop`.
 *
 * DIE LÖSUNG: `HuelleHydriert` wechselt in derselben Transition wie `hydriert` und markiert damit
 * selbst alle Grenzen. In einer Transition wartet React dann, statt zu verwerfen: es committet
 * `hydriert` erst, wenn die Grenzen hydriert sind. Erst dieser Commit reicht `shop` weiter. Der
 * Kontext braucht darum keinen Leser; ohne ihn ist der Fehler zurück.
 *
 * `seitengeruest` hält die Element-Identität des Seitenaufbaus fest: sonst bekämen die Grenzen
 * frische Props, die andere Hälfte derselben React-Bedingung.
 *
 * TRACKING: Shopifys Analytik beginnt erst nach der Warenkorb-Antwort und kennt dann nur die Seite,
 * auf der der Besucher gerade steht. Klickt er vorher weiter, reicht `EinstiegSeitenaufruf` den
 * Seitenaufruf der Einstiegsseite nach. Nicht nachgereicht werden ihre Produkt-, Such- und
 * Kategorieansicht sowie Seiten zwischen Einstieg und Start der Analytik.
 * Probe: homepage-bauer/pruefungen/probe_r421_datenstrom.py (shared-state); FEHLER-DB F-2372.
 * Dieselbe Bauform trägt crystal-cacao.com in seiner laden-eigenen root.jsx.
 */
const HuelleHydriert = createContext(false);

/**
 * Trägt die aktuelle Route das Merkmal `handle.filmSeite`? Dann rendert das
 * Layout nur den Film: kein Shop-Kopf, kein Ankündigungsband, kein Fuß, kein
 * Chat-Assistent (Christian 27.10.2026 zu den Qi-Alpha-Landingpages, Z275–Z279:
 * „Und AI Anna und das normale banner muss komplett weg“; Z258: „Die Seite muss
 * hier aufhören.“). Aus den Matches, damit es bei Client-Navigation stimmt
 * (Begründung wie bei salesbotWidget in Layout).
 * @param {Array<{handle?: {filmSeite?: boolean}}>} matches
 */
export function istFilmSeite(matches) {
  return (matches || []).some((match) => match?.handle?.filmSeite === true);
}

function AnalytikNachHydration({data, filmSeite = false, children}) {
  const [hydriert, setHydriert] = useState(false);

  useEffect(() => {
    startTransition(() => setHydriert(true));
  }, []);
  // Shopify-Analytik erst nach der Wahl (Einwilligungs-Scan s03, 2026-11-01):
  // ohne `shop` montiert der Provider ShopifyAnalytics nicht, also weder
  // _shopify_analytics/_marketing noch _shopify_y/_s noch monorail vor der Wahl.
  // Begründung, Region-Regel und Rückweg in lib/shopify-tracking-tor.js.
  const shopifyTor = useShopifyTrackingTor();
  // Neue Identität, sobald `tracken` wechselt: der Provider bewertet `publish` nur neu, wenn sich
  // eine seiner Abhängigkeiten ändert. So gehen die Ansichten der Seite, auf der gewählt wurde,
  // einmal nach, statt verloren zu gehen (gemessen 2026-11-04, lib/shopify-tracking-tor.js).
  const torDaten = useMemo(() => ({}), [shopifyTor.tracken]);

  const seitengeruest = useMemo(
    () =>
      filmSeite ? (
        // Film-Seite: nur der Film, ohne Kopf, Band, Fuß und Seiten-Asides
        // (Begründung bei istFilmSeite). Stil: the-alpha-premium.css.
        <main data-film-seite="">{children}</main>
      ) : (
        <PageLayout {...data}>
          <KassenRueckkehrLeiste cart={data.cart} />
          {children}
        </PageLayout>
      ),
    [data, filmSeite, children],
  );

  return (
    <Analytics.Provider
      cart={data.cart}
      shop={hydriert && shopifyTor.montieren ? data.shop : null}
      consent={data.consent}
      canTrack={shopifyDarfTracken}
      customData={torDaten}
    >
      {/*
        EU-Gewaehrleistungs-Mitteilung (VO (EU) 2025/1960, ab
        27.09.2026): HIER STEHT BEWUSST NICHTS MEHR.
        Elina EL-20260901-3fb38a2a: der Overlay-Baustein und der
        Trigger-Link duerfen NICHT im globalen Seitengeruest und nicht
        in der Footer-Komponente liegen, sondern ausschließlich dort,
        wo ein Produkt gekauft werden kann. Das Overlay bringt seit dem
        2026-09-06 die Mitteilung SELBST mit
        (EuGewaehrleistungsHinweis in EuGewaehrleistungsLabel.jsx) --
        es gibt darum keine Stelle mehr, an der es global montiert
        werden müsste, und keine Route, die man vergessen kann.
      */}
      {/*
        Kassen-Rückkehr-Leiste (Job 20261007-ep-startseite-kassen-
        rueckkehrer-leiste, GS-090): erstes Kind von <main>, also unter
        dem fixierten Kopf (main trägt dessen Höhe als padding-top).
        Sie entscheidet selbst im Client, ob sie erscheint (Einstieg auf
        / oder /pages/start-b, Referrer checkout.*, Warenkorb nicht leer)
        und steht deshalb ohne Bedingung hier: identisch in beiden Armen
        von start-e1-gs081. Begründung in der Komponente.
      */}
      <HuelleHydriert.Provider value={hydriert}>
        {seitengeruest}
      </HuelleHydriert.Provider>
      <EinstiegSeitenaufruf />
      {(data.isProductionHost || data.enableTrackingInPreview) && (
        <>
          <MetaPixel />
          {/*
            Meta-Pixel-Ereignis je LP-Abschnitt (GS-076): nur /pages/*, nur
            mit ausdrücklicher Cookiebot-Marketing-Einwilligung, Schalter
            aus|schatten|an in app/lib/meta-abschnitt.js.
          */}
          <MetaAbschnittPixel />
          <QpxCommerce />
          {/*
            UpPromote-Affiliate-Tracking: lädt collect.js nach und gibt
            cart_updated für den Auto-Rabatt weiter. Steht bewusst HIER im
            selben Production/Preview-Gate wie Meta/qpx und trägt sein
            Cookiebot-Marketing-Tor zusätzlich in sich (importiert aus
            MetaPixel.jsx).
          */}
          <UpPromoteTracking />
        </>
      )}
    </Analytics.Provider>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary() {
  const error = useRouteError();
  let errorMessage = 'Unknown error';
  let errorStatus = 500;

  if (isRouteErrorResponse(error)) {
    errorMessage = error?.data?.message ?? error.data;
    errorStatus = error.status;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  }

  // 404 ist seit dem Catch-All-Umbau (Auftrag 20260720-ads-lpa-s02-
  // catchall-404) der Regelfall für unbekannte Pfade — freundlicher
  // deutscher Textblock statt "Oops" (bewusst klein, kein Redesign).
  if (errorStatus === 404) {
    return (
      <div className="route-error">
        <h1>Seite nicht gefunden</h1>
        <p>Diese Seite existiert leider nicht oder ist umgezogen.</p>
        <p>
          <a href="/">Zur Startseite</a>
        </p>
      </div>
    );
  }

  return (
    <div className="route-error">
      <h1>Hoppla</h1>
      <h2>{errorStatus}</h2>
      {errorMessage && (
        <fieldset>
          <pre>{errorMessage}</pre>
        </fieldset>
      )}
    </div>
  );
}

/** @typedef {LoaderReturnData} RootLoader */

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @typedef {import('react-router').ShouldRevalidateFunction} ShouldRevalidateFunction */
/** @typedef {import('react-router').HeadersFunction} HeadersFunction */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */

/**
 * Währungen des Shops für die Auswahl im Kopf/Fuß (Job 20261122-prio1-shop-
 * design-header-...). @inContext: die aktive Währung folgt dem Markt-Land.
 */
const LOKALISIERUNG_QUERY = `#graphql
  query KopfLokalisierung($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    localization {
      country {
        isoCode
        currency {
          isoCode
          symbol
        }
      }
      availableCountries {
        isoCode
        currency {
          isoCode
          symbol
        }
      }
    }
  }
`;
