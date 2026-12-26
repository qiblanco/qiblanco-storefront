import {data as remixData, useFetcher, useLoaderData} from 'react-router';
import {
  PartnerKeinKonto,
  PartnerKit,
  PartnerSeitencheck,
  PartnerSteuerangaben,
  PartnerStoerung,
  PartnerZahlen,
} from '~/components/konto/PartnerUI';
import {PartnerMediathek} from '~/components/konto/PartnerMediathek';
import partnerStyles from '~/styles/konto-partner.css?url';
import elinaBewegungStyles from '~/styles/elina-bewegung.css?url';

/**
 * Partnerbereich: /account/partner
 * Job 20261006-GROSSJOB-partnerbereich-salesforce-aufbau-login.
 *
 * ZUGANG: dieselbe Anmeldung wie jedes Kundenkonto (Shopify Customer Account API,
 * passwortloser Code per Mail). Ohne Anmeldung leitet handleAuthStatus() auf
 * /account/login um, bevor irgendetwas geladen wird.
 *
 * DATEN: der Loader reicht das Zugangstoken des angemeldeten Kunden an den
 * Datendienst des Servers weiter (POST, serverseitig, nie aus dem Browser).
 * Der Dienst prüft das Token selbst bei Shopify und gibt nur den Datensatz der
 * von Shopify bestätigten Mailadresse zurück. Ob jemand Partner ist, entscheidet
 * also der Server, nicht diese Seite und nicht ein "ist angemeldet".
 *
 * KEIN GEHEIMNIS IN DIESER DATEI: die Adresse des Dienstes ist öffentlich und
 * ohne gültiges Kundentoken antwortet er 401.
 *
 * RÜCKWEG ohne Deploy: PB_DIENST=off in partnerbereich.conf auf dem Server ->
 * der Dienst antwortet 503, die Seite zeigt PartnerStoerung und keine Zahlen.
 *
 * STEUERANGABEN (Elina EL-20261120-36ea00ee, EL-20261201-0ba0df94, -2b9a1788,
 * Job 20261201-partnerbereich-steuerstatus-formular): der Loader liest den Stand
 * über /v1/steuerstatus (aktion lesen), die Action dieser Route speichert
 * (aktion speichern). Beides serverseitig mit dem Kundentoken, wie oben; der
 * Browser sieht nie ein Token. Rückweg ohne Deploy: PB_STEUERSTATUS=off ->
 * der Dienst antwortet 503, der Abschnitt Steuerangaben fällt weg, der Rest
 * der Seite bleibt.
 *
 * MEDIATHEK (Elina 23.12.2026, Job 20261226-partnerbereich-mediathek-abschnitt-auf-qiblanco-com):
 * gemeinsam.mediathek trägt nur, was Elina im Dashboard freigegeben hat; ohne Freigabe oder mit
 * PB_MEDIATHEK=off rendert der Abschnitt nichts. PDFs: account.partner.material.$id.jsx.
 */
const PARTNER_API = 'https://partner.65-108-150-121.sslip.io/v1/bereich';
const STEUER_API = 'https://partner.65-108-150-121.sslip.io/v1/steuerstatus';
const UA = 'qiblanco-storefront/partnerbereich';

async function steuerAnfrage(token, rumpf) {
  const antwort = await fetch(STEUER_API, {
    method: 'POST',
    headers: {Authorization: token, 'User-Agent': UA, 'Content-Type': 'application/json'},
    body: JSON.stringify(rumpf),
    signal: AbortSignal.timeout(8000),
  });
  let inhalt = {};
  try {
    inhalt = await antwort.json();
  } catch {
    inhalt = {};
  }
  return {status: antwort.status, inhalt};
}

// Meldungen für Antworten ohne Feldfehler. Feldfehler (inhalt.fehler) zeigt die Seite 1:1 am Feld.
const MELDUNG = {
  bestaetigung_fehlt: 'Bitte bestätige, dass die Angaben stimmen.',
  ungueltig: 'Das hat so nicht geklappt. Bitte prüf deine Angaben und versuch es noch einmal.',
  zu_viele_anfragen: 'Zu viele Versuche in kurzer Zeit. Bitte versuch es in ein paar Minuten noch einmal.',
  nicht_angemeldet: 'Deine Anmeldung ist abgelaufen. Bitte melde dich neu an.',
  pausiert: 'Das Speichern ist gerade nicht möglich. Versuch es in ein paar Minuten noch einmal.',
};
const MELDUNG_SONST = 'Deine Angaben konnten gerade nicht gespeichert werden. Versuch es in ein paar Minuten noch einmal.';

export function links() {
  return [
    {rel: 'stylesheet', href: partnerStyles},
    {rel: 'stylesheet', href: elinaBewegungStyles},
  ];
}

export const meta = () => {
  return [{title: 'Partnerbereich | Qi Blanco'}, {name: 'robots', content: 'noindex'}];
};

/**
 * @param {LoaderFunctionArgs}
 */
