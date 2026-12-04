// app/routes/pages.bf-deals-b.tsx
// Black-Friday-Deal-Übersicht DACH als B-Fassung (Elina EL-20261109-79b117c7, gehört zu EL-20261109-bda7a985; fünfte Kachel
// Crystal Cacao aus EL-20261109-b0f2e574). Gleicher Aufbau wie die US-B-Seite qi-blanco.com/pages/bf-deals-b: EINE
// Master-Vorlage (bfd_master.py im Auftragsordner), je Markt nur Text, Preise, Links und Bilder.
// Nicht verlinkt, noindex. Seit Elinas GO vom 11.11.2026 (EL-20261111-e0dc0a54) spiegelt /pages/bf-deals diese Seite
// (pages.bf-deals.tsx); die B-Adresse bleibt als Vorschau.
// Countdown: Black Friday Fr 27.11.2026 00:00 MEZ = 2026-11-26T23:00:00Z. Vorschau eines anderen Zeitpunkts:
// ?pab_jetzt=2026-11-28T12:00:00Z. Bewegung: Baukasten elina-design-regel (useElinaBewegung), Kopf ohne Animation.
// Kacheln (EL-20261111-72d11cd3): Titel-Link zur Deal-Seite liegt über ::after auf der ganzen Fläche (auch Bild);
// darüber Pillen und der Knopf „Jetzt kaufen“.
// Umbau Elina EL-20261111-f72ec899: (1) Rabatt-Plakette Rot #B92200 mit weißer Schrift, deutlich größer; (2) „Jetzt kaufen“
// führt auf die BF-Deal-Seite des Deals (dort geht es per Warenkorb-Link mit BF-Endpreis weiter), seit EL-20261111-cc43922e
// ausnahmslos, auch Bild und Titel (siehe dealSeite); (3) die Seite beginnt ganz oben mit dem
// großen roten Countdown (#B92200, weiß, sekundengenau); Phasen seit EL-20261112-5c71f6ff: „Pre-Sale startet in“ bis 13.11.
// 18:00 (EL-20261112-6b5fe5df), „Pre-Sale endet in“ bis 26.11. 23:59, „Black Friday endet in“ bis Sale-Ende.
// Rückbau: diese Datei und app/styles/bf-deals-b.css löschen.
import {useEffect, useRef, useState} from 'react';
import {redirect, useLoaderData} from 'react-router';
import {istMessfixtur} from '../lib/coming-home-live.server';
import {bfAbschlussUmleitung} from '../components/black-friday-2026/bf-abschluss-weiterleitung';
import {
  BF_GOLD_BILDER,
  BF_KAKAO_SEITE,
  BF_PRESALE_ENDE,
  bfDealSeite,
  bfKakaoPfad,
  bfPhase,
  bfRestSekunden,
} from '../components/black-friday-2026/bf-deals-daten';
import {
  bfDealLandesPreise,
  bfKakaoSetPreise,
} from '../components/black-friday-2026/bf-deal-landespreis.server';
import {betragText} from '../lib/betrag-text';
import {resolveCountry} from '../lib/markt-pricing';
import {useElinaBewegung} from '../components/reusables/useElinaBewegung';
import {PreisSchilder} from '../components/reusables/PreisSchild';
import {BfVertrauensblock} from '../components/black-friday-2026/BfVertrauensblock';
import vertrauensblockStyles from '../styles/bf-vertrauensblock.css?url';
import bfDealsBStyles from '../styles/bf-deals-b.css?url';
import elinaBewegungStyles from '../styles/elina-bewegung.css?url';

// Bilder (Elina EL-20261111-a9af196f + EL-20261111-83f5cc6d): die BF-Gold-Bilder aus der EINEN Datenstelle
// bf-deals-daten.js (BF_GOLD_BILDER), dieselben wie Deal-Galerie und Deal-Seiten. Werte ohne Query; die Kachel hängt
// ?width= an. Die Kakao-Kachel zeigt das Bild des gewählten Sets.
const BILDER: Record<string, string> = BF_GOLD_BILDER;

export function links() {
  return [
    {rel: 'stylesheet', href: elinaBewegungStyles},
    {rel: 'stylesheet', href: bfDealsBStyles},
    {rel: 'stylesheet', href: vertrauensblockStyles},
  ];
}

