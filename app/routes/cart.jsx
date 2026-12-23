import {useLoaderData} from 'react-router';
import {CartForm} from '@shopify/hydrogen';
import {data, redirectDocument} from 'react-router';
import {CartMain} from '~/components/CartMain';
import {ZweifelBeleg} from '~/components/reusables/ZweifelBeleg';
import {EuGewaehrleistungsHinweis} from '~/components/EuGewaehrleistungsLabel';
import zweifelStyles from '~/styles/zweifel-beleg.css?url';
import cartSeiteStyles from '~/styles/cart-seite.css?url';
import {persistAttributionOnCartResult} from '~/lib/cart-attribution.server';
import {
  bindeQiMasterAddons,
  bindeReservierungsCode,
} from '~/lib/qi-master-addons.server';
import {begrenzeAngebot} from '~/lib/angebot-limit.server';
import {
  kakaoCodeAktionWirkt,
  kakaoPackungenEingabe,
  legeKakaoSetZeile,
} from '~/lib/kakao-set-zeile.server';
import {weihnachtsspecialZeitAktiv} from '~/crystal-spiegel/lib/weihnachtsspecial';
import {noindexMeta} from '~/lib/seo';
import {bindeRatenanteil} from '~/lib/qi-alpha-teilzahlung';
import {appleSeiteLaden} from '~/lib/apple-seiten';
import {AppleSeite} from '~/components/apple-seite/AppleSeite';
import {AppleAnna} from '~/components/apple-seite/AppleSektionen';
import warenkorbAppleStyles from '~/styles/warenkorb-apple.css?url';
import {bfDealCodesNachHinzufuegen} from '~/components/black-friday-2026/bf-deal-codes.server';
import {
  neuanlageGescheitert,
  offenerRabatt,
  permalinkTeil,
  rueckfallAn,
  rueckfallKorbUrl,
  rueckfallUrl,
  RUECKFALL_KOPF,
} from '~/lib/kassen-rueckfall.server';
import {
  FEHLER_KOPF,
  fehlerAlsDaten,
  fehlerKopfwert,
} from '~/lib/cart-fehlertext.server';
import {
  EREIGNIS_KOPF,
  sendeRueckfallEreignisse,
  sitzungAusFormular,
} from '~/lib/rueckfall-ereignisse.server';

/**
 * Route-gebundenes Stylesheet (Muster mm-lp.css): die vier Regeln von
 * `.qb-zweifel` gehören NICHT in die globale app.css — dort hängen 45 Seiten
 * dran, sechs davon mit offenen Formate-Befunden, und der Deploy dieser
 * Änderung wäre an eine fremde Bestandsschuld gekettet gewesen.
 */
export function links() {
  return [
    {rel: 'stylesheet', href: zweifelStyles},
    // Desktop-Layout der SEITE (zwei Spalten ab 1024 px, Vorgang
    // EL-20260901-72b39956). Aus demselben Grund route-gebunden wie die Zeile
    // darüber: die Regeln gelten für genau diese Route, und app.css hätte
    // über 40 fremde Seiten samt ihrer offenen Messschuld mit in den Deploy
    // gezogen. Der Drawer erbt daraus nichts — alle Regeln hängen an
    // `.cart-page-inner`, das nur die Seite trägt.
    {rel: 'stylesheet', href: cartSeiteStyles},
  ];
}

/**
 * @type {MetaFunction}
 */
export const meta = () => {
  // Stand vorher: `Hydrogen | Cart` — der Vorgabewert des Hydrogen-Starters. Er
  // stand englisch UND mit dem Namen des Frameworks im Browser-Tab und in der
  // Google-Trefferzeile der deutschen Storefront. Das Muster hier ist das der
  // übrigen Routen (agb, datenschutz, pages.$handle, partner): "<Seite> | Qi Blanco".
  //
  // noindex (s04, 2026-08-26): der Warenkorb ist ein Zustand, keine Seite. Sein
  // Inhalt ist je Besucher verschieden und für einen Bot immer leer — live
  // gemessen liefert `/cart` „Dein Warenkorb ist zurzeit leer!". Er steht
  // folgerichtig auch nicht in der Sitemap. Deshalb noindex und BEWUSST KEIN
  // canonical: beides zugleich wären widersprüchliche Signale (dieselbe Regel
  // wie in `pages.uebersicht.jsx`).
  return [{title: 'Warenkorb | Qi Blanco'}, noindexMeta()];
};

