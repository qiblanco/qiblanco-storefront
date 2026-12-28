import {useEffect, useId, useRef, useState} from 'react';
import {
  Link,
  data,
  redirect,
  useFetcher,
  useLoaderData,
  useSearchParams,
} from 'react-router';
import {useAktionsergebnisUeberRevalidierung} from '~/lib/aktionsergebnis';
import {canonicalLink} from '~/lib/seo';
import {seitenSignale} from '~/lib/seiten-seo';
import {buyerIpAusRequest} from '~/lib/interner-verkehr';
import {artikelInhaltAufraeumen} from '~/lib/blog-inhalt';
import {fremdHtmlMitBildAuszeichnung} from '~/lib/fremd-html-bilder';
import {teilnahmeLink} from '~/lib/coming-home.server';
import {
  BLOG_HANDLE as BLOG_HANDLE_SERVER,
  abmeldeZustand,
  anmeldeZustand,
  apiBasis,
  apiPost,
  artikelLaden,
  bestaetigeZustand,
  eingabePruefen,
  istMessfixtur,
  MESSFIXTUR_NAME,
  messfixturDaten,
  seitenDaten,
  tokenAusCookie,
  tokenCookie,
  tokenCookieLoeschen,
  tokenGueltig,
  ueberschriftenTiefer,
} from '~/lib/coming-home-live.server';
import {vierThemenDaten} from '~/lib/coming-home-felder';
import liveStyles from '~/styles/live.css?url';
import serviceAppleStyles from '~/styles/service-apple.css?url';
import elinaBewegungStyles from '~/styles/elina-bewegung.css?url';
import {useElinaBewegung} from '~/components/reusables/useElinaBewegung';
import {appleSeiteLaden} from '~/lib/apple-seiten';
import {VierThemen} from '~/components/coming-home/VierThemen';
import {AppleSeite} from '~/components/apple-seite/AppleSeite';
import {AppleAnna} from '~/components/apple-seite/AppleSektionen';
import terminKachelStyles from '~/styles/live-termin-kachel.css?url';

/**
 * /pages/live — COMING HOME LIVE: nächster Termin, Anmeldung, Rückblick.
 *
 * NEUE FASSUNG (SEITE_NEU_AN, Grossjob 20261020-GROSSJOB-coming-home-live-
 * seite-neu-nach-christians-idee-pr-manager-als-chef-zusammenfassungen-live,
 * Segment s02, Vertrag KONZEPT.md Abschnitt 4). Christian 20.10.2026 zur
 * vorigen Fassung: „die Idee ist doch ganz anders … das bitte jetzt mal neu
 * machen mit PR-Manager als Chef.“ Reihenfolge nach seiner Idee: Kopf (was
 * wir machen, in den Worten von Anna und Christian, Eckdaten, wie man
 * teilnimmt) -> nächster Termin mit Thema -> Anmeldung -> je vergangene Woche
 * die schriftliche Zusammenfassung (Datum, Thema, Teaser, die Inhalte),
 * neueste zuerst; jede Woche mit vollem Text im HTML, ältere eingeklappt.
 *
 * KORREKTUR 22.10.2026 (Grossjob 20261022-coming-home-live-seite-christian-
 * korrektur-namen-coaching-bild-ausklappen, s02). Christian: „Mir fehlt oben
 * noch das Bild … wo man Anna und mich zusammen sieht“ und „immer eine
 * Zusammenfassung und dann zum Ausklappen. Auch die erste schon.“
 *   BILD_OBEN_AN: Standbild aus der Zoom-Aufnahme vom 11.10.2026 unter dem
 *     Titel (data-ch-live="bild"). Nur Anna und Christian, das Namensschild
 *     von Zoom ist weggeschnitten, keine Teilnehmenden im Bild.
 *   ALLE_EINGEKLAPPT_AN: jede Woche gleich, auch die neueste: Datum, Titel,
 *     Teaser sichtbar, der volle Text in <details> (steht trotzdem im HTML).
 * Rückweg je Schalter false, sonst hb-deploy revert.
 * Probe: coming-home/pruefungen/probe_live_bild_ausklappen.py.
 * Den sichtbaren Text hat der PR-Chef (pr-manager chef pruefe) freigegeben.
 * Merkmal nur der neuen Fassung: data-ch-live-fassung="neu-20261020".
 * BLUE-GREEN: SEITE_NEU_AN = false rendert die Fassung von #957/#958.
 *
 * SPEZIAL BEIM GASTGEBER (Grossjob 20261025-webinar-heal-world-0111, s03).
 * Christian 25.10.2026:
 * „das bitte auf live so implemtnieren das die leute sich anmelden können.
 * bitte dazu schreiben das anmeldung notwendig ist. thema aus dem link
 * nehmen.“ und „1.11 => Coming Home Spezial: Live bei Heal World Summit also
 * das ganze pro aktive Framen“. Trägt der nächste Termin `extern` (Blog-Tag
 * ch-anmeldung-extern, Naht N1), zeigt die Termin-Karte „Anmeldung notwendig“
 * und den Knopf zur Zoom-Anmeldung des Gastgebers, im selben Tab
 * (data-ch-live-extern-link). Der Coming-Home-Anmeldeblock nennt dann den
 * nächsten eigenen Sonntag; nach Anmeldung oder Bestätigung steht dort, dass
 * am Spezial-Tag nur die Anmeldung des Gastgebers gilt.
 * Rückweg: SPEZIAL_AN = false (Karte wie vor s03, ohne Knopf zum Gastgeber),
 * sonst hb-deploy revert. Testdaten: COMING_HOME_FIXTUR=spezial.
 *
 * Die Beschreibung unten gilt der Fassung vom 18.10.2026 (SEITE_NEU_AN = false).
 *
 * Grossjob 20261018-GROSSJOB-coming-home-zoom-aufnahme-transkript-
 * zusammenfassung-homepage-reiter-live, Segment s04. Christian 18.10.2026:
 * „auf der Homepage … unter 'Mehr' unter dem Reiter 'Live' … beschreiben, was
 * wir da machen, und dann die Zusammenfassung … pro Woche festhalten, und
 * oben steht immer der neueste Termin … welches Thema", Nachtrag: „dass man
 * sich zu den Calls mit Name und E-Mail-Adresse anmelden kann … ein
 * Anmeldefenster … auf diesem Live-Reiter".
 *
 * AUFBAU (KONZEPT §7), Messmarker data-ch-live=kopf|termin|anmeldung|rueckblick
 * (Probe coming-home/pruefungen/probe_live_seite.py):
 *   (1) Kopf: was wir machen, wie man teilnimmt. Belegte Sätze aus
 *       /pages/coming-home (fragen und antworten, zuhören reicht, ohne
 *       Programm, kostenlos, Zoom im Browser oder in der App, 60 Minuten aus
 *       Christians Folie 15) und EIN Satz zur Aufnahme (Datenschutz-Leitplanke
 *       5 des Konzepts). Die Uhrzeit steht nur im Termin, nie im Fließtext:
 *       sie kommt aus dem Termin (Christians Uhrzeit-Widerspruch wird in Zoom
 *       geklärt, nicht hier).
 *   (2) Nächster Termin: ch-vorschau-Artikel mit dem kleinsten ch-datum, der
 *       noch nicht vorbei ist; ohne ihn der nächste Sonntag mit „Thema folgt".
 *       Ohne ch-zeit-HHMM (oder mit ch-zeit-offen) steht „Uhrzeit folgt",
 *       nie eine erfundene Uhrzeit (Nachtrag P2, 18.10.).
 *   (3) Anmeldung: Name, E-Mail, eigene Einwilligung NUR für Coming Home
 *       (Wortlaut und Version ch-live-1 von s05, kein Newsletter), Honigtopf.
 *       Die Action reicht an den Anmeldedienst (N4). Fällt er aus, zeigt die
 *       Seite den Zoom-Link direkt: niemand wird ausgesperrt.
 *   (4) Rückblick je Woche, neueste zuerst (ch-rueckblick). Die neueste
 *       Geschichte steht ganz da, die älteren mit Teaser und Link; höchstens
 *       26, der Rest über den Link in den Blog.
 *
 * MAIL-LINKS ?bestaetigen=<t> und ?abmelden=<t>: der Loader legt den Token in
 * den HttpOnly-Cookie ch_live und leitet auf ?schritt=… um. So liest kein
 * Tracker der Seite den Token aus der Adresse (Muster pb_verwalten,
 * app/lib/produktberatung-verwalten.server.js). Ein GET bestätigt nie: erst
 * der Klick auf den Knopf schickt den POST.
 *
 * TRACKING-NAHT: kein Tracking-Cookie, kein neuer Identitäts- oder
 * Tracking-Schlüssel, die Seite führt nicht zur Kasse. ch_live ist HttpOnly,
 * host-only, lebt einen Tag und geht an keinen Tracker. TRACKING_COOKIE_NAMES
 * bleibt unberührt. Die Kunden-IP geht nur als X-CH-Kunde-IP an den eigenen
 * Dienst. Das Formular ist ein echtes <form> mit input[type=email], das
 * identify macht der Bestand (qpx.js, nur mit Einwilligung).
 *
 * RÜCKWEG: hb-deploy revert des Merge-Commits (Seite liefert dann 404, der
 * Menüeintrag „Live" wird per menue-Rückbau entfernt). Nur den Zoom-Link
 * abschalten: LINK_AN in app/lib/coming-home.server.js.
 */

