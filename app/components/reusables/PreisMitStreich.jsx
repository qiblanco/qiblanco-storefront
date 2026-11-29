import {useLpPreis} from '~/lib/lp-preis';

/**
 * PREIS MIT STREICHPREIS: die EINE Darstellung an jeder Preisstelle des Shops.
 *
 * Christian 29.11.2026, zuerst für die feste Kaufleiste der Produktseiten
 * („der Preis in Rot und der Streichpreis in Schwarz“, „Der Streichpreis steht
 * immer rechts … der Originalpreis in Fett, Streichpreis in normal daneben
 * durchgestrichen“), dann für die Startseite („Also auch an der Stelle.“) und
 * „überall da, wo der Preis vom QiOne 2 Pro gezeigt wird“.
 *
 * REGEL: aktueller Preis LINKS, fett, rot (#b92200); Streichpreis RECHTS
 * daneben, normal, schwarz (#1d1d1f), durchgestrichen. Nur wenn ein ECHTER
 * Vergleichspreis gepflegt ist (Shopify compareAtPrice, bzw. der geprüfte
 * Währungs-Ersatz aus lib/streichpreis-paritaet.js) und er höher ist als der
 * Preis. Ohne Vergleichspreis gibt die Komponente den Preis als blossen Text
 * zurück: die Stelle rendert dann byte-gleich wie vor dem 29.11.
 *
 * Die Klasse um die Komponente herum (as-preis, avv-preis, kachel-preis,
 * qb-rs-sticky__preis …) behält jede Stelle selbst; Farbe, Stärke und Lage
 * kommen aus styles/preis-schild.css (global geladen), Abschnitt
 * „PREIS MIT STREICHPREIS“. Auf dunklem Grund (.as-dunkel) bleibt das Muster,
 * nur heller (Rot #ff3b30, Streichpreis in der Schrift des Bandes), weil
 * Schwarz auf Schwarz unsichtbar wäre.
 *
 * Die feste Leiste der Produktseiten (Schlussleiste.jsx) trägt dasselbe
 * Muster mit eigenen Klassen (tas-schlussleiste-*), seit PR #1747.
 *
 * @param {{preis: import('react').ReactNode, streich?: import('react').ReactNode|null}} props
 */
export function PreisMitStreich({preis, streich = null}) {
  if (!preis) return null;
  if (!streich) return <>{preis}</>;
  return (
    <span className="qb-preis-paar" data-qb-preis-paar="">
      <span className="qb-preis-angebot" data-qb-preis-angebot="">
        {preis}
      </span>
      <s className="qb-preis-streich" data-qb-preis-streich="">
        {streich}
      </s>
    </span>
  );
}

/** Betrag aus einem Label wie „1.238 €“ oder „$1,599“ (für den Höher-Vergleich). */
export function betragAusLabel(label) {
  if (typeof label !== 'string') return null;
  const roh = label.replace(/[^\d.,]/g, '');
  if (!roh) return null;
  // DE: 1.238,40 | US: 1,599.00 — das letzte Trennzeichen mit 1-2 Stellen ist das Dezimalzeichen.
  const m = roh.match(/^(.*?)([.,](\d{1,2}))?$/);
  const ganz = (m?.[1] || roh).replace(/[.,]/g, '');
  const n = Number.parseFloat(m?.[3] ? `${ganz}.${m[3]}` : ganz);
  return Number.isFinite(n) ? n : null;
}

/** Streich-Label nur, wenn es einen höheren Betrag nennt als der Preis. */
export function streichWennHoeher(preisLabel, streichLabel) {
  if (!preisLabel || !streichLabel) return null;
  const a = betragAusLabel(preisLabel);
  const b = betragAusLabel(streichLabel);
  if (a == null || b == null || !(b > a + 0.005)) return null;
  return streichLabel;
}

/**
 * Hook für Stellen mit einem Storefront-Produkt (priceRange + variants.nodes[0].compareAtPrice):
 *   const preisVon = usePreisMitStreichVon();
 *   <p className="as-preis">{preisVon(produkt)}</p>
 * Liefert ohne Vergleichspreis den Preis als String (byte-gleich wie bisher).
 */
export function usePreisMitStreichVon() {
  const {preisLabelVon, compareLabelVon} = useLpPreis();
  return (p) => {
    const preis = preisLabelVon(p);
    if (!preis) return null;
    const streich = streichWennHoeher(preis, compareLabelVon(p));
    return streich ? <PreisMitStreich preis={preis} streich={streich} /> : preis;
  };
}

export default PreisMitStreich;