export async function loader({context}) {
  await context.customerAccount.handleAuthStatus();
  const token = await context.customerAccount.getAccessToken();

  let bereich = null;
  let steuer = null;
  let stoerung = false;
  if (!token) {
    stoerung = true;
  } else {
    const [b, st] = await Promise.allSettled([
      fetch(PARTNER_API, {
        method: 'POST',
        headers: {Authorization: token, 'User-Agent': UA},
        signal: AbortSignal.timeout(8000),
      }).then(async (antwort) => (antwort.status === 200 ? antwort.json() : null)),
      steuerAnfrage(token, {aktion: 'lesen'}),
    ]);
    if (b.status === 'fulfilled' && b.value) {
      bereich = b.value;
    } else {
      stoerung = true;
    }
    // Steuerangaben sind ein eigener Abschnitt: fallen sie aus (Schalter aus, Störung), bleibt der Rest der Seite.
    if (st.status === 'fulfilled' && st.value.status === 200 && st.value.inhalt.partner) {
      steuer = st.value.inhalt;
    }
  }

  return remixData(
    {bereich, steuer, stoerung},
    {headers: {'Cache-Control': 'no-cache, no-store, must-revalidate'}},
  );
}

/**
 * Speichern der Steuerangaben. Antwort an die Seite: {gespeichert, meldung} oder
 * {fehler: {feld: Satz des Dienstes}, meldung}. Keine Werte zurück.
 * @param {ActionFunctionArgs}
 */
export async function action({request, context}) {
  await context.customerAccount.handleAuthStatus();
  const token = await context.customerAccount.getAccessToken();
  if (!token) return remixData({meldung: MELDUNG.nicht_angemeldet}, {status: 401});
  const form = await request.formData();
  const text = (k) => {
    const v = form.get(k);
    return typeof v === 'string' && v.trim() ? v.trim().slice(0, 300) : null;
  };
  const rumpf = {
    aktion: 'speichern',
    werte: {
      steuerstatus: text('steuerstatus'),
      sitzland: text('sitzland'),
      steuernummer: text('steuernummer'),
      ust_idnr: text('ust_idnr'),
    },
    bestaetigt: form.get('bestaetigt') === 'ja',
    zustimmung_gutschrift: form.get('zustimmung_gutschrift') === 'ja',
    erklaerung_gelegentlich: form.get('erklaerung_gelegentlich') === 'ja',
  };
  try {
    const {status, inhalt} = await steuerAnfrage(token, rumpf);
    if (status === 200 && inhalt.status === 'gespeichert') {
      return {
        gespeichert: true,
        meldung: inhalt.test
          ? 'Testzugang: deine Angaben sind gültig. Gespeichert wurde nichts.'
          : 'Danke, deine Angaben sind eingegangen. Wir übernehmen sie innerhalb eines Tages.',
      };
    }
    if (inhalt.fehler && typeof inhalt.fehler === 'object') {
      return remixData(
        {fehler: inhalt.fehler, meldung: 'Bitte prüf die markierten Angaben.'},
        {status: 400},
      );
    }
    return remixData({meldung: MELDUNG[inhalt.status] || MELDUNG_SONST}, {status: status || 502});
  } catch {
    return remixData({meldung: MELDUNG_SONST}, {status: 502});
  }
}

export default function Partnerbereich() {
  /** @type {LoaderReturnData} */
  const {bereich, steuer, stoerung} = useLoaderData();
  const steuerFetcher = useFetcher();

  if (stoerung || !bereich) return <PartnerStoerung />;
  if (!bereich.partner) return <PartnerKeinKonto />;

  const gemeinsam = bereich.gemeinsam || {};
  const konten = bereich.konten || [];
  // Fehlen die Steuerangaben noch, steht der Abschnitt oben (das braucht den Partner); sonst unten.
  const steuerOben = Boolean(steuer && !steuer.steuerstatus?.vollstaendig && !steuer.eingegangen);
  const steuerAbschnitt = steuer ? <PartnerSteuerangaben daten={steuer} fetcher={steuerFetcher} /> : null;
  return (
    <div className="partner-bereich">
      {bereich.test ? (
        <p className="konto-merker konto-merker--gold">Testzugang mit Beispieldaten</p>
      ) : null}
      {steuerOben ? steuerAbschnitt : null}
      {konten.map((konto) => (
        <div key={konto.partner_id}>
          <PartnerZahlen
            konto={konto}
            stand={bereich.stand_utc}
            veraltet={bereich.veraltet}
            portal={gemeinsam.uppromote_portal}
          />
          <PartnerKit konto={konto} provisionProzent={gemeinsam.provision_prozent} />
        </div>
      ))}
      <PartnerMediathek mediathek={gemeinsam.mediathek} konten={konten} />
      {steuerOben ? null : steuerAbschnitt}
      <PartnerSeitencheck seitencheck={gemeinsam.seitencheck} />
    </div>
  );
}

/** @typedef {import('react-router').LoaderFunctionArgs} LoaderFunctionArgs */
/** @typedef {import('react-router').ActionFunctionArgs} ActionFunctionArgs */
/** @typedef {import('react-router').SerializeFrom<typeof loader>} LoaderReturnData */
