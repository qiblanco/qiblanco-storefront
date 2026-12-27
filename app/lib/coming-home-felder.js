/**
 * coming-home-felder: die vier Themen von Coming Home (Christian 27.12.2026,
 * Pool-Job 20261227-prio1-coming-home-homepage-vier-themen-quadrat-…:
 * „so ein Quadrat …, wo grafisch diese 4 Themenblöcke da sind“).
 *
 * WELCHES THEMA EIN SONNTAG HAT, steht nicht hier. Es kommt als Tag
 * ch-feld-<schlüssel> am Blog-Artikel, geschrieben von coming-home aus der
 * Karussell-Regel (REGEL-themen-karussell.yaml). Hier stehen nur Namen und
 * Reihenfolge der Anzeige. Ohne Tag hat ein Termin kein Feld; geraten wird nie.
 *
 * Reihenfolge = Wechsel im Uhrzeigersinn: oben links, oben rechts, unten
 * rechts, unten links.
 */
export const FELDER = [
  {schluessel: 'wohlstand', name: 'Wohlstand'},
  {schluessel: 'beziehung', name: 'Beziehung'},
  {schluessel: 'gesundheit', name: 'Gesundheit'},
  // Name von Christian gewählt (27.12.2026): „Ja, über Kreuz ist cool.“
  {schluessel: 'ueberkreuz', name: 'Überkreuz'},
];

const FELD_RX = /^ch-feld-([a-z]+)$/;

export function istFeld(schluessel) {
  return FELDER.some((f) => f.schluessel === schluessel);
}

/** Feld aus den Tags eines Artikels, sonst null (unbekannt oder doppelt). */
export function feldAusTags(tags) {
  const gefunden = new Set();
  for (const t of tags || []) {
    const m = FELD_RX.exec(String(t));
    if (m && istFeld(m[1])) gefunden.add(m[1]);
  }
  return gefunden.size === 1 ? [...gefunden][0] : null;
}

/**
 * Daten des Quadrats: je Feld Name, nächster Sonntag und Zahl der
 * Zusammenfassungen. `kommende` sind die offenen Termine, frühester zuerst.
 * Hervorgehoben ist das Feld des allernächsten Sonntags, also wandert es von
 * selbst weiter, sobald der Termin vorbei ist.
 * Steht zu einem Feld noch kein Termin im Blog (dort stehen nur die nächsten
 * vier Wochen), zählt der Wechsel vom letzten bekannten Termin aus weiter.
 */
export function vierThemen({
  kommende,
  rueckblicke,
  tagMonat,
  viertesFeld = '',
}) {
  const letzter = kommende.filter((t) => t.feld).at(-1);
  const weiter = (feld) => {
    if (!letzter) return null;
    const pos = (s) => FELDER.findIndex((f) => f.schluessel === s);
    const wochen =
      (pos(feld) - pos(letzter.feld) + FELDER.length) % FELDER.length ||
      FELDER.length;
    const start = new Date(letzter.start.getTime() + wochen * 7 * 86400000);
    return {datum: start.toISOString().slice(0, 10), start};
  };
  const dran = kommende[0]?.feld || null;
  return FELDER.map((f) => {
    const naechster =
      kommende.find((t) => t.feld === f.schluessel) || weiter(f.schluessel);
    return {
      schluessel: f.schluessel,
      name: (f.schluessel === 'ueberkreuz' && viertesFeld) || f.name,
      naechstesDatum: naechster?.datum || null,
      naechstesKurz: naechster ? tagMonat(naechster.start) : null,
      dran: f.schluessel === dran,
      anzahl: rueckblicke.filter((r) => r.feld === f.schluessel).length,
    };
  });
}
