import {useRef, useState} from 'react';
import {useElinaBewegung} from '~/components/reusables/useElinaBewegung';
import {
  KontoAbschnitt,
  KontoErfolg,
  KontoFehler,
  KontoLeer,
} from '~/components/konto/KontoUI';

/**
 * Darstellung des Partnerbereichs (/account/partner).
 *
 * REGEL WIE IN KontoUI.jsx: hier steht keine Datenbeschaffung, nur Darstellung
 * aus Props. Die Daten holt der Loader der Route beim Datendienst des Servers
 * (partnerbereich), der das Shopify-Kundentoken selbst prüft und nur den
 * Datensatz der bestätigten Mailadresse zurückgibt.
 *
 * Beträge sind eine Lesekopie aus UpPromote mit Zeitstempel. Gerechnet und
 * ausgezahlt wird dort; deshalb steht neben den Zahlen der Weg zu UpPromote.
 */

const EUR = new Intl.NumberFormat('de-DE', {style: 'currency', currency: 'EUR'});
// Ganzer Betrag ohne Nachkommastellen ("50 €"), sonst cent-genau (Christian 13.10.2026).
const EUR_GANZ = new Intl.NumberFormat('de-DE', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});
const ZAHL = new Intl.NumberFormat('de-DE');
const STAND = new Intl.DateTimeFormat('de-DE', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Berlin',
});
const TAG = new Intl.DateTimeFormat('de-DE', {dateStyle: 'medium', timeZone: 'UTC'});

const STATUS_TEXT = {pending: 'offen', approved: 'freigegeben', paid: 'ausgezahlt'};

function geld(wert) {
  const n = Number(wert) || 0;
  return (Math.round(n * 100) % 100 === 0 ? EUR_GANZ : EUR).format(n);
}

function tag(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : TAG.format(d);
}

export function standText(iso) {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? `${STAND.format(d)} Uhr` : 'unbekannt';
}

function Kachel({wert, text}) {
  return (
    <div className="partner-kachel">
      <span className="partner-kachel__wert">{wert}</span>
      <span className="partner-kachel__text">{text}</span>
    </div>
  );
}

