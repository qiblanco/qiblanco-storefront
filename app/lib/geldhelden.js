/*
 * GELDHELDEN-SEITE: Partnercode und Preisrechnung (Christian 29.12.2026,
 * Auftrag 20261229-prio1-landingpage-geldhelden-qione-2-pro-podcast-rabattcode).
 *
 * Der Code ist der bestehende Partnercode der Geldhelden (Shopify-Rabatt
 * „PARTNER5“, 5 % auf Produkte, ohne Ende). Er wird hier nur benutzt, nie
 * angelegt oder geändert. Ändert jemand den Satz in Shopify, muss RABATT_SATZ
 * mit: Seite, Warenkorb und Kasse nennen denselben Betrag.
 *
 * Reine Rechnung ohne Browser, prüfbar mit node --test.
 */
export const GELDHELDEN_SEITE = 'geldhelden';
export const GELDHELDEN_PFAD = '/pages/geldhelden';
export const GELDHELDEN_CODE = 'GELDHELDEN';
export const RABATT_SATZ = 0.05;

/**
 * Preis nach Abzug, wie Shopify ihn rechnet: der Prozentrabatt je Stück wird
 * auf den Cent abgeschnitten (Messung in lib/paket-preis.js).
 * @param {string|number|null|undefined} betrag Variantenpreis der Storefront-API
 * @returns {number|null}
 */
export function mitGeldheldenRabatt(betrag) {
  const cent = Math.round(Number(betrag) * 100);
  if (betrag == null || !Number.isFinite(cent) || cent <= 0) return null;
  return (cent - Math.floor((cent * Math.round(RABATT_SATZ * 100)) / 100)) / 100;
}

/** Ziel der alten Adresse: neue Seite, Abfrage (utm, sca_ref) unverändert. */
export function geldheldenZiel(url) {
  return `${GELDHELDEN_PFAD}${new URL(url).search}`;
}
