import {bfDeal, bfDealZeitAktiv} from './bf-deals-daten.js';

/*
 * BF-CODES JE DEAL, NUR AM SERVER (Elina EL-20261112-5c71f6ff, GO 12.11.2026:
 * „Deals müssen KOMBINIERBAR sein … Rabatte gelten je Deal nur auf dessen
 * Produkte … mehrere Deal-Rabatte gleichzeitig im selben Warenkorb … Rabatt nur
 * über Deal-Weg“).
 *
 * Alle Codes sind in Shopify „kombinierbar mit Produktrabatten“ und rabattieren
 * je Stück genau ein Produkt. Ohne Shopify Plus trägt ein Produkt im Warenkorb
 * nur EINEN Code (gemessen 12.11.: zwei Codes auf dem QiOne 2 Pro = „wird nicht
 * gewährt“). Darum teilen 2x QiOne 2 Pro und QiOne 2 Pro + Necklace einen
 * Stück-Code: −99 € je QiOne 2 Pro (2 × 1.087 − 198 = 1.976 €;
 * 1.087 − 99 + 94 = 1.082 €). Gemessen in der Storefront-API am 12.11.:
 * 2x Pro + Pro/Necklace + Kakao = 3.134 € = 1.976 + 1.082 + 76.
 *
 * Die Codes stehen nur hier (Server-Bündel), nie im HTML und nie im Browser.
 */
const BF_DEAL_CODES = {
  '2x-qione-2-pro': ['BF26-PRO-13GLX'],
  // Pro + Necklace ohne Code seit 27.11.2026 (Elina EL-20261126-5537ae30, GO
  // Umbau A): der Knopf legt das Bündel 734husd8hh zu 1.082 € in den Warenkorb
  // (bf-deals-daten.js linkJeLaenge). BF26-PRO-13GLX gilt nur noch für 2x QiOne
  // 2 Pro; der Code selbst bleibt unverändert (E1, Elina 13.11.).
  'qione-2-pro-necklace': [],
  // Auswahl „Ohne Kette · mit Baumwollband“ desselben Deals (Christian 30.11.2026):
  // QiOne® 2 Pro 1.238 € − 206 € je Stück = 1.032 € (= Deal-Preis 1.082 € − 50 €).
  // Mindestmenge 1, Ende wie BF (03.12. 23:59 Berlin). Kennung aus bf-deals-daten
  // (ohneKette.id), gesendet vom Kaufknopf nur bei dieser Wahl.
  'qione-2-pro-baumwollband': ['BF26-BAND-K7Q4M'],
  qibracelet: ['BF26-BRACELET-GM5JJ'],
  'qihome-air': ['BF26-QIHOME-2DP8H'],
  // Kakao ohne Code seit 24.11.2026 (Christian, „wie US“): die BF-Bundles kosten
  // selbst 76 € (bf-deals-daten.js BF_KAKAO_SETS). BF26-KAKAO-NKSKX bleibt bis
  // 30.11. in Shopify aktiv, damit ältere Warenkörbe (Set zu 122 € + Code) ihren
  // Preis behalten; er greift nur auf die 122-€-Sets, nie auf die BF-Bundles.
  kakao: [],
};

/** Codes eines Deals, nur im Zeitfenster; sonst leer. */
export function bfDealCodes(dealId, jetzt = Date.now()) {
  const bekannt = Boolean(bfDeal(dealId)) || dealId === 'qione-2-pro-baumwollband';
  if (!bekannt || !bfDealZeitAktiv(jetzt)) return [];
  return BF_DEAL_CODES[dealId] ?? [];
}

/**
 * Codes, die der Warenkorb nach dem Hinzufügen eines Deals trägt: alle
 * vorhandenen (andere Deals bleiben rabattiert) plus die des neuen Deals,
 * ohne Doppel. null = nichts zu ändern.
 */
export function bfDealCodesNachHinzufuegen(vorhanden, dealId, jetzt = Date.now()) {
  const neu = bfDealCodes(dealId, jetzt);
  if (!neu.length) return null;
  const alle = [];
  for (const c of [...(vorhanden ?? []), ...neu]) {
    const code = String(c ?? '').trim();
    if (code && !alle.some((x) => x.toUpperCase() === code.toUpperCase())) alle.push(code);
  }
  const vorher = (vorhanden ?? []).map((c) => String(c).toUpperCase());
  return alle.every((c) => vorher.includes(c.toUpperCase())) ? null : alle;
}