export const meta = () => [
  {title: 'Black Friday Deals | Qi Blanco'},
  {name: 'robots', content: 'noindex,nofollow'},
];

// Geschlossene Funnel-Seite wie Qi Alpha: kein Menü, kein Fuß, Kopf nur mit Marke, Konto und Warenkorb
// (Elina EL-20261112-5f5fab2e; Weiche in PageLayout.jsx, Merkmal-Leser black-friday-2026/bf-funnel.js). Der Spiegel
// pages.bf-deals.tsx trägt sein eigenes handle. Rückweg: diese Zeile entfernen.
export const handle = {bfFunnel: true};

export function headers() {
  return {'X-Robots-Tag': 'noindex, nofollow'};
}

// aus: Größe ausverkauft (Bestand 0) zum Stand des Eintrags. Seit Elina EL-20261112-5f5fab2e entscheidet der LIVE-Bestand
// (loader, lieferbar je Variante): eine Größe mit Bestand 0 wird gar nicht angezeigt, kommt Nachschub, ist sie wieder da.
// `aus` gilt nur noch als Rückfall, wenn die Bestandsabfrage scheitert.
// option: Shopify-Option der Pille (z. B. {Größe: 'L'}). „Jetzt kaufen“ und Titel hängen sie an die Produkt-/Deal-Adresse,
// damit die Seite dahinter dieselbe Größe vorwählt (getSelectedProductOptions liest ?Größe=…; ?variant= liest sie nicht).
type Set = {
  pille: string;
  neu: string;
  alt: string;
  link: string;
  aus?: boolean;
  bild?: string;
  lp?: LandesPreis;
  option?: Record<string, string>;
};
type Kachel = {
  breit: boolean;
  zeile: string;
  name: string;
  rabatt: string;
  auszeichnung?: string;
  bild: string;
  bildAlt: string;
  alt?: string;
  neu?: string;
  lp?: LandesPreis;
  link?: string;
  sets?: Set[];
  // Größenwahl (EL-20261111-9065b985): gleiche Pillen wie die Kakao-Sets, ein Warenkorb-Link je Größe.
  varianten?: Set[];
  start?: number;
};

// Countdown (EL-20261111-f72ec899; Phasen seit Elina EL-20261112-5c71f6ff in bf-deals-daten.js (BF_PHASEN), eine Stelle mit
// der roten Leiste der Deal-Seiten und Pre-Access).
const EINHEITEN = ['Tage', 'Std', 'Min', 'Sek'];
const KACHELN: Kachel[] = [
  {
    breit: true,
    zeile: 'Für zwei',
    auszeichnung: 'Bestseller',
    name: '2x QiOne® 2 Pro',
    rabatt: '−500 €',
    bild: '2x-qione-2-pro',
    bildAlt: 'Zwei QiOne® 2 Pro Anhänger nebeneinander',
    alt: '2.476 €',
    neu: '1.976 €',
    link: '/cart/39680087326790:2',
  },
  {
    breit: false,
    zeile: 'Set · Mit Kette',
    name: 'QiOne® 2 Pro + Necklace',
    rabatt: '−250 €',
    bild: 'qione-2-pro-necklace',
    bildAlt: 'QiOne® 2 Pro Anhänger mit Kette',
    alt: '1.332 €',
    neu: '1.082 €',
    start: 1,
    varianten: [
      {pille: 'XS · 40 cm', neu: '1.082 €', alt: '1.332 €', link: '/cart/39680087326790:1,39285852176454:1'},
      {pille: 'S · 45 cm', neu: '1.082 €', alt: '1.332 €', link: '/cart/39680087326790:1,31887553396806:1'},
      {pille: 'M · 50 cm', neu: '1.082 €', alt: '1.332 €', link: '/cart/39680087326790:1,39285855223878:1', aus: true},
      {pille: 'L · 60 cm', neu: '1.082 €', alt: '1.332 €', link: '/cart/39680087326790:1,31887553429574:1'},
      {pille: 'XL · 75 cm', neu: '1.082 €', alt: '1.332 €', link: '/cart/39680087326790:1,39285858140230:1', aus: true},
    ],
  },
  {
    breit: false,
    zeile: 'Am Handgelenk',
    name: 'QiBracelet®',
    rabatt: '−200 €',
    bild: 'qibracelet',
    bildAlt: 'QiBracelet® Armreif',
    alt: '1.578 €',
    neu: '1.378 €',
    start: 1,
    varianten: [
      {pille: 'S', neu: '1.378 €', alt: '1.578 €', link: '/cart/43666904056076:1', option: {Größe: 'S'}},
      {pille: 'M', neu: '1.378 €', alt: '1.578 €', link: '/cart/43666904088844:1', option: {Größe: 'M'}},
      {pille: 'L', neu: '1.378 €', alt: '1.578 €', link: '/cart/43673322160396:1', option: {Größe: 'L'}},
    ],
  },
  {
    breit: true,
    zeile: 'Für dein Zuhause',
    name: 'QiHome® Air',
    rabatt: '−400 €',
    bild: 'qihome-air',
    bildAlt: 'QiHome® Air',
    alt: '4.983 €',
    neu: '4.583 €',
    link: '/cart/32238705967174:1',
  },
  {
    breit: true,
    zeile: 'Kauf 2, zahl 1 · Bio-Kakao',
    name: 'Crystal Cacao · Awake & Create',
    rabatt: '−76 €',
    bild: 'kakao-awake-create',
    bildAlt: 'Crystal Cacao Awake und Create, zwei Kakao-Packungen im Set',
    sets: [
      {
        pille: '1x Create + 1x Awake',
        bild: 'kakao-awake-create',
        neu: '76 €',
        alt: '152 €',
        link: 'https://crystal-cacao.com/cart/54540698485004:1,44685294567692:1',
      },
      {
        pille: '2x Awake',
        bild: 'kakao-2x-awake',
        neu: '76 €',
        alt: '152 €',
        link: 'https://crystal-cacao.com/cart/54540698485004:2',
      },
      {
        pille: '2x Create',
        bild: 'kakao-2x-create',
        neu: '76 €',
        alt: '152 €',
        link: 'https://crystal-cacao.com/cart/44685294567692:2',
      },
    ],
  },
];