const PFAD = '/pages/live';

/**
 * BLUE-GREEN (Vorbild NEUER_TITEL_AN, homepage-bauer devlog D-3519):
 * true = neue Fassung nach Christians Idee (20.10.2026), false = die Fassung
 * von #957/#958 Zeichen für Zeichen (Kopf, Rückblick, Titel, Beschreibung).
 * Termin und Anmeldung sind in beiden Fassungen dieselben Bausteine.
 */
const SEITE_NEU_AN = true;

/**
 * Korrektur 22.10.2026 (Christian, siehe Kopfkommentar). Beide wirken nur in
 * der neuen Fassung. false stellt den Stand von #959 wieder her.
 */
const BILD_OBEN_AN = true;
const ALLE_EINGEKLAPPT_AN = true;

/**
 * Spezial beim Gastgeber (s03, 26.10.2026): true = Termin-Karte mit
 * „Anmeldung notwendig“ und Knopf zur Zoom-Anmeldung des Gastgebers.
 * false = Stand vor s03 (die Karte zeigt nur Titel und Teaser, dazu den
 * Coming-Home-Knopf).
 */
const SPEZIAL_AN = true;

/**
 * Beschreibung je Termin in Christians Wortlaut (12.11.2026 zum 15.11.: „Das
 * ist jetzt die Beschreibung für Sonntag, Coming Home.“). Ersetzt auf der
 * Termin-Karte den Teaser des Vorschau-Artikels, Titel bleibt. Dieselbe
 * Fassung steht in coming-home/config/themen.json (Feld beschreibung, liest
 * die Erinnerungs- und Link-Mail). Leeres Objekt = Stand vorher.
 */
const THEMA_JE_TERMIN = {
  '2026-11-15':
    'Angst, Sorge, Zweifel – die drei größten Feinde für unseren Erfolg, ' +
    'beruflich wie privat',
};

/**
 * Christians Wortlaut als JSX unter data-fremdtext: Stil-Tor und
 * Seiten-Freigabe schneiden ihn aus der Messung und nennen die Wörter im
 * Bericht (Weg aus PR #840). Nicht umformulieren.
 */
function Beschreibung20261115({klasse}) {
  return (
    <div data-ch-live="beschreibung" data-fremdtext="christian-wortlaut">
      <p className={klasse}>
        Deine größten Gegner sitzen nicht im Außen, sondern in deinem Kopf:
        Angst, Sorgen, Zweifel. Die stillen Manipulatoren deines Erfolgs,
        privat wie beruflich.
      </p>
      <p className={klasse}>
        Diesen Sonntag bei Coming Home zeigen wir dir an echten Beispielen, wie
        du sie auflöst, und zwar mit einer Technik, die du danach selbst
        anwenden kannst.
      </p>
      <p className={klasse}>Sei dabei.</p>
    </div>
  );
}

const BESCHREIBUNG_JE_TERMIN = {'2026-11-15': Beschreibung20261115};

function BeschreibungTermin({datum, klasse}) {
  const Text = BESCHREIBUNG_JE_TERMIN[datum];
  return Text ? <Text klasse={klasse} /> : null;
}

/**
 * Foto von Anna und Christian aus Adrians Shooting in Berlin (Christian
 * 12.11.2026: „das Bild von Anna und mir ist gar nicht gut ausgewählt. Dann
 * nehmen wir lieber das aus Berlin von Adrians Shooting und platzieren es
 * gut."). Quelle: Google Drive, QB - Marketing & PR/QB - Bild und Video/
 * QB - Produkte Content/Shooting_Berlin_Christian_Anna_Bauer-2022-ALU/
 * 2022-07-26-qiblanco-berlin-1001117.jpg (8368 x 4707, Drive-ID
 * 1RYhcXPPkS8OYwxR04-202SrqM4Pr39Oi). Zwei Zuschnitte in Shopify Files:
 *   quer 2:1, 2560 x 1280 (gid://shopify/MediaImage/77598359257356), ab 750 px
 *   hoch 4:5, 1600 x 2000 (gid://shopify/MediaImage/77598359453964), am Handy
 * Das CDN liefert je Breite WebP oder AVIF nach dem Accept-Kopf.
 * Vorher (03.11.): coming-home-live-anna-christian-2026-11.jpg?v=1793702644
 * (MediaImage/77542954959116), davor das Zoom-Standbild (MediaImage/
 * 77476314939660). Rückweg: BILD und BILD_HOCH auf die alte URL setzen.
 */
const BILD =
  'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/' +
  'coming-home-live-berlin-quer.jpg?v=1794472724';
const BILD_HOCH =
  'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/' +
  'coming-home-live-berlin-hoch.jpg?v=1794472730';
const BILD_BREITEN = [480, 640, 960, 1280, 1600, 1920, 2560];
const BILD_HOCH_BREITEN = [400, 600, 800, 1200, 1600];
const BILD_ALT = 'Anna und Christian Bauer auf dem Sofa in Berlin';

/** Blog des Nahtvertrags N3; muss dem Server-Modul gleichen (Loader prueft). */
const BLOG_HANDLE = 'coming-home';

/** Einwilligungs-Version und Wortlaut von s05 (Anmeldedienst, Naht N4). */
const EINWILLIGUNG_VERSION = 'ch-live-1';

/**
 * Titel der Reihe (Christian 20.10.2026 ~03:47Z, wörtlich: „Nein, der Titel
 * heißt nur Coming Home, eine Reise zu dir selbst.“). Server-SSoT:
 * shared-state/coming-home/config/coming-home.conf CH_REIHE_* (stand.json
 * reihe{}); dieselben Konstanten stehen in pages.coming-home.jsx.
 * Der Zusatz bricht nur als Ganzes um (kein einzelnes Wort allein in Zeile 2).
 * BLUE-GREEN: NEUER_TITEL_AN = false stellt die Fassung vor dem 20.10.2026
 * Zeichen für Zeichen wieder her (Original bleibt aktivierbar).
 */
const NEUER_TITEL_AN = true;
const REIHE_NAME = 'Coming Home';
const REIHE_ZUSATZ = 'Eine Reise zu dir selbst';
const REIHE_TITEL = `${REIHE_NAME} – ${REIHE_ZUSATZ}`;
const REIHE_VORZEILE = NEUER_TITEL_AN ? (
  <>
    {REIHE_NAME} –{' '}
    <span style={{whiteSpace: 'nowrap'}}>{REIHE_ZUSATZ}</span>
  </>
) : (
  'Coming Home · jeden Sonntag live'
);

const TITEL_ALT = NEUER_TITEL_AN
  ? `${REIHE_TITEL}: nächster Termin | Qi Blanco`
  : 'Coming Home live: nächster Termin und Rückblick | Qi Blanco';

const BESCHREIBUNG_ALT =
  'Jeden Sonntag eine Stunde live per Zoom mit Anna und Christian, ' +
  'kostenlos. Der nächste Termin mit Thema, die Anmeldung mit Link per Mail ' +
  'und was wir an den letzten Sonntagen besprochen haben.';

// ─── Text der neuen Fassung (vom PR-Chef geprüft) ───────────────────────────

// Titel höchstens 60 und Beschreibung 120 bis 160 Zeichen (GEO R3/R4).
const TITEL_NEU = `${REIHE_TITEL} | Qi Blanco`;

const BESCHREIBUNG_NEU =
  'Jeden Sonntag um 12 Uhr (Berlin) live mit Anna und Christian: 90 Minuten ' +
  'per Zoom, kostenlos. Mit nächstem Termin, Anmeldung und den Themen jeder ' +
  'Woche.';

const TITEL = SEITE_NEU_AN ? TITEL_NEU : TITEL_ALT;
const BESCHREIBUNG = SEITE_NEU_AN ? BESCHREIBUNG_NEU : BESCHREIBUNG_ALT;

/**
 * Kopftext in den Worten der Gastgeber (Calls 20.09., 11.10., 18.10.2026,
 * KONZEPT.md Abschnitt 4). Erster Absatz groß, die übrigen als Fließtext.
 */
const KOPF_LEDE =
  'Coming Home heißt: nach Hause kommen, zu dir selbst. Mehr Wahrheit, mehr ' +
  'Selbstliebe, mehr Freude.';
const KOPF_TEXT = [
  'Jeden Sonntag treffen wir uns dafür auf Zoom, Anna und Christian und alle, ' +
    'die dabei sein möchten. Wir reden über das, was uns gerade bewegt, auch ' +
    'über Herausforderungen. Und wir suchen gemeinsam einen neuen Blick ' +
    'darauf, damit du gestärkt aus der Runde gehst.',
  'Alles darf, nichts muss. Kamera an oder aus, beides ist willkommen.',
];

