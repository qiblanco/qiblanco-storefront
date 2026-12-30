import {redirect} from 'react-router';
import {rabattlinkZiel} from '~/lib/discount-ziel';
import {istKakaoEinzelwegCode, legeKakaoSetZeile} from '~/lib/kakao-set-zeile.server';
import {weihnachtsspecialZeitAktiv} from '~/crystal-spiegel/lib/weihnachtsspecial';
import {bindeReservierungsCode} from '~/lib/qi-master-addons.server';
import {rabattCookie, rueckfallAn, RUECKFALL_KOPF} from '~/lib/kassen-rueckfall.server';

/**
 * Automatically applies a discount found on the url
 * If a cart exists it's updated with the discount, otherwise a cart is created with the discount already applied
 *
 * @example
 * Example path applying a discount and optional redirecting (defaults to the home page)
 * ```js
 * /discount/FREESHIPPING?redirect=/products
 *
 * ```
 * @param {LoaderFunctionArgs}
 */
export async function loader({request, context, params}) {
  const {cart, env, storefront} = context;
  const {code} = params;

  // Nur Pfade auf der eigenen Herkunft; Begründung in lib/discount-ziel.js.
  const redirectUrl = rabattlinkZiel(request.url);

  if (!code) {
    return redirect(redirectUrl);
  }

  // Persönlicher Link mit Rabatt: kein zweiter Code neben seinem (Christian
  // 02.11.2026), auch nicht über diesen Weg.
  const gesetzt = await bindeReservierungsCode({
    cart,
    action: 'DiscountCodesUpdate',
    result: await cart.updateDiscountCodes([code]),
  });
  // Ein Code mit Einzelweg löst ein liegendes Kakao-Set auf (kakao-set-zeile.server.js).
  // Während der Aktion kann ein Partnercode umgekehrt das Set günstiger machen.
  const aktion = weihnachtsspecialZeitAktiv();
  const result = istKakaoEinzelwegCode(code) || aktion
    ? await legeKakaoSetZeile({
        cart,
        storefront,
        env,
        action: 'DiscountCodesUpdate',
        result: gesetzt,
        codeWirkt: true,
        aktion,
      })
    : gesetzt;
  // KASSEN-RÜCKFALL (Notfall 27.11.2026, lib/kassen-rueckfall.server.js):
  // ohne angelegten Korb (Neuanlage über Oxygen gestört) statt 500 weiter zur
  // Zielseite; der Code wartet im Cookie, bis der Kaufknopf über den nativen
  // Kassenweg geht.
  if (!result?.cart?.id && rueckfallAn(env)) {
    const rueckfallKopf = new Headers({[RUECKFALL_KOPF]: 'rabattlink'});
    const keks = rabattCookie(code);
    if (keks) rueckfallKopf.append('Set-Cookie', keks);
    return redirect(redirectUrl, {status: 303, headers: rueckfallKopf});
  }
  const headers = cart.setCartId(result.cart.id);

  // Using set-cookie on a 303 redirect will not work if the domain origin have port number (:3000)
  // If there is no cart id and a new cart id is created in the progress, it will not be set in the cookie
  // on localhost:3000
  return redirect(redirectUrl, {
    status: 303,
    headers,
  });
}

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
