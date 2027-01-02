/** Reine Regeln zum nächsten freien Termin (naechster-termin.server.js lädt, naechster-termin.test.js prüft). */
export const ENDPUNKT_FRIST_MS = 1500;

const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONATE = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

/** ('2027-01-07', '13:00') -> 'Donnerstag, 7. Januar, 13 Uhr' (Zeit in Berlin, wie der Endpunkt sie liefert). */
export function terminText(datum, zeit) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(datum || ''));
  const z = /^(\d{2}):(\d{2})$/.exec(String(zeit || ''));
  if (!d || !z) return '';
  const tag = TAGE[new Date(Date.UTC(+d[1], +d[2] - 1, +d[3])).getUTCDay()];
  const uhr = z[2] === '00' ? String(+z[1]) : `${+z[1]}:${z[2]}`;
  return `${tag}, ${+d[3]}. ${MONATE[+d[2] - 1]}, ${uhr} Uhr`;
}

/** Frühester künftiger Termin aus der Antwort von /api/termine; nichts buchbar oder unlesbar: null. */
export function terminAusAntwort(antwort, jetzt) {
  if (!antwort?.buchung_moeglich || !Array.isArray(antwort.termine)) return null;
  const frei = antwort.termine
    .filter((t) => Date.parse(t?.utc) > jetzt.getTime())
    .sort((a, b) => Date.parse(a.utc) - Date.parse(b.utc))[0];
  const text = frei ? terminText(frei.datum, frei.zeit) : '';
  return text && frei.slot_start ? {slot: frei.slot_start, text} : null;
}
