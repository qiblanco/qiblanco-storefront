import {data, useFetcher, useLoaderData} from 'react-router';
import {KontoNav, KontoRahmen} from '~/components/konto/KontoUI';
import {
  PartnerKit,
  PartnerSeitencheck,
  PartnerSteuerangaben,
  PartnerZahlen,
} from '~/components/konto/PartnerUI';
import {PartnerMediathek} from '~/components/konto/PartnerMediathek';
import kontoStyles from '~/styles/konto.css?url';
import partnerStyles from '~/styles/konto-partner.css?url';
import elinaBewegungStyles from '~/styles/elina-bewegung.css?url';

/**
 * MESS-VORSCHAU DES PARTNERBEREICHS — NUR IM DEV-MODUS ERREICHBAR.
 * Job 20261006-GROSSJOB-partnerbereich-salesforce-aufbau-login.
 *
 * WOZU: /account/partner ist nur angemeldet sichtbar, und eine Anmeldung vom
 * Server aus geht nicht (Shopify hält die Server-IP für einen Bot, gemessen im
 * Kundenbereich-Job 2026-09-01 s05). Ohne renderbares Objekt wäre die
 * Design-Pflicht nicht messbar. Diese Route rendert EXAKT die Bausteine aus
 * components/konto/PartnerUI.jsx im Konto-Rahmen mit Beispieldaten in der Form,
 * die der Datendienst liefert.
 *
 * WAS DIESER BELEG NICHT IST: ein Score hier misst Markup und CSS, nicht den
 * Loader-Pfad und nicht echte Partnerdaten. Er läuft unter eigenem Slug
 * (konto-vorschau-partner-fixture), genau wie konto-vorschau-fixture.
 *
 * DER RIEGEL: der Loader wirft in der Produktion 404.
 *
 * MEDIATHEK: liegt app/vorschau-daten/partner-bereich.json (Antwort des Datendienstes für den
 * Testzugang, erzeugt von partnerbereich/pruefungen/vorschau_bereich.py, gitignoriert), zeigt
 * die Vorschau deren Mediathek. Ohne die Datei fehlt der Abschnitt wie live ohne Freigabe.
 */
const ERZEUGT = Object.values(
  import.meta.glob('../vorschau-daten/partner-bereich.json', {eager: true, import: 'default'}),
)[0];

export function links() {
  return [
    {rel: 'stylesheet', href: kontoStyles},
    {rel: 'stylesheet', href: partnerStyles},
    {rel: 'stylesheet', href: elinaBewegungStyles},
  ];
}

export const meta = () => [
  {title: 'Partnerbereich-Vorschau (intern)'},
  {name: 'robots', content: 'noindex, nofollow'},
];

const LINK = 'https://qiblanco.com/?sca_ref=1234567.Beispiel';
const BEISPIEL = {
  stand_utc: '2026-10-06T14:55:02Z',
  veraltet: false,
  gemeinsam: {
    provision_prozent: 10,
    uppromote_portal: 'https://aff.revolution.qiblanco.com',
    seitencheck: {status: 'ok', url: 'https://qiblanco.com/pages/partner'},
  },
  konto: {
    partner_id: 'aff:BEISPIEL',
    seit: '2024-03-12',
    link: LINK,
    codes: ['BEISPIEL10'],
    provision: {offen: 98.4, freigegeben: 312.15, ausgezahlt: 1840.0},
    klicks: {tage_30: 46, tage_90: 131},
    verkaeufe: {
      gesamt: 27,
      umsatz_gesamt: 25840.5,
      tage_30: {anzahl: 2, umsatz: 1968.0, provision: 196.8},
      tage_90: {anzahl: 5, umsatz: 4410.0, provision: 441.0},
      letzte: [
        {datum: '2026-10-02', betrag: 984.0, provision: 98.4, status: 'pending'},
        {datum: '2026-09-21', betrag: 984.0, provision: 98.4, status: 'approved'},
        {datum: '2026-08-30', betrag: 1243.0, provision: 124.3, status: 'paid'},
      ],
    },
    links: [
      {
        name: 'QiOne® 2 Pro',
        kurztext: 'QiOne® 2 Pro von Qi Blanco. Kompakt. Innovativ. Stark.',
        bild: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/QiOne1.webp?v=1732874828',
        link: 'https://qiblanco.com/products/qione-2-pro?sca_ref=1234567.Beispiel',
      },
      {
        name: 'QiBracelet®',
        kurztext: 'QiBracelet® von Qi Blanco. Eleganz und Schutz: dein Support.',
        bild: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/QiBracelet1.webp?v=1732874909',
        link: 'https://qiblanco.com/products/qibracelet?sca_ref=1234567.Beispiel',
      },
    ],
  },
};

