import {ladeWeihnachtsKasse} from '~/crystal-spiegel/lib/weihnachtsspecial';

/**
 * WIRT-DATEN DES CRYSTAL-SPIEGELS: was crystals Bauteile auf crystal-cacao.com
 * aus dem root-Loader lesen und qiblancos app/root.jsx nicht liefert.
 *
 * Die Hüllen der gespiegelten Seiten legen das Ergebnis in ihre eigenen
 * Loaderdaten; das Bauteil liest es dort (crystal lib/weihnachtsspecial-
 * kasse.js). Bewusst NICHT in app/root.jsx: dort zahlte jede Seite des Ladens
 * im Ausland die Abfrage, gebraucht wird sie nur auf diesen drei Seiten.
 *
 * Fehlt ein Feld, meldet `crystal-cacao-node/bin/spiegel-nachzug vergleiche`
 * es als BEFUND; ergänzt wird es hier.
 *
 * weihnachtsKasse: Kassenbetrag einer Awake-Tüte in Märkten ohne Euro
 * (Weihnachtsspecial bis 31.12.2026). Im Euro-Markt und außerhalb der Laufzeit
 * null ohne Abfrage, höchstens 1,5 s, wirft nie (lib/weihnachtsspecial.js).
 *
 * @param {import('react-router').LoaderFunctionArgs} args
 */
export async function ladeWirtDaten({context}) {
  return {weihnachtsKasse: await ladeWeihnachtsKasse(context.storefront)};
}
