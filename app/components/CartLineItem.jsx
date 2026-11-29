import {Fragment} from 'react';
import {CartForm, Image} from '@shopify/hydrogen';
import {useVariantUrl} from '~/lib/variants';
import {Link} from 'react-router';
import {ProductPrice} from './ProductPrice';
import {useAside} from './Aside';
import {getCartLinePriceDisplayExact} from '~/lib/cart-display-pricing';
import {warenkorbTitel, warenkorbUnterzeile} from '~/lib/vorbestellung';
import {useMarktLand} from '~/lib/markt-land';
import {addonZeile, mengeFest} from '~/lib/qi-master-addons';
import {kakaoSetArt} from '~/lib/kakao-set-zeile';
import {
  gratisWert,
  vorteilJeAlphaText,
  vorteilJeStueck,
  wunschnummerGratisText,
} from '~/lib/qi-alpha-reservierung';
import {formatPreis, streichAnzeige} from '~/lib/markt-pricing';
import {PreisMitStreich, streichWennHoeher} from '~/components/reusables/PreisMitStreich';
import {mitMarkeR} from '~/components/reusables/MarkeR';
/**
 * A single line item in the cart. It displays the product image, title, price.
 * It also provides controls to update the quantity or remove the line item.
 * @param {{
 *   layout: CartLayout;
 *   line: CartLine;
 * }}
 */
export function CartLineItem({layout, line}) {
  const marktLand = useMarktLand();
  const {id, merchandise, isOptimistic} = line;
  // Eine Zeile ohne `product` (optimistische Zeile einer Variante ohne
  // Produktbezug) darf den Warenkorb nie zum Absturz bringen (Christian
  // 25.10.2026: „Application Error … reading 'handle'“).
  const {product, title, image} = merchandise ?? {};
  const selectedOptions = merchandise?.selectedOptions ?? [];
  const lineItemUrl = useVariantUrl(product?.handle ?? '', selectedOptions);
  const {close} = useAside();
  // Cent-genau statt Ganz-Euro-Rundung (aiceo:digest54:p3, Option c,
  // 2026-09-10): der Warenkorb zeigte 53,- bei 53,21 Kassenbelastung.
  const displayPrice = getCartLinePriceDisplayExact(line, marktLand);
  // Qi Alpha und seine Add-ons stehen wie in der Kasse: Name, darunter klein
  // die zweite Zeile (Vorbestellung bzw. Kettenlänge), die Nummer in einer
  // Zeile mit dem Namen (Christian 27.10.2026; Wortlaut in den libs).
  const addon = addonZeile(line);
  const vorbestellungZeile = warenkorbUnterzeile(line);
  const unterzeilen =
    addon?.unterzeilen ?? (vorbestellungZeile ? [vorbestellungZeile] : null);
  // Persönlicher Link mit Rabatt (Christian 02.11.2026): „es soll eben gezeigt
  // werden, dass die Wunschnummer im Wert von 2.000 Euro gratis ist.“
  const waehrung = line?.cost?.totalAmount?.currencyCode || 'EUR';
  const betrag = (wert) => formatPreis(wert, waehrung, 'cart-cent');
  const wertGratis = addon ? gratisWert(line) : null;
  const vorteil = addon ? null : vorteilJeStueck(line);
  // STREICHPREIS IM WARENKORB (Christian 29.11.2026: „überall da, wo der Preis vom
  // QiOne 2 Pro gezeigt wird“): nur wenn die Variante einen höheren Vergleichspreis
  // gepflegt hat. Vergleichspreis je Stück auf derselben Satz-Achse wie die Seite
  // (streichAnzeige), mal Menge; ohne ihn bleibt die Zeile wie bisher (ProductPrice).
  const vergleich = merchandise?.compareAtPrice;
  const vergleichHoeher =
    vergleich &&
    merchandise?.price &&
    Number.parseFloat(vergleich.amount) >
      Number.parseFloat(merchandise.price.amount) + 0.005;
  const streichJeStueck = vergleichHoeher
    ? streichAnzeige(vergleich, product?.handle, marktLand)
    : null;
  const zeilenBetrag = Number.parseFloat(displayPrice.price.amount);
  const zeilenStreich =
    streichJeStueck != null && zeilenBetrag > 0 && !wertGratis
      ? streichWennHoeher(
          betrag(zeilenBetrag),
          betrag(streichJeStueck * (line?.quantity || 1)),
        )
      : null;

  return (
    <li
      key={id}
      className={`cart-line ${isOptimistic ? 'cart-line--pending' : ''}`}
    >
      {/* Shimmer overlay */}
      {isOptimistic && <div className="shimmer-overlay"></div>}

      {image && (
        <Image
          alt={title}
          aspectRatio="1/1"
          data={image}
          height={100}
          loading="lazy"
          width={100}
        />
      )}

      <div>
        <Link
          prefetch="intent"
          to={lineItemUrl}
          onClick={() => {
            if (layout === 'aside') close();
          }}
        >
          <p>
            {/* Vorbestellungen tragen im Warenkorb ihren eigenen Titel,
                alles andere den Produkttitel. Quelle ist ~/lib/vorbestellung —
                dieselbe, aus der CartSummary den Lieferhinweis zieht; der
                Wortlaut steht dort und bewusst nicht hier. */}
            {/* ® klein hochgestellt (Christian 28.10.2026 Z1/Z14), wie auf
                der Produktseite: mitMarkeR setzt jedes „®“ als <sup>. */}
            <strong>{mitMarkeR(addon?.titel || warenkorbTitel(line))}</strong>
            {(unterzeilen ?? []).map((zeile) => (
              <Fragment key={zeile}>
                <br />
                <small>{zeile}</small>
              </Fragment>
            ))}
          </p>
        </Link>
        {/* Nie "0 €" (Register F-056): eine Zeile, die der Server noch nicht
            bestätigt hat (isOptimistic), trägt noch keinen Preis. Bis dahin
            steht ein Platzhalter in Preishöhe da, damit nichts springt. */}
        {zeilenStreich ? (
          <div className="product-price" data-qb-preis="">
            <PreisMitStreich
              preis={betrag(zeilenBetrag)}
              streich={zeilenStreich}
            />
          </div>
        ) : parseFloat(displayPrice.price.amount) > 0 ? (
          <ProductPrice
            price={displayPrice.price}
            taxRate={displayPrice.taxRate}
            centGenau
          />
        ) : wertGratis ? (
          <div className="product-price" data-warenkorb-gratis="">
            <span>
              <s>{betrag(wertGratis)}</s> {betrag(0)}
            </span>
          </div>
        ) : (
          <div className="product-price" aria-hidden="true">
            &nbsp;
          </div>
        )}
        {wertGratis ? (
          <p className="warenkorb-vorteil">
            {wunschnummerGratisText(betrag(wertGratis))}
          </p>
        ) : null}
        {vorteil ? (
          <p className="warenkorb-vorteil" data-warenkorb-vorteil="">
            {vorteilJeAlphaText(betrag(vorteil))}
          </p>
        ) : null}
        <ul>
          {(unterzeilen ? [] : selectedOptions).map((option) =>
            option.value !== 'Default Title' ? (
              <li key={option.name}>
                <small>
                  {option.name}: {option.value}
                </small>
              </li>
            ) : (
              <li key={option.name}></li>
            )
          )}
        </ul>
        <CartLineQuantity line={line} />
      </div>
    </li>
  );
}
/**
 * Provides the controls to update the quantity of a line item in the cart.
 * These controls are disabled when the line item is new, and the server
 * hasn't yet responded that it was successfully added to the cart.
 * @param {{line: CartLine}}
 */
