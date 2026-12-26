import {useState} from 'react';
import {KontoAbschnitt} from '~/components/konto/KontoUI';
import {linkFuerProdukt, mediathekGruppen, textMitLink} from '~/lib/partner-mediathek';

/**
 * Abschnitt Mediathek im Partnerbereich (Elina 23.12.2026).
 * Job 20261226-partnerbereich-mediathek-abschnitt-auf-qiblanco-com.
 *
 * Alle Inhalte kommen vom Datendienst (gemeinsam.mediathek, nur Freigegebenes); hier
 * stehen nur Bedienworte. Ist nichts freigegeben, rendert der Abschnitt nichts.
 */
export function PartnerMediathek({mediathek, konten}) {
  const gruppen = mediathekGruppen(mediathek);
  if (!gruppen.length) return null;
  return (
    <div className="partner-mediathek" data-mediathek="">
      <KontoAbschnitt titel="Mediathek">
        {gruppen.map((g) => (
          <div key={g.gruppe} className="partner-mediathek__gruppe">
            <h3>{g.titel}</h3>
            <div className="partner-produkte">
              {g.eintraege.map((s) => (
                <Karte key={s.id} material={s} link={linkFuerProdukt(konten, s.produkt)} />
              ))}
            </div>
          </div>
        ))}
      </KontoAbschnitt>
    </div>
  );
}

function Karte({material, link}) {
  return (
    <article className="konto-karte" data-material={material.id}>
      <div className="partner-mediathek__kopf">
        <h4 className="konto-karte__titel">{material.titel}</h4>
        <a
          className="konto-cta konto-cta--sekundaer"
          href={`/account/partner/material/${material.id}`}
          aria-label={`PDF laden: ${material.titel}`}
        >
          PDF laden
        </a>
      </div>
      {material.gruppe === 'booklet' ? (
        <details className="konto-aufklappen">
          <summary>Booklet öffnen</summary>
          <Booklet material={material} link={link} />
        </details>
      ) : null}
      {material.bloecke?.length ? (
        <details className="konto-aufklappen">
          <summary>Leitfaden lesen</summary>
          <div className="konto-aufklappen__inhalt partner-mediathek__inhalt">
            {material.bloecke.map(([art, text], i) => {
              const Tag = art === 'titel' || art === 'kopf' ? 'h5' : 'p';
              return (
                <Tag key={i} className={`partner-mediathek__${art}`}>
                  {text}
                </Tag>
              );
            })}
          </div>
        </details>
      ) : null}
    </article>
  );
}

function Booklet({material, link}) {
  return (
    <div className="konto-aufklappen__inhalt partner-mediathek__inhalt">
      <div className="partner-produkt">
        {material.bild ? (
          <img
            className="partner-produkt__bild"
            src={material.bild}
            alt={material.titel}
            loading="lazy"
            width="160"
            height="160"
          />
        ) : null}
        <p>{material.kurz}</p>
      </div>
      <Teil titel="Links" eintraege={material.links}>
        {(l) => <a href={l.url === material.url && link ? link : l.url}>{l.titel}</a>}
      </Teil>
      <Teil titel="Studien" eintraege={material.studien}>
        {(s) => (
          <>
            <a href={s.url}>{s.titel}</a>
            {s.pdf ? (
              <>
                {' · '}
                <a href={s.pdf} aria-label={`${s.titel}, PDF`}>
                  PDF
                </a>
              </>
            ) : null}
          </>
        )}
      </Teil>
      <Teil titel="Texte zum Kopieren" eintraege={material.texte}>
        {(t) => <KopierText text={t} link={link} />}
      </Teil>
      <Teil titel="Fragen und Antworten" eintraege={material.fragen}>
        {(f) => (
          <details className="konto-aufklappen partner-mediathek__frage">
            <summary>{f.frage}</summary>
            <p>{f.antwort}</p>
          </details>
        )}
      </Teil>
    </div>
  );
}

function Teil({titel, eintraege, children}) {
  if (!eintraege?.length) return null;
  return (
    <div>
      <h5>{titel}</h5>
      <ul className="partner-mediathek__liste">
        {eintraege.map((e, i) => (
          <li key={i}>{children(e)}</li>
        ))}
      </ul>
    </div>
  );
}

function KopierText({text, link}) {
  const [stand, setStand] = useState('');
  const fertig = textMitLink(text.text, link);

  async function kopieren() {
    try {
      await navigator.clipboard.writeText(fertig);
      setStand('Kopiert');
    } catch {
      setStand('Bitte markieren und von Hand kopieren');
    }
  }

  return (
    <>
      <strong>{text.kanal}</strong>
      {text.betreff ? <p>Betreff: {text.betreff}</p> : null}
      <p className="partner-code partner-mediathek__text">{fertig}</p>
      <div className="partner-mediathek__kopieren">
        <button type="button" className="konto-cta konto-cta--sekundaer" onClick={kopieren}>
          Text kopieren
        </button>
        <span className="konto-meta" role="status">
          {stand}
        </span>
      </div>
    </>
  );
}