/** Abschnitt 1: Kennzahlen aus UpPromote. */
export function PartnerZahlen({konto, stand, veraltet, portal}) {
  const v = konto.verkaeufe || {};
  const p = konto.provision || {};
  const klicks = konto.klicks;
  const letzte = v.letzte || [];
  return (
    <KontoAbschnitt
      titel="Deine Zahlen"
      beschreibung={`Stand ${standText(stand)}. Auszahlung und Kontodaten verwaltest du in UpPromote.`}
    >
      {veraltet ? (
        <p className="konto-fehler" role="status">
          Diese Zahlen sind älter als sechs Stunden. Den aktuellen Stand zeigt UpPromote.
        </p>
      ) : null}
      <div className="partner-kacheln">
        <Kachel
          wert={klicks ? ZAHL.format(klicks.tage_30 || 0) : '–'}
          text="Klicks, 30 Tage"
        />
        <Kachel wert={ZAHL.format(v.tage_30?.anzahl || 0)} text="Verkäufe, 30 Tage" />
        <Kachel wert={geld(p.offen)} text="Provision offen" />
        <Kachel wert={geld(p.freigegeben)} text="Provision freigegeben" />
        <Kachel wert={geld(p.ausgezahlt)} text="Bereits ausgezahlt" />
      </div>
      <p className="partner-luft">
        Seit {tag(konto.seit)}: {ZAHL.format(v.gesamt || 0)} Verkäufe über deinen Code oder Link,{' '}
        {geld(v.umsatz_gesamt)} Umsatz. In 90 Tagen: {ZAHL.format(v.tage_90?.anzahl || 0)} Verkäufe
        {klicks ? `, ${ZAHL.format(klicks.tage_90 || 0)} Klicks` : ''}.
      </p>
      {letzte.length ? (
        <div className="konto-karte partner-luft">
          <h3 className="konto-karte__titel">Letzte Verkäufe</h3>
          <ul className="partner-liste">
            {letzte.map((z, i) => (
              <li key={`${z.datum}-${i}`} className="partner-liste__zeile">
                <span>{tag(z.datum)}</span>
                <span>{geld(z.betrag)}</span>
                <span>Provision {geld(z.provision)}</span>
                <span className="konto-merker">{STATUS_TEXT[z.status] || z.status}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="konto-form__knoepfe--luft">
        <a className="konto-cta konto-cta--sekundaer" href={portal} rel="noopener">
          Zu UpPromote: Auszahlung und Kontodaten
        </a>
      </div>
    </KontoAbschnitt>
  );
}

/** Abschnitt 2: Sales-Kit mit persönlichem Link je Produkt. */
export function PartnerKit({konto, provisionProzent}) {
  const links = (konto.links || []).filter((l) => l.link);
  return (
    <KontoAbschnitt
      titel="Dein Sales-Kit"
      beschreibung="Fertige Sätze, Bilder und Links mit deiner Kennung. Erzähl dazu, was du selbst erlebst."
    >
      <div className="konto-karte">
        <h3 className="konto-karte__titel">Dein Link und dein Code</h3>
        {konto.link ? <p className="partner-code">{konto.link}</p> : null}
        {(konto.codes || []).map((c) => (
          <p key={c} className="partner-code">
            {c}
          </p>
        ))}
        {provisionProzent ? (
          <p className="konto-meta">
            {provisionProzent} % Provision auf jedes Produkt, auch auf Crystal Cacao®.
          </p>
        ) : null}
      </div>
      <div className="partner-produkte partner-luft">
        {links.map((l) => (
          <article key={l.name} className="konto-karte partner-produkt">
            {l.bild ? (
              <img
                className="partner-produkt__bild"
                src={l.bild}
                alt={l.name}
                loading="lazy"
                width="160"
                height="160"
              />
            ) : null}
            <div>
              <h3 className="konto-karte__titel">{l.name}</h3>
              <p>{l.kurztext}</p>
              <p className="partner-code">{l.link}</p>
            </div>
          </article>
        ))}
      </div>
    </KontoAbschnitt>
  );
}

/** Abschnitt 3: Einstieg zum Seitencheck. */
export function PartnerSeitencheck({seitencheck}) {
  const url = seitencheck?.url;
  return (
    <KontoAbschnitt
      titel="Seitencheck"
      beschreibung="Wir prüfen deine Seite auf Verkauf, Design, SEO, Sichtbarkeit in KI-Antworten und Technik. Du bekommst die Auswertung als PDF."
    >
      {url ? (
        <a className="konto-cta" href={url} rel="noopener">
          Meine Seite prüfen lassen
        </a>
      ) : (
        <p className="konto-meta">Der Seitencheck kommt in Kürze an diese Stelle.</p>
      )}
    </KontoAbschnitt>
  );
}

/** Kein Partnerkonto unter der angemeldeten Adresse. */
export function PartnerKeinKonto() {
  return (
    <KontoAbschnitt titel="Partnerbereich">
      <KontoLeer
        text="Mit dieser E-Mail-Adresse ist kein Partnerkonto verbunden. Melde dich mit der Adresse an, die du in unserem Partnerprogramm nutzt."
        ctaText="Zum Partnerprogramm"
        ctaZu="/pages/affiliate-partnerprogramm"
      />
    </KontoAbschnitt>
  );
}

/** Datendienst nicht erreichbar: keine Zahlen, kein Raten. */
export function PartnerStoerung() {
  return (
    <KontoAbschnitt titel="Partnerbereich">
      <p className="konto-fehler" role="alert">
        Deine Zahlen sind gerade nicht erreichbar. Versuch es in ein paar Minuten noch einmal.
      </p>
    </KontoAbschnitt>
  );
}

/* ─── Steuerangaben (Elina EL-20261120-36ea00ee, EL-20261201-0ba0df94, -2b9a1788) ───
 *
 * Optionen, Pflichtangaben und Hinweistexte kommen vom Datendienst (EINE Quelle:
 * partnerprogramm/config/steuerstatus-formular.json). Diese Datei legt keinen
 * Steuerstatus, keine Pflichtregel und keinen Text fest, nur die Darstellung.
 * Geprüft wird im Dienst; seine Fehlersätze stehen hier 1:1 am Feld.
 */

// Sitzland-Auswahl je Möglichkeit kommt vom Datendienst („laender“, gerechnet aus dem Rechtsraum-Kern
// rechtsraum-regel/src/rr_kern.py, Elina EL-20261201-1f2fb169). Diese Datei führt keine eigene Länderliste.

function landName(code) {
  try {
    return new Intl.DisplayNames(['de'], {type: 'region'}).of(code) || code;
  } catch {
    return code;
  }
}

function laender(art, listen) {
  const liste = (listen && listen[art]) || (art === 'DE' ? ['DE'] : []);
  return liste
    .map((c) => ({code: c, name: landName(c)}))
    .sort((a, b) => (a.code === 'DE' ? -1 : b.code === 'DE' ? 1 : a.name.localeCompare(b.name, 'de')));
}

function FeldFehler({id, text}) {
  if (!text) return null;
  return (
    <span className="partner-steuer__feldfehler" id={id} role="alert">
      {text}
    </span>
  );
}

function datumText(iso) {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? STAND.format(d) : '';
}

/**
 * Abschnitt Steuerangaben.
 * @param {{daten: object, fetcher: object}} props daten = Antwort von /v1/steuerstatus (lesen),
 *   fetcher = useFetcher() der Route (Speichern läuft serverseitig über die Route-Action).
 */
export function PartnerSteuerangaben({daten, fetcher}) {
  const formular = daten?.formular;
  const stand = daten?.steuerstatus || {};
  const optionen = formular?.optionen || [];
  const [wahl, setWahl] = useState('');
  const option = optionen.find((o) => o.wert === wahl);
  const ergebnis = fetcher?.data;
  const fehler = (ergebnis && ergebnis.fehler) || {};
  const sendet = fetcher?.state !== 'idle';
  const gespeichert = Boolean(ergebnis?.gespeichert);
  const vollstaendig = stand.vollstaendig === true;
  // Elinas Design-Regel D2, Arbeitsflächen-Klausel: nur die Terminzeile blendet einmal ein; Felder und Knöpfe nie.
  const wurzel = useRef(null);
  useElinaBewegung(wurzel, [optionen.length]);
  if (!optionen.length) return null;

  const pflicht = option?.pflicht || [];
  const zeigtSteuernummer = pflicht.includes('steuernummer') || pflicht.includes('steuernummer_oder_ust_idnr');
  const zeigtUstId = pflicht.includes('ust_idnr') || pflicht.includes('steuernummer_oder_ust_idnr');
  const gutschrift = option && option.wert !== 'gelegentlich' && formular?.gutschrift?.text;
  const termin = daten?.auszahlung?.termin_de;

  const formularKnoten = (
    <fetcher.Form method="post" className="konto-form partner-steuer__form">
      <fieldset className="partner-steuer__wahl">
        <legend>{formular.frage}</legend>
        {optionen.map((o) => (
          <label key={o.wert} className="partner-steuer__option" htmlFor={`steuerstatus-${o.wert}`}>
            <input
              id={`steuerstatus-${o.wert}`}
              aria-label={o.text}
              type="radio"
              name="steuerstatus"
              value={o.wert}
              checked={wahl === o.wert}
              onChange={() => setWahl(o.wert)}
              required
            />
            <span className="partner-steuer__optiontext">
              <strong>{o.text}</strong>
              <span className="konto-meta">{o.hilfe}</span>
            </span>
          </label>
        ))}
        <FeldFehler id="fehler-steuerstatus" text={fehler.steuerstatus} />
      </fieldset>

      {option ? (
        <>
          <label htmlFor="sitzland">
            <span>Sitzland</span>
            <select id="sitzland" name="sitzland" required defaultValue={option.sitzland === 'DE' ? 'DE' : ''} key={option.wert}>
              {option.sitzland === 'DE' ? null : <option value="">Bitte wählen</option>}
              {laender(option.sitzland, daten?.laender).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
            <FeldFehler id="fehler-sitzland" text={fehler.sitzland} />
          </label>

          {zeigtSteuernummer ? (
            <label htmlFor="steuernummer">
              <span>
                Steuernummer
                {pflicht.includes('steuernummer_oder_ust_idnr') ? ' (oder USt-IdNr.)' : ''}
              </span>
              <input id="steuernummer" name="steuernummer" type="text" inputMode="numeric" autoComplete="off" />
              <FeldFehler id="fehler-steuernummer" text={fehler.steuernummer} />
            </label>
          ) : null}

          {zeigtUstId ? (
            <label htmlFor="ust_idnr">
              <span>
                USt-IdNr.
                {pflicht.includes('steuernummer_oder_ust_idnr') ? ' (oder Steuernummer)' : ''}
              </span>
              <input id="ust_idnr" name="ust_idnr" type="text" autoComplete="off" autoCapitalize="characters" />
              <FeldFehler id="fehler-ust_idnr" text={fehler.ust_idnr} />
            </label>
          ) : null}

          {option.wert === 'gelegentlich' ? (
            <>
              {option.freigrenze?.text ? (
                <p className="konto-meta partner-steuer__hinweis">{option.freigrenze.text}</p>
              ) : null}
              <label className="partner-steuer__haken">
                <input type="checkbox" name="erklaerung_gelegentlich" value="ja" required />
                <span>{option.bestaetigung}</span>
              </label>
              <FeldFehler id="fehler-erklaerung" text={fehler.erklaerung} />
            </>
          ) : null}

          <label className="partner-steuer__haken">
            <input type="checkbox" name="bestaetigt" value="ja" required />
            <span>{formular.bestaetigung || 'Ich bestätige, dass die Angaben stimmen.'}</span>
          </label>

          {gutschrift ? (
            <>
              <label className="partner-steuer__haken">
                <input type="checkbox" name="zustimmung_gutschrift" value="ja" required />
                <span>{formular.gutschrift.text}</span>
              </label>
              <FeldFehler id="fehler-gutschrift" text={fehler.gutschrift} />
            </>
          ) : null}

          {formular.hinweis_kein_rat ? <p className="konto-meta">{formular.hinweis_kein_rat}</p> : null}

          <KontoFehler>{ergebnis?.meldung && !gespeichert ? ergebnis.meldung : null}</KontoFehler>

          <div className="konto-form__knoepfe">
            <button className="konto-cta konto-cta--breit" type="submit" disabled={sendet}>
              {sendet ? 'Wird gespeichert …' : 'Speichern'}
            </button>
          </div>
        </>
      ) : null}
    </fetcher.Form>
  );

  return (
    <div ref={wurzel}>
      <KontoAbschnitt titel="Steuerangaben" beschreibung={formular.hinweis_auszahlung}>
      {daten?.test ? (
        <p className="konto-merker konto-merker--gold">Testzugang: es wird geprüft, aber nichts gespeichert</p>
      ) : null}
      {termin ? (
        <p className="partner-steuer__termin" data-eb="">
          Nächste Auszahlung: {termin}
        </p>
      ) : null}
      {gespeichert ? (
        <KontoErfolg>{ergebnis.meldung}</KontoErfolg>
      ) : daten?.eingegangen ? (
        <KontoErfolg>
          Deine Angaben vom {datumText(daten.eingegangen)} Uhr sind bei uns eingegangen. Wir übernehmen sie innerhalb eines Tages.
        </KontoErfolg>
      ) : vollstaendig ? (
        <KontoErfolg>Deine Steuerangaben sind vollständig.</KontoErfolg>
      ) : null}
      <div className="konto-karte partner-luft">
        {vollstaendig || daten?.eingegangen || gespeichert ? (
          <details className="partner-steuer__aendern">
            <summary>Angaben ändern</summary>
            {formularKnoten}
          </details>
        ) : (
          formularKnoten
        )}
      </div>
      </KontoAbschnitt>
    </div>
  );
}