const ECKDATEN_NEU = [
  {begriff: 'Wann', wert: 'Jeden Sonntag, 12:00 Uhr (Berlin)'},
  {begriff: 'Dauer', wert: '90 Minuten'},
  {begriff: 'Wo', wert: 'Per Zoom, im Browser oder in der App'},
  {begriff: 'Kosten', wert: 'Keine'},
];

const TEILNAHME_TEXT =
  'So bist du dabei: Melde dich mit Name und E-Mail-Adresse an. Den ' +
  'Zoom-Link schicken wir dir per Mail.';

/**
 * Aufnahme-Satz. Der Entwurf „Aus der Runde nennen wir keine Namen …“ fiel
 * am Haltungs-Gate durch (Satz über den eigenen Text). Der letzte Satz ist
 * die Fassung des PR-Chefs (20.10.2026, P5): eine Zusage, die wir halten.
 */
const AUFNAHME_TEXT =
  'Wir zeichnen jeden Sonntag auf, um danach aufzuschreiben, worüber wir ' +
  'gesprochen haben. Die Aufnahme bleibt bei uns. Namen und persönliche ' +
  'Geschichten aus der Runde veröffentlichen wir nicht.';

const WOCHEN_TITEL = 'Worüber wir gesprochen haben';
const WOCHEN_LEER = 'Nach jedem Sonntag steht hier, worüber wir gesprochen haben.';
const WOCHEN_LADEFEHLER =
  'Die Zusammenfassungen laden gerade nicht. Versuch es in ein paar Minuten ' +
  'noch einmal.';
// Quadrat der vier Themen (Christian 27.12.2026). Text: Skill qiblanco-texte,
// Akte 33e32d1041f00642. Schalter: VIER_THEMEN_LIVE (coming-home-felder).
const VIER_TITEL = 'Jeden Sonntag eines von vier Themen';
const VIER_TEXT =
  'An drei Sonntagen geht es um Wohlstand, Beziehung und Gesundheit. Und am vierten Sonntag darum, wie zwei davon sich gegenseitig beeinflussen, etwa wenn Geldsorgen in die Beziehung hineinreichen.';
const WOCHE_AUFKLAPPEN = 'Zusammenfassung lesen';

const ECKDATEN = [
  {begriff: 'Wann', wert: 'Jeden Sonntag'},
  {begriff: 'Dauer', wert: '60 Minuten'},
  {begriff: 'Wo', wert: 'Per Zoom, im Browser oder in der App'},
  {begriff: 'Kosten', wert: 'Keine'},
];

const EINWILLIGUNG_TEXT =
  'Ja, ich möchte zu Coming Home eingeladen werden. Qi Blanco schickt mir ' +
  'dafür den Zoom-Link und vor jedem Termin eine Erinnerung per Mail. Das ist ' +
  'kein Newsletter. Abmelden geht jederzeit mit einem Klick in jeder Mail.';

const KOPF_PRIVAT = {'Cache-Control': 'private, no-store'};

export function links() {
  return [
    {rel: 'stylesheet', href: liveStyles},
    {rel: 'stylesheet', href: elinaBewegungStyles},
  ];
}

export const meta = ({data: d}) => {
  const basis = [
    {title: TITEL},
    {name: 'description', content: BESCHREIBUNG},
    canonicalLink(PFAD),
    ...seitenSignale({pfad: PFAD, titel: TITEL, beschreibung: BESCHREIBUNG}),
  ];
  // Die Schritt-Ansichten der Mail-Links gehören nicht in den Index.
  return d?.schritt ? [...basis, {name: 'robots', content: 'noindex'}] : basis;
};

export function headers({loaderHeaders}) {
  const cc = loaderHeaders.get('Cache-Control');
  return cc ? {'Cache-Control': cc} : {};
}

export async function loader({request, context}) {
  const url = new URL(request.url);
  for (const [param, schritt] of [
    ['bestaetigen', 'bestaetigen'],
    ['abmelden', 'abmelden'],
  ]) {
    const roh = url.searchParams.get(param);
    if (roh !== null) {
      if (!tokenGueltig(roh)) throw redirect(`${PFAD}?schritt=ungueltig`);
      throw redirect(`${PFAD}?schritt=${schritt}`, {
        headers: {'Set-Cookie': tokenCookie(roh), ...KOPF_PRIVAT},
      });
    }
  }
  let schritt = url.searchParams.get('schritt') || '';
  if (!['bestaetigen', 'abmelden', 'ungueltig'].includes(schritt)) schritt = '';
  if (schritt && schritt !== 'ungueltig' && !tokenAusCookie(request)) {
    schritt = 'ungueltig';
  }

  if (BLOG_HANDLE !== BLOG_HANDLE_SERVER) throw new Error('BLOG_HANDLE driftet');
  // Messfixtur des Formate-Prüfers (nur lokale Bank, s. istMessfixtur):
  // feste Artikel, fester Zeitpunkt, kein Abruf. Sonst Blog und Uhr.
  const mess = istMessfixtur(request);
  const {artikel, ladeFehler, jetzt} = mess
    ? messfixturDaten()
    : {...(await artikelLaden(context)), jetzt: new Date()};
  const seite = seitenDaten(artikel, jetzt);
  if (!SPEZIAL_AN) {
    seite.naechster = seite.naechster && {...seite.naechster, extern: null};
    seite.weitere = seite.weitere.map((w) => ({...w, extern: null}));
  }
  if (
    seite.naechster &&
    !seite.naechster.extern &&
    BESCHREIBUNG_JE_TERMIN[seite.naechster.datum]
  ) {
    seite.naechster = {...seite.naechster, beschreibung: true};
  }
  // Thema aus coming-home/config/themen.json (PR-Chef frei 12.11. 08:22Z),
  // solange der Vorschau-Artikel noch die Ersatzfassung „Thema folgt“ trägt
  // (Shopify-Tagesdeckel G4a). Ein gesetzter Artikel-Titel gewinnt immer.
  const thema = seite.naechster ? THEMA_JE_TERMIN[seite.naechster.datum] : null;
  if (
    thema &&
    (!seite.naechster.titel || seite.naechster.titel === 'Thema folgt')
  ) {
    seite.naechster = {...seite.naechster, titel: thema};
  }
  const rueckblicke = seite.rueckblicke.map((r) => {
    const html = fremdHtmlMitBildAuszeichnung(
      artikelInhaltAufraeumen(r.html, r.titel),
    );
    return {...r, html: SEITE_NEU_AN ? ueberschriftenTiefer(html) : html};
  });
  return data(
    {
      ...seite,
      rueckblicke,
      ladeFehler,
      schritt,
      messfixtur: mess ? MESSFIXTUR_NAME : null,
      appleSeite: appleSeiteLaden(context, 'live'),
      vier: mess ? null : vierThemenDaten(artikel, seite, context.env),
    },
    schritt ? {headers: KOPF_PRIVAT} : undefined,
  );
}

export async function action({request, context}) {
  if (request.method !== 'POST') {
    return data({zustand: 'fehler'}, {status: 405, headers: KOPF_PRIVAT});
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    return data({zustand: 'fehler'}, {status: 400, headers: KOPF_PRIVAT});
  }
  const intent = String(form.get('intent') || 'anmelden');
  const basis = apiBasis(context?.env);
  const optionen = {
    kundeIp: buyerIpAusRequest(request),
    probe: request.headers.get('X-CH-Probe') || '',
  };

  if (intent === 'bestaetigen' || intent === 'abmelden') {
    const token = tokenAusCookie(request);
    if (!token) {
      return data({intent, zustand: 'ungueltig'}, {headers: KOPF_PRIVAT});
    }
    const r = await apiPost(basis, `/api/${intent}`, {token}, optionen);
    const zustand =
      intent === 'bestaetigen' ? bestaetigeZustand(r) : abmeldeZustand(r);
    const kopf = {...KOPF_PRIVAT};
    // Der Token hat ausgedient, sobald der Dienst ihn beantwortet hat.
    if (zustand !== 'fehler' && zustand !== 'direkt') {
      kopf['Set-Cookie'] = tokenCookieLoeschen();
    }
    const antwort = {intent, zustand};
    if (intent === 'bestaetigen' && zustand === 'bestaetigt') {
      antwort.link = r.body?.zoom_link || teilnahmeLink();
    }
    if (intent === 'bestaetigen' && zustand === 'direkt') {
      antwort.link = teilnahmeLink();
    }
    return data(antwort, {headers: kopf});
  }

  // Anmeldung. Ist der Honigtopf gefüllt, geht nichts an den Dienst, der
  // Link kommt trotzdem (Lehre /pages/coming-home 02.10.2026: Autofill füllt
  // solche Felder, ein Mensch stünde sonst ohne Link da).
  const eingabe = eingabePruefen(form, EINWILLIGUNG_VERSION);
  if (!eingabe.ok) {
    return data(
      {intent: 'anmelden', zustand: 'eingabe', grund: eingabe.grund},
      {headers: KOPF_PRIVAT},
    );
  }
  if (String(form.get('hp') || '') !== '') {
    return data(
      {intent: 'anmelden', zustand: 'direkt', link: teilnahmeLink()},
      {headers: KOPF_PRIVAT},
    );
  }
  const r = await apiPost(
    basis,
    '/api/anmeldung',
    {
      name: eingabe.name,
      email: eingabe.email,
      einwilligung_version: EINWILLIGUNG_VERSION,
      quelle: 'live-de',
      markt: 'dach',
      hp: '',
    },
    optionen,
  );
  const zustand = anmeldeZustand(r);
  const antwort = {intent: 'anmelden', zustand};
  if (['direkt', 'schon_bestaetigt', 'gedrosselt'].includes(zustand)) {
    antwort.link = teilnahmeLink();
  }
  return data(antwort, {headers: KOPF_PRIVAT});
}