/**
 * BEWUSST OHNE X-Robots-Tag — die einzige Stelle, an der von Hausmuster D-006
 * („Gurt und Hosenträger", zwei unabhängige noindex-Signale) abgewichen wird.
 *
 * GRUND, und er ist ein Kaufweg-Risiko, kein Geschmack: dieser Export reicht
 * `actionHeaders` durch, und darin liegen die `Set-Cookie`-Header der
 * Warenkorb-Mutationen (Cart-Id). `Set-Cookie` ist der eine Header, der
 * mehrfach vorkommen darf; ein `new Headers(actionHeaders)` zum Hinzufügen des
 * X-Robots-Tags kann diese Mehrfachwerte je nach Runtime zu einem einzigen
 * zusammenfalten — der Warenkorb verlöre dann seine Identität. Das Risiko steht
 * in keinem Verhältnis zum Gewinn: das robots-meta oben wirkt für jeden Bot,
 * der den head parst, und `/cart` steht in keiner Sitemap.
 * @type {HeadersFunction}
 */
export const headers = ({actionHeaders}) => actionHeaders;

/**
 * @param {ActionFunctionArgs}
 */
export async function action({request, context}) {
  const {cart, env, storefront} = context;

  const formData = await request.formData();

  const {action, inputs} = CartForm.getFormInput(formData);

  if (!action) {
    throw new Error('No action provided');
  }

  let status = 200;
  let result;
  let kakaoCodeWirkt = false;

  switch (action) {
    case CartForm.ACTIONS.LinesAdd: {
      const hatteKorb = Boolean(cart.getCartId());
      result = await cart.addLines(inputs.lines);
      const discountCode =
        typeof inputs.discountCode === 'string' ? inputs.discountCode.trim() : '';
      const clearDiscountCodes = inputs.clearDiscountCodes === true;

      // BF-Deal (Elina EL-20261112-5c71f6ff): der Knopf der Deal-Seite schickt nur
      // die Deal-Kennung; die Codes setzt allein der Server dazu, zu den schon
      // vorhandenen (Deals sind kombinierbar).
      const bfDealId = typeof inputs.bfDeal === 'string' ? inputs.bfDeal : '';

      // KASSEN-RÜCKFALL (Notfall 27.11.2026, lib/kassen-rueckfall.server.js):
      // scheitert die NEUANLAGE (Kunde ohne Warenkorb), geht der Kauf über den
      // nativen Kassenweg von Shopify weiter, mit denselben Zeilen und Codes,
      // statt mit einem leeren Warenkorb zu enden.
      if (!hatteKorb && rueckfallAn(env) && neuanlageGescheitert(result)) {
        const rueckfallZeilen = permalinkTeil(inputs.lines);
        if (rueckfallZeilen) {
          const dealCodes = bfDealId ? bfDealCodesNachHinzufuegen([], bfDealId) ?? [] : [];
          const codes = discountCode ? [discountCode] : dealCodes;
          const offen = codes.length ? '' : offenerRabatt(request);
          // Zuerst ein echter Korb über die Storefront API (öffentlicher
          // Token); der Permalink kennt nur Online-Store-Varianten (410).
          let angelegterKorb = null;
          const korbZiel = await rueckfallKorbUrl({
            zeilen: inputs.lines,
            codes: offen ? [offen] : codes,
            request,
            env,
            land: storefront?.i18n?.country,
            sprache: storefront?.i18n?.language,
            beiKorb: (korb) => {
              angelegterKorb = korb;
            },
          });
          // Warenkorb- und Kassen-Ereignis, die der Browser auf diesem Weg
          // nicht senden kann (lib/rueckfall-ereignisse.server.js). Läuft im
          // Hintergrund, die Weiterleitung wartet nicht darauf.
          const ereignisse = sendeRueckfallEreignisse({
            request,
            context,
            weg: korbZiel ? 'korb-kaufknopf' : 'kaufknopf',
            zeilen: inputs.lines,
            korb: korbZiel ? angelegterKorb : null,
            sitzung: sitzungAusFormular(formData),
          });
          if (korbZiel) {
            return redirectDocument(korbZiel, {
              headers: {
                [RUECKFALL_KOPF]: 'korb-kaufknopf',
                [EREIGNIS_KOPF]: String(ereignisse.anzahl),
                // Wortlaut der Storefront-API auch am Rückfall lesbar (F-3008).
                ...(fehlerKopfwert(result)
                  ? {[FEHLER_KOPF]: fehlerKopfwert(result)}
                  : {}),
              },
            });
          }
          return redirectDocument(
            rueckfallUrl({
              zeilen: rueckfallZeilen,
              codes: offen ? [offen] : codes,
              request,
              env,
            }),
            {
              headers: {
                [RUECKFALL_KOPF]: 'kaufknopf',
                [EREIGNIS_KOPF]: String(ereignisse.anzahl),
                // Wortlaut der Storefront-API auch am Rückfall lesbar (F-3008).
                ...(fehlerKopfwert(result)
                  ? {[FEHLER_KOPF]: fehlerKopfwert(result)}
                  : {}),
              },
            },
          );
        }
      }

      if (discountCode && result?.cart?.totalQuantity > 0) {
        result = await cart.updateDiscountCodes([discountCode]);
      } else if (clearDiscountCodes && result?.cart?.totalQuantity > 0) {
        result = await cart.updateDiscountCodes([]);
      } else if (bfDealId && result?.cart?.totalQuantity > 0) {
        // Die Antwort von addLines (CART_MUTATE_FRAGMENT) trägt KEINE
        // discountCodes: die vorhandenen Codes der anderen Deals erst aus dem
        // Warenkorb lesen, sonst ersetzt jeder neue Deal die vorigen
        // (Vorschau-Klick 12.11.: nach Kakao fiel BF26-PRO weg).
        const aktuell = await cart.get();
        const codes = bfDealCodesNachHinzufuegen(
          (aktuell?.discountCodes ?? []).map((c) => c.code),
          bfDealId,
        );
        if (codes) result = await cart.updateDiscountCodes(codes);
      }
      break;
    }
    case CartForm.ACTIONS.LinesUpdate:
      // Stepper einer Kakao-Set-Zeile: Menge in Packungen (kakao-set-zeile.server.js).
      result = await cart.updateLines(
        await kakaoPackungenEingabe({storefront, inputs, cart}),
      );
      break;
    case CartForm.ACTIONS.LinesRemove:
      result = await cart.removeLines(inputs.lineIds);
      break;
    case CartForm.ACTIONS.DiscountCodesUpdate: {
      const formDiscountCode = inputs.discountCode;

      // User inputted discount code
      const discountCodes = formDiscountCode ? [formDiscountCode] : [];

      // Combine discount codes already applied on cart
      discountCodes.push(...inputs.discountCodes);

      kakaoCodeWirkt = await kakaoCodeAktionWirkt({
        cart,
        storefront,
        codes: discountCodes,
        aktion: weihnachtsspecialZeitAktiv(),
      });
      result = await cart.updateDiscountCodes(discountCodes);
      break;
    }
    case CartForm.ACTIONS.GiftCardCodesUpdate: {
      const formGiftCardCode = inputs.giftCardCode;

      // User inputted gift card code
      const giftCardCodes = formGiftCardCode ? [formGiftCardCode] : [];

      // Combine gift card codes already applied on cart
      giftCardCodes.push(...inputs.giftCardCodes);

      result = await cart.updateGiftCardCodes(giftCardCodes);
      break;
    }
    case CartForm.ACTIONS.BuyerIdentityUpdate: {
      result = await cart.updateBuyerIdentity({
        ...inputs.buyerIdentity,
      });
      break;
    }
    default:
      throw new Error(`${action} cart action is not defined`);
  }

  // Persönlicher Link mit Rabatt (Christian 02.11.2026): sein Code gilt allein
  // und kommt vor den Bindungen in den Warenkorb, die Rabattcodes lesen.
  result = await bindeReservierungsCode({cart, action, inputs, result});

  // Qi-Alpha-Ratenanteil (geteilte Zahlung) steht nie im Sitzungs-Warenkorb:
  // er gehört allein in den Schritt-1-Warenkorb des Permalinks (Großjob
  // 20261028-qi-alpha-teilzahlung-waechter-zweite-linie-v3, s02; Folgejob
  // 20261029-qi-alpha-ratenanteil-schritt1-ueberschreibt-sitzungskorb). Ein
  // POST mit der Variante legte in CH 9.423 CHF an, in DE mit Menge 3
  // 30.000 € (K3-Gegenprüfung P2, B4); Ware neben dem Ratenanteil ergab eine
  // Kasse über 27.018 € statt 17.018 €. Liest nur nach, wenn die Aktion den
  // Ratenanteil bringen kann, eine Menge über 1 setzt oder der Warenkorb ein
  // Schritt-1-Merkmal trägt (lib/qi-alpha-teilzahlung.js).
  result = await bindeRatenanteil({
    cart,
    action,
    inputs,
    result,
    land: storefront?.i18n?.country,
  });

  // Das Einführungsangebot liegt höchstens einmal im Warenkorb (Großjob
  // 20261017 kakao-unter-herstellkosten, s02). Vor der Kakao-Normalform, die
  // das Angebot als fremde Kakao-Zeile mitliest.
  result = await begrenzeAngebot({cart, action, result});

  // Qi-Master-Add-ons hängen am Qi Master: ohne ihn fallen sie mit, eine
  // Wunschnummer steht höchstens einmal im Warenkorb (Christian 2026-09-24).
  // Liest nach jeder Zeilen-Aktion nach (eine Cart-Query) und erkennt Add-ons
  // am Produkt, nie am Zeilen-Merkmal des Clients.
  result = await bindeQiMasterAddons({cart, action, result});

  // 2 oder 3 Packungen einer Kakao-Sorte liegen als Set-Zeile im Warenkorb,
  // damit ein Partnercode neben dem Staffelpreis greift (Großjob 20260929
  // partnercodes x Sets, s03). Liest nach jeder Zeilen-Aktion nach.
  result = await legeKakaoSetZeile({
    cart,
    storefront,
    env,
    action,
    result,
    codeWirkt: kakaoCodeWirkt,
    aktion: weihnachtsspecialZeitAktiv(),
    geaendert: inputs.lines,
  });

  result = await persistAttributionOnCartResult({cart, request, env, result});

  const cartId = result?.cart?.id;
  const headers = cartId ? cart.setCartId(result.cart.id) : new Headers();
  const {cart: cartResult, errors, warnings} = result;

  const redirectTo = formData.get('redirectTo') ?? null;
  if (typeof redirectTo === 'string') {
    status = 303;
    headers.set('Location', redirectTo);
  }

  // Fehler als schlichte Objekte: Error-Instanzen ersetzt React Router in der
  // Produktions-Antwort durch "Unexpected Server Error", und der Wortlaut der
  // Storefront-API war bei den Ausfällen am 18.11. und 27.11. verloren
  // (F-3008, lib/cart-fehlertext.server.js). Gleiche Länge, gleiche Semantik.
  return data(
    {
      cart: cartResult,
      errors: fehlerAlsDaten(errors),
      warnings,
      analytics: {
        cartId,
      },
    },
    {status, headers},
  );
}

