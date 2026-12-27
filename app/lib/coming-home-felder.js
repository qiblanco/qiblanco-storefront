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
 * EIGENE DATEI, nicht in coming-home-live.server: jene hängt über root.jsx an
 * jeder Seite, diese nur an /pages/live.
 *
 * Reihenfolge = Wechsel im Uhrzeigersinn: oben links, oben rechts, unten
 * rechts, unten links.
 */
/**
 * An seit Christians Ja vom 27.12.2026 („Ja, über Kreuz ist cool.“).
 * Rückweg: false, dann fehlt das Quadrat und die Seite ist wie vorher.
 */
export const VIER_THEMEN_LIVE = true;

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

/** "3. Januar" zum Kalendertag 2027-01-03 (Mittag UTC = derselbe Tag in Berlin). */
function tagMonat(datum) {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${datum}T12:00:00Z`));
}

function plusWochen(datum, wochen) {
  const d = new Date(`${datum}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + wochen * 7);
  return d.toISOString().slice(0, 10);
}

/**
 * Daten des Quadrats oder null. `artikel` sind die Blog-Artikel (wegen der
 * Tags), `seite` das Ergebnis von seitenDaten(): der nächste Termin, die drei
 * danach und die Rückblicke.
 * Hervorgehoben ist das Feld des allernächsten Sonntags, also wandert es von
 * selbst weiter, sobald der Termin vorbei ist.
 * Steht zu einem Feld noch kein Termin im Blog (dort stehen nur die nächsten
 * vier Wochen), zählt der Wechsel vom letzten bekannten Termin aus weiter.
 * Vorschau eines anderen Namens: COMING_HOME_VIERTES_FELD (Env).
 */
export function vierThemenDaten(artikel, seite, env) {
  if (!VIER_THEMEN_LIVE && env?.COMING_HOME_VIER_THEMEN !== 'an') return null;
  const feldJeHandle = new Map(
    (artikel || []).map((a) => [a?.handle, feldAusTags(a?.tags)]),
  );
  const mitFeld = (t) => ({
    datum: t.datum,
    feld: (t.handle && feldJeHandle.get(t.handle)) || null,
  });
  const kommende = [seite.naechster, ...seite.weitere]
    .filter(Boolean)
    .map(mitFeld);
  const letzter = kommende.filter((t) => t.feld).at(-1);
  const pos = (s) => FELDER.findIndex((f) => f.schluessel === s);
  const datumVon = (feld) => {
    const bekannt = kommende.find((t) => t.feld === feld);
    if (bekannt) return bekannt.datum;
    if (!letzter) return null;
    const n = FELDER.length;
    return plusWochen(
      letzter.datum,
      (pos(feld) - pos(letzter.feld) + n) % n || n,
    );
  };
  const viertesFeld = String(env?.COMING_HOME_VIERTES_FELD || '').slice(0, 24);
  return {
    felder: FELDER.map((f) => {
      const datum = datumVon(f.schluessel);
      return {
        schluessel: f.schluessel,
        name: (f.schluessel === 'ueberkreuz' && viertesFeld) || f.name,
        naechstesDatum: datum,
        naechstesKurz: datum ? tagMonat(datum) : null,
        dran: f.schluessel === kommende[0]?.feld,
      };
    }),
    jeDatum: Object.fromEntries(
      seite.rueckblicke
        .map(mitFeld)
        .filter((t) => t.feld)
        .map((t) => [t.datum, t.feld]),
    ),
  };
}