// "1.976 €" -> 1976 (Preis-Schildchen rechnet den Preisvorteil aus Preis und Streichpreis).
function euro(t?: string): number | null {
  if (!t) return null;
  const n = Number(t.replace(/[^0-9,]/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

function zwei(n: number) {
  return n < 10 ? '0' + n : String(n);
}

// Server-HTML zeigt 00; erst nach dem Laden rechnet der Browser (kein Hydration-Unterschied).
function useJetzt() {
  const [jetzt, setJetzt] = useState<number | null>(null);
  useEffect(() => {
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
  }, []);
  return jetzt;
}

function Countdown({jetzt}: {jetzt: number | null}) {
  // Phasen (Elina EL-20261112-5c71f6ff) aus bf-deals-daten.js (BF_PHASEN): „Pre-Sale startet in“ bis 13.11. 18:00,
  // „Pre-Sale endet in“ bis 26.11. 23:59, „Black Friday endet in“ bis Sale-Ende; danach kein Countdown mehr.
  // Server-HTML: Titel der Phase, Zahlen 00; erst im Browser laufen die Zahlen.
  const phase = bfPhase(jetzt ?? Date.now());
  if (!phase) return null;
  const r = jetzt === null ? null : bfRestSekunden(phase, jetzt);
  const teile =
    r === null
      ? ['00', '00', '00', '00']
      : [
          String(Math.floor(r / 86400)),
          zwei(Math.floor((r % 86400) / 3600)),
          zwei(Math.floor((r % 3600) / 60)),
          zwei(r % 60),
        ];
  return (
    <div className="bfd__uhr" role="timer" aria-live="off" data-bfd-phase={jetzt === null ? undefined : phase.id}>
      <div className="bfd__uhr-innen">
        <p className="bfd__uhrtitel">{phase.titel}</p>
        <div className="bfd__zellen">
          {EINHEITEN.map((e, i) => (
            <div className="bfd__zelle" key={e}>
              <span className="bfd__zahl">{teile[i]}</span>
              <span className="bfd__einheit">{e}</span>
            </div>
          ))}
        </div>
        <p className="bfd__datum">{phase.datum}</p>
      </div>
    </div>
  );
}

function Bild({k, bild}: {k: Kachel; bild?: string}) {
  const u = BILDER[bild ?? k.bild];
  // Shopify-Bilder skaliert das CDN per ?width=; ein Pfad ab „/“ wäre eine feste Datei ohne Skalierung.
  const lokal = u.startsWith('/');
  return (
    <figure className="bfd__bild" data-eb="zoom">
      {u ? (
        <img
          src={lokal ? u : `${u}?width=900`}
          srcSet={
            lokal
              ? undefined
              : `${u}?width=500 500w, ${u}?width=900 900w, ${u}?width=1200 1200w`
          }
          sizes={
            lokal
              ? undefined
              : k.breit
                ? '(min-width: 960px) 36rem, (min-width: 600px) 46vw, 92vw'
                : '(min-width: 960px) 34rem, (min-width: 600px) 46vw, 92vw'
          }
          width={1200}
          height={1200}
          alt={k.bildAlt}
          loading="lazy"
          decoding="async"
        />
      ) : null}
      {/* Rabatt-Plakette auf dem Bild entfaellt: Schildchen-Standard B (Christian 12.11.2026),
          der Preisvorteil steht am Preis, das Bild bleibt frei für das Produkt. */}
    </figure>
  );
}

// Kaufknopf (Elina EL-20261111-72d11cd3, Dauerregel): Text statt Pfeil-Kreis, Kit-Gold #F2BF72 mit dunkler Schrift,
// volle Breite der Textspalte. Ziel (EL-20261111-f72ec899): die BF-Deal-Seite des Deals; dort führt „In den Warenkorb“
// per Warenkorb-Link mit BF-Endpreis weiter. In den MAILS bleibt „Jetzt kaufen“ direkt zur Kasse.
const KAUFEN = 'Jetzt kaufen';
// Link-Regel (Elina EL-20261111-cc43922e, ersetzt für SEITEN EL-20261111-72d11cd3): Bild, Titel UND „Jetzt kaufen“ führen
// IMMER auf die BF-Deal-Seite des Deals, nie auf die Originalseite, nie direkt zur Kasse. Erst auf der Deal-Seite führt
// „In den Warenkorb“ per Warenkorb-Link zur Kasse. In den MAILS bleibt „Jetzt kaufen“ der Warenkorb-Link.
// Ziele DE: 2x QiOne 2 Pro -> 8kendiw34hd, QiOne 2 Pro + Necklace -> pjdz538hgs0, QiBracelet -> 687ghgf4ed,
// QiHome Air -> 56huz67dds, Kakao -> die Deal-Seite des gewählten Sets. Die Deal-Seiten rendert die Storefront selbst
// (BF_DEAL_SEITEN in bf-deals-daten.js), darum gibt es keine Shopify-Abfrage mehr: die frühere Prüfung „ist das
// Produkt veröffentlicht“ war für die Entwurfs-Bundles immer falsch und ließ die Kacheln auf Originalseite und Kasse.
// 2x QiOne / Necklace: Elinas Ziele 8kendiw34hd / pjdz538hgs0, sobald deren Deal-Fassung in BF_DEAL_SEITEN steht
// (Folgeauftrag zu EL-20261111-aff06215); bis dahin die gleichwertigen Deal-Adressen jhsdhze783 / 734husd8hh, die dieselbe
// Deal-Fassung rendern. Die Umschaltung geschieht mit dem Eintrag in bf-deals-daten.js von selbst, ohne Änderung hier.
const DEAL_HANDLE: Record<string, string[]> = {
  '2x QiOne® 2 Pro': ['8kendiw34hd', 'jhsdhze783'],
  'QiOne® 2 Pro + Necklace': ['pjdz538hgs0', '734husd8hh'],
  'QiBracelet®': ['687ghgf4ed'],
  'QiHome® Air': ['56huz67dds'],
};
// Kakao (Elina EL-20261111-fa47cfd9): EINE Deal-Seite j7hcyb802kn mit Set-Wahl; die Kachel öffnet sie mit dem
// gewählten Set vorgewählt (?set=). Die früheren Adressen awcr37shyj / aw783hfn / 37cr378n leiten dorthin weiter.
const KAKAO_SET: Record<string, string> = {
  '1x Create + 1x Awake': 'create-awake',
  '2x Awake': '2x-awake',
  '2x Create': '2x-create',
};
// el-Kennung wie „Zum Deal“ in den Serien-Mails (mm_bf_serie.deal_seite: /products/<handle>?el=BF2025).
const DEAL_EL = 'BF2025';

function dealSeite(schluessel: string): string | null {
  if (KAKAO_SET[schluessel]) {
    return bfDealSeite(BF_KAKAO_SEITE) ? bfKakaoPfad(KAKAO_SET[schluessel], DEAL_EL) : null;
  }
  // bfDealSeite: nur Handles, die die Storefront als Deal-Seite ausliefert, und nur bis Deal-Ende (30.11. 23:59 Berlin).
  const h = (DEAL_HANDLE[schluessel] ?? []).find((x) => bfDealSeite(x));
  return h ? `/products/${h}?el=${DEAL_EL}` : null;
}

// Der Spiegel pages.bf-deals.tsx reicht den loader durch; die Kachel-Ziele brauchen keine Daten mehr.
// BESTAND DER GRÖSSEN (Elina EL-20261112-5f5fab2e, Punkt 4): der loader liest je Größen-Pille, ob jede Variante ihres
// Warenkorb-Links lieferbar ist (availableForSale; die Kette führt inventoryPolicy DENY, also heißt false Bestand 0).
// Nur Größen-Pillen (varianten) des Deutsch-Shops; die Kakao-Sets liegen im Shop crystal-cacao.com.
const VARIANTEN_IDS: string[] = Array.from(
  new Set(
    KACHELN.flatMap((k) => k.varianten ?? []).flatMap((x) => linkVarianten(x.link)),
  ),
);

function linkVarianten(link: string): string[] {
  const m = /^\/cart\/([^?]+)/.exec(link || '');
  if (!m) return [];
  return m[1]
    .split(',')
    .map((teil) => teil.split(':')[0])
    .filter((id) => /^\d+$/.test(id));
}

const LIEFERBAR_QUERY = `#graphql
  query BfDealsLieferbar($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        availableForSale
      }
    }
  }
`;

type Lieferbar = Record<string, boolean> | null;

// PREISE IM LAND DES BESUCHERS (Job 20261113-deal-landespreis-rest-bf-deals-kakao-no, Christian-Auftrag aus
// Grossjob 20261004 preisanzeige): die Kasse rechnet außerhalb von DE in Landeswährung (2x QiOne 2 Pro CH 2.079,08 CHF),
// die fest getippten Euro-Strings unten stimmten dort nicht. Außerhalb von DE nennt die Kachel den Warenkorb-Betrag des
// Besucher-Landes für genau die Zeilen und den Code, die der Deal-Kaufknopf setzt (bf-deal-landespreis.server.js,
// Hausweg wie die Deal-Seiten). DE ruft nichts ab: Texte und Zahlen bleiben byte-gleich. Kein Ergebnis (Frist, Code im
// Land nicht anwendbar): die Kachel nennt wie bisher den Euro-Preis.
type LandesPreis = {preis: number; uvp: number; waehrung: string};
type LandesPreise = Record<string, LandesPreis> | null;
const DEAL_ID: Record<string, string> = {
  '2x QiOne® 2 Pro': '2x-qione-2-pro',
  'QiOne® 2 Pro + Necklace': 'qione-2-pro-necklace',
  'QiBracelet®': 'qibracelet',
  'QiHome® Air': 'qihome-air',
};
const ALPHA_DEALS = Object.values(DEAL_ID);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function landesPreiseLaden(context: any, request: Request | undefined): Promise<LandesPreise> {
  try {
    const land = request ? resolveCountry(request) : 'DE';
    if (land === 'DE') return null;
    const [alpha, kakao] = await Promise.all([
      bfDealLandesPreise(context?.storefront, ALPHA_DEALS, land),
      bfKakaoSetPreise(context?.storefront, land),
    ]);
    const aus: Record<string, LandesPreis> = {...alpha};
    for (const [setId, wert] of Object.entries(kakao as Record<string, LandesPreis>)) {
      aus[`kakao:${setId}`] = wert;
    }
    return Object.keys(aus).length ? aus : null;
  } catch {
    return null; // Rückfall: die Euro-Preise von oben
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function loader({context, request}: {context?: any; request?: Request}) {
  // Nach Black Friday (ab 04.12.2026 00:00 Berlin) dauerhaft (301) auf die Startseite, Parameter bleiben
  // (Elina EL-20261204-6745287f Punkt 1, bf-abschluss-weiterleitung.js). Gilt auch für den Spiegel /pages/bf-deals.
  // Messfixtur (Gate 12, nur localhost + Kopf) misst weiter die Seite, wie bei pre-access-b.
  if (request && !istMessfixtur(request)) {
    const ende = bfAbschlussUmleitung(request.url);
    if (ende) throw redirect(ende.pfad, {status: ende.status, headers: ende.headers});
  }
  const landesPreise = landesPreiseLaden(context, request);
  let lieferbar: Lieferbar = null;
  try {
    const daten = await context?.storefront?.query(LIEFERBAR_QUERY, {
      variables: {ids: VARIANTEN_IDS.map((id) => `gid://shopify/ProductVariant/${id}`)},
      cache: context.storefront.CacheShort?.(),
    });
    const knoten = (daten?.nodes ?? []).filter(Boolean);
    if (knoten.length) {
      lieferbar = {};
      for (const n of knoten) {
        const id = /(\d+)$/.exec(String(n?.id ?? ''))?.[1];
        if (id) lieferbar[id] = Boolean(n.availableForSale);
      }
    }
  } catch {
    lieferbar = null; // Rückfall: die Einträge `aus` von oben
  }
  return {lieferbar, landesPreise: await landesPreise};
}

// Eine Größe ist zu zeigen, wenn jede Variante ihres Links lieferbar ist. Unbekannte Variante (nicht in der Antwort)
// oder gescheiterte Abfrage: Rückfall auf den Eintrag `aus`.
function groesseLieferbar(x: Set, lieferbar: Lieferbar): boolean {
  const ids = linkVarianten(x.link);
  if (!lieferbar || !ids.length || ids.some((id) => !(id in lieferbar))) return !x.aus;
  return ids.every((id) => lieferbar[id]);
}

function mitBestand(k: Kachel, lieferbar: Lieferbar): Kachel | null {
  if (!k.varianten) return k;
  const vorwahl = k.varianten[k.start ?? 0]?.pille;
  const varianten = k.varianten.filter((x) => groesseLieferbar(x, lieferbar));
  // Keine Größe lieferbar: die Kachel bleibt mit dem Ziel Deal-Seite, ohne Größenwahl (nie eine ausverkaufte Pille).
  if (!varianten.length) {
    const rest: Kachel = {...k};
    delete rest.varianten;
    delete rest.start;
    return rest;
  }
  const start = Math.max(0, varianten.findIndex((x) => x.pille === vorwahl));
  return {...k, varianten, start};
}

// Landespreis der Kachel (außerhalb von DE): Preis und Streichpreis des Warenkorbs im Land des Besuchers statt der
// Euro-Strings. Ohne Eintrag bleibt die Kachel, wie sie ist.
function landesText(lp: LandesPreis) {
  return {neu: betragText(lp.preis, lp.waehrung) as string, alt: betragText(lp.uvp, lp.waehrung) as string};
}

function mitLandesPreis(k: Kachel, lps: LandesPreise): Kachel {
  if (!lps) return k;
  if (k.sets) {
    return {
      ...k,
      sets: k.sets.map((x) => {
        const lp = lps[`kakao:${KAKAO_SET[x.pille]}`];
        return lp ? {...x, ...landesText(lp), lp} : x;
      }),
    };
  }
  const lp = lps[DEAL_ID[k.name]];
  if (!lp) return k;
  const text = landesText(lp);
  return {
    ...k,
    ...text,
    lp,
    varianten: k.varianten?.map((x) => ({...x, ...text, lp})),
  };
}

// „Spare bis zu“ im Land: die größte Ersparnis der Kacheln mit Landespreis (alle in der Währung des Landes).
function sparBetrag(kacheln: Kachel[], lps: LandesPreise): string | null {
  if (!lps) return null;
  let beste: LandesPreis | null = null;
  let ersparnis = 0;
  for (const k of kacheln) {
    for (const lp of [k.lp, ...(k.sets ?? []).map((x) => x.lp), ...(k.varianten ?? []).map((x) => x.lp)]) {
      if (!lp || (beste && lp.waehrung !== beste.waehrung)) continue;
      const e = Math.round((lp.uvp - lp.preis) * 100) / 100;
      if (e > ersparnis) {
        ersparnis = e;
        beste = lp;
      }
    }
  }
  return beste ? (betragText(ersparnis, beste.waehrung) as string) : null;
}

// Rückfall NUR nach dem Deal-Ende: die normale Produktseite (Kakao: die Set-Seite auf crystal-cacao.com). Nie die Kasse.
const SEITE: Record<string, string> = {
  '2x QiOne® 2 Pro': '/products/qione-2-pro',
  'QiOne® 2 Pro + Necklace': '/products/qione-2-pro',
  'QiBracelet®': '/products/qibracelet',
  'QiHome® Air': '/products/qihome-air',
};
const SET_SEITE: Record<string, string> = {
  '1x Create + 1x Awake':
    'https://crystal-cacao.com/products/bundle-1x-awake-1x-create',
  '2x Awake': 'https://crystal-cacao.com/products/bundle-2x-awake',
  '2x Create': 'https://crystal-cacao.com/products/mengenrabatt-2x',
};

function Kaufen({href, name}: {href: string; name: string}) {
  return (
    <a className="bfd__kaufen" href={href} aria-label={`${KAUFEN}: ${name}`}>
      {KAUFEN}
    </a>
  );
}

// Gewählte Größe an die Produkt-/Deal-Adresse hängen (Befund 02.12.2026, Job aiceo-k2-20261202-de-bf-deals-groesse-jetzt-kaufen:
// nach Klick auf L öffnete „Jetzt kaufen“ die Deal-Seite mit S vorgewählt). Startwert = vorgewählte Pille, steht schon im
// Server-HTML. Rückweg: mitOption-Aufruf in SetKachel entfernen.
function mitOption(ziel: string, option?: Record<string, string>): string {
  if (!option || !ziel.startsWith('/products/')) return ziel;
  return `${ziel}${ziel.includes('?') ? '&' : '?'}${new URLSearchParams(option).toString()}`;
}

function SetKachel({k}: {k: Kachel}) {
  const sets = (k.sets || k.varianten) as Set[];
  const [wahl, setWahl] = useState(k.start ?? 0);
  const s = sets[wahl];
  const ziel = mitOption(
    dealSeite(s.pille) ||
      dealSeite(k.name) ||
      SET_SEITE[s.pille] ||
      SEITE[k.name] ||
      '/',
    s.option,
  );
  const klasse = k.sets
    ? 'bfd--breit bfd--wahl'
    : `${k.breit ? 'bfd--breit' : 'bfd--klein'} bfd--groesse`;
  return (
    <li className={klasse}>
      <div className="bfd__kachel" data-eb="">
        <Bild k={k} bild={s.bild} />
        <div className="bfd__text">
          <p className="bfd__zeile">{k.zeile}</p>
          <h2 className="bfd__name">
            <a
              className="bfd__link"
              href={ziel}
            >
              {k.name}
            </a>
          </h2>
          <div className="bfd__pillen" role="group" aria-label={k.sets ? 'Set wählen' : 'Größe wählen'}>
            {sets.map((x, i) => (
              <button
                type="button"
                className="bfd__pille"
                aria-pressed={i === wahl}
                key={x.link}
                disabled={x.aus}
                aria-label={x.aus ? `${x.pille}, ausverkauft` : undefined}
                title={x.aus ? 'ausverkauft' : undefined}
                onClick={() => setWahl(i)}
              >
                {x.pille}
              </button>
            ))}
          </div>
          <p className="bfd__preis">
            <s className="bfd__alt">{s.alt}</s>
            <span className="bfd__neu">{s.neu}</span>
            <PreisSchilder
              preis={s.lp ? s.lp.preis : euro(s.neu)}
              vergleich={s.lp ? s.lp.uvp : euro(s.alt)}
              waehrung={s.lp?.waehrung ?? 'EUR'}
              auszeichnung={k.auszeichnung}
            />
          </p>
          <Kaufen href={ziel} name={k.name} />
        </div>
      </div>
    </li>
  );
}

function LinkKachel({k}: {k: Kachel}) {
  const ziel = dealSeite(k.name) || SEITE[k.name] || '/';
  return (
    <li className={k.breit ? 'bfd--breit' : 'bfd--klein'}>
      <div className="bfd__kachel" data-eb="">
        <Bild k={k} />
        <div className="bfd__text">
          <p className="bfd__zeile">{k.zeile}</p>
          <h2 className="bfd__name">
            <a
              className="bfd__link"
              href={ziel}
            >
              {k.name}
            </a>
          </h2>
          <p className="bfd__preis">
            <s className="bfd__alt">{k.alt}</s>
            <span className="bfd__neu">{k.neu}</span>
            <PreisSchilder
              preis={k.lp ? k.lp.preis : euro(k.neu)}
              vergleich={k.lp ? k.lp.uvp : euro(k.alt)}
              waehrung={k.lp?.waehrung ?? 'EUR'}
              auszeichnung={k.auszeichnung}
            />
          </p>
          <Kaufen href={ziel} name={k.name} />
        </div>
      </div>
    </li>
  );
}

export default function BfDealsB() {
  const wurzel = useRef<HTMLDivElement>(null);
  useElinaBewegung(wurzel);
  const jetzt = useJetzt();
  // Umschaltung Pre-Sale -> Black Friday (Elina EL-20261125-90c8b42d, GO zu EL-20261125-490a83e2): Kopfzeile und
  // Titel-Oberzeile wechseln im selben Moment wie der Countdown (BF_PRESALE_ENDE = 27.11.2026 00:00 Berlin). Kopfzeile
  // ab dann nur „Black Friday 2026“, ohne Datum (Elina EL-20261126-d72dc02a; BF bis 03.12. verlängert). Server
  // und Browser rechnen aus derselben Uhr wie <Countdown>, ?pab_jetzt= zeigt den Stand vorab. Rückweg: git revert.
  const istBf = (jetzt ?? Date.now()) >= Date.parse(BF_PRESALE_ENDE);
  const d = useLoaderData<typeof loader>();
  // Größen mit Bestand 0 nicht zeigen (Elina EL-20261112-5f5fab2e); Server und Browser rechnen aus denselben Daten.
  const lps = (d?.landesPreise ?? null) as LandesPreise;
  const kacheln = KACHELN.map((k) => mitBestand(k, d?.lieferbar ?? null))
    .filter(Boolean)
    .map((k) => mitLandesPreis(k as Kachel, lps)) as Kachel[];
  const spar = sparBetrag(kacheln, lps);
  return (
    <div className="bfd" id="bfd" lang="de" ref={wurzel}>
      <Countdown jetzt={jetzt} />
      <section className="bfd__innen" aria-label="Black Friday Deals">
        <header className="bfd__kopf">
          <div className="bfd__kopftext">
            <p className="bfd__dach">
              <span>
                {istBf ? (
                  <svg
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <circle cx="8" cy="8" r="6" />
                    <path d="M8 4.8V8l2.2 1.4" />
                  </svg>
                ) : (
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
                )}
                {istBf ? 'Black Friday 2026' : 'Black Friday 2026 · Pre-Access'}
              </span>
            </p>
            <h1 className="bfd__titel">
              <span className="bfd__titel-oben">{istBf ? 'Jetzt für alle' : 'Deine exklusiven'}</span>{' '}
              <span className="bfd__titel-unten">Black Friday Deals</span>
            </h1>
            <p className="bfd__spar">
              Spare bis zu <span className="bfd__spar-betrag">{spar ? spar.replace(/\s/g, '\u00a0') : '500\u00a0€'}</span>
            </p>
          </div>
        </header>
        {/* Vertrauensblock über dem Deal-Raster (Elina EL-20261111-63e02e46): drei Zeilen, zentriert */}
        <BfVertrauensblock />
        <ul className="bfd__liste" aria-label="Black-Friday-Angebote">
          {kacheln.map((k) =>
            k.sets || k.varianten ? (
              <SetKachel key={k.name} k={k} />
            ) : (
              <LinkKachel key={k.name} k={k} />
            ),
          )}
        </ul>
        <ul className="bfd__vertrauen" data-eb="gruppe">
          <li>Kostenloser versicherter Versand</li>
          <li>20 Tage risikofrei</li>
          <li>Made in Germany</li>
          <li>
            <b>4,8/5</b> 14.000+ Anwender
          </li>
        </ul>
      </section>
    </div>
  );
}