/**
 * @param {LoaderFunctionArgs}
 */
export async function loader({context}) {
  // Apple-Fassung (Grossjob apple-niveau s12-r5): der Loader liefert den
  // Warenkorb jetzt als Feld `cart` neben `appleSeite`. Gelesen wird er nur
  // hier: alle useRouteLoaderData-Leser im Repo lesen 'root', die
  // CartForm-Fetcher lesen die action (unverändert `{cart, errors, …}`).
  const cart = await context.cart.get();
  return {cart, appleSeite: appleSeiteLaden(context, 'cart')};
}

export default function Cart() {
  /** @type {LoaderReturnData} */
  const {cart, appleSeite} = useLoaderData() ?? {};
  if (!appleSeite?.an || !appleSeite.seite) return <WarenkorbSeite cart={cart} />;
  // Nur Typografie und Farbe der SEITE (warenkorb-apple.css, Scope
  // [data-apple-seite='cart']). Der Drawer liegt außerhalb dieses Scopes und
  // bleibt unberührt, Zeilen, Summe und Kassenknopf sind dieselben wie in C.
  return (
    <>
      <link rel="stylesheet" href={warenkorbAppleStyles} />
      <AppleSeite seite={appleSeite.seite}>
        <WarenkorbSeite cart={cart} />
        <AppleAnna />
      </AppleSeite>
    </>
  );
}

