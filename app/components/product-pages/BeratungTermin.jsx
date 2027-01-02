/*
 * HINWEIS AUF DIE PRODUKTBERATUNG UNTER DEM KAUFBEREICH (Hypothese GS-196 der
 * Geschäftssteuerung, Auftrag zs-produktberatung-buchungen-20270102), nur
 * /products/qione-2-pro und /products/qibracelet. Steht NACH der
 * Zusammenfassung mit dem Kaufknopf, nie davor, und nennt den nächsten freien
 * Termin. Geschwister: BeratungHinweis.jsx (QiHome Air, unter den Fragen).
 *
 * Einfaches <a> wie dort: der volle Seitenaufruf trägt den Verweis, daraus
 * zählt entry.server.jsx den Wechsel „von=/products/<handle>“. ?von=kaufseite
 * ist die Buchungsquelle, ?termin= wählt den gezeigten Termin auf der
 * Beratungsseite vor (bestehende Funktion, die Seite selbst bleibt unverändert).
 * NICHT auf /products/qi-alpha (Christian 28.10.2026 Z13).
 * Text: qiblanco-texte 2.10.0, Akte e56eb511190b489f.
 * Rückweg: Prop `nachKauf` in den zwei Routen entfernen oder hb-deploy revert.
 */
import {Suspense, useRef, useState} from 'react';
import {Await} from 'react-router';
import {useElinaBewegung} from '~/components/reusables/useElinaBewegung';

const SATZ =
  'Bist du noch unsicher, ob es zu dir passt? In 20 Minuten klärst du das mit Christian selbst, kostenlos über Zoom.';
const ZIEL = '/pages/produktberatung?von=kaufseite';

function TerminLink({termin = null}) {
  if (!termin) {
    return (
      <a className="av-beratung-link" href={ZIEL} data-beratung-link="ohne-termin">
        Termin wählen
      </a>
    );
  }
  return (
    <a
      className="av-beratung-link"
      href={`${ZIEL}&termin=${encodeURIComponent(termin.slot)}`}
      data-beratung-link="termin"
    >
      Nächster freier Termin: <span className="av-beratung-tag">{termin.text}</span>
    </a>
  );
}

/** @param {{handle: string, termin: Promise<{slot: string, text: string}|null>}} props */
export function BeratungTermin({handle, termin}) {
  const wurzel = useRef(null);
  useElinaBewegung(wurzel);
  // Nur das ERSTE Versprechen: nach „In den Warenkorb“ lädt React Router den
  // Produkt-Loader neu. Ein neues, noch offenes Versprechen hielte dort die
  // ganze Anzeige samt Warenkorb an, bis der Termindienst antwortet.
  const [erster] = useState(termin);
  return (
    <div
      className="av-beratung"
      ref={wurzel}
      data-beratung-hinweis={handle}
      data-section="konfig-beratung"
    >
      <p className="av-beratung-satz" data-eb="">
        {SATZ}
      </p>
      <p className="av-beratung-termin" data-eb="">
        <Suspense fallback={<TerminLink />}>
          <Await resolve={erster} errorElement={<TerminLink />}>
            {(t) => <TerminLink termin={t} />}
          </Await>
        </Suspense>
      </p>
    </div>
  );
}