function CartLineQuantity({line}) {
  if (!line || typeof line?.quantity === 'undefined') return null;
  const {id: lineId, quantity, isOptimistic} = line;
  // Eine Kakao-Set-Zeile (Menge 1) trägt 2 oder mehr Packungen. Der Zähler
  // zeigt BUNDLES, nicht Packungen (Christian 24.11.2026: „Du zählst 2 Tüten
  // Kakao, aber oben schreibst du zweimal Awake rein. Das ist verwirrend für
  // den Kunden. Also es ist ja nur ein Bundle dann.“). Plus und Minus bewegen
  // ein ganzes Bundle. An den Server geht weiter die Packungszahl
  // (kakaoPackungen, Bundles x Set-Größe); er legt die Zeile danach selbst
  // auf Set oder Einzelpackung (lib/kakao-set-zeile.server.js), BF-Zeilen
  // bleiben dasselbe Set (bfDealSetMenge). Preise unverändert.
  const handle = line.merchandise?.product?.handle;
  // Wunschnummer und Kette (Gold oder inklusive Stahl) gehören zum Qi Alpha,
  // je Gerät eine (Christian 01.11.2026). Keine Mengen-Knöpfe, nur Entfernen;
  // die Menge hält die Warenkorb-Action (lib/qi-master-addons.server.js).
  if (mengeFest(handle)) {
    return (
      <div className="cart-line-quantity">
        <CartLineRemoveButton lineIds={[lineId]} disabled={!!isOptimistic} />
      </div>
    );
  }
  const set = kakaoSetArt(handle);
  const menge = quantity;
  const prevQuantity = set
    ? Math.max(0, quantity - 1) * set.packungen
    : Number(Math.max(0, quantity - 1).toFixed(0));
  const nextQuantity = set
    ? (quantity + 1) * set.packungen
    : Number((quantity + 1).toFixed(0));
  const eingabe = (neu) =>
    set
      ? {
          lines: [{id: lineId, quantity}],
          kakaoPackungen: {lineId, handle, packungen: neu},
        }
      : {lines: [{id: lineId, quantity: neu}]};
  return (
    <div className="cart-line-quantity">
      <div className="quantity-wrapper">
      <CartLineUpdateButton {...eingabe(prevQuantity)}>
        <button
          aria-label="Menge verringern"
          disabled={menge <= 1 || !!isOptimistic}
          name="decrease-quantity"
          value={prevQuantity}
          >
          <span>&#8722; </span>
        </button>
      </CartLineUpdateButton>
      <small>{menge}</small>
      <CartLineUpdateButton {...eingabe(nextQuantity)}>
        <button
          aria-label="Menge erhöhen"
          name="increase-quantity"
          value={nextQuantity}
          disabled={!!isOptimistic}
        >
          <span>&#43;</span>
        </button>
      </CartLineUpdateButton>
      </div>
      <CartLineRemoveButton lineIds={[lineId]} disabled={!!isOptimistic} />
    </div>
  );
}