function WarenkorbSeite({cart}) {

  // `.cart` ist der SEITENRAHMEN (Shop-Breite, Seitenabstand), `.cart-page-inner`
  // die INHALTSSPALTE in Drawer-Geometrie. Zwei Ebenen, weil beides verschiedene
  // Aufgaben hat: der Rahmen bindet die Seite an das Breitensystem des Shops, die
  // Spalte hält Label und Betrag beieinander. Die Überschrift steht MIT in der
  // Spalte — stünde sie im Rahmen, begänne sie 470 px links von der Produktzeile.
  return (
    <div className="cart">
      <div className="cart-page-inner">
        {/* Stand vorher: <h1>Cart</h1> — englisch auf der deutschen Storefront,
            während der Drawer daneben korrekt "Warenkorb" sagt. Bleibt bewusst
            ein <h1> (genau eine Hauptüberschrift je Seite) und behält damit die
            h1-Skala des Shops; der Drawer nutzt <h3>, weil er ein Dialog ist. */}
        <h1>Warenkorb</h1>
        <CartMain layout="page" cart={cart} />
        {/*
          GESETZLICHE GEWÄHRLEISTUNG — Pflichtmitteilung nach Anhang I
          VO (EU) 2025/1960 (anwendbar ab 27.09.2026).

          WARUM SIE HIER STEHT UND SEIT WANN SIE FEHLTE: der Warenkorb ist
          eine Kauffläche (probe_live_pdp.py, ZUSATZ_PFADE), trug die
          Mitteilung aber nie selbst — sie kam über den Footer-Link, der im
          globalen Seitengerüst hing. Mit dessen Rückstellung am 2026-09-06
          (Elina EL-20260901-3fb38a2a) verlor /cart die Mitteilung ersatzlos
          und STILL: die Seite antwortet weiter HTTP 200. Gemessen am
          2026-09-07: 13 Produktseiten trugen sie, /cart als einzige nicht.

          WARUM IN DER ROUTE UND NICHT IN CartMain: dieselbe Begründung wie
          bei ZweifelBeleg zwei Zeilen tiefer — CartMain rendert auch den
          Drawer. Und eine gemeinsam genutzte Komponente zöge über die
          globale Kette fremde Formate-Bestandsschuld in den Deploy; genau
          das war Elinas ausdrückliche Auflage am 2026-09-01. Eine Route ist
          der einzige Ort, der beides erfüllt.
        */}
        <EuGewaehrleistungsHinweis />
        {/* Der zweite Zweifelort, und der späteste: hier entscheidet er sich.
            Die Zeile steht in der Route und NICHT in CartMain, weil CartMain
            auch den Drawer rendert — dort wäre sie ein Ausgang aus einem
            Dialog, der gerade zum Kauf führen soll. Auf der Warenkorb-SEITE
            ist sie ein Angebot, auf dem Weg zur Kasse wäre sie eine
            Ablenkung. Sie steht NACH der Summe: wer schon entschieden hat,
            liest sie gar nicht erst. */}
        <ZweifelBeleg text="Noch unsicher, ob das wirkt? Lies die Studien im Volltext — mit Original-PDF, und urteile selbst." />
      </div>
    </div>
  );
}

/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('@shopify/hydrogen').CartQueryDataReturn} CartQueryDataReturn */
/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @typedef {import('react-router').ActionFunctionArgs} ActionFunctionArgs */
/** @typedef {import('react-router').HeadersFunction} HeadersFunction */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
/** @typedef {import('react-router').SerializeFrom<typeof action>} ActionReturnData */
