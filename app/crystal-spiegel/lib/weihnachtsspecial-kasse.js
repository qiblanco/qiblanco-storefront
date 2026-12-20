// ERZEUGT von crystal-cacao-node/bin/spiegel-nachzug aus crystal-cacao-node/repo/app/lib/weihnachtsspecial-kasse.js
// NICHT VON HAND AENDERN: die Quelle ist crystal-cacao.com, Herkunft in SPIEGEL.json.
import {useRouteLoaderData} from '~/crystal-spiegel-rahmen/router';

/**
 * Kassenbetrag EINER Awake-Tuete im Markt des Besuchers, aus den
 * root-Loaderdaten (ladeWeihnachtsKasse in lib/weihnachtsspecial.js; Elina
 * EL-20261220-10ceeacf, Weihnachtsspecial auch international). Eigene Datei,
 * weil weihnachtsspecial.js frameworkfrei bleibt (wie markt-land.js neben
 * markt-pricing.js).
 *
 * FAIL-CLOSED: fehlt der Wert (EUR-Markt, Ende der Laufzeit, Fehler, Spiegel
 * ohne diesen Loader), ist er null, und im Ausland bleibt der Stand vorher.
 *
 * @returns {{waehrung: string, land: string, zeileNetto: number}|null}
 */
export function useWeihnachtsKasse() {
  const root = useRouteLoaderData('root');
  return root?.weihnachtsKasse || null;
}