// KOPIE (Beispieldaten, nur Dev-Vorschau): Ausschnitt aus partnerprogramm/config/steuerstatus-formular.json
// (Original auf dem Server, Stand 2026-12-01). Die echte Seite bekommt das Formular vom Datendienst.
const STEUER_FORMULAR = {
  "frage": "Wie bist du steuerlich aufgestellt?",
  "hinweis_kein_rat": "[Hinweistext des Datendienstes; in der Vorschau nicht abgebildet]",
  "bestaetigung": "Ich bestätige, dass die Angaben stimmen.",
  "hinweis_auszahlung": "Deine Provision kommt einmal im Quartal, sobald dein Guthaben 100 Euro erreicht. Trag vorher einmal deine Steuerangaben ein, dann können wir dir deine Provision auszahlen; bis dahin bleibt dein Guthaben stehen und verfällt nicht. Unten ausfüllen, bestätigen, fertig.",
  "gutschrift": {
    "fassung": "gutschrift-2026-12-01",
    "text": "Ich bin einverstanden, dass Qi Blanco meine Provision per Gutschrift abrechnet. Eine eigene Rechnung schreibe ich dafür nicht. Widersprechen kann ich jederzeit im Partnerkonto oder per E-Mail. Danach stelle ich für jede Auszahlung selbst eine Rechnung."
  },
  "optionen": [
    {
      "wert": "regel",
      "text": "Regelbesteuerung",
      "hilfe": "Du bist Unternehmerin oder Unternehmer in Deutschland und weist Umsatzsteuer aus.",
      "sitzland": "DE",
      "pflicht": [
        "sitzland",
        "steuernummer_oder_ust_idnr"
      ]
    },
    {
      "wert": "klein",
      "text": "Kleinunternehmer nach § 19 UStG",
      "hilfe": "Du bist Unternehmerin oder Unternehmer in Deutschland und weist keine Umsatzsteuer aus.",
      "sitzland": "DE",
      "pflicht": [
        "sitzland",
        "steuernummer"
      ]
    },
    {
      "wert": "eu",
      "text": "Unternehmen im EU-Ausland",
      "hilfe": "Du bist Unternehmerin oder Unternehmer in einem anderen EU-Land.",
      "sitzland": "EU_AUSSER_DE",
      "pflicht": [
        "sitzland",
        "ust_idnr"
      ]
    },
    {
      "wert": "drittland",
      "text": "Unternehmen im Drittland",
      "hilfe": "Du bist Unternehmerin oder Unternehmer außerhalb der EU, zum Beispiel Schweiz, Vereinigtes Königreich oder USA.",
      "sitzland": "DRITTLAND",
      "pflicht": [
        "sitzland"
      ]
    },
    {
      "wert": "gelegentlich",
      "text": "Gelegentliche Vermittlung ohne Gewerbe",
      "hilfe": "Du empfiehlst Qi Blanco nur hin und wieder und hast dafür kein Gewerbe und keine Firma.",
      "sitzland": "ALLE",
      "pflicht": [
        "sitzland"
      ],
      "bestaetigung": "Ich bestätige: Ich vermittle nur gelegentlich, nicht dauerhaft und nicht regelmäßig, und ich habe dafür kein Gewerbe.",
      "freigrenze": {
        "text": "Einkünfte aus gelegentlichen Vermittlungen bleiben nach § 22 Nr. 3 EStG einkommensteuerfrei, solange sie zusammen mit deinen anderen gelegentlichen Leistungen im Kalenderjahr unter 256 Euro liegen. Das ist eine Freigrenze: Ab 256 Euro ist der gesamte Betrag steuerpflichtig, nicht nur der Rest darüber. Wer dauerhaft und regelmäßig vermittelt, gilt als nachhaltig tätig und wählt bitte eine der anderen Möglichkeiten."
      }
    }
  ]
};