export default function Live() {
  const d = useLoaderData();
  if (d.appleSeite?.an) return <LiveApple d={d} />;
  if (SEITE_NEU_AN) return <LiveNeu d={d} />;
  const spezial = spezialDaten(d);
  return (
    <div className="lv">
      <Kopf />
      <Termin naechster={d.naechster} weitere={d.weitere} messfixtur={d.messfixtur} />
      <section
        className="lv-abschnitt lv-dunkel"
        id="anmelden"
        data-ch-live="anmeldung"
      >
        <div className="lv-innen lv-innen-schmal">
          {d.schritt ? (
            <Schritt schritt={d.schritt} spezial={spezial} />
          ) : (
            <AnmeldeKopf spezial={spezial}>
              <Anmeldung spezial={spezial} />
            </AnmeldeKopf>
          )}
        </div>
      </section>
      <Rueckblick
        rueckblicke={d.rueckblicke}
        gesamt={d.rueckblickeGesamt}
        ladeFehler={d.ladeFehler}
        messfixtur={d.messfixtur}
      />
    </div>
  );
}

/** Neue Fassung (20.10.2026): Kopf, Termin, Anmeldung, Woche für Woche. */
function LiveNeu({d}) {
  const spezial = spezialDaten(d);
  return (
    <div className="lv" data-ch-live-fassung="neu-20261020">
      <KopfNeu />
      <Termin naechster={d.naechster} weitere={d.weitere} messfixtur={d.messfixtur} />
      <section
        className="lv-abschnitt lv-dunkel"
        id="anmelden"
        data-ch-live="anmeldung"
      >
        <div className="lv-innen lv-innen-schmal">
          {d.schritt ? (
            <Schritt schritt={d.schritt} spezial={spezial} />
          ) : (
            <AnmeldeKopf spezial={spezial}>
              <Anmeldung spezial={spezial} />
            </AnmeldeKopf>
          )}
        </div>
      </section>
      <Zusammenfassungen
        rueckblicke={d.rueckblicke}
        gesamt={d.rueckblickeGesamt}
        ladeFehler={d.ladeFehler}
        messfixtur={d.messfixtur}
      />
    </div>
  );
}

/**
 * APPLE-FASSUNG (Grossjob 20261029-GROSSJOB-alle-shop-seiten-apple-niveau-
 * ausser-seo-geo, s08): dieselben Texte, Termine, dieselbe Anmeldung und
 * dieselben Zusammenfassungen wie LiveNeu, nur im Apple-Rahmen. Der Kopf
 * steht zentriert mit großem Bild, die Eckdaten als Kacheln, Anna am Ende.
 * Die Messmarker data-ch-live=kopf|bild|termin|anmeldung|rueckblick und
 * data-ch-live-fassung bleiben, die Proben in coming-home/pruefungen lesen
 * sie weiter. Schalter APPLE_SEITE_LIVE (app/lib/apple-seiten.js), Rückweg:
 * Befehl zurück in homepage-bauer/bin/apple-seite, Seite live; dann rendert
 * wieder LiveNeu.
 * Stil: styles/service-apple.css, nur --as-*.
 */
function LiveApple({d}) {
  const spezial = spezialDaten(d);
  const [suche] = useSearchParams();
  const thema = d.vier?.felder.find((f) => f.schluessel === suche.get('thema'));
  return (
    <>
      <link rel="stylesheet" href={serviceAppleStyles} />
      <AppleSeite seite="live">
        <div className="lv lva" data-ch-live-fassung="neu-20261020">
          <KopfApple />
          <TerminApple
            naechster={d.naechster}
            weitere={d.weitere}
            messfixtur={d.messfixtur}
          />
          {d.vier ? (
            <VierThemen
              felder={d.vier.felder}
              aktiv={thema?.schluessel}
              titel={VIER_TITEL}
              text={VIER_TEXT}
            />
          ) : null}
          <WorumApple />
          <section
            className="lv-abschnitt lv-dunkel"
            id="anmelden"
            data-ch-live="anmeldung"
          >
            <div className="lv-innen lv-innen-schmal">
              {d.schritt ? (
                <Schritt schritt={d.schritt} spezial={spezial} />
              ) : (
                <AnmeldeKopf spezial={spezial}>
                  <Anmeldung spezial={spezial} />
                </AnmeldeKopf>
              )}
            </div>
          </section>
          <Zusammenfassungen
            rueckblicke={
              thema
                ? d.rueckblicke.filter(
                    (r) => d.vier.jeDatum[r.datum] === thema.schluessel,
                  )
                : d.rueckblicke
            }
            gesamt={d.rueckblickeGesamt}
            ladeFehler={d.ladeFehler}
            messfixtur={d.messfixtur}
            thema={thema}
            kacheln
          />
        </div>
        <AppleAnna />
      </AppleSeite>
    </>
  );
}

/**
 * REWORK 12.11.2026 (Job 20261112-prio1-rework-sonntags-termin-seite-live-
 * bild-berlin-adrian-shooting, Christian: „die Seite braucht einen dringenden
 * Rework“). Reihenfolge: Titel, das Foto aus Berlin groß, sofort der nächste
 * Termin mit Thema und Knopf, die nächsten Sonntage, danach erst worum es geht
 * und die Eckdaten, dann die Anmeldung. Vorher stand der Termin erst nach
 * zwei Bildschirmhöhen Text. Texte unverändert aus dem geprüften Bestand,
 * neu sind nur Überschrift „Worum es geht“ und die Zeile unter dem Datum.
 * Rückweg: hb-deploy revert des Merge-Commits (Versions-Tag
 * homepage/2026-11-12-0943 = Stand davor).
 */
function KopfApple() {
  return (
    <section className="as-hero lva-kopf" data-ch-live="kopf">
      <div className="as-hero-text">
        <p className="as-overline">Jeden Sonntag live auf Zoom</p>
        <h1 className="as-h1">
          {REIHE_NAME} – <span className="lva-h1-zusatz">{REIHE_ZUSATZ}</span>
        </h1>
        <p className="as-unter">{KOPF_LEDE}</p>
      </div>
      <figure className="as-hero-bild lva-bild" data-ch-live="bild">
        <picture>
          <source
            media="(min-width: 750px)"
            srcSet={BILD_BREITEN.map((b) => `${bildQuelle(b)} ${b}w`).join(
              ', ',
            )}
            sizes="(min-width: 1232px) 1200px, calc(100vw - 64px)"
            width="2560"
            height="1280"
          />
          <img
            className="as-bild lva-foto"
            src={bildHochQuelle(800)}
            srcSet={BILD_HOCH_BREITEN.map(
              (b) => `${bildHochQuelle(b)} ${b}w`,
            ).join(', ')}
            sizes="calc(100vw - 32px)"
            width="1600"
            height="2000"
            alt={BILD_ALT}
            fetchPriority="high"
            decoding="async"
          />
        </picture>
      </figure>
    </section>
  );
}

/**
 * TERMIN-KACHEL 19.11.2026 (Elina, EL-20261119-ad8983fc, Entwurf
 * live-termin-kachel.html freigegeben): „Der nächste Termin“ als EINE große
 * Kachel am bestehenden Platz. Links Gold mit Überschrift und Unterzeile,
 * rechts „Live auf Zoom“, Kalenderblatt mit Datum und Uhrzeit, Thema,
 * Inhalt, drei Pillen und der goldene Knopf, der weich zur bestehenden
 * Anmeldung (#anmelden) gleitet. Kalenderblatt, Datum, Thema und Text kommen
 * aus dem jeweils nächsten Termin (Vorschau-Artikel bzw. Beschreibung je
 * Termin), nie fest im Code. Mobil untereinander, Knopf volle Breite; die
 * Kachel blendet beim Scrollen weich ein und gleitet leicht hoch (Elinas
 * Design-Dauerregel, Baukasten useElinaBewegung). Messmarker
 * data-ch-live=termin und data-ch-live-termin bleiben.
 * Rückweg: TERMIN_KACHEL_AN = false (Karte wie vorher).
 */
const TERMIN_KACHEL_AN = true;

const MONAT_KURZ = [
  'JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN',
  'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ',
];

/** "2026-11-22" -> {monat: 'NOV', tag: 22}; ohne gültiges Datum null. */
function kalenderBlatt(datum) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datum || '');
  if (!m) return null;
  const monat = MONAT_KURZ[Number(m[2]) - 1];
  return monat ? {monat, tag: Number(m[3])} : null;
}

