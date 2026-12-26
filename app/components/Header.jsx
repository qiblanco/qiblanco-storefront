"use client"; // required for Hydrogen client components

import {Suspense, memo, useState, useEffect, useRef, useCallback} from 'react';
import {CdnBild} from './reusables/CdnBild';
import {createPortal} from 'react-dom';
import {Await, NavLink, useAsyncValue, Link, useLocation, useRouteLoaderData} from 'react-router';
import {useAnalytics, useOptimisticCart} from '@shopify/hydrogen';
import {useAside} from '~/components/Aside';
import {ShopSwitch} from '~/components/ShopSwitch';
import {WaehrungsWahl} from '~/components/reusables/LandWaehrung';
import {useGoogleRating} from '~/lib/googleRating';
import {menueZiel} from '~/crystal-spiegel-rahmen/pfade';
import {MenueSymbol, alphabetisch, hatSymbolSpalte, istMehr} from '~/components/reusables/menue-symbole';
import {
  istKakaoPfad,
  KAKAO_KENNZAHLEN,
  QIBLANCO_KENNZAHLEN,
} from '~/lib/kakao-zone';
import {
  GoogleRezensionenPopup,
  findeRezensionsZiel,
  scrolleZuRezensionen,
  useSterneSprungDelegation,
  useKopfHoeheVariable,
  GOOGLE_REZENSIONEN_ANKER_ID,
  KOPF_ZEIGEN_EREIGNIS,
} from '~/components/reusables/GoogleRezensionenBereich';
import {useKopfHoeheOben} from '~/components/product-pages/kopfHoeheOben';
import {MarkeR} from '~/components/reusables/MarkeR';
import {GoogleZitat} from '~/components/reusables/GoogleZitat';
import {
  QI_ALPHA_FREISCHALTUNG_MS,
  QI_ALPHA_LP,
  NR_EINS_TEXT,
  STUDIEN_ANZAHL,
  bannerVariante,
  istFreigeschaltet,
  istStartseite,
  menueMitQiAlpha,
  zeigeNrEinsLeiste,
} from '~/lib/qi-alpha-freischaltung';
import {zeigeAktionsLeiste} from '~/lib/aktions-leiste';

/**
 * Qi-Alpha-Freischaltung 01.11.2026 10:11Z (app/lib/qi-alpha-freischaltung.js).
 * Der Anfangswert kommt aus der SERVERZEIT des Root-Loaders, damit Server und
 * Hydrierung dasselbe rendern und keine vorgehende Kunden-Uhr den Banner früh
 * zeigt. Ist die Seite vor 10:11 geladen, kippt ein Zeitgeber nach der
 * Restzeit (Serverzeit bis Freischaltung) - nie früher, höchstens um die
 * Ladezeit später.
 */
export function useQiAlphaFreigeschaltet() {
  const root = useRouteLoaderData('root');
  const jetzt = root?.qiAlphaFreischaltung?.jetzt;
  const [an, setAn] = useState(() => istFreigeschaltet(jetzt));
  useEffect(() => {
    if (!Number.isFinite(jetzt)) return undefined;
    if (istFreigeschaltet(jetzt)) {
      setAn(true);
      return undefined;
    }
    const t = setTimeout(() => setAn(true), QI_ALPHA_FREISCHALTUNG_MS - jetzt);
    return () => clearTimeout(t);
  }, [jetzt]);
  return an;
}

/**
 * „Partner werden" im Menü „Mehr" führt auf UNSERE Erklärseite, nicht mehr
 * direkt ins Anmeldeformular des Partnerportals (Christian 2026-09-24: „zuerst
 * eine Seite, wo das Partnersystem erklärt wird … und dann unten der Knopf zur
 * Anmeldung"; Job 20260924-bau-partner-werden-erst-erklaerseite-mit-freude-
 * dann-anmeldung). Den Anmeldeknopf trägt jetzt die Seite selbst.
 *
 * Warum die Zuordnung hier im Code steht und nicht allein in den Shopify-
 * Menüdaten: sie tat es schon vorher (Titel -> Ziel), und nur so gilt dasselbe
 * Ziel unabhängig davon, welche URL der Menüpunkt im Admin trägt. Intern, also
 * NavLink im selben Fenster statt target=_blank.
 */
const PARTNER_SEITE = '/pages/affiliate-partnerprogramm';

/**
 * TITELBILD DER NEUESTEN STUDIE (e0005) FÜR DAS STUDIEN-DROPDOWN.
 *
 * Kanonische Quelle: medien-hosting/kanon/studien-titelbilder.yaml, Eintrag
 * `studien.e0005.kanon.dach`. Derselbe Dateiname steht in
 * `app/data/studien/e0005.json` unter `eckdaten.coverUrl` — hier bewusst als
 * Literal wiederholt und NICHT von dort importiert:
 *
 *   Header.jsx ist "use client" und hängt am root-Chunk, läuft also auf JEDER
 *   Seite. Ein `import {...} from '~/data/studien'` zieht die fünf Studien-JSON
 *   (169 KB, davon ~34 KB Artikel-Volltext je Studie) als STATISCHE
 *   root-Abhängigkeit herein. Gemessen 2026-08-18 mit zwei Builds: der
 *   root-Chunk bekam den 164-KB-Chunk index-*.js zusätzlich als statischen
 *   Import, den er vorher nicht hatte — 164 KB auf jeder Seite für EIN Bild.
 *   Die Gesamt-Bytezahl verriet das NICHT (+759 B, +0,04 %), weil der Chunk
 *   vorher schon existierte, nur eben lazy. Wer das nachprüft, muss den
 *   IMPORT-GRAPHEN des root-Chunks ansehen, nicht die Bundle-Größe.
 *
 * PREIS DIESER ENTSCHEIDUNG, offen benannt: die URL steht damit außerhalb der
 * Reichweite von `kanon-titelbilder pruefe` — dessen DACH-Zweig liest
 * ausschließlich app/data/studien/e*.json (`pruefumfang.dach.pfade` ist dort
 * Dokumentation, kein Code-Pfad). Gegen genau diese stille Drift hängt an
 * diesem Bau eine nachbau-audit-Probe, die den Dateinamen HIER gegen die
 * Kanon-Registry vergleicht. Wer die URL ändert, ändert sie an beiden Stellen
 * — sonst wird die Probe rot.
 *
 * Maße aus der Registry (`canvas: 1080x1080`): das Bild ist QUADRATISCH, die
 * drei Nachbar-Dropdowns tragen Querformate. Es wird trotzdem NICHT beschnitten
 * — Christians Auflage zum Original, wörtlich in der Kanon-Datei: "nicht
 * stillschweigend zurechtschneiden ... dann muss eher die Norm sie aufnehmen
 * können als umgekehrt". Kein object-fit, kein Zuschnitt; width/height nennen
 * nur das echte Verhältnis, damit der Platz vor dem Laden feststeht.
 */
/*
 * BILDLEITER IM MEGA-MENÜ — die beiden `sizes`-Werte sind GEMESSEN, nicht
 * geschätzt, und das ist hier der ganze Punkt.
 *
 * Ein `sizes` ist eine BEHAUPTUNG ÜBER DIE FLÄCHE, keine Einstellung. Ist
 * es zu klein, spart es kein Byte — der Browser wählt eine zu kleine Sprosse
 * und das Bild kommt UNSCHARF an. Genau daran ist der Vorgänger-Bau (#499)
 * gescheitert: sein `sizes` hatte zwei Zweige ("(min-width: 1000px) 325px,
 * 80px"), während die Kacheln STETIG mit dem Fenster wachsen. Alles zwischen
 * 600 und 1000 fiel in den Telefon-Zweig, Gate 12 meldete `bild-aufloesung=
 * kaputt` auf ACHT Seiten, und Header.jsx musste vollständig zurück.
 *
 * ES GIBT ZWEI WERTE, WEIL ES ZWEI FLÄCHEN GIBT. Am 2026-09-18 über ALLE
 * elf Gate-12-Haltepunkte abgetastet (Playwright, eigener Dev-Server,
 * Box-Breite in CSS-px, gemessen an der gelieferten Datei statt am
 * `width=`-Parameter der URL):
 *
 *   Fenster            360    414    600    768    820    883    900   >=1000
 *   Mehr (668 px)     89,6   106,1  160,5  209,6  224,8  282,0  298,0   325
 *   Shop (597 px)     72,9    86,4  130,6  173,9  222,8  282,0  298,0   325
 *   Studien (1080)    65,9    78,1  118,1  173,9  222,8  282,0  298,0   325
 *   Online Kurse      120,2  142,3  215,3  263,0  263,0  263,0  263,0   325
 *
 * Die ersten drei deckt MENUE_SIZES ab (Obergrenze ist "Mehr"). Die vierte
 * NICHT: auf schmalen Fenstern ist sie GRÖSSER als die anderen — 120,2 gegen
 * 89,6 bei 360 —, und `27vw` gäbe dort nur 97,2 px. Das wäre derselbe
 * Unschärfe-Fehler wie oben, nur an einer anderen Kachel. Sie bekommt
 * deshalb MENUE_SIZES_KURSE.
 *
 * Ihr Deckel steht in app/styles/app.css (`.nav-styling-wrapper--kurse img`,
 * `max-width: min(100%, 263px)`) und greift NUR ab dpr 2 — daher die 263 bei
 * 768..900 und die 325 bei desktop-1000/1280/1440 (dpr 1). Ein `sizes` kennt
 * die Gerätedichte nicht, deshalb deckt MENUE_SIZES_KURSE den größeren der
 * beiden Fälle ab.
 *
 * `masterBreite` an jeder Kachel ist die ECHTE Breite der Masterdatei (am
 * 2026-09-18 am CDN nachgemessen). Ohne sie verspricht die Leiter Sprossen,
 * die es nicht gibt, und das CDN gibt dafür nur den Master zurück.
 */
const MENUE_SIZES = '(min-width: 1000px) 325px, (min-width: 768px) 34vw, 27vw';
/*
 * DIE ZUSATZ-SPROSSE 240 — Nachtrag 2026-09-24 (Job
 * 20260924-header-menue-mobil-sprosse-dach-arm-prio45).
 *
 * Nach dem Merge der Leiter (#610) blieb am Telefon ein Rest: die Leiter
 * beginnt bei 325 (1x-Sprosse der Desktop-Fläche), die Kacheln sind dort aber
 * 80 CSS-px breit. Gemessen am 2026-09-24 mit
 * ladeverhalten/bin/probe_startseite_bildlast.py (390 px, dpr 2), live und am
 * eigenen Dev-Server gleich: bali-17 80 px und kitzbuehel-10 81 px, beide mit
 * 325 px beliefert = 2,02-fach. `27vw` behauptet dort 105 px -> Bedarf 210.
 *
 * WARUM GENAU EINE SPROSSE: Chromium nimmt die kleinste Sprosse, deren
 * Breite sizes x dpr erreicht (nachgemessen am selben Tag: 414 px, dpr 3,
 * 27vw = 112 px -> Bedarf 335 -> es kommt 597, nicht 325). Eine neue Sprosse
 * ändert also NUR dort etwas, wo sie selbst gewählt wird. Die 240 wird bei
 * 390/dpr 2 (Probe: 80 px -> 1,49-fach) und 360/dpr 2 (73 px -> 1,64-fach)
 * gewählt, an KEINEM der elf Gate-12-Haltepunkte (360/414/883 laufen mit dpr 3,
 * 600/768/820/900/1024 mit dpr 2 brauchen mehr als 240, 1000/1280/1440 mit
 * dpr 1 nehmen 325) — dort bleibt die Auslieferung Pixel für Pixel dieselbe.
 * Jede weitere Sprosse (160, 200)
 * würde an keinem gemessenen Punkt etwas verbessern, aber die Wahl an
 * ungemessenen Fenstern verschieben. Unterdeckung ist ausgeschlossen, solange
 * `27vw` die Fläche nicht unterschätzt (Mehr bei 360..600: 24,9..26,8vw).
 *
 * Nur die MENUE_SIZES-Kacheln bekommen sie; die Kurse-Kachel hat ihre eigene
 * Fläche (133 px am Telefon, Master 526) und ist nicht betroffen.
 */
const MENUE_ZUSATZ_SPROSSEN = [240];
const MENUE_SIZES_KURSE = '(min-width: 1000px) 325px, (min-width: 768px) 35vw, 36vw';

const STUDIEN_DROPDOWN_BILD = {
  url: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qb-studien--e0005-deckblatt--56291027b5c1.png?v=1786754235',
  breite: 325,
  hoehe: 325, // canvas 1080x1080 => 1:1
  alt: 'Titelseite der Publikation in Neurodegenerative Diseases: Current Research',
};

function resolveMenuItemLink(item) {
  if (item?.title?.trim().toLowerCase() === 'partner werden') {
    return {to: PARTNER_SEITE, isExternal: false};
  }

  return resolveMenuLink(item?.url);
}

