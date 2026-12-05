import SpiegelKursEintragung, {
  action as spiegelAction,
  loader as spiegelLoader,
  meta as spiegelMeta,
} from '~/crystal-spiegel/routes/kurs-eintragung';
import {SpiegelRahmen, spiegelStile} from '~/crystal-spiegel-rahmen/SpiegelRahmen';

/**
 * KURS-EINTRAGUNG — die Naht-Route des Crystal-Spiegels, kein Reiter.
 *
 * Das Formular „Jetzt kostenfrei mitmachen“ auf /pages/crystal-cacao (Spiegel
 * der Startseite von crystal-cacao.com, dorthin leitet /pages/kristall-kakao)
 * sendet `<form method="post" action="/kurs-eintragung">`. Bis zu dieser
 * Hülle gab es die Route im qiblanco-Laden nicht: POST 405, GET 404, keine
 * Anmeldung (gemessen 30.10. und 05.12.2026; Elina EL-20261026-c4d7ed0d,
 * Repair 20261205-repair-kakao-kurs-spiegel-qiblanco-405).
 *
 * Ein absoluter Verweis auf https://crystal-cacao.com/kurs-eintragung trägt
 * nicht: React Router verwirft dort jeden POST mit fremdem Origin
 * (throwIfPotentialCSRFAttack) mit 400. Deshalb wird die Route mitgespiegelt
 * (crystal-cacao-node/bin/spiegel-nachzug, Seite `kurs`, naht_von `start`):
 * der Erzeuger nimmt sie auf, sobald DIESE Hülle im Baum liegt.
 *
 * Diese Datei ist eine HÜLLE und trägt keinen eigenen Inhalt und keine
 * eigene Logik. action (Weitergabe an den Anmelde-Endpunkt, Formular `cc-21`,
 * Einwilligungskennung wie GET /w), loader, meta (noindex) und die Texte der
 * Bestätigungsseite kommen aus dem erzeugten Spiegel. Wer dort etwas ändern
 * will, ändert es auf crystal-cacao.com — der Nachzug bringt es her.
 *
 * RÜCKWEG: diese Datei löschen und den Spiegel neu erzeugen
 * (`spiegel-nachzug erzeuge`); ohne Hülle fällt `kurs` aus dem Erzeugnis.
 * Nur den Weg abschalten (Feld bleibt): Oxygen-Variable CRYSTAL_KURSFELD=off.
 */
export function links() {
  return spiegelStile();
}

export const meta = (args) => spiegelMeta(args);

export const loader = (args) => spiegelLoader(args);

export const action = (args) => spiegelAction(args);

export default function KursEintragung() {
  return (
    <SpiegelRahmen>
      <SpiegelKursEintragung />
    </SpiegelRahmen>
  );
}
