// app/routes/pages.pre-access-b.tsx
// B-Fassung der Eintragungsseite Black Friday Pre-Sale DACH (Elina 09.11.2026: EL-20261109-3f406304 Entwurf, d4b574b1 Termine,
// 7b510b53 Sparbetrag, 5ecead8d + 8ae83097 Korrekturen; gebaut EL-20261109-bda7a985). Gleiche Gestaltung wie die US-B-Seite
// qi-blanco.com/pages/pre-access-b. Nicht verlinkt, noindex. /pages/pre-access bleibt unveraendert die echte Pre-Access-Adresse,
// bis Elina GO gibt.
// Formular: Mail-Manager-Formular 27 UNVERAENDERT (KONFIG wie /pages/pre-access: Liste, Tags, Einwilligung, Erfolgsseite), der
// Browser sendet direkt an den Endpunkt wie dort. Countdowns: Pre-Sale-Start Fr 13.11.2026 18:00 MEZ = 2026-11-13T17:00:00Z (EL-20261112-6b5fe5df),
// Black Friday Fr 27.11.2026 00:00 MEZ = 2026-11-26T23:00:00Z. Vorschau eines anderen Zeitpunkts: ?pab_jetzt=2026-11-14T12:00:00Z
// Bewegung: Baukasten elina-design-regel (useElinaBewegung), erster Bildschirm ohne Animation.
// Messfixtur (Gate 12, wie /pages/live und /pages/produktberatung): nur mit Kopf x-hbfmt-messfixtur: 1 UND Host localhost
// (istMessfixtur) stehen beide Uhren auf MESSFIXTUR_JETZT, Server und Browser, Marker data-messfixtur="pre-access-countdown".
// Kunden (qiblanco.com) erfuellen die Host-Bedingung nie: Uhr läuft, kein Marker.
// Rueckbau: diese Datei und app/styles/pre-access-b.css loeschen.
import {useEffect, useRef, useState} from 'react';
import {useLoaderData} from 'react-router';
import {istMessfixtur} from '../lib/coming-home-live.server';
import {MailManagerFormular} from '../components/MailManagerFormular';
import {KONFIG} from '../components/formulare/PreAccessBlackFridayDENachbauF27PreAccesFormular';
import {useElinaBewegung} from '../components/reusables/useElinaBewegung';
import {BfVertrauensblock} from '../components/black-friday-2026/BfVertrauensblock';
import preAccessBStyles from '../styles/pre-access-b.css?url';
import elinaBewegungStyles from '../styles/elina-bewegung.css?url';
import vertrauensblockStyles from '../styles/bf-vertrauensblock.css?url';
import {bfPhase} from '../components/black-friday-2026/bf-deals-daten';
import {
  preAccessTabWache,
  preAccessUmleitung,
} from '../components/black-friday-2026/bf-pre-access-weiterleitung';
import {bfAbschlussUmleitung} from '../components/black-friday-2026/bf-abschluss-weiterleitung';
import {redirect} from 'react-router';

const ENDPUNKT = 'https://anmelden.dienst.qiblanco.com';
// Hero-Banner mit allen Deal-Produkten auf dem Podest statt Bild "Frau mit Kette" (Elina EL-20261111-67f3d4b4, Rechner;
// Bild 2:3 aus dem Hero EL-20261111-fa3a55e7 mit Euro-Zeichen 472298df).
// v2 (Elina EL-20261113-859c2599): "Exklusiver" als roter Pill (#B92200) über "Black Friday Pre-Sale".
// Handy (Elina EL-20261113-819e80c7, GO 14.11.): auch unter 960px dasselbe Deal-Hero im Hochformat, das alte Bild
// "Frau mit Kette" ist ausgetauscht.
const HERO_DESKTOP =
  'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/bf26-pre-access-hero-desktop-de-v2.jpg?v=1794580656';

export function links() {
  return [
    {rel: 'stylesheet', href: elinaBewegungStyles},
    {rel: 'stylesheet', href: preAccessBStyles},
    {rel: 'stylesheet', href: vertrauensblockStyles},
  ];
}

// Geschlossene Funnel-Seite wie Qi Alpha: kein Menü, kein Fuß, Kopf nur mit Marke, Konto und Warenkorb
// (Elina EL-20261112-5f5fab2e; Weiche in PageLayout.jsx, Merkmal-Leser black-friday-2026/bf-funnel.js).
// Rückweg: diese Zeile entfernen.
export const handle = {bfFunnel: true};