// ?steuer=offen (Vorgabe) | eingegangen | vollstaendig | test — die Zustände des Abschnitts zum Messen.
function steuerBeispiel(zustand) {
  return {
    partner: true,
    test: zustand === 'test',
    steuerstatus: {vollstaendig: zustand === 'vollstaendig', fehlt: []},
    eingegangen: zustand === 'eingegangen' ? '2026-12-01T10:40:00Z' : undefined,
    auszahlung: {termin_de: '15. Januar 2027', mindestsumme_eur: 100},
    formular: STEUER_FORMULAR,
    // Beispiel-Auszug: die echte Seite bekommt die vollständige Auswahl vom Datendienst (aus dem Rechtsraum-Kern).
    laender: {DE: ['DE'], EU_AUSSER_DE: ['AT', 'FR', 'IT'], DRITTLAND: ['CH', 'GB', 'US'], ALLE: ['DE', 'AT', 'CH', 'US']},
  };
}

export async function loader({request}) {
  if (process.env.NODE_ENV === 'production') {
    throw new Response('Not Found', {status: 404});
  }
  const zustand = new URL(request.url).searchParams.get('steuer') || 'offen';
  return data({steuer: steuerBeispiel(zustand)});
}

// Dev-Vorschau: zeigt die Fehlerdarstellung so, wie der Dienst sie liefert (Satz am Feld).
export async function action() {
  if (process.env.NODE_ENV === 'production') {
    throw new Response('Not Found', {status: 404});
  }
  return data(
    {fehler: {steuernummer: 'Bitte deine Steuernummer angeben.'}, meldung: 'Bitte prüf die markierten Angaben.'},
    {status: 400},
  );
}

export default function KontoVorschauPartner() {
  const b = BEISPIEL;
  const {steuer} = useLoaderData();
  const steuerFetcher = useFetcher();
  return (
    <KontoRahmen
      eyebrow="Dein Konto"
      titel="Willkommen, Mira"
      lede="Hier findest du deine Bestellungen, deine Daten und deine Adressen."
    >
      <KontoNav aktiv="/account/partner" />
      <div className="partner-bereich">
        {!steuer.steuerstatus.vollstaendig && !steuer.eingegangen ? (
          <PartnerSteuerangaben daten={steuer} fetcher={steuerFetcher} />
        ) : null}
        <PartnerZahlen
          konto={b.konto}
          stand={b.stand_utc}
          veraltet={b.veraltet}
          portal={b.gemeinsam.uppromote_portal}
        />
        <PartnerKit konto={b.konto} provisionProzent={b.gemeinsam.provision_prozent} />
        <PartnerMediathek mediathek={ERZEUGT?.gemeinsam?.mediathek} konten={ERZEUGT?.konten} />
        {steuer.steuerstatus.vollstaendig || steuer.eingegangen ? (
          <PartnerSteuerangaben daten={steuer} fetcher={steuerFetcher} />
        ) : null}
        <PartnerSeitencheck seitencheck={b.gemeinsam.seitencheck} />
      </div>
    </KontoRahmen>
  );
}