/** Weich zur Anmeldung gleiten; bei „Bewegung reduzieren“ springen. */
function zurAnmeldung(e) {
  if (typeof document === 'undefined') return;
  const ziel = document.getElementById('anmelden');
  if (!ziel || typeof ziel.scrollIntoView !== 'function') return;
  e.preventDefault();
  const ruhig =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  ziel.scrollIntoView({behavior: ruhig ? 'auto' : 'smooth', block: 'start'});
  if (window.history?.replaceState) {
    window.history.replaceState(window.history.state, '', '#anmelden');
  }
}

/**
 * Elina 19.11.2026: der Text unter dem Thema ist Inhalt, nie Wiederholung von
 * Datum, Zoom oder Titel. Ein Teaser, der Titel oder Datum wiederholt (alte
 * Vorschau-Fassung „Am Sonntag, …, treffen wir uns wieder auf Zoom. Unser
 * Thema: …“), bleibt in der Kachel weg.
 */
function teaserOhneWiederholung(naechster) {
  const t = (naechster.teaser || '').trim();
  if (!t) return '';
  const klein = t.toLowerCase();
  const titel = (naechster.titel || '').trim().toLowerCase();
  if (titel && titel !== 'thema folgt' && klein.includes(titel)) return '';
  if (naechster.datumKurz && klein.includes(naechster.datumKurz.toLowerCase())) {
    return '';
  }
  if (/treffen wir uns wieder auf zoom/.test(klein)) return '';
  return t;
}

/** Nächster Termin als goldene Kachel (Elina 19.11.2026). */
function TerminKachel({naechster}) {
  const blatt = kalenderBlatt(naechster.datum);
  const teaser = teaserOhneWiederholung(naechster);
  return (
    <article
      className="lva-terminkachel"
      data-eb=""
      data-ch-live-termin={naechster.datum}
      data-ch-live-quelle={naechster.quelle}
      data-ch-live-kachel=""
    >
      <div className="lva-kachel-gold">
        <h2 className="lva-kachel-h2">Der nächste Termin</h2>
        <p className="lva-kachel-unter">
          Jeden Sonntag live mit Anna und Christian.
        </p>
      </div>
      <div className="lva-kachel-inhalt">
        <p className="lva-kachel-live">
          <span className="lva-kachel-punkt" aria-hidden="true" />
          Live auf Zoom
        </p>
        <div className="lva-kachel-wann">
          {blatt ? (
            <span className="lva-kalender" aria-hidden="true">
              <span className="lva-kalender-monat">{blatt.monat}</span>
              <span className="lva-kalender-tag">{blatt.tag}</span>
            </span>
          ) : null}
          <p className="lva-kachel-zeit">
            <time className="lva-kachel-datum" dateTime={naechster.startUtc}>
              {naechster.datumLang}
            </time>
            <span className="lva-kachel-uhr">
              {naechster.uhrzeit
                ? `${naechster.uhrzeit} (Berlin)`
                : 'Uhrzeit folgt'}
            </span>
          </p>
        </div>
        <h3 className="lva-kachel-thema">{naechster.titel || 'Thema folgt'}</h3>
        {naechster.beschreibung && BESCHREIBUNG_JE_TERMIN[naechster.datum] ? (
          <BeschreibungTermin
            datum={naechster.datum}
            klasse="lva-kachel-text"
          />
        ) : teaser ? (
          <p className="lva-kachel-text">{teaser}</p>
        ) : null}
        <ul className="lva-pillen" aria-label="Eckdaten">
          <li className="lva-pille">90 Minuten</li>
          <li className="lva-pille">per Zoom</li>
          <li className="lva-pille">kostenlos</li>
        </ul>
        <a
          className="knopf-gold lva-kachel-knopf"
          href="#anmelden"
          data-as-cta="primary"
          onClick={zurAnmeldung}
        >
          Kostenlos anmelden
        </a>
      </div>
    </article>
  );
}

/**
 * Datum und Uhrzeit eines Eintrags unter „Die nächsten Sonntage“, sichtbar
 * am Eintrag: „Sonntag, 20. Dezember 2026, 12:00 Uhr (Berlin)“ (Christian
 * 09.12.2026). Vorher stand dort nur das Datum, die Uhrzeit nur im
 * dateTime-Attribut; eine Ausnahme wie 14:00 Uhr wäre still verschwunden.
 * Ohne Uhrzeit „Uhrzeit folgt“, nie eine erfundene Uhrzeit (Nachtrag P2).
 * Die Uhrzeit bricht nur als Ganzes um (.lv-wann-zeit): auf dem Handy stand
 * sonst „(Berlin)“ allein in der zweiten Zeile.
 */
function zeitBerlin(t) {
  return t.uhrzeit ? `${t.uhrzeit} (Berlin)` : 'Uhrzeit folgt';
}

function WannLang({t}) {
  return (
    <>
      {t.datumLang},{' '}
      <span className="lv-wann-zeit">{zeitBerlin(t)}</span>
    </>
  );
}

