import {Link} from 'react-router';
import vierThemenStyles from '~/styles/vier-themen.css?url';

/**
 * Das Quadrat der vier Coming-Home-Themen (Christian 27.12.2026).
 *
 * Bildsprache: jedes der drei Themen hat EINEN Kreis in seiner Farbe. Das
 * vierte Feld zeigt dieselben drei Kreise übereinander: so sieht man ohne
 * Lesen, dass dort zwei Themen zusammenkommen. Der Pfeil in der Mitte zeigt
 * den Wechsel im Uhrzeigersinn, das Datum im Feld den nächsten Sonntag dazu.
 *
 * Echte Links, kein Bild mit Text: jedes Feld führt zu den Zusammenfassungen
 * dieses Themas (?thema=…), auch ohne JavaScript.
 */
function Zeichen({schluessel}) {
  if (schluessel === 'ueberkreuz') {
    return (
      <svg className="vt-zeichen" viewBox="0 0 64 64" aria-hidden="true">
        <circle className="vt-kreis vt-f-wohlstand" cx="32" cy="22" r="17" />
        <circle className="vt-kreis vt-f-beziehung" cx="42" cy="40" r="17" />
        <circle className="vt-kreis vt-f-gesundheit" cx="22" cy="40" r="17" />
      </svg>
    );
  }
  return (
    <svg className="vt-zeichen" viewBox="0 0 64 64" aria-hidden="true">
      <circle className={`vt-kreis vt-f-${schluessel}`} cx="32" cy="32" r="24" />
      <g className="vt-strich">
        {schluessel === 'wohlstand' ? (
          // Pflanze, die wächst
          <>
            <path d="M32 46V29" />
            <path d="M32 33c0-7-5-10-11-10 0 7 4 10 11 10Z" />
            <path d="M32 28c0-6 4-9 10-9 0 6-4 9-10 9Z" />
          </>
        ) : null}
        {schluessel === 'beziehung' ? (
          // zwei Menschen nebeneinander
          <>
            <circle cx="25" cy="26" r="4.5" />
            <circle cx="39" cy="26" r="4.5" />
            <path d="M17 43c0-6 3.5-9 8-9s7 2.5 7 6c0-3.5 2.5-6 7-6s8 3 8 9" />
          </>
        ) : null}
        {schluessel === 'gesundheit' ? (
          // Herz
          <path d="M32 45S19 37.5 19 28.5C19 24 22 21.5 25.5 21.5c3 0 5.3 1.8 6.5 4.3 1.2-2.5 3.5-4.3 6.5-4.3 3.5 0 6.5 2.5 6.5 7C45 37.5 32 45 32 45Z" />
        ) : null}
      </g>
    </svg>
  );
}

export function VierThemen({felder, gewaehlt, titel, text}) {
  return (
    <section
      className="lv-abschnitt vt"
      data-ch-live="vier-themen"
      aria-labelledby="vt-titel"
    >
      <link rel="stylesheet" href={vierThemenStyles} />
      <div className="lv-innen vt-innen">
        <div className="vt-kopf">
          <h2 className="lv-h2" id="vt-titel">
            {titel}
          </h2>
          <p className="lv-text">{text}</p>
        </div>
        <div className="vt-quadrat">
          <ul className="vt-felder">
            {felder.map((f) => (
              <li
                className={`vt-feld${f.dran ? ' vt-dran' : ''}`}
                key={f.schluessel}
                data-vt-feld={f.schluessel}
                data-vt-dran={f.dran ? 'ja' : undefined}
              >
                <Link
                  className="vt-link"
                  to={`/pages/live?thema=${f.schluessel}#zusammenfassungen`}
                  aria-current={
                    gewaehlt === f.schluessel ? 'true' : undefined
                  }
                >
                  <Zeichen schluessel={f.schluessel} />
                  <span className="vt-name">{f.name}</span>
                  {f.naechstesKurz ? (
                    <span className="vt-wann">
                      {f.dran ? (
                        <span className="vt-dran-wort">Nächstes Mal</span>
                      ) : null}
                      {'am '}
                      <time dateTime={f.naechstesDatum}>{f.naechstesKurz}</time>
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          <svg className="vt-mitte" viewBox="0 0 56 56" aria-hidden="true">
            <circle className="vt-mitte-grund" cx="28" cy="28" r="27" />
            <path
              className="vt-mitte-pfeil"
              d="M17.6 22a12 12 0 0 1 21.5 1.3M39.9 15.5v8.3h-8.3M38.4 34a12 12 0 0 1-21.5-1.3M16.1 40.5v-8.3h8.3"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