function resolveMenuLink(rawUrl) {
  if (!rawUrl) return {to: '#', isExternal: false};

  try {
    const url = new URL(rawUrl, 'https://qiblanco.com');
    // Crystal-Spiegel (Christian 17.10.2026): ein Menüpunkt auf crystal-cacao.com
    // führt in den Spiegel innerhalb von qiblanco.com (Begründung: menueZiel).
    const spiegelZiel = menueZiel(rawUrl);
    if (spiegelZiel) return {to: spiegelZiel, isExternal: false};
    const isInternalHost =
      rawUrl.startsWith('/') ||
      url.hostname === 'qiblanco.com' ||
      url.hostname === 'www.qiblanco.com' ||
      url.hostname === 'checkout.qiblanco.com' ||
      url.hostname.endsWith('.myshopify.com');

    if (isInternalHost) {
      return {
        to: `${url.pathname}${url.search}${url.hash}`,
        isExternal: false,
      };
    }

    return {to: url.href, isExternal: true};
  } catch {
    if (rawUrl.startsWith('/')) return {to: rawUrl, isExternal: false};
    return {to: rawUrl, isExternal: true};
  }
}

/*
 * DER KOPF FOLGT DER SCROLLRICHTUNG — UND ER TUT ES ALS EIN STÜCK.
 * (Christian, 21.09.2026. Herkunft, Messwerte und die Job-Kennung im devlog
 * des homepage-bauer, D-2876. Wörtlich: "Ich möchte nun, dass wenn man nach oben scrollt,
 * wieder beides angezeigt wird — also Dropdown und die Sternebewertung (die
 * sieht man aktuell nicht).")
 *
 * WAS VORHER FALSCH WAR, und es war nicht das Menü:
 *   Das Menü kam beim Hochscrollen schon immer zurück (`header--hidden` fiel
 *   weg). Die 4,8-Sterne-Zeile NICHT: `AnnouncementBanner` hing an `scrolled`,
 *   und `scrolled` ist `window.scrollY !== 0`. Sie kollabierte also beim ersten
 *   Pixel und kam erst am SEITENANFANG zurück — nie beim Hochscrollen. Zwei
 *   Teile desselben Kopfes an zwei verschiedenen Bedingungen; genau das hat
 *   Christian gesehen.
 *   Gemessen am 21.09.2026 live auf allen drei Pflichtseiten (1440 px, echte
 *   Mausrad-Ereignisse): nach 1500 px runter und 300 px hoch stand der Kopf
 *   wieder da (unten=95), die Bewertungszeile aber auf Höhe 0 und Deckkraft 0.
 *
 * WIE ES JETZT GEBAUT IST:
 *   Es gibt genau EINEN Mechanismus — `.header-wrapper` fährt als Ganzes über
 *   `transform: translateY(-100%)` aus dem Bild und wieder herein. Die
 *   Bewertungszeile hat keine eigene Ein-/Ausblendung mehr. Damit kann der
 *   Fehler "die eine Hälfte ist da, die andere nicht" baulich nicht
 *   wiederkommen, statt nur heute behoben zu sein.
 *
 * ÜBERALL GLEICH, ohne dafür etwas zu bauen (Christians zweite Hälfte):
 *   `Header` wird ausschließlich aus `PageLayout` gerendert, und PageLayout
 *   liegt auf JEDER Route. Es gibt kein zweites Kopf-Bauteil und es kommt auch
 *   keines dazu — genau das verbietet der Auftrag, und genau diese Klasse
 *   Fehler hat auf der Schlafseite schon einmal einen Block ohne Stylesheet
 *   stehen lassen. Der Beleg dafür ist keine Behauptung, sondern die
 *   Gleichheits-Achse in pruefungen/probe_kopf_richtung_bewertung.py: sie
 *   misst alle drei Seiten und meldet Ungleichheit als eigenen Befund.
 *
 * WARUM EINE TOTZONE:
 *   Vorher reichte EIN Pixel aufwärts, um den Kopf auszufahren — ohne
 *   Mindestweg. Auf dem Handy erzeugt schon das Abheben des Fingers solche
 *   Gegenbewegungen, und der Kopf zappelt. 8 px ist die kleinste Strecke, die
 *   ein Mensch als Geste meint und nicht als Zittern; die Zahl ist eine
 *   Hypothese, keine Konstante (GL). Wer sie ändert, zieht
 *   `ZAPPEL_PX` in pruefungen/probe_kopf_richtung_bewertung.py und die
 *   Aufwärtsbewegung in pruefungen/probe_sterne_kopf_zustaende.py mit —
 *   beide Proben messen GEGEN diese Zahl.
 *
 * DIE MARKER IM HTML SIND KEINE DEKORATION:
 *   `KopfHaftet`, `data-scroll-dir` und `KopfBewertung` stehen im
 *   serverseitig gerenderten HTML. Sie sind der billige, täglich fahrbare
 *   Teil der Abnahme (worker-pool/pruefungen/probe_kopf_kommt_beim_
 *   hochscrollen_zurueck__20260921.py). Sie beweisen für sich NICHTS über das
 *   Verhalten — das misst nur die Browser-Probe. Deshalb stehen beide.
 */
const SCROLL_TOTZONE_PX = 8; // kleinere Bewegungen ändern am Kopf nichts
const KOPF_EINFAHR_AB_PX = 100; // darüber darf der Kopf überhaupt einfahren
const KOPF_RICHTUNG_AUF = 'auf';
const KOPF_RICHTUNG_AB = 'ab';

/**
 * @param {HeaderProps}
 */