export const meta = () => [
  {title: 'Black Friday Pre-Sale | Qi Blanco'},
  {name: 'robots', content: 'noindex,nofollow'},
];

const MESSFIXTUR_NAME = 'pre-access-countdown';
// Fester Zeitpunkt der Bank: Uhr des Pixel-Solls vom 10.11. (1 Tag 23 Std / 15 Tage 23 Std), vor beiden Zielen.
const MESSFIXTUR_JETZT = '2026-11-10T23:30:00Z';

export function loader({request}: {request: Request}) {
  if (istMessfixtur(request))
    return {messfixtur: MESSFIXTUR_NAME, jetzt: MESSFIXTUR_JETZT};
  // Ab Black-Friday-Start (27.11.2026 00:00 Berlin) dauerhaft auf bf-deals, Parameter bleiben
  // (Elina EL-20261125-b4b99e96 A, EL-20261125-490a83e2; bf-pre-access-weiterleitung.js). Gilt auch für /pages/pre-access.
  // Nach Black Friday (ab 04.12.2026 00:00 Berlin) direkt auf die Startseite statt über bf-deals
  // (Elina EL-20261204-6745287f Punkt 1, bf-abschluss-weiterleitung.js). Gilt auch für /pages/pre-access.
  const ende = bfAbschlussUmleitung(request.url);
  if (ende) throw redirect(ende.pfad, {status: ende.status, headers: ende.headers});
  const um = preAccessUmleitung(request.url);
  if (um) throw redirect(um.pfad, {status: um.status, headers: um.headers});
  return {messfixtur: null, jetzt: null};
}

export function headers() {
  return {'X-Robots-Tag': 'noindex, nofollow'};
}

type Uhr = {
  ziel: string;
  titel: string;
  offen: string;
  datum: string;
  haupt?: boolean;
};

const UHREN: Uhr[] = [
  {
    // Titel, Ziel und Datum der Hauptuhr wechseln mit der Phase (Countdown, bfPhase); hier der Stand vor dem Start.
    ziel: '2026-11-13T17:00:00Z',
    titel: 'Pre-Sale startet in',
    offen: 'Pre-Access läuft',
    datum: 'Freitag, 13. November 2026 · 18:00 Uhr',
    haupt: true,
  },
  {
    ziel: '2026-11-26T23:00:00Z',
    titel: 'Black Friday für alle',
    offen: 'Black Friday läuft',
    datum: 'Freitag, 27. November 2026 · 00:00 Uhr',
  },
];

const EINHEITEN = ['Tage', 'Stunden', 'Min', 'Sek'];

const VERTRAUEN = [
  'Versicherter Gratisversand',
  '20 Tage risikofrei',
  'Made in Germany',
  '4,8/5 ★ 14.000+ Anwender',
];

function zwei(n: number) {
  return n < 10 ? '0' + n : String(n);
}