/** Nächster Termin groß, darunter die nächsten Sonntage (Apple-Fassung). */
function TerminApple({naechster, weitere, messfixtur}) {
  const wurzel = useRef(null);
  useElinaBewegung(wurzel);
  const kachel = Boolean(TERMIN_KACHEL_AN && naechster && !naechster.extern);
  return (
    <section
      ref={wurzel}
      className={`lv-abschnitt lva-termin${kachel ? ' lva-termin-kachel' : ''}`}
      data-ch-live="termin"
      data-messfixtur={messfixtur || undefined}
    >
      {kachel ? (
        <div className="lv-innen lva-kachel-rahmen">
          <link rel="stylesheet" href={terminKachelStyles} />
          <TerminKachel naechster={naechster} />
        </div>
      ) : null}
      <div className="lv-innen lv-innen-schmal">
        {kachel ? null : <h2 className="lv-h2">Der nächste Termin</h2>}
        {kachel ? null : naechster?.extern ? (
          <TerminExtern naechster={naechster} />
        ) : naechster ? (
          <article
            className="lva-terminkarte"
            data-ch-live-termin={naechster.datum}
            data-ch-live-quelle={naechster.quelle}
          >
            <p className="lva-termin-datum">
              <time dateTime={naechster.startUtc}>{naechster.datumLang}</time>
            </p>
            <p className="lva-termin-eck">
              {naechster.uhrzeit
                ? `${naechster.uhrzeit} (Berlin)`
                : 'Uhrzeit folgt'}
              {' · 90 Minuten · per Zoom · kostenlos'}
            </p>
            <h3 className="lva-termin-thema">
              {naechster.titel || 'Thema folgt'}
            </h3>
            {naechster.beschreibung &&
            BESCHREIBUNG_JE_TERMIN[naechster.datum] ? (
              <BeschreibungTermin datum={naechster.datum} klasse="lva-termin-teaser" />
            ) : naechster.teaser ? (
              <p className="lva-termin-teaser">{naechster.teaser}</p>
            ) : null}
            <div className="as-knoepfe lva-termin-knopf">
              <a
                className="btn btn--primary as-knopf"
                href="#anmelden"
                data-as-cta="primary"
              >
                Kostenlos anmelden
              </a>
            </div>
          </article>
        ) : null}
        {weitere.length ? (
          <div className="lva-weitere" data-ch-live="weitere">
            <h3 className="lva-weitere-titel">Die nächsten Sonntage</h3>
            <ul className="lva-weitere-liste">
              {weitere.map((w) => (
                <li
                  className="lva-weitere-punkt"
                  key={w.datum}
                  data-ch-live-weitere-eintrag={w.datum}
                >
                  <time className="lva-weitere-wann" dateTime={w.startUtc}>
                    <WannLang t={w} />
                  </time>
                  <span className="lva-weitere-thema">
                    <ArtikelWeg handle={w.handle}>
                      {w.titel || 'Thema folgt'}
                    </ArtikelWeg>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Worum es geht: der geprüfte Kopftext, die Eckdaten, Aufnahme, Sprechstunde. */
function WorumApple() {
  return (
    <section className="as-sektion lva-worum">
      <h2 className="as-h2">Worum es geht</h2>
      <div className="lva-kopftext">
        {KOPF_TEXT.map((absatz) => (
          <p className="as-absatz" key={absatz.slice(0, 24)}>
            {absatz}
          </p>
        ))}
      </div>
      <ul className="as-kacheln lva-eckdaten">
        {ECKDATEN_NEU.map((e) => (
          <li className="as-kachel" key={e.begriff}>
            <span className="as-kachel-satz">{e.begriff}</span>
            <span className="as-kachel-titel">{e.wert}</span>
          </li>
        ))}
      </ul>
      <div className="lva-kopftext">
        <p className="as-absatz">{TEILNAHME_TEXT}</p>
        <p className="as-absatz">{AUFNAHME_TEXT}</p>
        <p className="as-absatz">
          Ein Gespräch allein mit Christian gibt es in der{' '}
          <Link
            className="as-link lva-fluss"
            to="/pages/sprechstunde"
            prefetch="intent"
          >
            Sprechstunde
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

function KopfNeu() {
  return (
    <section className="lv-abschnitt lv-kopf" data-ch-live="kopf">
      <div className="lv-innen">
        <p className="lv-vorzeile">Live auf Zoom</p>
        <h1 className="lv-h1">
          {REIHE_NAME} –{' '}
          <span className="lv-h1-zusatz">{REIHE_ZUSATZ}</span>
        </h1>
        {BILD_OBEN_AN ? <BildOben /> : null}
        <p className="lv-lede lv-lede-eng">{KOPF_LEDE}</p>
        <div className="lv-kopftext">
          {KOPF_TEXT.map((absatz) => (
            <p className="lv-text" key={absatz.slice(0, 24)}>
              {absatz}
            </p>
          ))}
        </div>
        <dl className="lv-eckdaten">
          {ECKDATEN_NEU.map((e) => (
            <div className="lv-eckdatum" key={e.begriff}>
              <dt className="lv-eckdatum-begriff">{e.begriff}</dt>
              <dd className="lv-eckdatum-wert">{e.wert}</dd>
            </div>
          ))}
        </dl>
        <p className="lv-text lv-teilnahme">
          {TEILNAHME_TEXT}{' '}
          <a className="lv-verweis lv-verweis-fluss" href="#anmelden">
            Zur Anmeldung
          </a>
        </p>
        <p className="lv-text lv-aufnahme">{AUFNAHME_TEXT}</p>
        {/* Kontextlink auf die Sprechstunde (Folgeauftrag Sprechstunde-
            Kontextlinks, 19.10.2026). Kein Preis im Link, keine Dauer (PR-Chef
            20.10.2026: die Stunde ist in den Calls nicht belegt). */}
        <p className="lv-hinweis">
          Ein Gespräch allein mit Christian gibt es in der{' '}
          <Link
            className="lv-verweis lv-verweis-fluss"
            to="/pages/sprechstunde"
            prefetch="intent"
          >
            Sprechstunde
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

function bildQuelle(breite) {
  return `${BILD}&width=${breite}`;
}

function bildHochQuelle(breite) {
  return `${BILD_HOCH}&width=${breite}`;
}

/** Anna und Christian im Call: oben, direkt unter dem Titel (LCP-Bild). */
function BildOben() {
  return (
    <figure className="lv-bild" data-ch-live="bild">
      <img
        src={bildQuelle(960)}
        srcSet={BILD_BREITEN.map((b) => `${bildQuelle(b)} ${b}w`).join(', ')}
        sizes="(max-width: 687px) calc(100vw - 48px), 640px"
        width="1280"
        height="640"
        alt={BILD_ALT}
        fetchPriority="high"
        decoding="async"
      />
    </figure>
  );
}

/**
 * WEG ZUM ARTIKEL (SEO-Maßnahme L19, 28.12.2026). Jeder Sonntag hat im Blog
 * coming-home seine eigene Seite. Seit #959 führte von hier kein Link mehr
 * dorthin, nur noch aus der Blog-Übersicht und von einzelnen Nachbarartikeln.
 * Gemessen am 28.12.: Google las /pages/live zuletzt am 27.12., die Übersicht
 * am 17.12., und fünf Artikel kannte es nicht. Darum ist der Titel der Link.
 * Im Ruhezustand sieht er aus wie vorher (Stil: live-termin-kachel.css).
 * Ohne Artikel („Thema folgt“) bleibt es reiner Text. Der Titel der goldenen
 * Termin-Kachel bleibt ohne Link: dort geht es um die Anmeldung.
 * Probe: coming-home/pruefungen/probe_live_seite.py, Arm W.
 */
function ArtikelWeg({handle, children}) {
  if (!handle) return children;
  return (
    <Link
      className="lva-artikel-weg"
      to={`/blogs/${BLOG_HANDLE}/${handle}`}
      prefetch="intent"
    >
      {children}
    </Link>
  );
}

/**
 * Je vergangene Woche die Zusammenfassung, neueste zuerst. Alle Wochen gleich
 * (ALLE_EINGEKLAPPT_AN): Datum, Titel, Teaser, der volle Text in <details>.
 * Er steht trotzdem im HTML (für Leser ohne Klick, Suchmaschinen und
 * KI-Abruf). Mit false steht die neueste wie bis #959 offen da.
 *
 * KACHELN (Elina, EL-20261119-977e88f9, GO in EL-20261119-8be4930f): in der
 * Apple-Fassung (kacheln=true) stehen die Wochen als Kacheln im Look der
 * Eckdaten-Kacheln (hellgrauer Grund, ein Radius), Handy 2 Spalten, ab 750 px
 * 3 Spalten, gleich hohe Kacheln je Reihe; jede Kachel blendet beim Scrollen
 * weich ein (Elinas Baukasten data-eb). Texte unverändert. Stil:
 * styles/service-apple.css Block "Worüber wir gesprochen haben als Kacheln".
 * Rückweg: das Attribut kacheln in LiveApple entfernen.
 */
const KEIN_REF = {current: null};
function Zusammenfassungen({
  rueckblicke,
  gesamt,
  ladeFehler,
  messfixtur,
  thema = null,
  kacheln = false,
}) {
  const wurzel = useRef(null);
  useElinaBewegung(kacheln ? wurzel : KEIN_REF, [
    kacheln,
    rueckblicke.length,
  ]);
  return (
    <section
      ref={wurzel}
      className={kacheln ? 'lv-abschnitt lva-rueckblick' : 'lv-abschnitt'}
      id="zusammenfassungen"
      data-ch-live="rueckblick"
      data-messfixtur={messfixtur || undefined}
      data-ch-live-anzahl={rueckblicke.length}
      data-ch-live-gesamt={gesamt}
      data-ch-live-ladefehler={ladeFehler ? 'ja' : 'nein'}
    >
      <div className="lv-innen lv-innen-schmal">
        <h2 className="lv-h2">{WOCHEN_TITEL}</h2>
        {thema ? (
          <p className="lv-text vt-filter" data-vt-filter={thema.schluessel}>
            <strong>Thema: {thema.name}</strong>
            <Link
              className="lv-verweis"
              to={`${PFAD}#zusammenfassungen`}
              preventScrollReset
            >
              Alle Themen zeigen
            </Link>
          </p>
        ) : null}
        {rueckblicke.length === 0 ? (
          <p className="lv-text lv-leer">
            {ladeFehler ? WOCHEN_LADEFEHLER : WOCHEN_LEER}
          </p>
        ) : (
          <ol
            className={
              kacheln ? 'lv-woche-liste lva-kacheln' : 'lv-woche-liste'
            }
          >
            {rueckblicke.map((r, i) => (
              <li
                className={kacheln ? 'lv-woche lva-kachel' : 'lv-woche'}
                key={r.handle || r.datum}
                data-ch-live-eintrag={r.datum}
                data-eb={kacheln ? '' : undefined}
              >
                <p className="lv-woche-wann">
                  <time dateTime={r.startUtc}>{r.datumLang}</time>
                </p>
                <h3 className="lv-h3">
                  <ArtikelWeg handle={r.handle}>{r.titel}</ArtikelWeg>
                </h3>
                {r.teaser ? (
                  <p className="lv-text lv-woche-teaser">{r.teaser}</p>
                ) : null}
                {i === 0 && !ALLE_EINGEKLAPPT_AN ? (
                  <div
                    className="lv-geschichte lv-inhalte"
                    dangerouslySetInnerHTML={{__html: r.html}}
                  />
                ) : (
                  <details className="lv-aufklapp">
                    <summary className="lv-aufklapp-knopf">
                      {WOCHE_AUFKLAPPEN}
                    </summary>
                    <div
                      className="lv-geschichte lv-inhalte"
                      dangerouslySetInnerHTML={{__html: r.html}}
                    />
                  </details>
                )}
              </li>
            ))}
          </ol>
        )}
        {gesamt > rueckblicke.length ? (
          <p className="lv-text lv-alle">
            <Link
              className="lv-verweis"
              to={`/blogs/${BLOG_HANDLE}`}
              prefetch="intent"
            >
              Alle {gesamt} Zusammenfassungen im Blog
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}

function Kopf() {
  return (
    <section className="lv-abschnitt lv-kopf" data-ch-live="kopf">
      <div className="lv-innen">
        <p className="lv-vorzeile">{REIHE_VORZEILE}</p>
        <h1 className="lv-h1">Eine Stunde mit Anna und Christian</h1>
        <p className="lv-lede">
          Du fragst, wir antworten. Auch die unbequemen Fragen. Oder du hörst
          einfach zu, mit einer Tasse Kakao oder Tee.
        </p>
        <dl className="lv-eckdaten">
          {ECKDATEN.map((e) => (
            <div className="lv-eckdatum" key={e.begriff}>
              <dt className="lv-eckdatum-begriff">{e.begriff}</dt>
              <dd className="lv-eckdatum-wert">{e.wert}</dd>
            </div>
          ))}
        </dl>
        <p className="lv-text lv-aufnahme">
          Wir zeichnen jeden Sonntag auf, um danach aufzuschreiben, worüber wir
          gesprochen haben. Die Aufnahme bleibt bei uns. Geschichten aus der
          Runde erzählen wir ohne Namen.
        </p>
        {/* Kontextlink auf die Sprechstunde (Folgeauftrag Sprechstunde-
            Kontextlinks, 19.10.2026). Kein Preis im Link. */}
        <p className="lv-hinweis">
          Eine Stunde allein mit Christian gibt es in der{' '}
          <Link
            className="lv-verweis"
            to="/pages/sprechstunde"
            prefetch="intent"
          >
            Sprechstunde
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

function Termin({naechster, weitere, messfixtur}) {
  return (
    <section
      className="lv-abschnitt lv-termin"
      data-ch-live="termin"
      data-messfixtur={messfixtur || undefined}
    >
      <div className="lv-innen lv-innen-schmal">
        <h2 className="lv-h2">Der nächste Termin</h2>
        {naechster?.extern ? (
          <TerminExtern naechster={naechster} />
        ) : naechster ? (
          <article
            className="lv-terminkarte"
            data-ch-live-termin={naechster.datum}
            data-ch-live-quelle={naechster.quelle}
          >
            <p className="lv-termin-wann">
              <time dateTime={naechster.startUtc}>
                {naechster.datumLang}, {naechster.uhrzeit || 'Uhrzeit folgt'}
              </time>
            </p>
            <h3 className="lv-h3">{naechster.titel || 'Thema folgt'}</h3>
            {naechster.beschreibung &&
            BESCHREIBUNG_JE_TERMIN[naechster.datum] ? (
              <BeschreibungTermin datum={naechster.datum} klasse="lv-text" />
            ) : naechster.teaser ? (
              <p className="lv-text">{naechster.teaser}</p>
            ) : null}
            <a className="btn--primary lv-knopf" href="#anmelden">
              Kostenlos anmelden
            </a>
          </article>
        ) : null}
        {weitere.length ? (
          <div className="lv-weitere" data-ch-live="weitere">
            <h3 className="lv-h4">Die nächsten Sonntage</h3>
            <ul className="lv-weitere-liste">
              {weitere.map((w) => (
                <li
                  className="lv-weitere-punkt"
                  key={w.datum}
                  data-ch-live-weitere-eintrag={w.datum}
                >
                  <time className="lv-weitere-wann" dateTime={w.startUtc}>
                    <WannLang t={w} />
                  </time>{' '}
                  <span className="lv-weitere-titel">
                    {w.titel || 'Thema folgt'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Termin beim Gastgeber (Naht N1): Datum und Uhrzeit, Titel, Thema (Teaser
 * ohne den Schluss „Anmeldung notwendig.“, der steht eigens darunter), Knopf
 * zur Zoom-Anmeldung im selben Tab. Ohne gültige URL kein Knopf.
 */
function TerminExtern({naechster}) {
  const {url, gastgeber} = naechster.extern;
  return (
    <article
      className="lv-terminkarte"
      data-ch-live-termin={naechster.datum}
      data-ch-live-quelle={naechster.quelle}
      data-ch-live-extern={url ? 'link' : 'ohne-link'}
    >
      <p className="lv-termin-wann">
        <time dateTime={naechster.startUtc}>
          {naechster.datumLang}, {naechster.uhrzeit || 'Uhrzeit folgt'}
          {naechster.uhrzeit ? ' (Berlin)' : ''}
        </time>
      </p>
      <h3 className="lv-h3">{naechster.titel || 'Thema folgt'}</h3>
      {naechster.teaser ? <p className="lv-text">{naechster.teaser}</p> : null}
      <p className="lv-pflicht">Anmeldung notwendig</p>
      {url ? (
        <>
          <a
            className="btn--primary lv-knopf"
            href={url}
            data-ch-live-extern-link=""
          >
            Jetzt bei Zoom anmelden
          </a>
          <p className="lv-hinweis">
            {gastgeber
              ? `Die Anmeldung läuft über Zoom beim ${gastgeber}. Den Zugang schickt dir Zoom per Mail.`
              : 'Die Anmeldung läuft über Zoom. Den Zugang schickt dir Zoom per Mail.'}
          </p>
        </>
      ) : null}
    </article>
  );
}

/**
 * Spezial-Woche: der nächste Termin ist beim Gastgeber. Rückgabe null oder
 * {datumKurz, gastgeber, url, danach} mit `danach` = nächster eigener Sonntag
 * (datumKurz) aus der Vorschau, sonst ''.
 */
function spezialDaten(d) {
  const n = d?.naechster;
  if (!n?.extern) return null;
  const danach = (d.weitere || []).find((w) => !w.extern);
  return {
    datumKurz: tagMonat(n.datumKurz),
    gastgeber: n.extern.gastgeber,
    url: n.extern.url,
    danach: danach ? tagMonat(danach.datumKurz) : '',
  };
}

/** „8. November 2026“ -> „8. November“ */
function tagMonat(datumKurz) {
  return String(datumKurz || '').replace(/\s+\d{4}$/, '');
}

/** Überschrift des Anmeldeblocks; in der Spezial-Woche für die Sonntage danach. */
function AnmeldeKopf({spezial, children}) {
  if (!spezial) {
    return (
      <>
        <h2 className="lv-h2">Melde dich an, der Link kommt per Mail</h2>
        {children}
      </>
    );
  }
  return (
    <>
      <h2 className="lv-h2" data-ch-live-anmeldung-ab={spezial.danach || ''}>
        {spezial.danach
          ? `Coming Home ab dem ${spezial.danach}: melde dich an`
          : 'Melde dich für die Sonntage danach an'}
      </h2>
      <p className="lv-text lv-text-mitte">
        {spezial.gastgeber
          ? `Für den ${spezial.datumKurz} gilt die Zoom-Anmeldung beim ${spezial.gastgeber}.`
          : `Für den ${spezial.datumKurz} gilt die Zoom-Anmeldung des Gastgebers.`}
      </p>
      {children}
    </>
  );
}

/** Nach Anmeldung oder Bestätigung: was am Spezial-Sonntag gilt. */
function SpezialHinweis({spezial}) {
  if (!spezial) return null;
  const wer = spezial.gastgeber ? `beim ${spezial.gastgeber}` : 'beim Gastgeber';
  return (
    <p className="lv-hinweis" data-ch-live-spezial-hinweis="">
      Am {spezial.datumKurz} gilt nur die{' '}
      {spezial.url ? (
        <a className="lv-verweis lv-verweis-fluss" href={spezial.url}>
          Zoom-Anmeldung {wer}
        </a>
      ) : (
        `Zoom-Anmeldung ${wer}`
      )}
      .
      {spezial.danach
        ? ` Ab dem ${spezial.danach} kommst du mit deinem Coming-Home-Link rein.`
        : ''}
    </p>
  );
}

function Rueckblick({rueckblicke, gesamt, ladeFehler, messfixtur}) {
  return (
    <section
      className="lv-abschnitt"
      data-ch-live="rueckblick"
      data-messfixtur={messfixtur || undefined}
      data-ch-live-anzahl={rueckblicke.length}
      data-ch-live-gesamt={gesamt}
      data-ch-live-ladefehler={ladeFehler ? 'ja' : 'nein'}
    >
      <div className="lv-innen lv-innen-schmal">
        <h2 className="lv-h2">Worüber wir gesprochen haben</h2>
        {rueckblicke.length === 0 ? (
          <p className="lv-text lv-leer">
            {ladeFehler
              ? 'Die Rückblicke laden gerade nicht. Versuch es in ein paar Minuten noch einmal.'
              : 'Die erste Zusammenfassung erscheint nach dem nächsten Sonntag.'}
          </p>
        ) : (
          <ol className="lv-woche-liste">
            {rueckblicke.map((r, i) => (
              <li
                className="lv-woche"
                key={r.handle || r.datum}
                data-ch-live-eintrag={r.datum}
              >
                <p className="lv-woche-wann">
                  <time dateTime={r.startUtc}>{r.datumLang}</time>
                </p>
                <h3 className="lv-h3">{r.titel}</h3>
                {i === 0 ? (
                  <div
                    className="lv-geschichte"
                    dangerouslySetInnerHTML={{__html: r.html}}
                  />
                ) : (
                  <p className="lv-text">{r.teaser}</p>
                )}
                {i > 0 && r.handle ? (
                  <Link
                    className="lv-verweis"
                    to={`/blogs/${BLOG_HANDLE}/${r.handle}`}
                    prefetch="intent"
                  >
                    Ganze Geschichte lesen
                  </Link>
                ) : null}
              </li>
            ))}
          </ol>
        )}
        {gesamt > rueckblicke.length ? (
          <p className="lv-text lv-alle">
            <Link
              className="lv-verweis"
              to={`/blogs/${BLOG_HANDLE}`}
              prefetch="intent"
            >
              Alle {gesamt} Rückblicke im Blog
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Antwort der Action: Fetcher (mit JavaScript) oder Seitenantwort (ohne). Die
 * Seitenantwort über den Haus-Hook, damit eine Revalidierung (Cookie-Banner)
 * sie nicht wegwirft (F-2566).
 */
function useAntwort(fetcher) {
  const ohneJs = useAktionsergebnisUeberRevalidierung();
  return fetcher.data ?? ohneJs ?? null;
}

function Anmeldung({spezial = null}) {
  const fetcher = useFetcher();
  const antwort = useAntwort(fetcher);
  const id = useId();
  const erfolgRef = useRef(null);
  const sendet = fetcher.state !== 'idle';
  const zustand = sendet ? 'sendet' : antwort?.zustand || 'offen';
  const fertig = [
    'doi_gesendet',
    'schon_bestaetigt',
    'gedrosselt',
    'direkt',
  ].includes(zustand);

  useEffect(() => {
    if (fertig) erfolgRef.current?.focus();
  }, [fertig]);

  if (fertig) {
    return (
      <div
        className="lv-karte"
        data-ch-live-form=""
        data-ch-live-zustand={zustand}
      >
        <h3 className="lv-h3" tabIndex={-1} ref={erfolgRef}>
          {ERFOLG_TITEL[zustand]}
        </h3>
        <p className="lv-text">
          {spezial && zustand === 'schon_bestaetigt'
            ? ERFOLG_TEXT_SPEZIAL
            : ERFOLG_TEXT[zustand]}
        </p>
        {antwort?.link ? <ZoomZugang link={antwort.link} id={id} /> : null}
        <SpezialHinweis spezial={spezial} />
      </div>
    );
  }

  return (
    <fetcher.Form
      method="post"
      action={PFAD}
      className="lv-karte"
      data-ch-live-form=""
      data-ch-live-zustand={zustand}
      data-qb-kaufknopf=""
    >
      <input type="hidden" name="intent" value="anmelden" />
      <label className="lv-feldname" htmlFor={`${id}-name`}>
        Dein Name
      </label>
      <input
        id={`${id}-name`}
        className="lv-feld"
        type="text"
        name="name"
        autoComplete="name"
        required
        maxLength={120}
      />
      <label className="lv-feldname" htmlFor={`${id}-email`}>
        Deine E-Mail-Adresse
      </label>
      <input
        id={`${id}-email`}
        className="lv-feld"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        required
        maxLength={254}
      />
      <label className="lv-einwilligung" htmlFor={`${id}-einwilligung`}>
        <input
          id={`${id}-einwilligung`}
          className="lv-haken"
          type="checkbox"
          name="einwilligung_version"
          value={EINWILLIGUNG_VERSION}
          required
        />
        <span>{EINWILLIGUNG_TEXT}</span>
      </label>
      <input
        className="lv-topf"
        type="text"
        name="hp"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        data-lpignore="true"
        data-1p-ignore=""
        data-bwignore=""
        data-form-type="other"
      />
      <button className="btn--primary lv-knopf" type="submit" disabled={sendet}>
        {sendet ? 'Wird gesendet …' : 'Anmelden'}
      </button>
      {zustand === 'fehler' || zustand === 'eingabe' ? (
        <p className="lv-fehler" role="alert">
          {antwort?.grund === 'einwilligung'
            ? 'Setz bitte den Haken, damit wir dir den Link schicken dürfen.'
            : 'Das hat nicht geklappt. Bitte prüf deinen Namen und deine E-Mail-Adresse.'}
        </p>
      ) : null}
      <p className="lv-hinweis">
        Du bekommst eine Mail mit einem Knopf zum Bestätigen. Danach schicken
        wir dir den Zoom-Link.{' '}
        <Link className="lv-verweis" to="/pages/datenschutz" prefetch="intent">
          Datenschutz
        </Link>
      </p>
    </fetcher.Form>
  );
}

const ERFOLG_TITEL = {
  doi_gesendet: 'Schau in dein Postfach',
  schon_bestaetigt: 'Du bist schon angemeldet',
  gedrosselt: 'Du hast dich gerade schon angemeldet',
  direkt: 'Hier ist dein Zoom-Link',
};

/** schon_bestaetigt in der Spezial-Woche: der Link gilt nicht für den Sonntag. */
const ERFOLG_TEXT_SPEZIAL =
  'Vor jedem Termin bekommst du eine Erinnerung per Mail. Hier ist dein ' +
  'Link für Coming Home.';

const ERFOLG_TEXT = {
  doi_gesendet:
    'Wir haben dir eine Mail geschickt. Klick dort auf den Knopf, dann ' +
    'bekommst du den Zoom-Link. Schau auch im Spam-Ordner nach.',
  schon_bestaetigt:
    'Vor jedem Termin bekommst du eine Erinnerung per Mail. Hier ist der ' +
    'Link für Sonntag.',
  gedrosselt:
    'Die Mail ist schon unterwegs. Bis sie da ist, kommst du mit diesem Link ' +
    'ins Meeting.',
  direkt:
    'Die Mail kommt gerade nicht durch. Mit diesem Link kommst du trotzdem ' +
    'ins Meeting.',
};

/** Ansicht der Mail-Links: ein Knopf, erst der Klick schickt den POST. */
function Schritt({schritt, spezial = null}) {
  const fetcher = useFetcher();
  const antwort = useAntwort(fetcher);
  const id = useId();
  const sendet = fetcher.state !== 'idle';
  const zustand = sendet ? 'sendet' : antwort?.zustand || schritt;

  if (zustand === 'ungueltig') {
    return (
      <>
        <h2 className="lv-h2">Dieser Link gilt nicht mehr</h2>
        <p className="lv-text lv-text-mitte">
          Melde dich einfach noch einmal an. Das dauert eine Minute.
        </p>
        <Anmeldung spezial={spezial} />
      </>
    );
  }
  if (zustand === 'bestaetigt' || (antwort?.intent === 'bestaetigen' && zustand === 'direkt')) {
    return (
      <>
        <h2 className="lv-h2">Du bist dabei</h2>
        <div className="lv-karte" data-ch-live-zustand={zustand}>
          <p className="lv-text">
            Vor jedem Termin erinnern wir dich per Mail. Hier kommst du ins
            Meeting:
          </p>
          {antwort?.link ? <ZoomZugang link={antwort.link} id={id} /> : null}
          <SpezialHinweis spezial={spezial} />
        </div>
      </>
    );
  }
  if (zustand === 'abgemeldet') {
    return (
      <>
        <h2 className="lv-h2">Du bist abgemeldet</h2>
        <p className="lv-text lv-text-mitte" data-ch-live-zustand="abgemeldet">
          Wir schicken dir keine Einladungen mehr. Du kannst dich jederzeit
          wieder anmelden.
        </p>
      </>
    );
  }

  const bestaetigen = schritt === 'bestaetigen';
  return (
    <>
      <h2 className="lv-h2">
        {bestaetigen ? 'Bestätige deine Anmeldung' : 'Von Coming Home abmelden'}
      </h2>
      <fetcher.Form
        method="post"
        action={`${PFAD}?schritt=${schritt}`}
        className="lv-karte lv-karte-knopf"
        data-ch-live-form=""
        data-ch-live-zustand={zustand}
      >
        <input type="hidden" name="intent" value={schritt} />
        <p className="lv-text">
          {bestaetigen
            ? 'Ein Klick genügt. Danach bekommst du den Zoom-Link.'
            : 'Danach bekommst du keine Einladungen und Erinnerungen mehr.'}
        </p>
        <button className="btn--primary lv-knopf" type="submit" disabled={sendet}>
          {sendet
            ? 'Wird gesendet …'
            : bestaetigen
              ? 'Anmeldung bestätigen'
              : 'Abmelden'}
        </button>
        {zustand === 'fehler' ? (
          <p className="lv-fehler" role="alert">
            Das hat nicht geklappt. Versuch es bitte gleich noch einmal.
          </p>
        ) : null}
      </fetcher.Form>
    </>
  );
}

/** Knopf ins Meeting (neuer Tab), darunter derselbe Link als Text mit Kopieren. */
function ZoomZugang({link, id}) {
  const [kopiert, setKopiert] = useState(false);
  const textRef = useRef(null);

  useEffect(() => {
    if (!kopiert) return undefined;
    const t = setTimeout(() => setKopiert(false), 2500);
    return () => clearTimeout(t);
  }, [kopiert]);

  async function kopieren() {
    try {
      await navigator.clipboard.writeText(link);
      setKopiert(true);
      return;
    } catch {
      // ältere Browser oder ohne Freigabe: Text markieren, damit Strg+C geht
    }
    const el = textRef.current;
    if (!el) return;
    const bereich = document.createRange();
    bereich.selectNodeContents(el);
    const auswahl = window.getSelection();
    auswahl?.removeAllRanges();
    auswahl?.addRange(bereich);
    try {
      setKopiert(document.execCommand('copy'));
    } catch {
      setKopiert(false);
    }
  }

  return (
    <>
      <a
        className="btn--primary lv-knopf lv-knopf-zoom"
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        data-ch-live-link=""
      >
        Zum Zoom-Meeting
      </a>
      <p className="lv-feldname lv-link-titel" id={`${id}-linktext`}>
        Oder kopiere dir den Link:
      </p>
      <div className="lv-link-zeile">
        <span
          className="lv-link-text"
          ref={textRef}
          aria-labelledby={`${id}-linktext`}
        >
          {link}
        </span>
        <button type="button" className="lv-kopieren" onClick={kopieren}>
          {kopiert ? 'Kopiert' : 'Kopieren'}
        </button>
      </div>
      <p className="lv-sr" aria-live="polite">
        {kopiert ? 'Der Link ist kopiert.' : ''}
      </p>
    </>
  );
}