export function Header({header, isLoggedIn, cart, publicStoreDomain}) {
  const {shop, menu} = header;
  const [scrolled, setScrolled] = useState(false);
  // Kopf eingefahren? (nur beim Abwärtsscrollen, nie am Seitenanfang)
  const [hidden, setHidden] = useState(false);
  // Die Scrollrichtung als eigener, ablesbarer Zustand — siehe Kommentarblock
  // über SCROLL_TOTZONE_PX.
  const [richtung, setRichtung] = useState(KOPF_RICHTUNG_AUF);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    let letzteY = window.scrollY;
    // Bezugspunkt der Totzone: wird bei JEDEM Richtungswechsel neu gesetzt.
    // Erst wenn sich der Finger SCROLL_TOTZONE_PX weit von hier entfernt hat,
    // ändert der Kopf seinen Zustand.
    let ankerY = window.scrollY;
    let letzteRichtung = KOPF_RICHTUNG_AUF;
    let angefordert = false;

    const auswerten = () => {
      angefordert = false;
      const y = window.scrollY;
      setScrolled(y !== 0);

      // Am Seitenanfang ist der Kopf IMMER da — ohne Scrollbewegung, ohne
      // Totzone. Das ist Christians Bestand und bleibt.
      if (y <= 0) {
        letzteY = 0;
        ankerY = 0;
        letzteRichtung = KOPF_RICHTUNG_AUF;
        setRichtung(KOPF_RICHTUNG_AUF);
        setHidden(false);
        return;
      }

      const richtungJetzt =
        y > letzteY
          ? KOPF_RICHTUNG_AB
          : y < letzteY
            ? KOPF_RICHTUNG_AUF
            : letzteRichtung;

      if (richtungJetzt !== letzteRichtung) {
        // Richtungswechsel: die Totzone fängt hier neu an zu zählen.
        ankerY = letzteY;
        letzteRichtung = richtungJetzt;
      }
      letzteY = y;

      // Unterhalb der Totzone passiert NICHTS — weder am Kopf noch am
      // veröffentlichten Richtungszustand. Sonst flackert beides.
      if (Math.abs(y - ankerY) < SCROLL_TOTZONE_PX) return;

      setRichtung(richtungJetzt);
      setHidden(richtungJetzt === KOPF_RICHTUNG_AB && y > KOPF_EINFAHR_AB_PX);
    };

    // Ein Scroll-Ereignis feuert pro Frame mehrfach. Gerechnet wird einmal je
    // Frame — das ist dieselbe Entprellung, die useKopfHoeheVariable schon
    // fährt, und sie hält die Bewegung gleichmäßig statt ruckelig.
    const anfordern = () => {
      if (angefordert) return;
      angefordert = true;
      window.requestAnimationFrame(auswerten);
    };

    /* Nach dem Banner-/Sterne-Sprung zeigt sich der Kopf (Job 20261118-prio2-
       banner-klick-scrollziel-sauber-auf-bewertungsblock-de-us, Zielbild Christian
       18.11.2026: Leiste und Kopfzeile oben, darunter die 4,8-Zeile). Der Sprung
       hält die Ruhelage des Kopfes frei; die Totzone zählt ab hier neu, die nächste
       echte Scrollbewegung steuert den Kopf wie gewohnt. */
    const zeigen = () => {
      letzteY = window.scrollY;
      ankerY = window.scrollY;
      letzteRichtung = KOPF_RICHTUNG_AUF;
      setRichtung(KOPF_RICHTUNG_AUF);
      setHidden(false);
    };

    auswerten();
    window.addEventListener('scroll', anfordern, {passive: true});
    window.addEventListener(KOPF_ZEIGEN_EREIGNIS, zeigen);
    return () => {
      window.removeEventListener('scroll', anfordern);
      window.removeEventListener(KOPF_ZEIGEN_EREIGNIS, zeigen);
    };
  }, []);

  const {pathname} = useLocation();
  const qiAlphaFrei = useQiAlphaFreigeschaltet();
  const leistenWahl = useRouteLoaderData('root')?.qiAlphaFreischaltung;
  const leiste = bannerVariante({
    pathname,
    freigeschaltet: qiAlphaFrei,
    wahl: leistenWahl?.wahl,
    appleSeiten: leistenWahl?.appleSeiten,
  });
  const leistenAttr = {
    'data-kopfleiste-wahl': leistenWahl?.wahl,
    'data-kopfleiste-quelle': leistenWahl?.quelle,
  };
  // Zonenzuordnung aus app/lib/kakao-zone.js — der einen Stelle, an der steht,
  // welche Fläche zu welcher Produktwelt gehört. Vorher stand die Liste hier
  // und kannte nur DREI der fünf Kakao-Pfade: /pages/kristall-kakao und
  // /products/zeremonie-kakao wären beim nächsten Deploy auf die
  // Qi-Blanco-Leiste gekippt ("über 14.000" auf einer Kakaoseite).
  const isCacaoPage = istKakaoPfad(pathname);
  // Nr.-1-Leiste (Christian 14.11.2026): Startseite unter der Qi-Alpha-Leiste,
  // auf jeder anderen Seite mit Leiste statt der 4,8-Sterne-Leiste (trägt die
  // Sterne). Kakao-Welt und Seiten ohne Leiste bleiben, wie sie sind.
  const nrEins = zeigeNrEinsLeiste({pathname, leiste, kakao: isCacaoPage});
  // Aktions-Leiste ganz oben (Christian 29.11.2026, app/lib/aktions-leiste.js):
  // nur auf Seiten mit Kopfleiste, nie in der Kakao-Welt, nur im Zeitfenster.
  const aktionAn = useAktionImFenster(leistenWahl?.aktion, leistenWahl?.jetzt);
  const aktion = aktionAn && zeigeAktionsLeiste({
    aktion: leistenWahl?.aktion,
    jetztMs: aktionAn,
    pathname,
    hatLeiste: leiste !== 'keine' || nrEins,
    kakao: isCacaoPage,
  })
    ? leistenWahl.aktion
    : null;

  // 4,8-Klick (Job 20260731-google-rezensionen): Klick auf die Sterne im
  // schwarzen Banner scrollt zum Google-Rezensionsbereich DIESER Seite;
  // trägt die Seite keinen (findeRezensionsZiel=null), öffnet das
  // Fallback-Popup mit genau demselben Bereich. Der Link-href bleibt als
  // No-JS-Fallback erhalten (PDP + Anker). Vorher war der Klick auf der
  // PDP selbst ein No-Op (Link auf dieselbe Route, Christian-Bug 2026-07-31).
  const [rezensionenPopupOffen, setRezensionenPopupOffen] = useState(false);
  const onRezensionenKlick = useCallback((e) => {
    e.preventDefault();
    const ziel = findeRezensionsZiel();
    if (ziel) {
      // Responsive-Repair 2026-08-04: scrollIntoView({block:'start'}) legt die
      // Sektionsoberkante auf die VIEWPORT-Oberkante und ignoriert damit den
      // fixen Kopf. scrolleZuRezensionen misst die Kopfhöhe live (Mobil-Kopf
      // ist niedriger als Desktop) und zieht sie ab — kein Doppel-Offset.
      scrolleZuRezensionen(ziel);
    } else {
      setRezensionenPopupOffen(true);
    }
  }, []);
  /*
   * KAKAO-LEISTE (Job 20261117-sterne-nach-apple-und-kakao-umbau-in-deckung):
   * Seit dem 1:1-Spiegel trägt /pages/crystal-cacao einen eigenen
   * Bewertungsbereich (#kundenstimmen, data-qb-reviews-section). Der Klick auf
   * „4,9/5,0 ⭐⭐⭐⭐⭐" lud bis hierher dieselbe Seite neu, und der Besucher blieb
   * oben stehen (gemessen 13.11.: 5.523 bis 7.613 px über den Stimmen).
   * Jetzt springt er dorthin, wie auf crystal-cacao.com (crystal D-070).
   * Trägt die Kakao-Seite keinen Bereich, bleibt es beim Link auf die
   * Kakao-Startseite: KEIN Popup, denn das zeigt die Qi-Blanco-Rezensionen,
   * und die gehören nicht in die Kakao-Welt (kakao-zone.js).
   * Ohne preventDefault navigiert Link wie bisher und setzt dabei selbst
   * defaultPrevented; die Sterne-Delegation feuert deshalb kein Popup.
   */
  const onKakaoLeisteKlick = useCallback((e) => {
    const ziel = findeRezensionsZiel();
    if (!ziel) return;
    e.preventDefault();
    scrolleZuRezensionen(ziel);
  }, []);

  /*
   * DASSELBE VERHALTEN FÜR JEDE Klasse-S-Sterne-Ansicht DER SEITE, nicht nur
   * für den Banner-Badge (Job 20260820-wurzel-sterne-klick-scroll, s03).
   *
   * Der Header ist der richtige Ort dafür, weil er ohnehin auf JEDER Route
   * gerendert wird UND weil der Fallback-Zustand (Popup, wenn die Seite keinen
   * Bewertungsbereich hat) hier bereits liegt — es gibt also genau EINE
   * Definition des Verhaltens, die sich Banner und Sterne teilen.
   *
   * Geprueft wird der MARKER, nicht ein Selektor: eine spaeter hinzugefuegte
   * Sterne-Ansicht erbt das Verhalten damit ohne Codeaenderung. Genau das ist
   * der Grund, warum dieses Thema seit dem 2026-07-18 fuenfmal wiederkam —
   * jeder Anlauf hat eine neue Merkliste gepflegt statt den Marker.
   */
  useSterneSprungDelegation(onRezensionenKlick);
  // Mit der Leiste ändert sich die Kopfhöhe auch beim Seitenwechsel ohne Scroll.
  useKopfHoeheVariable(`${leiste}|${nrEins ? 'nr1' : ''}|${aktion ? 'aktion' : ''}`);
  // Ruhelage ohne den Scroll-Rand (--qb-kopf-hoehe-oben) für jeden ABSTAND im Seitenfluss, auf jeder
  // Seite (Christian Z4 „kein Springen“). Seit 20.11.2026 ruft der Kopf den Hook, nicht mehr die
  // AlphaVorlage: deren Aufräumen nahm die Variable beim Seitenwechsel weg, und alle übrigen Seiten
  // liefen auf --qb-kopf-hoehe (10-px-Sprung). Der Satz „nur die Vorlage“ in kopfHoeheOben.js ist
  // damit überholt. Job 20261120-kopfhoehe-oben-alle-layout-abstaende-kein-scrollsprung.
  useKopfHoeheOben();

  return (
    <header
      className={`header-wrapper KopfHaftet ${hidden ? 'header--hidden' : ''}`}
      data-scroll-dir={richtung}
      data-kopfleiste-aus={leiste === 'keine' ? leistenWahl?.appleQuelle || 'vorgabe' : undefined}
    >
      {leiste === 'keine' ? null : leiste === 'qi-alpha' ? (
        <AnnouncementBanner
          variante="qi-alpha"
          attr={leistenAttr}
          announcement={
            <p>
              <span className="banner-line">
                {/* Christian 14.11.2026: auf der deutschen Seite dieselbe englische
                    Fassung wie in den USA, „get yours now“, mit Gedankenstrich
                    (PR-Chef frei 02:06Z). Vorher: „The Qi Alpha® is now available“. */}
                <MarkeR text="Qi Alpha®" /> – Get Yours Now
              </span>
            </p>
          }
          link={QI_ALPHA_LP}
        />
      ) : nrEins ? null : (
      <AnnouncementBanner
        attr={leistenAttr}
        announcement={
          isCacaoPage ? (
            <p>
              <span className="banner-line">
                {/* Marker "s" (StarRating.jsx, Sterne-Vertrag): Sprung zum
                    Bewertungsbereich der Seite, siehe onKakaoLeisteKlick. */}
                <span data-qb-rating="s">
                  {KAKAO_KENNZAHLEN.bewertungSkala} ⭐⭐⭐⭐⭐
                </span>{' '}
                - Über{' '}
                {KAKAO_KENNZAHLEN.nutzer} aktive Nutzer
              </span>
              <span className="banner-offer-sep"> - </span>
              <span className="banner-line">
                jetzt mit Zufriedenheitsgarantie!
              </span>
            </p>
          ) : (
            <p>
              {/* „Anwender", nie „Kunden": fakten-basis.yaml kennzahlen.wording_regel
                  und Sperre VB-0010 (Folgeauftrag standardsatz-quellen-drift, 05.10.2026). */}
              <span className="banner-line">
                <GoogleSterneBadge /> - Über {QIBLANCO_KENNZAHLEN.nutzer}{' '}
                zufriedene Anwender
              </span>
              <span className="banner-offer-sep"> - </span>
              <span className="banner-line">
                Jetzt 20 Tage risikofrei erleben!
              </span>
            </p>
          )
        }
        link={
          isCacaoPage
            ? '/pages/crystal-cacao'
            : `/products/qione-2-pro#${GOOGLE_REZENSIONEN_ANKER_ID}`
        }
        onAnnouncementClick={isCacaoPage ? onKakaoLeisteKlick : onRezensionenKlick}
      />
      )}
      {nrEins ? (
        <NrEinsBanner
          onRezensionenKlick={onRezensionenKlick}
          start={istStartseite(pathname)}
          attr={leiste === 'qi-alpha' ? undefined : leistenAttr}
        />
      ) : null}
      {/* Aktions-Leiste als LETZTE Kopfleiste, unter der Nr.-1-Leiste
          (Christian 29.11.2026: „als letzten Knopf ... unterhalb von den Studien
          und in der schwarzen Farbe von Qi Alpha“ = dunkel, hell, dunkel). */}
      {aktion ? <AktionsBanner aktion={aktion} /> : null}
      <GoogleRezensionenPopup
        offen={rezensionenPopupOffen}
        onSchliessen={() => setRezensionenPopupOffen(false)}
      />

      <div
        className="header"
        // Die Werte des gescrollten Kopfs kommen seit dem 16.10.2026 aus
        // --kopf-* (app.css), dort setzt auch der weggefahrene Kopf seine
        // Kante aus. Sie bleiben INLINE, damit
        // die Rangfolge gegen fremde .header-Regeln (z. B. body:has(.lp-v2))
        // dieselbe bleibt. Sicht-Tor F-034: blur(32px) ohne Fläche und Kante
        // gegen „Kein Glas-Effekt hinter der Kopfzeile" des Designstandards.
        style={{
          marginTop: scrolled ? '10px' : '0',
          background: scrolled ? 'var(--kopf-gescrollt-flaeche)' : 'transparent',
          boxShadow: scrolled ? 'var(--kopf-gescrollt-kante)' : 'none',
          backdropFilter: scrolled
            ? 'var(--kopf-gescrollt-glas)'
            : 'var(--kopf-ruhe-glas)',
          // Safari vor 18 (iOS 17 und älter) kennt nur die Präfix-Form;
          // ohne sie fehlt dort das Milchglas und der Text scheint scharf
          // durch den zu 90 % durchsichtigen Kopf. Immer gleich backdropFilter.
          WebkitBackdropFilter: scrolled
            ? 'var(--kopf-gescrollt-glas)'
            : 'var(--kopf-ruhe-glas)',
        }}
      >
        <NavLink prefetch="intent" to="/" style={activeLinkStyle} end>
          <CdnBild
            className="NavLink-logo"
            src="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/01_Logo_2020_Qi_Blanco-black.png?v=1637014505"
            alt="Qi Blanco Logo"
            anzeigeBreite={150}
            masterBreite={2048}
            breite={2048}
            hoehe={720}
            loading="eager"
            style={{
              transition: 'filter 0.3s ease',
            }}
          />
        </NavLink>

        <HeaderMenu
          menu={menu}
          viewport="desktop"
          primaryDomainUrl={header.shop.primaryDomain.url}
          publicStoreDomain={publicStoreDomain}
        />

        <HeaderCtas isLoggedIn={isLoggedIn} cart={cart} />
      </div>
    </header>
  );
}

/*
 * EIGENER KOPF DER QI-ALPHA-KAUFSEITE (Christian 28.10.2026 Z13: „Wir brauchen
 * für die G-Alpha-Produktseite oben einen eigenen Kopf … das muss sich
 * anfühlen, wie als wären wir auf einer anderen Seite“, „links oben in der
 * Ecke … rechts einfach nur Nutzerkonto und Warnknopf. Und sonst überhaupt
 * kein Dropdown-Menü … von dieser Produktseite kommt man nirgendwo anders
 * dahin. Außer in den Warenkorb“; Z17 „kein footer mehr“. Grossjob
 * 20261028-qi-alpha-kopf-99-registered-hochgestellt-ohne-bewertungen-chat-
 * ratenzahlung, s04).
 *
 * Ein schmaler schwarzer Streifen wie die Kaufleiste der Landingpage
 * /pages/Qi-Alpha (the-alpha-premium.css .tap-leiste): links die Wortmarke
 * „Qi Alpha®“ mit kleinem ®, rechts dieselben Bausteine Konto und Warenkorb
 * wie im Hauskopf. Der Warenkorb öffnet die Schublade und meldet cart_viewed
 * wie bisher (CartBadge), es geht kein Tracking-Baustein verloren. Kein
 * Ankündigungsband, kein Menü, kein Shop-Wechsel, kein Fuß (PageLayout).
 * Stil: app/styles/qi-alpha-funnel-kopf.css. Rückweg: hb-deploy revert des
 * s04-Merges; ohne Treffer in istQiAlphaFunnelPfad rendert der Hauskopf.
 */
const QI_ALPHA_FUNNEL_PFAD = '/products/qi-alpha';

/**
 * Nur die Kaufseite selbst, auch mit Schrägstrich am Ende, anderer
 * Schreibweise (der Loader leitet sie per 301 um) oder /en davor. Die
 * B-Fassung und die Zusatzprodukte (Wunschnummer, Kette) behalten den
 * Hauskopf. Dazu ihr Spiegel für reservierte Nummern
 * /products/qi-alpha-reserviert/<schlüssel> (Christian 01.11.2026: „1:1 wie
 * der andere auch“, lib/qi-alpha-reservierung.js).
 * @param {string} pathname
 */
export function istQiAlphaFunnelPfad(pathname) {
  return /^(\/en)?\/products\/qi-alpha(-reserviert\/[A-Za-z0-9]{16,40})?\/?$/i.test(String(pathname || ''));
}

/**
 * @param {Pick<HeaderProps, 'cart' | 'isLoggedIn'>}
 */