// Server-HTML zeigt 00; erst nach dem Laden rechnet der Browser (kein Hydration-Unterschied).
// Messfixtur: fest ist der Zeitpunkt aus dem Loader, auf dem Server und im Browser gleich, ohne Takt.
function useJetzt(fest: number | null) {
  const [jetzt, setJetzt] = useState<number | null>(fest);
  useEffect(() => {
    if (fest !== null) return;
    let versatz = 0;
    try {
      const q = new URLSearchParams(window.location.search).get('pab_jetzt');
      if (q && Number.isFinite(Date.parse(q)))
        versatz = Date.parse(q) - Date.now();
    } catch {
      /* ohne Vorschau-Zeit gilt die Uhr */
    }
    const tick = () => setJetzt(Date.now() + versatz);
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [fest]);
  return jetzt;
}

function Countdown({
  uhr,
  jetzt,
  messfixtur,
}: {
  uhr: Uhr;
  jetzt: number | null;
  messfixtur: string | null;
}) {
  // Hauptuhr mit Phasen (Elina EL-20261112-5c71f6ff, bf-deals-daten.js (BF_PHASEN)): „Pre-Sale startet in“ bis 13.11. 18:00 (EL-20261112-6b5fe5df),
  // „Pre-Sale endet in“ bis 26.11. 23:59, „Black Friday endet in“ bis Sale-Ende; Titel, Ziel und Datum folgen der Phase.
  if (uhr.haupt) {
    const phase = bfPhase(jetzt ?? Date.now());
    if (!phase) return null;
    uhr = {...uhr, ziel: phase.bis, titel: phase.titel, datum: phase.datum};
  }
  const rest =
    jetzt === null ? null : Math.floor((Date.parse(uhr.ziel) - jetzt) / 1000);
  const offen = rest !== null && rest <= 0;
  const r = rest !== null && rest > 0 ? rest : 0;
  const teile = [
    String(Math.floor(r / 86400)),
    zwei(Math.floor((r % 86400) / 3600)),
    zwei(Math.floor((r % 3600) / 60)),
    zwei(r % 60),
  ];
  if (rest === null) teile.splice(0, 4, '00', '00', '00', '00');
  // data-eb sitzt auf der Huelle: der Wechsel auf ist-offen schreibt className neu und darf eb-da nicht loeschen.
  return (
    <div data-eb="" data-messfixtur={messfixtur ?? undefined}>
      <div
        className={
          'pab__uhr ' +
          (uhr.haupt ? 'pab__uhr--haupt' : 'pab__uhr--klein') +
          (offen ? ' ist-offen' : '')
        }
        role="timer"
        aria-live="off"
      >
        <p className="pab__uhrtitel">{uhr.titel}</p>
        <div className="pab__zellen">
          {EINHEITEN.map((e, i) => (
            <div className="pab__zelle" key={e}>
              <span className="pab__zahl">{teile[i]}</span>
              <span className="pab__einheit">{e}</span>
            </div>
          ))}
        </div>
        <p className="pab__offen">{uhr.offen}</p>
        <p className="pab__datum">{uhr.datum}</p>
      </div>
    </div>
  );
}

export default function PreAccessB() {
  const wurzel = useRef<HTMLDivElement>(null);
  useElinaBewegung(wurzel);
  const d = useLoaderData<typeof loader>();
  const fest = d?.jetzt ? Date.parse(d.jetzt) : null;
  const jetzt = useJetzt(Number.isFinite(fest) ? fest : null);
  const messfixtur = d?.messfixtur ?? null;
  // Offener Tab um Mitternacht springt selbst auf bf-deals (nicht an der Messbank).
  useEffect(() => {
    if (messfixtur) return;
    return preAccessTabWache();
  }, [messfixtur]);
  return (
    <div className="pab" id="pab" ref={wurzel}>
      <div className="pab__innen" data-section="pre-access-b">
        <figure className="pab__bild pab__bild--hero" data-eb="zoom">
          <picture>
            <source
              media="(min-width: 960px)"
              srcSet={`${HERO_DESKTOP}&width=720 720w, ${HERO_DESKTOP}&width=1100 1100w`}
              sizes="46vw"
              width={1100}
              height={1650}
            />
            <img
              src={`${HERO_DESKTOP}&width=1100`}
              srcSet={`${HERO_DESKTOP}&width=600 600w, ${HERO_DESKTOP}&width=1100 1100w`}
              sizes="(min-width: 960px) 48vw, 100vw"
              width={1100}
              height={1650}
              alt="Black Friday Pre-Sale bei Qi Blanco mit dem QiOne® 2 Pro"
              fetchPriority="high"
            />
          </picture>
          <figcaption className="pab__bildzeile">
            Black Friday 2026 · bis zu 500 € sparen
          </figcaption>
        </figure>
        <div className="pab__text">
          <p className="pab__dach" data-eb="">
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <rect x="3" y="7" width="10" height="7.5" rx="1.6" />
              <path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" />
            </svg>
            Black Friday Pre-Sale · Nur für Mitglieder
          </p>
          <h1 className="pab__titel" data-eb="">
            <span className="pab__titel-oben">Exklusiver Zugang zu den</span>{' '}
            <span className="pab__titel-unten">Black-Friday-Deals</span>{' '}
            <span className="pab__spar">
              <span className="pab__spar-vor">Spare bis zu</span>
              <span className="pab__spar-betrag">500&nbsp;€</span>
            </span>
          </h1>
          <p className="pab__cta" data-eb="">
            Trag dich in wenigen Sekunden ein und du landest direkt bei den
            Deals.
          </p>
          {UHREN.map((u) => (
            <Countdown
              key={u.haupt ? "haupt" : u.ziel}
              uhr={u}
              jetzt={jetzt}
              messfixtur={messfixtur}
            />
          ))}
          {/* Vertrauensblock über dem Formular (Elina EL-20261111-63e02e46): drei Zeilen, zentriert */}
          <BfVertrauensblock />
          <div data-eb="">
            <MailManagerFormular konfig={KONFIG} direkt={ENDPUNKT} />
          </div>
          <ul className="pab__vertrauen" data-eb="gruppe">
            {VERTRAUEN.map((v) => (
              <li key={v}>{v}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