/**
 * A button that removes a line item from the cart. It is disabled
 * when the line item is new, and the server hasn't yet responded
 * that it was successfully added to the cart.
 * @param {{
 *   lineIds: string[];
 *   disabled: boolean;
 * }}
 */
function CartLineRemoveButton({lineIds, disabled}) {
  return (
    <CartForm
      fetcherKey={getUpdateKey(lineIds)}
      route="/cart"
      action={CartForm.ACTIONS.LinesRemove}
      inputs={{lineIds}}
    >
      <button disabled={disabled} type="submit">
        <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 512 512"><path fill="none" d="M296 64h-80a7.91 7.91 0 0 0-8 8v24h96V72a7.91 7.91 0 0 0-8-8"></path><path fill="none" d="M292 64h-72a4 4 0 0 0-4 4v28h80V68a4 4 0 0 0-4-4"></path><path fill="currentColor" d="M447.55 96H336V48a16 16 0 0 0-16-16H192a16 16 0 0 0-16 16v48H64.45L64 136h33l20.09 314A32 32 0 0 0 149 480h214a32 32 0 0 0 31.93-29.95L415 136h33ZM176 416l-9-256h33l9 256Zm96 0h-32V160h32Zm24-320h-80V68a4 4 0 0 1 4-4h72a4 4 0 0 1 4 4Zm40 320h-33l9-256h33Z"></path></svg>
      </button>
    </CartForm>
  );
}

/**
 * @param {{
 *   children: React.ReactNode;
 *   lines: CartLineUpdateInput[];
 * }}
 */
function CartLineUpdateButton({children, lines, kakaoPackungen}) {
  const lineIds = lines.map((line) => line.id);

  return (
    <CartForm
      fetcherKey={getUpdateKey(lineIds)}
      route="/cart"
      action={CartForm.ACTIONS.LinesUpdate}
      inputs={kakaoPackungen ? {lines, kakaoPackungen} : {lines}}
    >
      {children}
    </CartForm>
  );
}

/**
 * Returns a unique key for the update action. This is used to make sure actions modifying the same line
 * items are not run concurrently, but cancel each other. For example, if the user clicks "Increase quantity"
 * and "Decrease quantity" in rapid succession, the actions will cancel each other and only the last one will run.
 * @returns
 * @param {string[]} lineIds - line ids affected by the update
 */
function getUpdateKey(lineIds) {
  return [CartForm.ACTIONS.LinesUpdate, ...lineIds].join('-');
}

/** @typedef {OptimisticCartLine<CartApiQueryFragment>} CartLine */

/** @typedef {import('@shopify/hydrogen/storefront-api-types').CartLineUpdateInput} CartLineUpdateInput */
/** @typedef {import('~/components/CartMain').CartLayout} CartLayout */
/** @typedef {import('@shopify/hydrogen').OptimisticCartLine} OptimisticCartLine */
/** @typedef {import('storefrontapi.generated').CartApiQueryFragment} CartApiQueryFragment */