export function QiAlphaFunnelKopf({isLoggedIn, cart}) {
  // Kopfhöhe für Sprungziele (scroll-margin-top), wie im Hauskopf.
  useKopfHoeheVariable();
  useKopfHoeheOben();
  const {pathname} = useLocation();
  const nachOben = useCallback(
    (e) => {
      // Die Marke führt auf die Seite selbst: dort angekommen, nach oben.
      if (!istQiAlphaFunnelPfad(pathname)) return;
      e.preventDefault();
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [pathname],
  );

  return (
    <header className="qfk" data-qa-funnel-kopf="">
      <div className="qfk-innen">
        <Link
          className="qfk-marke"
          to={QI_ALPHA_FUNNEL_PFAD}
          prefetch="none"
          onClick={nachOben}
        >
          <MarkeR text="Qi Alpha®" />
        </Link>
        {/* Bewusst ohne Flagge und Währung: Christians enge Funnel-Seite
            (28.10.2026 Z13 „von dieser Produktseite kommt man nirgendwo anders
            dahin. Außer in den Warenkorb“). Die Kopf-Knöpfe haben dieselbe Form
            wie überall (kopf-knoepfe.css). */}
        <nav className="qfk-ctas" aria-label="Konto und Warenkorb">
          <AccountToggle isLoggedIn={isLoggedIn} />
          <CartToggle cart={cart} />
        </nav>
      </div>
    </header>
  );
}

/**
 * BLACK-FRIDAY-FUNNEL (Elina EL-20261112-5f5fab2e, GO 12.11.2026, Christians
 * Feedback zu den BF-Seiten): Pre-Access, bf-deals und alle BF-Deal-Seiten
 * sind geschlossene Funnel-Seiten wie Qi Alpha: kein Menü, kein Fuß, „kein
 * Zurück“. Kopf 1:1 wie der Qi-Alpha-Kopf (QiAlphaFunnelKopf oben, gleiche
 * Klassen .qfk), nur mit der Wortmarke „Qi Blanco“. Die Marke ist kein Link:
 * sie führt nicht zur Startseite, ein Tipp scrollt nach oben. Konto und
 * Warenkorb bleiben, die Kasse bleibt erreichbar.
 * WELCHE SEITE: die Route erklärt es selbst (black-friday-2026/bf-funnel.js), wie
 * `handle.filmSeite` in root.jsx. Entweder `export const handle = {bfFunnel: true}` (feste
 * Funnel-Seiten wie Pre-Access und bf-deals) oder `bfFunnel: true` in den
 * Loaderdaten (Deal-Seiten, nur im Aktionszeitraum und Euro-Markt). Kein Pfad
 * hier: ohne das Merkmal rendert jede Seite unverändert mit Hauskopf und Fuß.
 * Rückweg: das Merkmal in der Route entfernen (eine Seite) oder die Weiche in
 * PageLayout.jsx entfernen (alle).
 */

/**
 * @param {Pick<HeaderProps, 'cart' | 'isLoggedIn'>}
 */
export function BfFunnelKopf({isLoggedIn, cart}) {
  useKopfHoeheVariable();
  useKopfHoeheOben();
  const nachOben = useCallback(() => {
    // „Bewegung reduzieren“: ohne Gleiten, sofort oben (Elinas Design-Dauerregel D7).
    const ruhig = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    window.scrollTo({top: 0, behavior: ruhig ? 'auto' : 'smooth'});
  }, []);
  return (
    <header className="qfk qfk--bf" data-qa-funnel-kopf="bf">
      <div className="qfk-innen">
        <button
          type="button"
          className="qfk-marke qfk-marke--knopf"
          onClick={nachOben}
          aria-label="Qi Blanco, nach oben"
        >
          Qi Blanco
        </button>
        {/* Flagge und Währung auch im BF-Store (Christian 22.11.2026: „wenn
            jemand aus der USA ist, das oben nicht umstellen kann“). */}
        <nav className="qfk-ctas" aria-label="Land, Währung, Konto und Warenkorb">
          <ShopSwitch aktiv="de" />
          <WaehrungsWahl />
          <AccountToggle isLoggedIn={isLoggedIn} />
          <CartToggle cart={cart} />
        </nav>
      </div>
    </header>
  );
}

/**
 * Updated HeaderMenu to support nested menu items
 */
export function HeaderMenu({
  menu,
  viewport,
}) {
  const className = `header-menu-${viewport}`;
  const {close} = useAside();
  const qiAlphaFrei = useQiAlphaFreigeschaltet();
  const menuMitAlpha = menueMitQiAlpha(menu || FALLBACK_HEADER_MENU, qiAlphaFrei);

  return (
    <nav className={className} role="navigation">
      {viewport === 'mobile' && (
        <NavLink
          end
          onClick={close}
          prefetch="intent"
          style={activeLinkStyle}
          to="/"
        >
          Home
        </NavLink>
      )}
      {menuMitAlpha.items.map((item) => {
        if (!item.url) return null;

        const {to: url, isExternal} = resolveMenuItemLink(item);

        const hasChildren = item.items && item.items.length > 0;

        return (
          <MenuItem
            key={item.id}
            item={item}
            url={url}
            isExternal={isExternal}
            hasChildren={hasChildren}
            viewport={viewport}
            close={close}
          />
        );
      })}
    </nav>
  );
}

/**
 * Handles parent items with optional children
 */
// Ereignis: ein Mega-Menü hat geöffnet, alle anderen schließen sofort.
const MENUE_OFFEN = 'qb-megamenue-offen';
// Kennung des offenen Mega-Menüs: solange eines offen ist und die Maus darauf
// zielt, wartet ein Nachbar mit dem Öffnen (Schrägweg über seine Ecke).
let offenesMenue = null;
// Mausweg der letzten 400 ms (ein Zuhörer für alle Menüpunkte).
const mausweg = {punkte: [], an: false};
function mauswegMerken(e) {
  const p = mausweg.punkte;
  p.push({x: e.clientX, y: e.clientY, t: performance.now()});
  while (p.length > 2 && p[1].t < p[p.length - 1].t - 400) p.shift();
}
// Linke und rechte Kante der Inhalte des offenen Panels, null ohne Panel. Gilt
// schon, während es noch einfährt.
function panelKanten() {
  const panel = document.querySelector('.submenu[aria-hidden="false"]');
  const inhalte = Array.from(panel?.children ?? [], (k) => k.getBoundingClientRect());
  const sichtbar = inhalte.filter((r) => r.width > 0);
  if (sichtbar.length === 0) return null;
  return {
    left: Math.min(...sichtbar.map((r) => r.left)),
    right: Math.max(...sichtbar.map((r) => r.right)),
  };
}
function kopfHoehe() {
  const wert = getComputedStyle(document.documentElement).getPropertyValue('--qb-kopf-hoehe');
  return parseFloat(wert) || 0;
}
// Zielt die Maus auf das offene Panel? Ihre Richtung über die letzten 150 ms,
// verlängert bis zur Kopf-Unterkante, muss in den Panel-Inhalt treffen. Die
// letzten zwei Punkte allein genügen nicht: bei langsamer, flacher Fahrt ist
// der letzte Schritt nach unten oft 0 px, das Menü sprang dann auf „Studien“
// (gemessen 25.12.2026 ab 2 s Weg). Waagerechte Fahrt zielt nie aufs Panel.
function zieltAufPanel() {
  const p = mausweg.punkte;
  const jetzt = p[p.length - 1];
  const kanten = panelKanten();
  if (!jetzt || !kanten) return false;
  const seit = performance.now() - 150;
  let start = p[0];
  for (const q of p) if (q.t <= seit) start = q;
  const dy = jetzt.y - start.y;
  if (dy <= 0) return false;
  const weg = Math.max(0, kopfHoehe() - jetzt.y);
  const ziel = jetzt.x + ((jetzt.x - start.x) / dy) * weg;
  return ziel >= kanten.left && ziel <= kanten.right;
}

function MenuItem({item, url, isExternal, hasChildren, viewport, close}) {
  const [open, setOpen] = useState(false); // mobile accordion
  const [hover, setHover] = useState(false); // desktop hover/focus
  const [expandedKakaoMobile, setExpandedKakaoMobile] = useState(false);
  // Aufgeklappte Gruppe im mobilen Untermenü (z. B. „Online-Kurse" unter Mehr)
  const [offeneGruppeMobil, setOffeneGruppeMobil] = useState(null);
  const hoverTimeout = useRef(null);
  const oeffnenTimeout = useRef(null);

  const toggleOpen = () => setOpen((prev) => !prev);

  // --- Hover control with delay ---
  // HOVER-TOLERANZ (Christian 19.12.2026: „wenn ich von der Maus von 1 nach Y
  // fahre, dass es sich wieder schnell wegklickt“, Job 20261219-prio1-shop-
  // megamenue-regression-repair-dach-usa). Zwischen Menüpunkt und Kopf-
  // Unterkante liegt ein Streifen Kopf (~23 px), der weder zum Menüpunkt noch
  // zum Panel gehört; ein schräger Weg zur ersten Reihe oder zur rechten
  // Spalte lag dort gemessen 400-480 ms, das Panel schloss nach 250 ms. Darum:
  // 1) Verlassen des Menüpunkts schließt erst nach 600 ms;
  // 2) ein Nachbar-Menü öffnet nach 100 ms Verweilen, auf dem Weg ins offene
  //    Panel erst, wenn die Maus 200 ms nicht mehr darauf zielt, spätestens
  //    nach 800 ms (eine unruhige Hand zielt sonst immer wieder);
  // 3) öffnet ein Menü wirklich, schließen alle anderen sofort (Ereignis
  //    MENUE_OFFEN), damit der längere Nachlauf nie zwei Panels zeigt.
  // Tastatur (Fokus) öffnet sofort.
  const kennung = useRef(Math.random().toString(36).slice(2));
  const streifen = useRef(null); // Maus im Kopf-Streifen unter dem Menüpunkt (siehe onMouseLeave)
  // Nach dem Klick auf ein Ziel im Panel bleibt das Menü zu, bis die Maus den
  // Menüpunkt neu betritt (Job 20261226-prio1-shop-megamenue-langsame-maus-
  // klick-und-bilder): es verdeckte sonst die geöffnete Produktseite.
  const gesperrt = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (!mausweg.an) {
      mausweg.an = true;
      document.addEventListener('mousemove', mauswegMerken, {capture: true, passive: true});
    }
    const anderesOffen = (e) => {
      if (e.detail === kennung.current) return;
      if (streifen.current) {
        document.removeEventListener('mousemove', streifen.current, true);
        streifen.current = null;
      }
      clearTimeout(hoverTimeout.current);
      clearTimeout(oeffnenTimeout.current);
      oeffnenTimeout.current = null;
      setHover(false);
    };
    window.addEventListener(MENUE_OFFEN, anderesOffen);
    return () => {
      window.removeEventListener(MENUE_OFFEN, anderesOffen);
      clearTimeout(hoverTimeout.current);
      clearTimeout(oeffnenTimeout.current);
      if (streifen.current) document.removeEventListener('mousemove', streifen.current, true);
    };
  }, []);

  const oeffne = () => {
    oeffnenTimeout.current = null;
    offenesMenue = kennung.current;
    setHover(true);
    window.dispatchEvent(new CustomEvent(MENUE_OFFEN, {detail: kennung.current}));
  };

  const schliesse = () => {
    if (offenesMenue === kennung.current) offenesMenue = null;
    setHover(false);
  };

  const schliesseNachKlick = (e) => {
    close();
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    gesperrt.current = true;
    // Fokus lösen: beim Zurückkehren ins Fenster öffnete er das Menü erneut.
    document.activeElement?.blur?.();
    streifenEnde();
    clearTimeout(hoverTimeout.current);
    clearTimeout(oeffnenTimeout.current);
    oeffnenTimeout.current = null;
    schliesse();
  };

  const planeOeffnen = () => {
    clearTimeout(oeffnenTimeout.current);
    let zuletztGezielt = -Infinity;
    const betreten = performance.now();
    const pruefe = () => {
      const anderesIstOffen = offenesMenue && offenesMenue !== kennung.current;
      if (anderesIstOffen && zieltAufPanel()) zuletztGezielt = performance.now();
      const jetzt = performance.now();
      if (jetzt - zuletztGezielt < 200 && jetzt - betreten < 800) {
        oeffnenTimeout.current = setTimeout(pruefe, 50);
      } else {
        oeffne();
      }
    };
    oeffnenTimeout.current = setTimeout(pruefe, 100);
  };

  const oeffneSofort = () => {
    if (viewport !== 'desktop') return;
    gesperrt.current = false;
    clearTimeout(hoverTimeout.current);
    clearTimeout(oeffnenTimeout.current);
    oeffne();
  };

  // Kopf-Streifen um den Menüpunkt: solange die Maus darin ist, bleibt das
  // Panel offen, egal wie langsam sie fährt; erst wer den Streifen verlässt
  // (nicht ins Panel), startet den Nachlauf. Ein Nachbar-Menü schließt es über
  // MENUE_OFFEN.
  const streifenEnde = () => {
    if (streifen.current) {
      document.removeEventListener('mousemove', streifen.current, true);
      streifen.current = null;
    }
  };

  const onMouseLeave = (e) => {
    if (viewport !== 'desktop') return;
    clearTimeout(hoverTimeout.current);
    clearTimeout(oeffnenTimeout.current);
    oeffnenTimeout.current = null;
    streifenEnde();
    const wrapper = e?.currentTarget;
    const r = wrapper?.getBoundingClientRect?.();
    const kopf = kopfHoehe();
    // Streifen = Kopf von der Oberkante der Menüzeile bis zur Kopf-Unterkante,
    // waagerecht über Menüzeile und Panel-Inhalt (Schrägweg in die rechte Spalte).
    const zeile = wrapper?.parentElement?.getBoundingClientRect?.();
    const rahmen = [r, zeile, panelKanten()].filter(Boolean);
    const links = Math.min(...rahmen.map((k) => k.left));
    const rechts = Math.max(...rahmen.map((k) => k.right));
    const imStreifen = (x, y) => r && y >= r.top && y <= kopf && x >= links && x <= rechts;
    if (hover && typeof e?.clientY === 'number' && imStreifen(e.clientX, e.clientY)) {
      streifen.current = (ev) => {
        if (imStreifen(ev.clientX, ev.clientY)) return;
        streifenEnde();
        if (ev.target?.closest?.('.submenu')) return; // im Panel: onMouseOver hält offen
        if (wrapper && wrapper.contains(ev.target)) return; // zurück auf dem Menüpunkt
        hoverTimeout.current = setTimeout(schliesse, 600);
      };
      document.addEventListener('mousemove', streifen.current, true);
      return;
    }
    hoverTimeout.current = setTimeout(schliesse, 600); // delay close
  };

  // Das Panel hängt als Portal im React-Baum dieses Menüpunkts: der Weg vom
  // Panel zurück auf den Menüpunkt ist für React KEIN mouseenter (man war nie
  // „draußen“), der Schließ-Zeitgeber aus onSubmenuLeave lief weiter und das
  // Menü klappte unter der Maus zu. mouseover feuert dagegen immer: solange
  // die Maus über Menüpunkt oder Panel ist, wird nichts geschlossen. Es feuert
  // auch beim Betreten des Menüpunkts, darum öffnet nur dieser eine Weg.
  const onMouseOver = (e) => {
    if (viewport !== 'desktop') return;
    if (gesperrt.current) {
      const punkt = e.currentTarget;
      if (!punkt.contains(e.target) || punkt.contains(e.relatedTarget)) return;
      gesperrt.current = false;
    }
    streifenEnde();
    clearTimeout(hoverTimeout.current);
    if (!hover && !oeffnenTimeout.current) planeOeffnen();
  };

  return (
    <div
      className="header-menu-item-wrapper"
      onMouseLeave={onMouseLeave}
      onMouseOver={onMouseOver}
      onFocus={oeffneSofort}
      onBlur={onMouseLeave}
    >
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        {!hasChildren && isExternal && (
          <a
            className="header-menu-item"
            href={url}
            onClick={close}
            target="_blank"
            rel="noopener noreferrer"
          >
            {item.title}
          </a>
        )}

        {!hasChildren && !isExternal && (
          <NavLink
            className="header-menu-item"
            end
            onClick={close}
            prefetch="intent"
            style={activeLinkStyle}
            to={url}
          >
            {item.title}
          </NavLink>
        )}

        {hasChildren && viewport === 'desktop' && (
          <p
            className="header-menu-item has--children"
            tabIndex={0}
            aria-haspopup="true"
            aria-expanded={hover}
            style={{cursor: 'pointer'}}
          >
            {item.title}{' '}
            <svg className='inline' xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 15 15">
              <path
                fill="currentColor"
                d="M7.5 9.95a.45.45 0 0 0 .319-.132l3-3a.45.45 0 0 0-.637-.637L7.5 8.863L4.82 6.181l-.07-.057a.451.451 0 0 0-.625.624l.058.07l3 3a.45.45 0 0 0 .318.132"
              />
            </svg>
          </p>
        )}

        {hasChildren && viewport === 'mobile' && (
          <button
            type="button"
            className='menu-toggle-mobile'
            style={{marginLeft: '0.5rem'}}
            onClick={toggleOpen}
            aria-label="Toggle submenu"
          >
            {item.title} &nbsp;
            {open ? '−' : '+'}
          </button>
        )}
      </div>

      {hasChildren && viewport === 'desktop' && (
        <SubmenuPortal
          item={item}
          hover={hover}
          schliesse={schliesse}
          close={schliesseNachKlick}
          hoverTimeout={hoverTimeout}
        />
      )}

      {hasChildren && viewport === 'mobile' && open && (
        <ul className={hatSymbolSpalte(item.items) ? 'menue-mit-symbolen' : undefined} style={{paddingLeft: '1rem', borderLeft: '1px solid #ccc'}}>
          {(istMehr(item) ? alphabetisch(item.items) : item.items).map((child) => {
            const isKakao = child.title.includes('Kakao');
            const isShop = item.title === "Shop";

            // Shop: accordion toggle
            if (isKakao && isShop) {
              return (
                <li key={child.id} style={{padding: '0.25rem 0', listStyle: 'none'}}>
                  <button
                    type="button"
                    className="menu-toggle-mobile kakao-toggle-mobile"
                    onClick={() => setExpandedKakaoMobile((prev) => !prev)}
                  >
                    Kristall Kakao® &nbsp;{expandedKakaoMobile ? '−' : '+'}
                  </button>
                  {expandedKakaoMobile && (
                    <ul style={{paddingLeft: '1rem', borderLeft: '1px solid #ccc', marginTop: '0.25rem'}}>
                      <li style={{padding: '0.2rem 0', listStyle: 'none'}}>
                        <NavLink className="header-submenu-item" onClick={close} prefetch="intent" style={activeLinkStyle} to="/pages/crystal-cacao">Übersicht</NavLink>
                      </li>
                      <li style={{padding: '0.2rem 0', listStyle: 'none'}}>
                        <NavLink className="header-submenu-item" onClick={close} prefetch="intent" style={activeLinkStyle} to="/products/crystal-cacao-create">Create</NavLink>
                      </li>
                      <li style={{padding: '0.2rem 0', listStyle: 'none'}}>
                        <NavLink className="header-submenu-item" onClick={close} prefetch="intent" style={activeLinkStyle} to="/products/crystal-cacao-awake">Awake</NavLink>
                      </li>
                    </ul>
                  )}
                </li>
              );
            }

            // Online Kurse: plain link
            if (isKakao && !isShop) {
              return (
                <li key={child.id} style={{padding: '0.25rem 0', listStyle: 'none'}}>
                  <NavLink className="header-submenu-item" onClick={close} prefetch="intent" style={activeLinkStyle} to="/pages/zeremonie-kakao-kurs">
                    Zeremonie Kakao Kurs
                  </NavLink>
                </li>
              );
            }

            // Gruppe mit eigenen Unterpunkten (Online-Kurse unter Mehr):
            // Schalter + Liste. Die Liste steht immer im HTML (hidden statt
            // nicht gerendert), damit die Kurs-Links ohne JS erreichbar und
            // auffindbar bleiben.
            if (child.items && child.items.length > 0) {
              const offen = offeneGruppeMobil === child.id;
              return (
                <li key={child.id} className="menue-gruppe" style={{padding: '0.25rem 0', listStyle: 'none'}}>
                  <button
                    type="button"
                    className="menu-toggle-mobile menue-gruppe-schalter"
                    aria-expanded={offen}
                    onClick={() => setOffeneGruppeMobil(offen ? null : child.id)}
                  >
                    {hatSymbolSpalte(item.items) && <MenueSymbol pfad={child.url} titel={child.title} groesse={32} />}
                    {child.title} &nbsp;{offen ? '−' : '+'}
                  </button>
                  <ul className="menue-gruppe-kinder" hidden={!offen}>
                    {child.items.map((enkel) => (
                      <SubMenuItem key={enkel.id} item={enkel} close={close} ohneSymbol />
                    ))}
                  </ul>
                </li>
              );
            }

            return (
              <SubMenuItem
                key={child.id}
                item={child}
                close={close}
                ohneSymbol={!hatSymbolSpalte(item.items)}
              />
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Submenu rendered into document.body so position:fixed is viewport-anchored.
 *
 * Props:
 * - item: menu item with children
 * - hover: whether submenu should be shown
 * - schliesse: closes the submenu after the pointer has left it
 * - close: function to call when clicking a submenu link
 */
function SubmenuPortal({item, hover, schliesse, close, hoverTimeout}) {
  // `container` ist bewusst State und kein Ref (2026-09-09, Job
  // 20260909-blog-navigation-nicht-gerendert-checkout-domain-prio25).
  // Ein Ref, der im useEffect gesetzt wird, löst kein Re-Rendering aus —
  // das Portal erschien deshalb erst beim nächsten Eltern-Rendering.
  const [container, setContainer] = useState(null);
  const [hoverItem, setHoverItem] = useState("QiOne® 2 Pro");
  const [expandedKakao, setExpandedKakao] = useState(false);
  // Aufgeklappte Gruppe im Mega-Menü (z. B. „Online-Kurse" unter Mehr)
  const [offeneGruppe, setOffeneGruppe] = useState(null);

  useEffect(() => {
    const el = document.createElement('div');
    el.className = 'submenu-portal';
    document.body.appendChild(el);
    setContainer(el);
    return () => {
      el.remove();
      setContainer(null);
    };
  }, []);

  // Gleicher Nachlauf wie beim Menüpunkt (600 ms, siehe MenuItem): der Weg
  // zurück durch den Kopf-Streifen zum Menüpunkt darf das Panel nicht schließen.
  const onSubmenuLeave = () => {
    clearTimeout(hoverTimeout.current);
    hoverTimeout.current = setTimeout(schliesse, 600);
  };

  // Symbolspalte nur, wo die Punkte Symbole tragen (Shop, Mehr) — Studien
  // bleibt reine Textliste.
  const symbolSpalte = hatSymbolSpalte(item.items);

  const submenu = (
    <div
      className="submenu"
      role="menu"
      aria-hidden={!hover}
      onMouseLeave={onSubmenuLeave}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        // `width` steht bewusst NICHT mehr hier (2026-08-22, Job
        // 20260820-dropdown-menueleiste-grafik-ueberstand). Die Inline-Breite
        // war der Grund, warum app.css die Breite zweimal mit !important
        // setzen musste und warum die Chat-Andock-Regel ein drittes
        // !important brauchte. Die Breite gehört an EINE Stelle:
        // `.submenu { width: 100% }` in app/styles/app.css.
        backgroundColor: 'rgb(247, 241, 232)',
        boxShadow: 'rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0.25) 0px 25px 50px -12px',
        padding: '1.5rem',
        // Ebenenleiter: hängt an der Kopf-Stufe statt an einer freien Zahl,
        // damit es beim nächsten Verschieben des Kopfes von selbst mitgeht.
        zIndex: 'calc(var(--z-kopf) - 1)', // stays under header
        borderRadius: '0 0 50px 50px',
        transform: hover ? 'translateY(0)' : 'translateY(-300%)',
        opacity: 1,
        transition: 'all .5s ease-out',
      }}
    >
      {item.title === "Shop" && (
        <>
          {/* height/alt ergänzt 2026-08-22 (Job 20260820-dropdown-
              menueleiste-grafik-ueberstand). Die fünf Dropdown-Bilder
              trugen `width` ohne `height` — der Browser kann dann vor dem
              Laden keine Fläche reservieren, das Panel springt beim
              Öffnen. Die height-Werte sind KEINE Wunschzahlen, sondern die
              am 2026-08-22 gemessenen natürlichen Seitenverhältnisse auf
              width=325 gerechnet (1368x913 -> 217, 597x399 -> 217,
              1118x840 -> 244, 526x296 -> 183, 668x350 -> 170). Die
              tatsächliche Anzeigehöhe bestimmt weiterhin
              `img { height: auto }` (app.css) — die Attribute liefern nur
              das Seitenverhältnis. */}
          {hoverItem === "QiBracelet®" && (
            <div className="nav-styling-wrapper">
              <CdnBild style={{borderRadius: '20px'}} breite={325} hoehe={217}
                loading="lazy" alt="QiBracelet® am Handgelenk getragen"
                anzeigeBreite={325} masterBreite={1368} sizes={MENUE_SIZES} zusatzSprossen={MENUE_ZUSATZ_SPROSSEN}
                src='https://cdn.shopify.com/s/files/1/0279/3095/1750/files/2023-03-01-qiblanco-milva-martin-1020737.webp?v=1707317356' />
              <div className="nav-styling-overlay">QiBracelet®</div>
            </div>
          )}
          {hoverItem === "QiOne® 2 Pro" && (
            <div className="nav-styling-wrapper">
              <CdnBild style={{borderRadius: '20px'}} breite={325} hoehe={217}
                loading="lazy" alt="QiOne® 2 Pro im Alltag am Strand"
                anzeigeBreite={325} masterBreite={597} sizes={MENUE_SIZES} zusatzSprossen={MENUE_ZUSATZ_SPROSSEN}
                src='https://cdn.shopify.com/s/files/1/0279/3095/1750/files/2021-04-qiblanco-bali-17.webp?v=1765230912' />
              <div className="nav-styling-overlay">QiOne 2 Pro®</div>
            </div>
          )}
          {hoverItem === "QiHome® Air" && (
            <div className="nav-styling-wrapper">
              <CdnBild style={{borderRadius: '20px'}} breite={325} hoehe={244}
                loading="lazy" alt="QiHome® Air im Wohnraum aufgestellt"
                anzeigeBreite={325} masterBreite={1118} sizes={MENUE_SIZES} zusatzSprossen={MENUE_ZUSATZ_SPROSSEN}
                src='https://cdn.shopify.com/s/files/1/0279/3095/1750/files/2022-07-26-qiblanco-berlin-1000819-2.jpg?v=1668999599' />
              <div className="nav-styling-overlay">QiHome Air®</div>
            </div>
          )}
        </>
      )}

      {item.title === "Online Kurse" && (
        <div className="nav-styling-wrapper nav-styling-wrapper--kurse">
          {/* Ohne den `_400x`-Zusatz: dieselbe Aufnahme in ihrer vollen
              Ablagegroesse (526x296 statt 400x225). Bei 285 CSS-px Anzeige und
              dpr>=2 trugen 400 Quellpixel die Flaeche nicht (Gate 12,
              bild-aufloesung), 526 tragen sie. Nachgemessen 2026-08-09: beide
              URLs liefern HTTP 200, `_400x` ist eine reine Verkleinerung.

              526 IST DIE OBERGRENZE DIESER AUFNAHME, nicht eine Wahl:
              nachgemessen 2026-08-23 liefert das Shopify-CDN für `_1200x`
              wieder 526x296 — es gibt keine größeren Pixel, auch die
              `.webp`-Fassung hat nur 526. Die Annahme "285 CSS-px" von
              2026-08-09 gilt seit dem Mega-Menü-Umbau nicht mehr: gemessen
              308 px (mobil-quer-883) und 314 px (tablet-900), und bei dpr>=2
              trägt 526 diese Fläche nicht. Weil die Quelle nicht wachsen
              kann, deckelt `.nav-styling-wrapper--kurse` in app/styles/app.css
              die ANZEIGE — dort steht die Herleitung des Werts. */}
          <CdnBild style={{borderRadius: '20px'}} breite={325} hoehe={183}
                loading="lazy" alt="Online-Masterclass „In 5 Stufen zum Superhuman“"
                anzeigeBreite={325} masterBreite={526} sizes={MENUE_SIZES_KURSE}
                src='https://cdn.shopify.com/s/files/1/0279/3095/1750/files/qiblanco-com-in-5-stufen-zum-superhuman-masterclass-showcase-app-526x296.png?v=1645756351' />
        </div>
      )}

      {item.title === "Mehr" && (
        <div className="nav-styling-wrapper">
          <CdnBild style={{borderRadius: '20px'}} breite={325} hoehe={170}
                loading="lazy" alt="Qi Blanco in den Bergen bei Kitzbühel"
                anzeigeBreite={325} masterBreite={668} sizes={MENUE_SIZES} zusatzSprossen={MENUE_ZUSATZ_SPROSSEN}
                src='https://cdn.shopify.com/s/files/1/0279/3095/1750/files/2023-06-qiblanco-kitzbuehel-10.webp?v=1738529579' />
        </div>
      )}

      {/* Studien war als einziges der vier Dropdowns ohne Bild — gemessen
          2026-08-18 an der ausgelieferten Seite: Shop/Online Kurse/Mehr trugen
          einen .nav-styling-wrapper, Studien nicht, Leerraum links 470 px.
          Quelle und Format des Bildes: siehe STUDIEN_DROPDOWN_BILD oben. */}
      {item.title === "Studien" && (
        <div className="nav-styling-wrapper">
          <CdnBild
            style={{borderRadius: '20px'}}
            breite={STUDIEN_DROPDOWN_BILD.breite}
            hoehe={STUDIEN_DROPDOWN_BILD.hoehe}
            anzeigeBreite={325}
            masterBreite={1080}
            sizes={MENUE_SIZES}
            zusatzSprossen={MENUE_ZUSATZ_SPROSSEN}
            src={STUDIEN_DROPDOWN_BILD.url}
            alt={STUDIEN_DROPDOWN_BILD.alt}
            loading="lazy"
          />
        </div>
      )}

      <ul className="NormalSectionSize" style={{margin: 0, padding: 0, listStyle: 'none'}}>
        {(istMehr(item) ? alphabetisch(item.items) : item.items).map((child) => {
          const isKakao = child.title.includes('Kakao');
          const isShop = item.title === "Shop";

          // Shop: Kristall Kakao® accordion toggle
          if (isKakao && isShop) {
            return (
              <li key={child.id} className="kakao-item">
                <button
                  className="header-submenu-item kakao-toggle"
                  type="button"
                  onClick={() => setExpandedKakao((prev) => !prev)}
                >
                  <CdnBild breite={35} hoehe={35} anzeigeBreite={35} masterBreite={129} src="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/icon-kakao.png?v=1760090696" alt="" />
                  Kristall Kakao®
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="1em"
                    height="1em"
                    viewBox="0 0 15 15"
                    style={{
                      marginLeft: '0.25rem',
                      transition: 'transform 0.2s',
                      transform: expandedKakao ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  >
                    <path fill="currentColor" d="M7.5 9.95a.45.45 0 0 0 .319-.132l3-3a.45.45 0 0 0-.637-.637L7.5 8.863L4.82 6.181l-.07-.057a.451.451 0 0 0-.625.624l.058.07l3 3a.45.45 0 0 0 .318.132" />
                  </svg>
                </button>
                {expandedKakao && (
                  <ul className="kakao-children">
                    <li>
                      <NavLink className="header-submenu-item kakao-child" onClick={close} prefetch="intent" style={activeLinkStyle} to="/pages/crystal-cacao">Übersicht</NavLink>
                    </li>
                    <li>
                      <NavLink className="header-submenu-item kakao-child" onClick={close} prefetch="intent" style={activeLinkStyle} to="/products/crystal-cacao-create">Create</NavLink>
                    </li>
                    <li>
                      <NavLink className="header-submenu-item kakao-child" onClick={close} prefetch="intent" style={activeLinkStyle} to="/products/crystal-cacao-awake">Awake</NavLink>
                    </li>
                  </ul>
                )}
              </li>
            );
          }

          // Online Kurse: Kakao child becomes a plain "Zeremonie Kakao Kurs" link
          if (isKakao && !isShop) {
            return (
              <li key={child.id} style={{padding: '0.25rem 0'}}>
                <NavLink
                  className="header-submenu-item"
                  onClick={close}
                  prefetch="intent"
                  style={activeLinkStyle}
                  to="/pages/zeremonie-kakao-kurs"
                >
                  <CdnBild breite={35} hoehe={35} anzeigeBreite={35} masterBreite={129} src="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/icon-kakao.png?v=1760090696" alt="" />
                  Zeremonie Kakao Kurs
                </NavLink>
              </li>
            );
          }

          // Gruppe mit eigenen Unterpunkten (Online-Kurse unter Mehr, Christian
          // 19.10.2026): ein Schalter in derselben Zeile wie die Nachbarn, die
          // Kurse darunter. Die Liste steht immer im HTML (hidden statt nicht
          // gerendert) — ohne JS und für Suchmaschinen bleiben die Kurs-Links
          // erreichbar, wie seit dem SSR-Fix vom 09.09. für alle Dropdowns.
          if (child.items && child.items.length > 0) {
            const offen = offeneGruppe === child.id;
            return (
              <li key={child.id} className="menue-gruppe" style={{padding: '0.25rem 0'}}>
                <button
                  type="button"
                  className="header-submenu-item menue-gruppe-schalter"
                  aria-expanded={offen}
                  onClick={() => setOffeneGruppe(offen ? null : child.id)}
                >
                  {symbolSpalte && <MenueSymbol pfad={child.url} titel={child.title} />}
                  {child.title}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="1em"
                    height="1em"
                    viewBox="0 0 15 15"
                    aria-hidden="true"
                    style={{
                      transition: 'transform 0.2s',
                      transform: offen ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  >
                    <path fill="currentColor" d="M7.5 9.95a.45.45 0 0 0 .319-.132l3-3a.45.45 0 0 0-.637-.637L7.5 8.863L4.82 6.181l-.07-.057a.451.451 0 0 0-.625.624l.058.07l3 3a.45.45 0 0 0 .318.132" />
                  </svg>
                </button>
                <ul className="menue-gruppe-kinder" hidden={!offen}>
                  {child.items.map((enkel) => {
                    const {to: enkelTo, isExternal: enkelExtern} = resolveMenuItemLink(enkel);
                    return (
                      <li key={enkel.id}>
                        {enkelExtern ? (
                          <a className="header-submenu-item menue-gruppe-kind" href={enkelTo} onClick={close} target="_blank" rel="noopener noreferrer">
                            {enkel.title}
                          </a>
                        ) : (
                          <NavLink className="header-submenu-item menue-gruppe-kind" onClick={close} prefetch="intent" style={activeLinkStyle} to={enkelTo}>
                            {enkel.title}
                          </NavLink>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          }

          const {to: childTo, isExternal: isExternalChild} =
            resolveMenuItemLink(child);
          // Symbol am ZIEL des Punkts, der Titel nur als Rückfall — siehe
          // app/components/reusables/menue-symbole.jsx, warum (Crystal Cacao, 19.10.2026).
          const childIcons = (
            <>
              {symbolSpalte && <MenueSymbol pfad={childTo} titel={child.title} />}
              {child.title}
            </>
          );

          return (
            <li key={child.id} style={{padding: '0.25rem 0'}}>
              {isExternalChild ? (
                <a
                  className="header-submenu-item"
                  href={childTo}
                  onClick={close}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {childIcons}
                </a>
              ) : (
                <NavLink
                  className="header-submenu-item"
                  onClick={close}
                  prefetch="intent"
                  style={activeLinkStyle}
                  to={childTo}
                >
                  {childIcons}
                </NavLink>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );

  // SOLANGE ES DAS PORTAL-ZIEL NICHT GIBT, WIRD INLINE GERENDERT — DAS IST DER
  // GANZE FIX (2026-09-09, Job 20260909-blog-navigation-nicht-gerendert-
  // checkout-domain-prio25). Das Portal-Ziel entsteht in einem useEffect, also
  // NIE beim serverseitigen Rendern; die Vorfassung gab dort `return null`
  // zurück. Folge, am 2026-09-09 am ausgelieferten HTML von qiblanco.com
  // gemessen: 'header-submenu-item' kam 0-mal vor, 'Fachartikel' genau einmal
  // (im Loader-Datenblob, nicht als Anker). Der GESAMTE Inhalt aller vier
  // Dropdowns war für jeden Konsumenten ohne JS unsichtbar — deshalb war der
  // /blogs/-Baum ein Waisenkind und nicht indexiert.
  //
  // Inline und im Portal steht DERSELBE Elementbaum, und er wird in der ersten
  // Client-Rendering-Runde ebenfalls inline gerendert (container ist dann noch
  // null) — die Hydration ist damit deckungsgleich. Erst der useEffect setzt
  // den Container; React unmountet den Inline-Baum dann einmalig und mountet
  // ihn im Portal (Remount, kein Verschieben — der Zustand hoverItem/
  // expandedKakao liegt in DIESER Komponente und überlebt).
  //
  // SICHTBAR ÄNDERT SICH NICHTS: `submenu` trägt inline
  // position:fixed/top:0/left:0 und transform: translateY(-300%), nimmt also
  // nicht am Fluss teil und steht ausserhalb des Sichtfelds. Im Inline-Zustand
  // ist sein Containing Block der Viewport (div.header trägt seit F-034 kein
  // backdrop-filter mehr, siehe --kopf-* in app.css) — bei -300%
  // ohne sichtbare Folge. GEPRUEFT: app/styles/app.css
  // gibt `.submenu` weder `transform` noch `overflow`, die den Inline-Zustand
  // sichtbar machen könnten.
  //
  // DAS PORTAL BLEIBT UND WIRD NICHT ABGEBAUT: .header-wrapper.header--hidden
  // setzt beim Wegscrollen `transform`, und ein transform-Vorfahr bindet
  // position:fixed an sich selbst statt an den Viewport. Genau dafür ist das
  // Portal da (siehe Kopfkommentar dieser Funktion).
  return container ? createPortal(submenu, container) : submenu;
}

/**
 * Submenu link items (used by mobile accordion)
 */
function SubMenuItem({item, close, ohneSymbol = false}) {
  if (!item.url) return null;
  const {to, isExternal} = resolveMenuItemLink(item);
  // Mobil dieselben Symbole wie im Mega-Menü (Christian 19.10.2026:
  // „jeder Punkt unter Mehr"; Auftrag: Desktop und mobil), kleiner gesetzt.
  const inhalt = (
    <>
      {!ohneSymbol && <MenueSymbol pfad={to} titel={item.title} groesse={32} />}
      {item.title}
    </>
  );

  return (
    <li style={{padding: '0.25rem 0'}}>
      {isExternal ? (
        <a
          className="header-submenu-item"
          href={to}
          onClick={close}
          target="_blank"
          rel="noopener noreferrer"
        >
          {inhalt}
        </a>
      ) : (
        <NavLink
          className="header-submenu-item"
          onClick={close}
          prefetch="intent"
          style={activeLinkStyle}
          to={to}
        >
          {inhalt}
        </NavLink>
      )}
    </li>
  );
}

/**
 * React #421: die zwei Suspense-Grenzen der Kopfzeile (Konto, Warenkorb) liegen
 * hier, und `memo` hält sie aus den Zustandswechseln des Kopfs heraus.
 *
 * Header führt eigenen Zustand (scrolled, hidden, richtung, Bewertungs-Popup,
 * Qi-Alpha-Leiste). Der Scroll-Effekt setzt ihn gleich nach dem Hydration-Commit
 * und bei jedem Scrollen, außerhalb eines Transition-Lanes. Ohne `memo` baute
 * jeder Wechsel HeaderCtas neu, beide Grenzen bekamen frische Props, und war eine
 * davon noch nicht hydriert (Konto- oder Warenkorb-Promise noch unterwegs), warf
 * React 18.3.1 #421 und rendert die Grenze im Client neu (`didReceiveUpdate`).
 * Gemessen 2026-11-15 live auf /products/qione-2-pro, CPU-Drossel 6, Netz 300 ms:
 * Scrollen während des Ladens 2 von 20 Läufen mit je genau zwei #421, ohne
 * Scrollen 0 von 20. Die Kundenrand-Fehlerwache scrollt nach load und sah ihn
 * seit 02.11. flüchtig auf allen Seiten des Global Deutsch-Shops.
 *
 * `isLoggedIn` und `cart` sind die Promises des Root-Loaders und bleiben über
 * diese Zustandswechsel dieselben Objekte; neu rendert HeaderCtas nur, wenn
 * neue Loader-Daten kommen. Gegenstück zu AnalytikNachHydration in root.jsx
 * (PR #859, FEHLER-DB F-2628), das dieselbe Fehlerklasse für den
 * Analytics-Provider schließt. Job 20261115-aiceo-k2-kr-react-421-storefront-
 * regression. Rückweg: git revert dieses Commits.
 *
 * @param {Pick<HeaderProps, 'isLoggedIn' | 'cart'>}
 */
const HeaderCtas = memo(function HeaderCtas({isLoggedIn, cart}) {
  return (
    <nav className="header-ctas" role="navigation">
      <HeaderMenuMobileToggle />
      <ShopSwitch aktiv="de" />
      <WaehrungsWahl />
      <AccountToggle isLoggedIn={isLoggedIn} />
      <CartToggle cart={cart} />
    </nav>
  );
});

/**
 * Kunden-Login sichtbar machen. Die Account-Schicht (app/routes/account*.jsx +
 * GraphQL customer-account) existiert vollständig; root.jsx lädt isLoggedIn
 * und PageLayout reicht es bis hierher durch — bis heute wurde die Prop nur
 * ignoriert. Hier wird ausschließlich der Einstieg gerendert, nichts gebaut.
 *
 * isLoggedIn ist ein Promise: bis es auflöst, zeigt der Fallback den
 * Login-Weg. Das ist der sichere Ausgang — ein nicht eingeloggter Besucher
 * gehört ohnehin dorthin, ein eingeloggter wird von /account/login zum
 * Konto weitergeleitet. Seit 26.11.2026 trägt der Knopf ?wahl=1: /account/login
 * leitet dann ins Login-Fenster mit dem Schalter Privat / Geschäftlich
 * (/account/anmelden). Ohne ?wahl bleibt /account/login die direkte
 * Weiterleitung zur Shopify-Anmeldung. Der Pfad des Links bleibt derselbe
 * (Gewinnerschutz: kein interner Link fällt weg).
 *
 * @param {{isLoggedIn: Promise<boolean> | boolean}}
 */
function AccountToggle({isLoggedIn}) {
  return (
    <Suspense fallback={<AccountLink eingeloggt={false} />}>
      <Await
        resolve={isLoggedIn}
        errorElement={<AccountLink eingeloggt={false} />}
      >
        {(eingeloggt) => <AccountLink eingeloggt={Boolean(eingeloggt)} />}
      </Await>
    </Suspense>
  );
}

/**
 * @param {{eingeloggt: boolean}}
 */
function AccountLink({eingeloggt}) {
  return (
    <NavLink
      className="header-account"
      prefetch="intent"
      to={eingeloggt ? '/account' : '/account/login?wahl=1'}
      aria-label={eingeloggt ? 'Mein Konto' : 'Anmelden'}
      title={eingeloggt ? 'Mein Konto' : 'Anmelden'}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    </NavLink>
  );
}

function HeaderMenuMobileToggle() {
  const {open} = useAside();
  return (
    <button
      type="button"
      className="header-menu-mobile-toggle kopf-knopf reset"
      onClick={() => open('mobile')}
      aria-label="Menü öffnen"
    >
      {/* Gleiche Strichstärke und Größe wie Konto und Warenkorb (Kopf-Knöpfe
          einheitlich, Christian 22.11.2026) statt des Textzeichens ☰. */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  );
}

function SearchToggle() {
  const {open} = useAside();
  return (
    <button className="reset" onClick={() => open('search')}>
      Search
    </button>
  );
}

/**
 * @param {{count: number | null}}
 */
function CartBadge({count}) {
  const {open} = useAside();
  const {publish, shop, cart, prevCart} = useAnalytics();

  return (
    <a
      className="openCart"
      href="/cart"
      onClick={(e) => {
        e.preventDefault();
        open('cart');
        publish('cart_viewed', {
          cart,
          prevCart,
          shop,
          url: window.location.href || '',
        });
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 10a4 4 0 0 1-8 0" />
        <path d="M3.103 6.034h17.794" />
        <path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" />
      </svg>{' '}
      <span className="cart-count">
        {count === null ? <span>&nbsp;</span> : count}
      </span>
    </a>
  );
}

/**
 * @param {Pick<HeaderProps, 'cart'>}
 */
function CartToggle({cart}) {
  return (
    <Suspense fallback={<CartBadge count={null} />}>
      <Await resolve={cart}>
        <CartBanner />
      </Await>
    </Suspense>
  );
}

/* Sterne-Zeile im Banner aus der KANONISCHEN Google-Quelle (useGoogleRating:
   Places-API, server-gecacht, Fallback 4,8/429) statt des frueheren
   Client-Fetches gegen die vercel-serpapi-App (Fallback dort 4.7 — inkonsistent
   zum Rezensionsbereich). Optik unveraendert (.ReviewCount-Bestand). */
function GoogleSterneBadge() {
  const g = useGoogleRating();
  /*
   * KLASSE S über den Marker — aber BEWUSST OHNE eigenen <button> und
   * BEWUSST MIT literalen ★-Glyphen. Beides hat einen eigenen Grund:
   *
   * (1) KEIN eigener Traeger: dieser Badge sitzt bereits in dem <a> des
   *     Ankuendigungsbandes, das onRezensionenKlick trägt. Ein <button>
   *     darin wäre verschachtelte Interaktivitaet. Der Marker genügt, die
   *     Tastaturbedienung liefert das umschliessende <a>. Damit die
   *     Delegation nicht ZUSAETZLICH feuert, schneidet sie über
   *     e.defaultPrevented ab (siehe useSterneSprungDelegation).
   *
   * (2) GLYPHEN BLEIBEN: das Ankuendigungsband steht unter der stehenden
   *     Wache probe-topbanner-2zeilen („wird der Satz mobil mitten im Claim
   *     abgeschnitten?", seit Job 20260731-repair-topbanner-resp). Fuenf
   *     SVG-Sterne statt fuenf Textzeichen aendern die Umbruchbreite eines
   *     mobil engen, bewachten Elements — Risiko ohne Ertrag, denn dieser
   *     Badge war schon vorher der EINE funktionierende Trigger.
   *     Nebeneffekt, der ausdrücklich gewollt ist: das Enumerations-Signal
   *     `glyph` bleibt auf DACH nicht-null. Die Signal-Invariante der Wache
   *     ist MONOTON — faellt ein je gemessenes Signal auf 0, ist das ein
   *     BEFUND. Wer hier doch auf SVG migriert, muss die Basis-Datei
   *     pruefungen/state/sterne_signal_basis.json VORHER von Hand und mit
   *     Begründung pflegen, sonst meldet die Wache den eigenen Bau als
   *     „Signal verstummt" und schickt einen repair-Fall gegen gesunden Code.
   */
  return (
    <span className="ReviewCount" data-qb-rating="s">
      {g.komma} <span className="qb-sterne">{'★'.repeat(5)}</span>
    </span>
  );
}

/*
 * DIE BEWERTUNGSZEILE HAT KEINE EIGENE EIN-/AUSBLENDUNG MEHR.
 *
 * Bis zum 21.09.2026 stand hier `maxHeight: scrolled ? '0px' : '100px'` — die
 * Zeile kollabierte beim ersten gescrollten Pixel und kam erst am
 * Seitenanfang zurück. Sie folgte damit einer ANDEREN Bedingung als das Menü
 * darunter (`hidden`), und deshalb sah Christian das Menü zurückkommen und die
 * Sterne nicht.
 *
 * Verborgen wird sie jetzt ausschließlich dadurch, dass `.header-wrapper` als
 * Ganzes aus dem Bild fährt. Ein Zustand "Menü da, Sterne weg" ist damit nicht
 * mehr herstellbar — das ist der Punkt, nicht die eingesparten Zeilen.
 *
 * `KopfBewertung` ist der Marker, an dem die Abnahme die Zeile IM KOPF
 * wiederfindet. Ohne ihn griffe die Marker-Probe auf `google-rating-badge`
 * zurück — und das ist der Google-Badge weiter unten auf der Seite, der auch
 * dann dasteht, wenn der Kopf gar keine Bewertungszeile trägt.
 */
function AnnouncementBanner({announcement, link, onAnnouncementClick, variante, attr}) {
  // Die Qi-Alpha-Leiste trägt KEIN KopfBewertung: sie ist keine Bewertung, und
  // die Sterne-Klick-Delegation (useSterneSprungDelegation) darf sie nicht
  // auf den Rezensionsbereich umlenken.
  const klasse =
    variante === 'qi-alpha'
      ? 'Header-AnnouncementBanner Header-AnnouncementBanner--qi-alpha'
      : 'Header-AnnouncementBanner KopfBewertung';
  return (
    <div className={klasse} data-kopfleiste={variante || 'bewertung'} {...(attr || {})}>
      <Link prefetch="intent" to={link} onClick={onAnnouncementClick}>
        {announcement}
      </Link>
    </div>
  );
}

/**
 * Nr.-1-Leiste der Startseite (Christian 14.11.2026). EIN Link auf die
 * Studienseite; ein Klick auf die Sterne (Marker data-qb-rating="s") springt
 * wie überall zu den Google-Rezensionen der Seite (onRezensionenKlick ruft
 * preventDefault, der Link navigiert dann nicht). Note und Anzahl kommen aus
 * dem root-Loader (useGoogleRating), nie eine feste Zahl.
 * Zwei Sinneinheiten wie die 4,8-Leiste: Aussage, dann Belege. Auf dem Handy
 * stehen sie untereinander, die Aussage bricht ausgewogen um.
 */
function NrEinsBanner({onRezensionenKlick, attr, start = false}) {
  const g = useGoogleRating();
  const anzahl = Number(g.total).toLocaleString('de-DE');
  /* Klick auf den GANZEN Banner = sanfter Scroll zum Google-Bewertungsbereich
     dieser Seite (Christian 17.11.2026 ~08:55 Bangkok: „wenn man auf diesen
     Banner draufklickt, dann kommt ein Scroll-Down zu dieser Bewertungsseite,
     Bewertungsbereich"). Kein Seitenwechsel; hat die Seite keinen Bereich,
     öffnet onRezensionenKlick das bestehende Rezensions-Fenster. Vorher führte
     der Banner zur Studienseite, nur die Sterne sprangen. */
  const onClick = (e) => onRezensionenKlick(e);
  /* Die Leiste macht den festen Kopf höher. Die Apple-Startseite hält ihren
     Abstand zum Kopf selbst (app.css, Ausnahme 2 bei main::before); damit ihre
     Überzeile nicht unter dem Kopf liegt, rückt sie um die GEMESSENE Höhe
     dieser Leiste nach unten (--qb-nr1-hoehe, Rückfall je Breite in app.css). */
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof document === 'undefined') return undefined;
    const html = document.documentElement;
    const setze = () =>
      html.style.setProperty('--qb-nr1-hoehe', `${Math.round(el.offsetHeight)}px`);
    setze();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(setze) : null;
    if (ro) ro.observe(el);
    return () => {
      if (ro) ro.disconnect();
      html.style.removeProperty('--qb-nr1-hoehe');
    };
  }, []);
  return (
    <div
      ref={ref}
      className={`Header-AnnouncementBanner Header-AnnouncementBanner--nr1${start ? ' Header-AnnouncementBanner--nr1-start' : ''}`}
      data-kopfleiste="nr1"
      {...(attr || {})}
    >
      <a href={`#${GOOGLE_REZENSIONEN_ANKER_ID}`} onClick={onClick}>
        <p>
          <span className="banner-nr1-aussage">{NR_EINS_TEXT}</span>
          <span className="banner-offer-sep"> · </span>
          {/* Belege in zwei ganzen Einheiten (Christian 16.11.2026: „5 publizierte
              Peer-Review-Studien“): passen beide nicht in eine Zeile, bricht die
              Leiste zwischen ihnen um, nie mitten im Wortlaut und nie abgeschnitten. */}
          {/* Zweite Zeile (Christian 17.11.2026): „4,8 Sterne … und dann nicht bei
              Google, sondern das Google-Zeichen … Und dann eben auch ohne Klammer
              448 Bewertungen" und „5 peer-reviewed Studien". Google-Zitat im
              einheitlichen Format (GoogleZitat: Note, fünf Sterne, G-Zeichen). */}
          <span className="banner-line banner-nr1-belege">
            <span className="ReviewCount" data-qb-rating="s">
              <GoogleZitat komma={g.komma} klasse="banner-nr1-zitat" />
            </span>{' '}
            {anzahl} Bewertungen
          </span>
          <span className="banner-nr1-belege banner-nr1-trenner"> · </span>
          <span className="banner-line banner-nr1-belege banner-nr1-studien">
            {STUDIEN_ANZAHL} peer-reviewed Studien
          </span>
        </p>
      </a>
    </div>
  );
}

/**
 * Zeitfenster der Aktions-Leiste. Anfangswert aus der SERVERZEIT des
 * Root-Loaders (Server und Hydrierung rendern dasselbe). Danach laufen Zeitgeber
 * bis Start bzw. Ende: die Leiste geht zum Ende von selbst weg, auch auf einer
 * offen stehenden Seite. Gibt die geltende Zeit (ms) oder 0 zurück.
 */
function useAktionImFenster(aktion, serverJetzt) {
  const startMs = aktion?.startMs;
  const endeMs = aktion?.endeMs;
  const imFenster = (t) => Number.isFinite(t) && t >= startMs && t < endeMs;
  const [jetzt, setJetzt] = useState(() => (imFenster(serverJetzt) ? serverJetzt : 0));
  useEffect(() => {
    if (!Number.isFinite(startMs) || !Number.isFinite(endeMs) || !Number.isFinite(serverJetzt)) {
      setJetzt(0);
      return undefined;
    }
    const versatz = serverJetzt - Date.now();
    const uhr = () => Date.now() + versatz;
    let t;
    const takt = () => {
      const n = uhr();
      setJetzt(imFenster(n) ? n : 0);
      const bis = n < startMs ? startMs - n : n < endeMs ? endeMs - n : null;
      // setTimeout trägt höchstens ~24,8 Tage; danach erneut planen.
      if (bis !== null) t = setTimeout(takt, Math.min(bis + 50, 2 ** 31 - 1));
    };
    takt();
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startMs, endeMs, serverJetzt]);
  return jetzt;
}

/*
 * Stil der Aktions-Leiste, nur ausgeliefert, solange sie steht (wie im
 * US-Theme sections/header.liquid). Gleiche Höhe, Schrift und Abstände wie die
 * Qi-Alpha-Leiste (.Header-AnnouncementBanner in app.css), Fläche schwarz,
 * Text weiß (Kontrast 21:1). Seit 29.11.2026 die LETZTE Kopfleiste (unter der
 * Nr.-1-Leiste, Schwarz wie die Qi-Alpha-Leiste); eine Haarlinie oben wie an der
 * Nr.-1-Leiste trennt sie von der Leiste darüber. Die Apple-Startseite hält ihren Abstand
 * zum Kopf selbst (app.css, .as-seite): sie rückt zusätzlich um die gemessene
 * Höhe dieser Leiste (--qb-aktion-hoehe; Rückfall 46 px Desktop, 34 px Handy).
 * Das Mega-Menü (.submenu) rückt seit 19.12.2026 selbst um die gemessene
 * Kopfhöhe (app.css, --qb-kopf-hoehe), die diese Leiste schon enthält; die
 * frühere Sonderregel hier (150 px + Leiste) entfällt.
 */
const AKTIONS_LEISTE_CSS = `
.Header-AnnouncementBanner--aktion a,
.Header-AnnouncementBanner--aktion a:hover {
  background: #000000;
  color: #ffffff!important;
  border-top: 1px solid rgba(255, 255, 255, 0.14);
}
.Header-AnnouncementBanner--aktion a p { color: #ffffff; }
/* Bis zur Hydrierung kennt der Seitenanfang nur die Erstbild-Tabelle (app.css,
   --qb-kopf-erstbild). Solange die Leiste steht, gilt dieselbe Tabelle plus die Höhe
   der Leiste (34 px Handy, 46 px ab 750 px), damit JEDER Verbraucher der Tabelle
   (main::before, Kaufseiten .av-seite, ...) schon vor der Hydrierung richtig steht.
   Vorher glich nur main::before aus: die Kaufseiten sprangen am Desktop um 46 px
   (gemessen 29.11.2026, /products/qione-2-pro 1440 px). Werte = app.css + Zuschlag;
   ändert sich die Tabelle in app.css, hier nachziehen. */
:root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 187px; }
@media (min-width: 360px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 193px; } }
@media (min-width: 375px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 204px; } }
@media (min-width: 380px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 205px; } }
@media (min-width: 390px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 208px; } }
@media (min-width: 480px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 191px; } }
@media (min-width: 750px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 222px; } }
@media (min-width: 1000px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 199px; } }
@media (min-width: 1280px) { :root:has(.Header-AnnouncementBanner--aktion) { --qb-kopf-erstbild: 177px; } }
:root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 219px; }
@media (min-width: 360px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 225px; } }
@media (min-width: 375px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 237px; } }
@media (min-width: 380px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 239px; } }
@media (min-width: 390px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 241px; } }
@media (min-width: 480px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 224px; } }
@media (min-width: 750px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 266px; } }
@media (min-width: 1000px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 244px; } }
@media (min-width: 1280px) { :root:has(.Header-AnnouncementBanner--aktion):has(.Header-AnnouncementBanner--qi-alpha) { --qb-kopf-erstbild: 222px; } }
body:has(.Header-AnnouncementBanner--nr1-start) > main > .as-seite {
  margin-top: calc(var(--qb-nr1-hoehe, 46px) + var(--qb-aktion-hoehe, 46px));
}
@media (max-width: 749px) {
  body:has(.Header-AnnouncementBanner--nr1-start) > main > .as-seite {
    margin-top: calc(var(--qb-nr1-hoehe, 89px) + var(--qb-aktion-hoehe, 34px));
  }
}
`;

/**
 * Aktions-Leiste (Black Friday, Pre-Sale). Ganze Leiste ein Link auf die
 * Aktionsseite. Stil wie die Qi-Alpha-Leiste (gleiche Höhe, Schrift, Abstand),
 * Fläche schwarz, Text weiß. Höhe als --qb-aktion-hoehe für die Apple-Startseite.
 */
function AktionsBanner({aktion}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof document === 'undefined') return undefined;
    const html = document.documentElement;
    const setze = () =>
      html.style.setProperty('--qb-aktion-hoehe', `${Math.round(el.offsetHeight)}px`);
    setze();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(setze) : null;
    if (ro) ro.observe(el);
    return () => {
      if (ro) ro.disconnect();
      html.style.removeProperty('--qb-aktion-hoehe');
    };
  }, []);
  return (
    <div
      ref={ref}
      className="Header-AnnouncementBanner Header-AnnouncementBanner--aktion"
      data-kopfleiste="aktion"
      data-aktion-art={aktion.art}
      data-aktion-ende={new Date(aktion.endeMs).toISOString()}
    >
      {/* Rohtext über dangerouslySetInnerHTML: als React-Kind escapt der SSR
          das ">" im Selektor zu "&gt;", der Browser dekodiert in <style> nicht,
          die Regel wird ungültig und die Hydrierung bricht (React #418/#423/#425). */}
      <style dangerouslySetInnerHTML={{__html: AKTIONS_LEISTE_CSS}} />
      <Link prefetch="intent" to={aktion.link}>
        <p>
          <span className="banner-line">{aktion.text}</span>
        </p>
      </Link>
    </div>
  );
}

function CartBanner() {
  const originalCart = useAsyncValue();
  const cart = useOptimisticCart(originalCart);
  return <CartBadge count={packungenImKorb(cart)} />;
}

/**
 * Bundles, nicht Packungen (seit 24.11.2026; vorher bis 24.11.: Packungen statt Zeilenmenge). Eine Kakao-Set-Zeile hat Menge 1 und trägt 2
 * bis 7 Packungen; der Stepper im Warenkorb zählt Packungen
 * (CartLineItem.jsx). Mit `totalQuantity` stand im Kopf "1", während die
 * Zeile darunter "3" sagte (gemessen 2026-11-09 auf qiblanco.com, Probe
 * crystal-cacao-node/proben/probe_set_zeile_warenkorb.py, Arm S4).
 * Dieselbe Zählung wie im Kakao-Laden (crystal-cacao-node Header.jsx).
 * Ohne Zeilen bleibt es bei `totalQuantity`; eine Zeile ohne Handle
 * (optimistische Zeile) zählt mit ihrer Menge, wie vorher.
 * @param {{totalQuantity?: number, lines?: {nodes?: Array<object>}}|null} cart
 */
function packungenImKorb(cart) {
  const zeilen = cart?.lines?.nodes;
  if (!Array.isArray(zeilen)) return cart?.totalQuantity ?? 0;
  return zeilen.reduce((summe, zeile) => {
    // Seit 24.11.2026 zählt auch der Warenkorb Bundles, nicht Packungen
    // (Christian: „Also es ist ja nur ein Bundle dann.“, CartLineItem.jsx).
    // Kopf und Zeile sagen darum dieselbe Zahl: die Zeilenmenge.
    return summe + (Number(zeile?.quantity) || 0);
  }, 0);
}

/*
 * Notmenü, das nur einspringt, wenn das echte Shopify-Menü nicht lädt.
 *
 * Übersetzt werden hier nur die title-Felder — sie sind das, was der Kunde
 * liest. id, resourceId, type und url bleiben unberührt: das ist die
 * Verdrahtung, nicht der Text.
 *
 * OFFEN, BEWUSST NICHT HIER GELÖST (live nachgemessen 2026-08-22, echter
 * Browser-UA, cookielos): das ECHTE Menü lautet Start / Shop / Studien /
 * Online Kurse / Mehr. Dieses Notmenü führt andere Punkte und fremde
 * Beispiel-gids aus dem Hydrogen-Starter — es ist also kein Spiegel des
 * Menüs, sondern dessen Vorgabewert. Die Übersetzung macht es weniger falsch,
 * nicht richtig: fällt das Shopify-Menü aus, sieht der Kunde weiterhin ein
 * Menü, das es so nie gab. Das gehört inhaltlich nachgezogen, ist aber eine
 * andere Aufgabe als diese Übersetzung.
 */
const FALLBACK_HEADER_MENU = {
  id: 'gid://shopify/Menu/199655587896',
  items: [
    {
      id: 'gid://shopify/MenuItem/461609500728',
      resourceId: null,
      tags: [],
      title: 'Kollektionen',
      type: 'HTTP',
      url: '/collections',
      items: [],
    },
    {
      id: 'gid://shopify/MenuItem/461609533496',
      resourceId: null,
      tags: [],
      title: 'Blog',
      type: 'HTTP',
      url: '/blogs/journal',
      items: [],
    },
    {
      id: 'gid://shopify/MenuItem/461609566264',
      resourceId: null,
      tags: [],
      title: 'Richtlinien',
      type: 'HTTP',
      url: '/policies',
      items: [],
    },
    {
      id: 'gid://shopify/MenuItem/461609599032',
      resourceId: 'gid://shopify/Page/92591030328',
      tags: [],
      title: 'Über uns',
      type: 'PAGE',
      url: '/pages/about',
      items: [],
    },
  ],
};

/**
 * @param {{
 *   isActive: boolean;
 *   isPending: boolean;
 * }}
 */
function activeLinkStyle({isActive, isPending}) {
  return ({color: isPending ? 'grey' : 'inherit', fontWeight: isActive ? 'bold' : undefined});
}

/** @typedef {'desktop' | 'mobile'} Viewport */
/**
 * @typedef {Object} HeaderProps
 * @property {HeaderQuery} header
 * @property {Promise<CartApiQueryFragment|null>} cart
 * @property {Promise<boolean>} isLoggedIn
 * @property {string} publicStoreDomain
 */

/** @typedef {import('@shopify/hydrogen').CartViewPayload} CartViewPayload */
/** @typedef {import('storefrontapi.generated').HeaderQuery} HeaderQuery */
/** @typedef {import('storefrontapi.generated').CartApiQueryFragment} CartApiQueryFragment */
