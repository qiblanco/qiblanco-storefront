/** Die Alpha-Serie: Nummern 1 bis 111 (Christian 25.10.: „es geht nun bis 111“). */
export const THE_ALPHA_SERIE = 111;

/**
 * Vergebene Wunschnummern, Christian wörtlich (Z7): „Vergeben sind bei den
 * nummern übrings 88, 44, 2, 99 und 111“. Am 29.10.2026 dazu: „die nummer 33
 * ist auch schon verkauft“ (Job 20261029-qi-alpha-wunschnummer-bild-180-grad-
 * nr33-verkauft; in Shopify per qm-seriennummern vorab 33 gesperrt).
 *
 * WARUM ZUSÄTZLICH ZUR SHOPIFY-SPERRE: verbindlich ist die Sperre am Produkt
 * (Variante inventoryPolicy DENY -> availableForSale false, an Seite,
 * Warenkorb und Kasse). Diese Liste sorgt dafür, dass die Seite Christians
 * Wort nie widerspricht, auch wenn Shopify hinterherläuft. Eine Nummer ist
 * auf der Seite frei NUR, wenn sie hier fehlt UND ihre Shopify-Variante
 * kaufbar ist. (Übergabe s03 des Grossjobs 20261025-prio1-the-alpha-…)
 *
 * SEIT 01.11.2026 sind 2, 44, 88 und 99 per persönlichem Link reserviert
 * (Namen und Schlüssel nur in lib/qi-alpha-reservierungen.server.js). In
 * Shopify sind sie dafür kaufbar; hier bleiben sie gesperrt, damit der normale
 * Shop sie nie anbietet. Gekauft werden sie nur im Premium-Bereich
 * /products/qi-alpha-reserviert/<schlüssel>.
 *
 * 11.12.2026 (Christian, Job 20261211-prio1-qi-alpha-nummer-77-reservieren-…):
 * 77 per persönlichem Link reserviert, 44 wieder frei (Namen nur in der
 * Server-Liste).
 *
 * 19.12.2026 Elina EL-20261216-2b00bfa3: 29 reserviert (Zusatzrechnung, kein
 * Link). In Shopify gesperrt (DENY); hier zusätzlich, damit sie nie frei
 * erscheint. Die FAQ-Zeile der Kaufseite nimmt seitdem den echten Stand
 * (vergebeneNummern in the-alpha-kauf-laden.js), diese Liste ist ihr Rückfall.
 *
 * 19.12.2026 Elina EL-20261216-2b00bfa3: 22 verkauft (#13604, Shopify DENY),
 * nachgetragen, damit Liste und Seite gleich sind (Naht-Probe naht_vergeben_faq).
 */
export const THE_ALPHA_VERGEBEN = [2, 22, 29, 33, 77, 88, 99, 111];
