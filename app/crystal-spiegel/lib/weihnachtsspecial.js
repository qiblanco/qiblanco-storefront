// ERZEUGT von crystal-cacao-node/bin/spiegel-nachzug aus crystal-cacao-node/repo/app/lib/weihnachtsspecial.js
// NICHT VON HAND AENDERN: die Quelle ist crystal-cacao.com, Herkunft in SPIEGEL.json.
import {formatPreis} from '~/lib/markt-pricing.js';
import {cacaoPricing, PACKUNG_GRAMM} from '~/lib/cacao-pricing.js';
import {vorteilText} from '~/components/reusables/preis-schild-regel.js';

/**
 * WEIHNACHTSSPECIAL CRYSTAL CACAO® AWAKE — laden-eigen, zeitgesteuert.
 *
 * Auftrag Elina EL-20261219-76c5f2de (20.12.2026), Laufzeit ersetzt durch
 * EL-20261220-ca90b07b (Christian bestaetigt): Anzeige UEBERALL bis
 * einschliesslich 31.12.2026, danach automatisch der Stand von vorher.
 *
 * WARUM EIN ZEITFENSTER IM CODE UND KEIN ZWEITER DEPLOY: die Seiten sind nicht
 * zwischengespeichert (oxygen-full-page-cache: uncacheable, Node-Laden rendert
 * je Anfrage). Ab `ende` liefert `weihnachtsspecial()` null, und jede
 * Anzeige faellt in genau den Zweig zurueck, der vor dem Special lief —
 * "exakt wie vorher", ohne dass jemand am 01.01. etwas tun muss.
 *
 * Der Preis ist NICHT erfunden: der Warenkorb zieht per automatischem
 * Shopify-Rabatt 2586698219788 je Awake-Tuete 37 € ab. Angezeigt wird also
 * der Einzelpreis der Tuete (cacaoPricing, Menge 1) minus diese 37 € —
 * in DE 76 € - 37 € = 39 €. Nur im EUR-Markt; sonst bleibt alles wie vorher.
 *
 * Rueckweg sofort: `ende` auf ein vergangenes Datum setzen (oder AUS = true),
 * committen, bin/bau-nachzieher --jetzt.
 */
export const WEIHNACHTSSPECIAL = {
  AUS: false,
  handle: 'crystal-cacao-awake',
  beginn: '2026-12-19T00:00:00+01:00',
  // exklusiv: letzter Tag mit Special ist der 31.12.2026 (Berlin)
  ende: '2027-01-01T00:00:00+01:00',
  nachlassJeTuete: 37,
  waehrung: 'EUR',
  schild: 'Weihnachtsspecial',
  knopfFarbe: '#B92200',
};

export function weihnachtsspecialZeitAktiv(jetzt = Date.now()) {
  const w = WEIHNACHTSSPECIAL;
  if (w.AUS) return false;
  return jetzt >= Date.parse(w.beginn) && jetzt < Date.parse(w.ende);
}

/**
 * Liefert die Anzeige-Werte des Specials fuer dieses Produkt — oder null
 * (anderes Produkt, anderer Markt, ausserhalb der Laufzeit). null heisst:
 * der Aufrufer zeigt unveraendert seinen bisherigen Stand.
 */
export function weihnachtsspecial(handle, selectedVariant, land, jetzt = Date.now()) {
  const w = WEIHNACHTSSPECIAL;
  if (handle !== w.handle || !weihnachtsspecialZeitAktiv(jetzt)) return null;
  const einzel = cacaoPricing('1', selectedVariant, handle, land, null);
  if (einzel.waehrung !== w.waehrung || !Number.isFinite(einzel.priceNum)) return null;
  const preisNum = Math.round((einzel.priceNum - w.nachlassJeTuete) * 100) / 100;
  if (!(preisNum > 0)) return null;
  const preis = formatPreis(preisNum, w.waehrung);
  const je100 = formatPreis(
    Math.round((preisNum / (PACKUNG_GRAMM / 100)) * 100) / 100,
    w.waehrung,
  );
  return {
    preis,
    preisNum,
    vorher: einzel.price,
    vorherNum: einzel.priceNum,
    vorteil: vorteilText(preisNum, einzel.priceNum, w.waehrung),
    per100g: je100 ? `${je100} / 100 g` : null,
    schild: w.schild,
    knopfText: `${preis} ${w.schild}`,
  };
}
