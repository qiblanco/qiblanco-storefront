/**
 * /pages/studien — die Übersicht der Studien-Sektion.
 *
 * WAS HIER BEWUSST GLEICH BLEIBT (und warum): Diese Seite stand am 2026-08-14
 * gemessen auf Platz 1 für "Qi Blanco Studien" und auf Platz 3 für die
 * Markensuche "Qi Blanco" (seo.db, Lauf 2026-W33). Wir verteidigen eine
 * Position, wir erobern sie nicht. Deshalb: gleiche URL, gleicher Titel,
 * gleiche Substanz — die HRV-Messreihe bleibt VOLLSTAENDIG erhalten. Alles
 * Neue kommt additiv dazu.
 *
 * WAS SICH AENDERT: (1) statt zwei ausformulierter Studien steht jetzt JEDE
 * als Karte mit Zusammenfassung in Normalsprache, eigener Abbildung und
 * Weg in den Volltext; (2) der Volltext selbst zieht auf Einzelseiten um,
 * damit jede Publikation ihre eigene Ranking-Flaeche mit eigenem
 * ScholarlyArticle-Schema bekommt; (3) die HRV-Messreihe steht jetzt
 * ausdrücklich als EIGENER Einzelnachweis da.
 *
 * ZU (3), das ist der inhaltlich wichtigste Punkt: die HRV-Zahlen
 * (biologisches HRV-Alter -14 Jahre, ANS +20 %) waren auf der alten Seite in
 * die Nähe der Nutzererfahrungs-Publikation geraten. Diese Publikation
 * enthält aber gar keine HRV-Messung — sie wertet 171 Forenbeitraege aus
 * (gegen den Volltext geprueft). Die HRV-Reihe ist eine eigene, hausinterne
 * Messung an zwei Probanden. Sie darf gezeigt werden, sie darf nur nicht als
 * Ergebnis einer Fachpublikation gelesen werden. Genau diese Trennung stellt
 * die neue Struktur her.
 */

import {Fragment, useEffect, useRef, useState} from 'react';
import {Link, useLoaderData} from 'react-router';
import {
  STUDIEN,
  anzahlNachArt,
  studienPfad,
  untersuchteProdukte,
  zahlwort,
} from '~/data/studien';
import {BEWERTUNGEN_SEITE} from '~/data/bewertungen-seite';
import {useGoogleRating} from '~/lib/googleRating';
import {studienArten} from '~/lib/studien-schema';
import {tagLang} from '~/lib/datum';
import {FrageAbschnitt} from '~/components/campaign/FrageAbschnitt';
import {seiteFuer} from '~/data/fragen';

/** Bestands-Idiom (reusables/useDragSwipe.js, campaign/SchlafZellenSchutzV3.jsx,
 * index-components/ReputonWidget.jsx) — hier wiederverwendet, nicht neu erfunden. */
function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * „A, B und C" (deutsche Aufzählung ohne Oxford-Komma) aus den untersuchten
 * Produkten; jeder Name ist ein Link auf seine Kaufseite (`pfad` aus
 * PRODUKT_TEXTE in ~/data/studien).
 *
 * WARUM (Grossjob 20261006-GROSSJOB-seo-strategie-seiten-bewertung-crawl-
 * kannibalisierung, s02): Für „qione 2 pro" stand diese Seite in der Search
 * Console auf Position 3,0, die Kaufseite auf 7,4. Der Link mit dem
 * Produktnamen als Linktext, oben im Inhalt, sagt Google, welche eigene
 * Seite den Namen trägt. Die Studienseite selbst verliert dabei nichts:
 * Text und Reihenfolge bleiben gleich, nur die drei Namen werden klickbar.
 * Wer nach den Studien das Gerät ansehen will, ist mit einem Klick dort.
 *
 * @param {{produkte: Array<{name: string, pfad: string}>}} props
 */
function ProduktLinks({produkte}) {
  return produkte.map((p, i) => (
    <Fragment key={p.name}>
      {i === 0 ? '' : i === produkte.length - 1 ? ' und ' : ', '}
      <Link to={p.pfad}>{p.name}</Link>
    </Fragment>
  ));
}

function initialCap(w) {
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/**
 * DIE DARSTELLUNGSNORM DES FÄCHERS (titelbild-norm-v1) — Rechenteil.
 *
 * Alle Titelseiten sollen gleich groß erscheinen. "Gleich groß" heißt
 * hier gleiche Höhe des SICHTBAREN INHALTS, nicht gleiche Leinwand: die
 * Bilder sind Montagen auf transparentem Grund, und der transparente Rand
 * ist je Datei verschieden groß (gemessen 88,4 % bis 100,0 % Content-Anteil
 * an der Höhe). Wer nur die Leinwand angleicht, lässt 13,2 % Streuung
 * stehen — und der größte Ausreißer wäre ausgerechnet das kanonische
 * Titelbild der fünften Studie, das gar keinen Rand hat.
 *
 * Die Faktoren stehen je Studie in `eckdaten.coverNorm` und sind aus der
 * Bilddatei gerechnet (medien-hosting/bin/kanon-titelbilder messen), nicht
 * geschätzt. Die kanonische Zuordnung Studie -> Titelbild liegt in
 * medien-hosting/kanon/studien-titelbilder.yaml; diese Komponente liest sie
 * über die Studien-Registry und hält keine eigene Bildliste.
 *
 * FAIL-SOFT: fehlt einer Studie `coverNorm` (z. B. weil jemand eine sechste
 * Arbeit ohne Vermessung ergänzt), fällt genau diese Kachel auf die
 * Leinwand-Normierung zurück. Das ist sichtbar schlechter, aber nicht
 * kaputt — und es reißt nicht den ganzen Fächer.
 */
const FAECHER_UEBERLAPPUNG = 0.12;

/** Norm-Faktoren einer Studie, mit Rückfall auf die Leinwand. */
function coverNorm(studie) {
  const n = studie.eckdaten?.coverNorm;
  if (n && typeof n.kBox === 'number' && n.kBox > 0) return n;
  // Rückfall: ohne Vermessung ist die Content-Box unbekannt, also gilt die
  // Leinwand als Inhalt (kX/kY = 0, kH = 1).
  const m = studie.eckdaten?.coverMasse;
  const ratio = m?.w && m?.h ? m.w / m.h : 0.75;
  return {kH: 1, kW: ratio, kX: 0, kY: 0, kBox: ratio};
}

/**
 * Variablen des Fächers selbst. `--st-fae-kbox-eff` ist die Breite des
 * ganzen Stapels in Vielfachen der Fächer-Höhe — daraus deckelt das CSS
 * die Höhe so, dass der Fächer IMMER in seine Spalte passt, auch bei
 * einer sechsten oder siebten Studie. Ohne diesen Deckel wächst ein
 * höhen-normierter Fächer mit jeder weiteren Arbeit aus dem Container.
 */
function faecherVars(studien) {
  const kboxSumme = studien.reduce((s, st) => s + coverNorm(st).kBox, 0);
  const kboxEff = Math.max(
    0.5,
    kboxSumme - (studien.length - 1) * FAECHER_UEBERLAPPUNG,
  );
  return {
    '--st-fae-n': studien.length,
    '--st-fae-ovl': FAECHER_UEBERLAPPUNG,
    '--st-fae-kbox-eff': Number(kboxEff.toFixed(5)),
  };
}

/** Variablen einer einzelnen Kachel. `--st-i` steuert nur die Stapelfolge. */
function kachelVars(studie, i) {
  const n = coverNorm(studie);
  return {
    '--st-i': i,
    '--st-kh': n.kH,
    '--st-kw': n.kW,
    '--st-kx': n.kX,
    '--st-ky': n.kY,
    '--st-kbox': n.kBox,
  };
}

/**
 * FLÄCHEN-ANGLEICHUNG DER STUDIENKARTEN (Job 20261211-de-studienkarten-content-
 * norm-paritaet-zu-us, Parität zum Global Englisch-Shop, US-Theme 0cf96e1).
 *
 * Die fünf Titelbilder sind Montagen mit transparentem Rand und verschiedenen
 * Seitenverhältnissen. Mit 100 % Kartenspalte je Bild streute die SICHTBARE
 * Fläche um rund 35 % (US gemessen, dieselbe Darstellung), und Schatten und
 * Rundung lagen um die leere Leinwand. Jetzt ist der Rahmen genau die
 * Content-Box aus `coverNorm` (dieselben Werte wie der Fächer oben), und die
 * Breite ist `--st-fw` x Spalte mit fw = sqrt(kBox / kBox_max): gleiche
 * Breite mal Höhe = gleiche Fläche für alle Karten.
 * Probe: design-meister/probe_flaechen_harmonie.py --selektor .qb-st-karte-cover
 */
function kboxMaxVon(studien) {
  return studien.reduce((m, st) => Math.max(m, coverNorm(st).kBox), 0) || 1;
}

/**
 * RANDMASKE: der Rahmen schneidet NICHT (overflow sichtbar), damit der in die
 * Montage eingebackene Schlagschatten weich in den transparenten Rand
 * ausläuft. Ein Schnitt an der Content-Box (Alpha > 8) zog ihn als feine
 * gerade Linie ab (Sicht-Tor medien_kante, 2026-12-11). Dafür blendet eine
 * Maske an JEDER Seite den Streifen zwischen Leinwandkante und Inhalt aus
 * (höchstens RAND_MASKE_PROZENT), damit kein Schattenrest an der Leinwandkante
 * stehen bleibt (e0001 unten: Inhalt endet 1,3 % vor der Kante). Reicht der
 * Schatten schon im Bild bis an die Kante (e0005 oben/unten: Alpha 9 bzw. 24
 * in der Randzeile, die Seite selbst beginnt erst bei 4,3 % der Höhe), wird
 * dort RAND_MASKE_PROZENT ausgeblendet. Nur für vermessene Bilder: ohne
 * coverNorm ist unbekannt, wo der Inhalt liegt.
 */
const RAND_MASKE_PROZENT = 4;

function karteRandMaske(studie) {
  const n = studie.eckdaten?.coverNorm;
  if (!n || !(n.kBox > 0) || !(n.kH > 0) || !(n.kW > 0)) return null;
  const eps = 0.0005;
  const breite = (abstand) =>
    abstand <= eps ? RAND_MASKE_PROZENT : Math.min(RAND_MASKE_PROZENT, abstand);
  const r = (x) => Number(x.toFixed(3));
  const verlauf = (richtung, wa, we) =>
    `linear-gradient(${richtung}, transparent 0, transparent ${r(wa * 0.85)}%, #000 ${r(wa)}%, #000 ${r(
      100 - we,
    )}%, transparent ${r(100 - we * 0.85)}%, transparent 100%)`;
  const oben = breite((n.kY / n.kH) * 100);
  const unten = breite(((n.kH - n.kY - 1) / n.kH) * 100);
  const links = breite((n.kX / n.kW) * 100);
  const rechts = breite(((n.kW - n.kX - n.kBox) / n.kW) * 100);
  return `${verlauf('to bottom', oben, unten)}, ${verlauf('to right', links, rechts)}`;
}

/** Variablen einer Studienkarte (Content-Norm + Flächenfaktor + Randmaske). */
function karteCoverVars(studie, kboxMax) {
  const n = coverNorm(studie);
  const vars = {
    '--st-kh': n.kH,
    '--st-kw': n.kW,
    '--st-kx': n.kX,
    '--st-ky': n.kY,
    '--st-kbox': n.kBox,
    '--st-fw': Number(Math.sqrt(n.kBox / kboxMax).toFixed(5)),
  };
  const maske = karteRandMaske(studie);
  if (maske) vars['--st-maske'] = maske;
  return vars;
}

/**
 * WEITERFÜHRENDE FACHARTIKEL — die fehlende Richtung der internen Verlinkung.
 *
 * WARUM ES DIESEN BLOCK GIBT (Befund 2026-09-09, am ausgelieferten Rand
 * gemessen): die acht Fachartikel unter /blogs/wissen/ verlinken diese Seite
 * sehr wohl, diese Seite verlinkte sie NICHT — 0 Vorkommen von
 * "/blogs/wissen/" im ausgelieferten HTML. Schlimmer: gezaehlt über die
 * gerenderten Anker verlinkt GAR KEINE indexierte Seite den Blog
 * (Startseite 0/35, diese Seite 0/50); der Blog-Index verweist nur auf sich
 * selbst. Die Artikel hängen damit allein an der Sitemap und haben null
 * internes Gewicht — gemessen: `site:qiblanco.com/blogs/wissen` liefert
 * Googles wörtliche Null-Treffer-Seite, waehrend `site:qiblanco.com`
 * zehn Treffer gibt. Dieser Block ist die erste Verbindung aus dem
 * indexierten Teil der Domain in den Blog.
 *
 * WARUM ALS KARTEN UND NICHT ALS LINKLISTE: /pages/studien ist eine
 * Beweis-Flaeche; ihre Aufgabe ist der NÄCHSTE KLICK, nicht der Kauf
 * (Kaufüberzeugungs-Kanon). Jeder Eintrag ist deshalb als Zustand des
 * Lesers formuliert ("Was Ihr Körper nachts an Zellschutz leistet"), nicht
 * als Produktmerkmal und nicht als "weitere Artikel". Der Kicker nimmt die
 * Frage auf, mit der der Leser hier steht — die Wirksamkeits-Skepsis ist
 * der mit Abstand häufigste Einwand im Bestand.
 *
 * KUNDENSPRACHE VOR FACHWORT: Kunden schreiben Schutz, Wirkung, Schlaf,
 * Ruhe — fast nie "kohärentes Wasser". Der Fachbegriff steht deshalb
 * nirgends am Anfang eines Eintrags, sondern hoechstens als Erklaerung.
 *
 * BEWUSST OHNE GRUPPEN-UEBERSCHRIFTEN: app/data/werk.js gruppiert die
 * Artikel bereits in Stränge; deren Benennung ist seit 2026-09-26 entschieden
 * (review.db, blog-redaktion:entscheidung:werk-straenge-benennung-20260908)
 * und steht als Wegweiser auf /blogs/wissen (app/lib/werk.js). Eine eigene
 * Gruppen-Benennung hier wäre eine zweite Stelle, die dieselbe Benennung
 * führt — deshalb flach.
 *
 * REIHENFOLGE: erst die Wirksamkeitsfrage (der Einwand, der blockt), dann
 * Mechanismus, dann Schlaf. Das folgt der gemessenen Einwandslage, nicht
 * der Sortierung im Shop.
 */
const WEITERFUEHREND = [
  {
    pfad: '/blogs/wissen/strukturiertes-wasser-trend-was-gemessen-ist',
    frage: 'Wirkt das überhaupt?',
    titel: 'Strukturiertes Wasser: was davon wirklich gemessen ist',
    text: 'Der Trend ist überall. Der Artikel zeigt, welcher Teil davon im Labor nachweisbar ist und welcher nicht.',
  },
  {
    pfad: '/blogs/wissen/kohaerentes-wasser-was-die-forschung-misst',
    frage: 'Wirkt das überhaupt?',
    titel: 'Was die Forschung an diesem Wasser wirklich misst',
    text: 'Die Messgrößen hinter dem Begriff „kohärentes Wasser“, in Größenordnungen statt in Versprechen.',
  },
  {
    pfad: '/blogs/wissen/zellulaere-hydration-biophysik',
    frage: 'Wie wirkt das im Körper?',
    titel: 'Was Wasser in Ihren Zellen tut',
    text: 'Warum es für den Körper einen Unterschied macht, in welcher Form Wasser in der Zelle vorliegt.',
  },
  {
    pfad: '/blogs/wissen/blutfluss-vierte-phase-wasser-pollack',
    frage: 'Wie wirkt das im Körper?',
    titel: 'Wie Ihr Blut durch die feinsten Gefäße kommt',
    text: 'Die vierte Phase des Wassers nach Gerald Pollack: was sie mit dem Blutfluss zu tun hat.',
  },
  {
    pfad: '/blogs/wissen/schlaf-zellschutz-mechanismen-der-nacht',
    frage: 'Was passiert nachts?',
    titel: 'Was Ihr Körper nachts an Zellschutz leistet',
    text: 'Welche Mechanismen im Schlaf anlaufen und welcher Teil davon messbar ist.',
  },
  {
    pfad: '/blogs/wissen/schlafqualitaet-wasser-drei-studien',
    frage: 'Schlafen Sie schlecht?',
    titel: 'Schlafqualität und Trinkmenge: drei Studien nachgerechnet',
    text: 'Drei Arbeiten, die den Zusammenhang untersucht haben, samt ihren Grenzen.',
  },
  {
    pfad: '/blogs/wissen/schlaf-vermessen-trend-optimierte-nacht',
    frage: 'Lohnt sich das Messen?',
    titel: 'Ihre Schlafdaten: was die Zahlen hergeben',
    text: 'Ring, Uhr, Matte: was die vermessene Nacht wirklich zeigt und wo sie sich irrt.',
  },
  {
    // Longevity-Guide 2027 (Grossjob 20261027-pr-page-best-wearables-
    // longevity-2027-messen-vs-zelle, s02): direkt hinter der Messfrage,
    // weil der Guide genau sie weiterführt.
    pfad: '/pages/best-wearables-for-longevity-2027',
    frage: 'Messen oder wirken?',
    titel: 'Die besten Wearables für Longevity und Langlebigkeit (Guide 2027)',
    text: 'Smart Ring, Uhr und Glukosesensor neben Qi Blanco: was misst, was in der Zelle wirkt und wie beides zusammenpasst.',
  },
  {
    pfad: '/blogs/wissen/nervensystem-regulieren-trend-innere-ruhe',
    frage: 'Kommen Sie nicht zur Ruhe?',
    titel: 'Nervensystem regulieren: was hinter dem Trend steckt',
    text: 'Was an der inneren Ruhe messbar ist und was davon Marketing bleibt.',
  },
];

/**
 * @param {{schutzfrage?: boolean}} props  `schutzfrage` schaltet den Abschnitt
 *   „Gibt es unabhängige Studien zu Elektrosmog-Schutz?" auf Überschrift und
 *   Antwortsatz aus STUDIEN_SCHUTZFRAGE (siehe dort). Ohne die Prop rendert die
 *   Seite wie die Gewinnerfassung vom 20.10.2026.
 */
export function StudienUebersicht({schutzfrage = false} = {}) {
  const produkte = untersuchteProdukte();
  const anzahl = zahlwort(STUDIEN.length);
  const kartenKboxMax = kboxMaxVon(STUDIEN);

  /**
   * KLICKVERHALTEN (Teil B2/B3): Klick/Enter/Space auf eine Titelseite im
   * Fächer vergrößert sie UND springt zur Karte derselben Studie weiter
   * unten. Die Auftrags-Prämisse "das gibt es schon" war an der Live-Seite
   * widerlegt (weder klickbar noch fokussierbar) — das hier ist Neubau,
   * nicht Nachbesserung.
   *
   * ID-BASIERT, NICHT POSITIONSBASIERT: Ziel ist `#${studie.id}`
   * (`e0001`…), nicht "die dritte Karte". Sortiert STUDIEN künftig um oder
   * kommt eine sechste Arbeit dazu, bleibt der Sprung korrekt — dieselbe
   * Wurzel wie bei der Kanon-Zuordnung in Teil A.
   */
  const [aktiveStudie, setAktiveStudie] = useState(null);
  const letzterAusloeserRef = useRef(null);
  const schliessenRef = useRef(null);

  function oeffneUndSpringe(studie, ausloeserEl) {
    letzterAusloeserRef.current = ausloeserEl;
    setAktiveStudie(studie);
    const ziel = document.getElementById(studie.id);
    if (ziel) {
      ziel.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }

  function schließen() {
    setAktiveStudie(null);
    // FOKUS-RÜCKGABE: ohne das verliert ein Tastatur-Nutzer nach dem
    // Schließen die Position im Dokument — der Fokus fiele auf <body>
    // zurück. Rückgabe an genau das Element, das den Dialog geöffnet hat.
    // { preventScroll: true } ist PFLICHT: .focus() scrollt das Ziel sonst
    // in den sichtbaren Bereich und reißt den Nutzer von der Studien-Karte,
    // zu der gerade gesprungen wurde, zurück zur Fächer-Kachel — das
    // Sprung-Verhalten wäre dann beim Schließen wieder aufgehoben.
    letzterAusloeserRef.current?.focus({preventScroll: true});
  }

  // Escape schließt den Dialog — Idiom aus components/Aside.jsx übernommen
  // (AbortController statt manuellem removeEventListener).
  useEffect(() => {
    if (!aktiveStudie) return undefined;
    const controller = new AbortController();
    document.addEventListener(
      'keydown',
      (ev) => {
        if (ev.key === 'Escape') schließen();
      },
      {signal: controller.signal},
    );
    // Fokus IN den Dialog, sobald er steht — sonst bleibt der Tastatur-Fokus
    // auf der jetzt verdeckten Auslöser-Kachel stehen. preventScroll, damit
    // dieser Fokuswechsel die parallel laufende Sprung-Animation zur
    // Studien-Karte nicht unterbricht (der Knopf ist ohnehin fixiert und
    // damit immer im sichtbaren Bereich).
    schliessenRef.current?.focus({preventScroll: true});
    return () => controller.abort();
  }, [aktiveStudie]);

  return (
    <div className="qb-st qb-st-übersicht">
      <div className="qb-st-wrap">
        {/* BANNER — das Bild ist kein Schmuck, sondern der Beleg selbst.
            Gezeigt werden die echten Titelseiten aller Publikationen, nicht
            ein Stock-Motiv: die Profi-Praxis für Evidenz-Flächen ist, das
            Dokument zu zeigen statt eine Laborstimmung zu behaupten.
            WICHTIG: der Fächer rendert aus STUDIEN, nicht aus einer Liste im
            Markup. Die fünfte Arbeit (QiHome® Air) fehlte im Banner, WEIL die
            alte Fassung gar kein Bild hatte — eine handgepflegte Bildliste
            hätte denselben Fehler beim nächsten Zuwachs wiederholt. So ist
            Vollzähligkeit eine Eigenschaft der Datenquelle. */}
        <header className="qb-st-hero">
          <div className="qb-st-hero-text">
            <p className="qb-st-kicker">Belege statt Behauptungen</p>
            <h1>Wirkung an Zellkulturen gemessen, in Fachjournalen veröffentlicht</h1>
            <p>
              {/* Zwei Kategorien, nicht eine (STUDIEN_FAKTENBLATT.md): die
                  Kopfzeile nannte alle fünf „zellbiologisch", der Text weiter
                  unten trennt vier Zellstudien und eine Auswertung. */}
              {initialCap(anzahl)} Arbeiten zu{' '}
              <ProduktLinks produkte={produkte} />: {studienArten(STUDIEN)}.
              Alle haben wir bei einem Labor für zellbiologische Testsysteme in
              Auftrag gegeben, alle sind in Fachjournalen veröffentlicht. Jede
              Studie finden Sie hier in verständlicher Zusammenfassung, im
              vollständigen deutschen Text und als englisches Original-PDF.
            </p>
          </div>
          <div className="qb-st-hero-bild">
            <ul className="qb-st-hero-faecher" style={faecherVars(STUDIEN)}>
              {STUDIEN.map((s, i) => (
                <li key={s.id} style={kachelVars(s, i)}>
                  <button
                    type="button"
                    className="qb-st-hero-faecher-knopf"
                    aria-label={`Titelseite der Publikation „${s.eckdaten.titelOriginal}“ im ${s.eckdaten.journal} vergrößern und zur Studie springen`}
                    onClick={(ev) => oeffneUndSpringe(s, ev.currentTarget)}
                  >
                    <img
                      src={s.eckdaten.coverUrl}
                      alt={`Titelseite der Publikation „${s.eckdaten.titelOriginal}“ im ${s.eckdaten.journal}`}
                      width={s.eckdaten.coverMasse?.w}
                      height={s.eckdaten.coverMasse?.h}
                      loading="lazy"
                    />
                  </button>
                </li>
              ))}
            </ul>
            <p className="qb-st-hero-bildunter">
              Die Titelseiten der {anzahl} Publikationen, jede einzeln als
              Original-PDF abrufbar.
            </p>
          </div>
        </header>

        <section className="qb-st-sektion" id="studien" aria-labelledby="studien-titel">
          <h2 id="studien-titel">Die {anzahl} Publikationen</h2>
          <p className="qb-st-sektion-intro">
            Klicken Sie auf die Titelseite, um das Original-PDF zu öffnen, oder
            auf „Studie vollständig lesen“ für die deutsche Fassung mit allen
            Abbildungen und Messwerten.
          </p>

          <div className="qb-st-karten">
            {STUDIEN.map((s) => (
              <StudienKarte key={s.id} studie={s} kboxMax={kartenKboxMax} />
            ))}
          </div>

          {/* WEITERWEG NACH DEN ARBEITEN (Grossjob 20260925-GROSSJOB-seo-geo-
              bewertung-und-kritik-..., Segment s02). Diese Seite ist die
              stärkste indexierte Seite der Domain; die drei Zielseiten
              kannte Google am 2026-09-25 aus keinem einzigen Link. Der Absatz
              steht HINTER den Publikationen: erst der Beleg, dann der Weg zu
              den Menschen, die das Produkt tragen. „Belege und offene Fragen"
              ist derselbe Name wie im Menü „Mehr". */}
          <p className="qb-st-sektion-intro qb-st-weiterweg">
            Wie Kundinnen und Kunden die Produkte im Alltag erleben, lesen Sie
            in den <Link to="/pages/erfahrungen">Erfahrungen</Link> und in
            den <Link to="/pages/bewertungen">Qi Blanco Bewertungen</Link>. Was
            die{' '}
            {anzahl} Arbeiten belegen und wo die Forschung weitergeht, fasst{' '}
            <Link to="/pages/kritik">Belege und offene Fragen</Link> zusammen.
          </p>
        </section>

        <Evidenzstufe />

        <KundenstimmenUndBelege />

        <HrvMessreihe />

        {/* Seit 2026-10-07 steht die Frage „Gibt es unabhängige Studien zu
            Elektrosmog-Schutzprodukten?" ganz auf dieser Seite: ihre eigene
            Frageseite leitet per 301 auf diesen Anker (Job 20261007-seo-
            zusammenlegung-duenne-seiten-301-umsetzen). Die Antwort IST diese
            Seite; dazu kommt die Einordnung in die übrige Feldforschung
            (COSMOS, WHO-Übersicht, IARC). Text aus app/data/fragen.js. */}
        <FrageAbschnitt
          seite={seiteFuer(SCHUTZFRAGE_SLUG)}
          klassen={{abschnitt: 'qb-st-sektion', inhalt: 'qb-st-frage'}}
          {...(schutzfrage ? STUDIEN_SCHUTZFRAGE : {})}
        />

        <section
          className="qb-st-sektion"
          id="weiterfuehrend"
          aria-labelledby="weiterfuehrend-titel"
        >
          <h2 id="weiterfuehrend-titel">Weitere Fachartikel zum Thema Gesundheit</h2>
          <div className="qb-st-verwandt-grid">
            {WEITERFUEHREND.map((a) => (
              <Link key={a.pfad} to={a.pfad} className="qb-st-verwandt-karte">
                <span className="qb-st-verwandt-kicker">{a.frage}</span>
                <strong>{a.titel}</strong>
                <span className="qb-st-verwandt-text">{a.text}</span>
              </Link>
            ))}
          </div>
          {/* WEG IN DIE BLOG-UEBERSICHT (Segment s04 des Grossjobs
            20260925-GROSSJOB-neue-seiten-kommen-bei-google-nicht-an-
            indexierung-und-soll). Die acht Karten oben sind ein fester
            Ausschnitt; neuere Beiträge erreicht man von hier sonst nicht.
            Die Übersicht /blogs/wissen hatte am 2026-09-25 von KEINER
            indexierten Seite einen Link aus dem Inhalt, nur aus Kopf und
            Fuß, und Google kannte sie nicht. Linktext = Name im Fußmenü.
            Bauform `qb-st-weiterweg`, null Zeilen CSS.
            Wache: homepage-bauer/pruefungen/probe_blog_wege__20260925.py */}
          <p
            className="qb-st-sektion-intro qb-st-weiterweg"
            data-qb-weg="wissens-magazin"
          >
            Alle Fachartikel, auch die jüngsten, finden Sie im{' '}
            <Link to="/blogs/wissen">Wissens-Magazin</Link>.
          </p>
        </section>

        <section className="qb-st-sektion" aria-labelledby="produkte-titel">
          <h2 id="produkte-titel">Die untersuchten Produkte</h2>
          <div className="qb-st-verwandt-grid">
            {produkte.map((p) => (
              <Link key={p.name} to={p.pfad} className="qb-st-verwandt-karte">
                <span className="qb-st-verwandt-kicker">
                  Untersucht in {p.anzahl} {p.anzahl === 1 ? 'Studie' : 'Studien'}
                </span>
                <strong>{p.name}</strong>
                <span className="qb-st-verwandt-text">{p.text}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* LIGHTBOX (Teil B2/B3). role=dialog + aria-modal folgt dem
          Bestands-Muster aus components/Aside.jsx — hier zusätzlich mit
          Fokus-Falle (Tab bleibt im Dialog) und Fokus-Rückgabe beim
          Schließen, was Aside.jsx noch nicht mitbringt. Schließen geht
          DREIFACH: Escape (Effekt oben), Klick auf den Hintergrund, Klick
          auf das ×-Symbol — "auf Mobilgeräten darf man nie feststecken". */}
      {aktiveStudie ? (
        // Fokus-Falle des ARIA-Dialog-Musters: der Tastatur-Handler gehört
        // auf den Dialog-Container, damit Tab/Shift+Tab beim Rand umlaufen
        // statt in die dahinterliegende Seite zu wandern. Der Container
        // selbst bleibt unfokussierbar (kein tabIndex) — nur seine echten
        // interaktiven Kinder (Knopf, Link) sind Ziel der Falle.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <div
          className="qb-st-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Titelseite „${aktiveStudie.eckdaten.titelOriginal}“`}
          onKeyDown={(ev) => {
            // FOKUS-FALLE: Tab/Shift+Tab kreisen zwischen den zwei
            // fokussierbaren Elementen des Dialogs (Schließen-Knopf,
            // Original-PDF-Link), statt in die verdeckte Seite zu wandern.
            // tabIndex=-1-Elemente (der großflächige Hintergrund-Knopf)
            // sind bewusst ausgeschlossen: er ist per Klick/Touch bedienbar,
            // aber ohne sichtbaren Fokus-Ring — in der Tab-Reihenfolge wäre
            // er eine unsichtbare Falle für Tastatur-Nutzer.
            if (ev.key !== 'Tab') return;
            const fokussierbar = Array.from(
              ev.currentTarget.querySelectorAll('button, a[href]'),
            ).filter((el) => el.tabIndex !== -1);
            if (fokussierbar.length === 0) return;
            const erster = fokussierbar[0];
            const letzter = fokussierbar[fokussierbar.length - 1];
            if (ev.shiftKey && document.activeElement === erster) {
              ev.preventDefault();
              letzter.focus();
            } else if (!ev.shiftKey && document.activeElement === letzter) {
              ev.preventDefault();
              erster.focus();
            }
          }}
        >
          <button
            type="button"
            className="qb-st-lightbox-hintergrund"
            aria-label="Schließen"
            tabIndex={-1}
            onClick={schließen}
          />
          <div className="qb-st-lightbox-inhalt">
            <button
              type="button"
              className="qb-st-lightbox-close"
              aria-label="Schließen"
              ref={schliessenRef}
              onClick={schließen}
            >
              ×
            </button>
            <img
              src={aktiveStudie.eckdaten.coverUrl}
              alt={`Titelseite der Publikation „${aktiveStudie.eckdaten.titelOriginal}“ im ${aktiveStudie.eckdaten.journal}`}
              width={aktiveStudie.eckdaten.coverMasse?.w}
              height={aktiveStudie.eckdaten.coverMasse?.h}
            />
            <a
              className="qb-st-btn qb-st-lightbox-pdf"
              href={aktiveStudie.eckdaten.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Original-PDF (öffnet im neuen Tab)
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * DIE EVIDENZSTUFE DER STUDIEN — GEKÜRZT, WÄRMER, UND DIREKT UNTER DEN STUDIEN.
 *
 * HERKUNFT: Christians Durchgang am Abend des 2026-09-18, woertlich: „Diesen
 * Bereich hängen wir doch als Text direkt unter die Studien, glaube der kommt
 * bei GEO sehr gut an." Und: „Könnte man das noch etwas freundlicher für uns
 * formulieren? Das wirkt so kalt und abwertend unserer Leistung gegenueber. Und
 * es bitte unterhalb der 5 Studien, direkt oberhalb der HRV-Messung einpflegen."
 * (Job 20260918-evidenzblock-gekürzt-unter-die-studien-setzen.)
 *
 * WARUM ER AM SELBEN TAG ERST FORT WAR: Job 20260918-studienseite-vier-
 * änderungen-aus-christians-durchgang (PR #510) hat ihn ersatzlos gestrichen.
 * Christian hat die Entscheidung danach revidiert und die Stelle neu bestimmt.
 * Die jüngere Anweisung gilt — das ist keine Rücknahme jenes Jobs, seine drei
 * anderen Aenderungen stehen unverändert.
 *
 * WARUM ALS TEXT UND NICHT ALS AUFKLAPPELEMENT: was zugeklappt ist, wird von
 * generativen Suchsystemen schlechter zitiert. Genau darum geht es hier.
 *
 * WARUM AN DIESER STELLE: unterhalb der fünf Publikationen und unmittelbar
 * oberhalb von „HRV-Messungen". Der Leser hat die Belege gesehen, bevor er ihre
 * Einordnung liest.
 *
 * WAS „freundlicher“ BEDEUTET UND WAS NICHT. Die alte Fassung zog fünfmal
 * dieselbe Grenze (nicht an Menschen · ohne Kontrollgruppe · ohne Verblindung ·
 * keine Aussage · muss nicht passieren). Umgeschrieben ist die BLICKRICHTUNG,
 * nicht der Inhalt: zuerst steht, was gemessen wurde, dann wer es finanziert
 * hat, zuletzt in EINEM Satz, wo die Messung endet. Drei Sätze sind gestrichen,
 * weil sie dasselbe sagen wie die Antwort auf „Gibt es eine Studie am
 * Menschen?" — sie fielen als Wiederholung, nicht als Aussage:
 *   1. „Eine kontrollierte klinische Studie am Menschen gibt es zu den
 *      Qi-Blanco-Geräten nicht." (Ende der Antwort)
 *   2. „Ein klinischer Wirknachweis am Menschen liegt für die Qi-Blanco-
 *      Geräte nicht vor." (Ende von „Wo die Messung endet")
 *   3. „Was im Labor an Zellen messbar ist, muss im Körper nicht passieren."
 *      (Ende der ersten Frage)
 * KEINE TATSACHE IST HINZUGEKOMMEN, WEGGEFALLEN ODER ABGESCHWÄCHT. Präklinisch
 * bleibt präklinisch, in vitro bleibt in vitro, 171 bleiben 171, „ohne
 * Kontrollgruppe" bleibt, „ein einzelnes Labor mit einem einzelnen Autor" bleibt,
 * und das „Nein." auf die Menschenstudien-Frage steht wortgleich am Anfang.
 * Die Finanzierung steht offen und ohne Beiwort — sie ist hier die Stärke.
 *
 * JEDER EINTRAG IST ISOLIERT VERSTÄNDLICH. Das ist kein Stil, sondern Mechanik:
 * ein RAG-System bewertet Abschnitte einzeln; ein Abschnitt, der mit „wie oben
 * beschrieben" beginnt, ist für eine KI-Antwort wertlos (GEO-Regel G03,
 * blog-redaktion/docs/KONZEPT.md, belegt aus arXiv 2311.09735). Deshalb steht in
 * jeder Antwort „Qi Blanco" ausgeschrieben statt eines Seitenverweises.
 *
 * ZAHLEN UND METHODEN sind 1:1 aus app/data/studien/e0001…e0005.json
 * übernommen; hier steht keine Zahl, die dort nicht steht.
 *
 * NUR BESTANDS-KLASSEN, KEINE NEUE CSS-ZEILE: qb-st-sektion, qb-st-antwort-text,
 * qb-st-eckdaten/-eckdatum und qb-st-liste stehen saemtlich in
 * app/styles/studien.css und tragen dort die Typo-, Abstands- und Farbtokens der
 * Seite. Ein eigener Block hätte einen zweiten Satz Werte eingeführt.
 */

/** Die Anzahl der Frage-Antwort-Paare. Soll-Zaehler gegen den stillen Verlust
 *  im Deny-Netz von app/lib/faq-schema.js — siehe pages.studien.jsx. */
export const EVIDENZSTUFE_SOLL = 3;

/**
 * DIE SICHTBARE ÜBERSCHRIFT DES ABSCHNITTS. Sie ist zugleich die erste Frage
 * des FAQPage-Schemas — eine Frage im Schema, die auf der Seite nicht steht,
 * wäre ein Regelverstoß.
 */
export const EVIDENZSTUFE_TITEL =
  'Auf welcher Evidenzstufe stehen diese Studien?';

/**
 * DIE ANTWORT AUF DIE ÜBERSCHRIFT — der Abschnitt, der als Ganzes zitierbar
 * sein soll. Er beantwortet die Frage vollständig, ohne eine andere Stelle der
 * Seite vorauszusetzen. Er beginnt mit dem, was vorliegt, nicht mit dem, was
 * fehlt.
 */
export const EVIDENZSTUFE_ANTWORT =
  'Zu den Qi-Blanco-Geräten liegen fünf veröffentlichte Arbeiten vor, alle ' +
  'präklinisch. Vier davon sind In-vitro-Studien: gemessen an Zellkulturen ' +
  'in der Laborschale, nicht an Menschen. Die fünfte wertet 171 freiwillige ' +
  'Erfahrungsberichte deskriptiv aus, ohne Kontrollgruppe und ohne ' +
  'Verblindung.';

/**
 * BEHAUPTUNG UND BELEG SICHTBAR GETRENNT. Jede Zeile nennt eine Eigenschaft der
 * Primärquellen, keine Wirkaussage. Die Reihenfolge ist die Vorgabe aus
 * Christians Bitte: erst was gemessen wurde, dann wer es finanziert hat, zuletzt
 * wo die Messung endet.
 */
export const EVIDENZSTUFE_ECKDATEN = [
  {
    label: 'Methode',
    text:
      'Vier In-vitro-Studien an Zellkulturen: humane Immunzellen (Zelllinie ' +
      'HL-60), kultivierte Darmzellen vom Schwein (Zelllinie IPEC-J2) und ' +
      'fünf weitere Zelltypen unter Wasserstoffperoxid. Dazu eine ' +
      'deskriptive Auswertung von 171 freiwilligen öffentlichen ' +
      'Erfahrungsberichten.',
  },
  {
    label: 'Labor und Jahr',
    text:
      'Alle fünf Arbeiten hat Qi Blanco bei einem Labor für zellbiologische ' +
      'Testsysteme in Auftrag gegeben. Erschienen 2021 bis 2026 im Japan Journal of ' +
      'Medicine, in Applied Cell Biology, in Advances in Bioengineering & ' +
      'Biomedical Science Research und in Neurodegenerative Diseases: Current ' +
      'Research.',
  },
  {
    label: 'Finanzierung',
    // Die Selbstnote zur ausstehenden Wiederholung steht hier NICHT, und das ist
    // eine menschliche Entscheidung, kein Versehen: Christian ließ sie am
    // 2026-08-15 ersatzlos streichen (Auftrag studien-selbstkritik-streichung-w33,
    // PR #214 da1058b). PR #385 brachte sie am 2026-09-12 maschinell und ohne
    // Auftrag zurück, in einer umformulierten Fassung, die den Substring-Vergleich
    // der Wache nicht auslöste. Wer sie wieder aufnehmen will, braucht dafür den
    // jüngeren Auftrag eines Menschen. Die zwei PRÜFBAREN Angaben bleiben —
    // jetzt im Aktiv, weil das Haus dazu steht, statt es geschehen zu lassen.
    text:
      'Qi Blanco hat die untersuchten Geräte gestellt und die Untersuchungen ' +
      'finanziert.',
  },
  {
    label: 'Wo die Messung endet',
    text:
      'An der Zellkultur. Aus einem gemessenen Effekt an Zellen in der ' +
      'Laborschale folgt keine Aussage über eine Wirkung im menschlichen ' +
      'Körper.',
  },
];

/**
 * ZWEI WEITERE FRAGEN, je eine Antwort, je isoliert verständlich. Zusammen mit
 * EVIDENZSTUFE_TITEL/-ANTWORT sind das die drei Paare des FAQPage-Schemas.
 */
export const EVIDENZSTUFE_FRAGEN = [
  {
    frage: 'Gibt es eine Studie am Menschen zu den Qi-Blanco-Geräten?',
    antwort:
      'Nein. Zu den Qi-Blanco-Geräten liegt keine kontrollierte klinische ' +
      'Studie am Menschen vor. Vier der fünf Publikationen sind ' +
      'In-vitro-Studien an Zellkulturen, die fünfte ist eine deskriptive ' +
      'Auswertung von 171 freiwilligen Erfahrungsberichten ohne ' +
      'Kontrollgruppe.',
  },
  {
    frage: 'Wer hat die Qi-Blanco-Studien durchgeführt und wer hat sie bezahlt?',
    // Hier stand bis zum 2026-09-19 als dritter Satz „Das steht auch in den
    // Publikationen." Christian ließ ihn ersatzlos streichen: der Satz davor
    // IST die Angabe, der Nachsatz verteidigte sie — und ein kurzer Rückverweis
    // auf die schon genannte Quelle ist das Muster, an dem Leser maschinell
    // geschriebenen Text erkennen. Die Angabe zu Geräten und Finanzierung
    // bleibt wortgleich. Wer den Nachsatz wieder aufnimmt, braucht dafür den
    // jüngeren Auftrag eines Menschen. Wache:
    // worker-pool/pruefungen/probe_studien_ohne_publikations_klammer__20260919.py
    antwort:
      'Alle fünf Arbeiten hat ein einzelnes Labor für zellbiologische ' +
      'Testsysteme durchgeführt, mit einem einzelnen Autor. Qi Blanco hat die untersuchten Geräte gestellt und die ' +
      'Untersuchungen finanziert.',
  },
];

/** Die drei Q&A-Paare in der Form, die app/lib/faq-schema.js erwartet.
 *  Quelle sind ausschließlich die Konstanten oben — keine zweite Textfassung. */
export function evidenzstufeSchemaItems() {
  return [
    {q: EVIDENZSTUFE_TITEL, a: EVIDENZSTUFE_ANTWORT},
    ...EVIDENZSTUFE_FRAGEN.map((f) => ({q: f.frage, a: f.antwort})),
  ];
}

/** Slug des Abschnitts aus app/data/fragen.js; zugleich der Anker, auf den die
 *  frühere Frageseite per 301 zeigt (app/lib/zusammenlegungen.js). */
export const SCHUTZFRAGE_SLUG = 'gibt-es-studien-zu-elektrosmog-schutz';

/**
 * DIE FRAGE NACH UNABHÄNGIGEN STUDIEN, IM WORTLAUT DER SUCHE (seit 21.10.2026).
 *
 * HERKUNFT: SEO-Maßnahme M-SP-20261017-studien des seo-managers (Job
 * seo-2026-w43-l26-studien-3fbe-sollseite-ohne-begriff-ohne-). Gemessen am
 * 21.10.2026: diese Seite steht für „qi blanco studien" auf Platz 3, für
 * „unabhängige studien elektrosmog schutz" außerhalb der Top 10. Der Abschnitt
 * stand schon da, aber unter „…Elektrosmog-Schutzprodukten?", mit einem
 * ersten Satz, der weder die Messung noch ihre Grenze nannte, und ohne Eintrag
 * im FAQPage-Schema.
 *
 * WAS SICH ÄNDERT: die Überschrift nimmt den Suchbegriff wörtlich auf, der
 * erste Satz beantwortet die Frage: was gemessen ist (Zellkulturen im
 * Mobilfunkfeld, mit und ohne Gerät), von wem (ein Labor in unserem
 * Auftrag) und wo die Grenze liegt (Labor, Auftrag; der zweite Satz:
 * keine kontrollierte Studie am Menschen). Er steht ohne Rückverweis, damit ein
 * Antwortsystem ihn allein zitieren kann (GEO-Regel G03).
 *
 * WARUM „ZWEI" UND NICHT „VIER": nur e0001 (Immunzellen) und e0002
 * (Darmbarriere), beide zum QiOne® 2 Pro, setzen Zellen einem Mobilfunkfeld
 * aus. e0003 (QiBracelet®) und e0005 (QiHome® Air) arbeiten mit
 * Wasserstoffperoxid; e0003 sagt selbst, dass es keinen Schutz vor Elektrosmog
 * untersucht (app/data/studien/e0003.json). Unter einer Überschrift zu
 * Elektrosmog-Schutz läse sich „vier Laborstudien" als vier Schutzstudien. So
 * stand es im ersten Entwurf; der adversariale Prüfer des Jobs hat es
 * widerlegt.
 *
 * WAS GLEICH BLEIBT: Titel und H1 der Seite (sie tragen „qi blanco studien"),
 * der übrige Abschnitt und der Datensatz in app/data/fragen.js.
 *
 * WIE ES LIVE GEHT: nur über die Fassung `pages.studien` in app/versionen
 * (Gewinnerschutz, Blue-Green). Diese Konstanten wirken erst, wenn die aktive
 * Routendatei `<StudienUebersicht schutzfrage />` rendert; der Rückweg ist
 * `gewinner-version umschalten --auf <Gewinnerfassung>`.
 */
export const STUDIEN_SCHUTZFRAGE = {
  frage: 'Gibt es unabhängige Studien zu Elektrosmog-Schutz?',
  antwort:
    'Zwei Laborstudien messen in unserem Auftrag, wie Zellkulturen im ' +
    'Mobilfunkfeld mit und ohne QiOne® 2 Pro ' +
    'reagieren. Eine kontrollierte Studie am Menschen gibt es nicht.',
};

/**
 * Das Frage-Antwort-Paar für das FAQPage-Schema der Seite: genau der sichtbare
 * Antworttext, keine zweite Fassung. Der Absatz danach („… fünf davon
 * betreffen unsere Produkte") bleibt bewusst draußen: allein zitiert, liest
 * er sich als fünf Schutzstudien. Fehlt der Datensatz, auf dem der Abschnitt
 * steht, `null`: die Route gibt dann kein unvollständiges Schema aus.
 */
export function schutzfrageSchemaItem() {
  if (!seiteFuer(SCHUTZFRAGE_SLUG)) return null;
  return {q: STUDIEN_SCHUTZFRAGE.frage, a: STUDIEN_SCHUTZFRAGE.antwort};
}

/**
 * EVIDENZSTUFE — als Text, unterhalb der fünf Studien, oberhalb der
 * HRV-Messungen. Die Überschriften sind unverändert; gekürzt und
 * umgeschrieben ist allein der Fließtext (siehe Kopf oben).
 */
function Evidenzstufe() {
  return (
    <section
      className="qb-st-sektion"
      id="evidenzstufe"
      aria-labelledby="evidenzstufe-titel"
    >
      <h2 id="evidenzstufe-titel">{EVIDENZSTUFE_TITEL}</h2>
      <p className="qb-st-antwort-text">{EVIDENZSTUFE_ANTWORT}</p>

      <dl className="qb-st-eckdaten">
        {EVIDENZSTUFE_ECKDATEN.map((e) => (
          <div className="qb-st-eckdatum" key={e.label}>
            <dt>{e.label}</dt>
            <dd>{e.text}</dd>
          </div>
        ))}
      </dl>

      <div className="qb-st-liste">
        {EVIDENZSTUFE_FRAGEN.map((f) => (
          <div key={f.frage}>
            <h3>{f.frage}</h3>
            <p className="qb-st-karte-text">{f.antwort}</p>
          </div>
        ))}
      </div>

      {/* WEITERWEG DORT, WO DIE MESSUNG ENDET (Grossjob 20260925-GROSSJOB-
          neue-seiten-kommen-bei-google-nicht-an-indexierung-und-soll, Segment
          s03). Am 2026-09-25 verlinkte keine von Google indexierte Seite die
          Hypothesen oder „Warum es Qi Blanco gibt" aus dem Inhalt; Google
          kannte beide nur aus der Sitemap und hatte sie nach 13 Tagen nicht
          gelesen. Diese Seite ist die stärkste der Domain. Der Absatz steht
          AUSSERHALB der Schema-Konstanten oben: das FAQPage-Schema bleibt
          unverändert. Linktext = Name der Zielseite. Bauform und Farbe von
          `qb-st-weiterweg` (s02 des Schwester-Grossjobs), null Zeilen CSS.
          Wache: homepage-bauer/pruefungen/probe_neue_seiten_inhaltslinks__20260925.py */}
      <p
        className="qb-st-sektion-intro qb-st-weiterweg"
        data-qb-weg="wirkmodell"
      >
        Unser Erklärungsmodell für diese Messwerte steht in den{' '}
        <Link to="/pages/hypothesen">Hypothesen</Link>: sechs Annahmen, jede
        mit dem, was für sie spricht und was noch offen ist. Die Absicht hinter
        dem Unternehmen erzählt Christian Bernd Bauer in{' '}
        <Link to="/pages/warum-qi-blanco">Warum es Qi Blanco gibt</Link>.
      </p>
    </section>
  );
}

function StudienKarte({studie, kboxMax = 1}) {
  const e = studie.eckdaten;
  const laie = studie.laienSummary || {};
  const jahr = (e.veroeffentlicht || '').slice(0, 4);

  return (
    /* AUFBAU (Desktop): EINE Karte je Zeile, Titelseite groß links, Text
       rechts. Der Vorgänger stellte die Karten nebeneinander
       (auto-fit/minmax) — bei fünf Karten wurde die Titelseite dabei auf
       96px gequetscht und war als Bild nicht mehr lesbar. Untereinander
       trägt jede Karte ihre Grafik in voller Größe.
       Warum überhaupt gestapelt: für Evidenz-Listen, die der Leser
       VERGLEICHT, schlägt die Zeilenform das Kachelraster — die Merkmale
       stehen dann bei jeder Studie an derselben Stelle untereinander. */
    <article className="qb-st-karte" id={studie.id} tabIndex={-1}>
      <a
        className="qb-st-karte-cover qb-st-karte-cover--norm"
        style={karteCoverVars(studie, kboxMax)}
        href={e.pdfUrl}
        target="_blank"
        rel="noopener noreferrer"
        title="Original-Publikation als PDF öffnen (neuer Tab)"
      >
        <img
          src={e.coverUrl}
          alt={`Titelseite der Publikation „${e.titelOriginal}“ im ${e.journal}`}
          width="300"
          height="388"
          loading="lazy"
        />
      </a>

      {/* Diese Spalte MUSS eine Klasse tragen. Ohne sie galt der Vorgabewert
          `min-width: auto` und die Spalte konnte nicht schmaler werden als ihr
          laengstes Wort — bei den deutschen Komposita (Darmepithelzellen,
          Nutzererfahrungen, Zellregeneration) lief sie deshalb aus dem Rahmen.
          Der Vertrag gilt im Grid genauso wie vorher im Flex-Kopf und steht
          in studien.css unter .qb-st-karte-inhalt. */}
      <div className="qb-st-karte-inhalt">
        <h3 className="qb-st-karte-titel">
          <Link to={studienPfad(studie.slug)}>{studie.seo.h1}</Link>
        </h3>
        <p className="qb-st-karte-meta">
          {e.journal}
          {jahr ? ` · ${jahr}` : ''} · {e.produkt}
        </p>
        <p className="qb-st-karte-text">{laie.antwort}</p>
        {laie.punkte?.[0] ? (
          <span className="qb-st-karte-zahl">{laie.punkte[0]}</span>
        ) : null}
        <div className="qb-st-karte-links">
          <Link className="qb-st-btn" to={studienPfad(studie.slug)}>
            Studie vollständig lesen
          </Link>
          <a
            className="qb-st-btn qb-st-btn-flach"
            href={e.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Original-PDF (öffnet im neuen Tab)
          </a>
        </div>
      </div>
    </article>
  );
}

/**
 * KUNDENSTIMMEN UND BELEGE (2026-09-26, Job 20260926-serp-test-m03-
 * bewertung-studien-abschnitt-kundenstimmen, Christian 2026-09-25: „für
 * ‚Bewertung' die Studienseite, dort ein klar benannter Abschnitt zu
 * Kundenstimmen und Belegen").
 *
 * WARUM HIER: bei der Suche „Qi Blanco Bewertung" zeigt Google von dieser
 * Domain allein /pages/studien (Zensus 2026-09-25, organisch Platz 8). Wer so
 * sucht, will zwei Dinge wissen: taugt es, und ist das belegt. Den zweiten
 * Teil beantwortet die Seite schon; dieser Abschnitt ergänzt den ersten.
 *
 * DIE NOTE IST NIE EIN LITERAL. `g` ist dieselbe useGoogleRating()-Variable,
 * aus der das Widget (ReputonWidget.jsx) und der Note-Satz der
 * Bewertungsseite (BewertungenSeite.jsx, PR #637) rechnen. `noteSatz` unten
 * spiegelt die Satzform von dort wortgleich; importiert wird sie nicht, weil
 * das Studien-Bundle sonst den ganzen Bewertungsblock mitschleppt. Fällt der
 * Feed auf den Fallback, entfallen Note-Satz UND Herkunftssatz: ein „Stand"
 * neben dem letzten bekannten Wert eines früheren Tages wäre falsch.
 *
 * DER HERKUNFTSSATZ WIRD IMPORTIERT, NICHT ABGESCHRIEBEN: zwei eigene Seiten
 * sagen über dieselben Rezensionen dasselbe, und eine Änderung dort zieht hier
 * mit (BEWERTUNGEN_SEITE.herkunft.absaetze[0]).
 *
 * ABGRENZUNG (homepage-bauer/konzepte/abgrenzung-flaechen.json, regel_1 bis
 * regel_3): keine einzelne Rezension und kein Video im Wortlaut. Note, Anzahl
 * und der Weg zu den Erfahrungen genügen; die Stimmen selbst stehen auf ihren Flächen.
 * Keine Sterne-Auszeichnung (aggregateRating): die Note ist eine Aussage über
 * das Unternehmen und steht als Satz im Text.
 *
 * NUR BESTANDS-KLASSEN, NULL ZEILEN CSS: qb-st-sektion, qb-st-antwort-text,
 * qb-st-karte-text und qb-st-verwandt-grid/-karte tragen in studien.css
 * schon die Typo-, Abstands- und Farbtokens der Seite.
 */
function noteSatz(g, ausgeliefert) {
  if (!g || g.source === 'fallback') return '';
  if (typeof g.value !== 'number' || typeof g.total !== 'number') return '';
  const tag = tagLang(ausgeliefert);
  return (
    `Qi Blanco steht bei Google auf ${g.komma} von 5 Sternen aus ${g.total} Rezensionen` +
    (tag ? `, Stand ${tag}.` : '.')
  );
}

export const KUNDENSTIMMEN_TITEL = 'Kundenstimmen und Belege';

/* Die Karte „Google-Rezensionen" auf /pages/bewertungen ist ersatzlos
   entfernt (CHRISTIAN 2026-09-28 KEIN WEGLINK: „Das muss überall entfernt
   werden und nicht wieder hingebaut werden."). Der Textlink im Abschnitt
   „Wege" oben bleibt: diese Seite ist eine Hub-Seite, über die
   /pages/bewertungen ab jetzt gefunden wird. */
const KUNDENSTIMMEN_WEGE = [
  {
    pfad: '/pages/erfahrungen',
    kicker: 'Im eigenen Video',
    titel: 'Menschen erzählen',
    text: 'Kundinnen und Kunden berichten, was sie im Alltag gemerkt haben.',
  },
];

function KundenstimmenUndBelege() {
  const g = useGoogleRating();
  const daten = useLoaderData();
  const satz = noteSatz(g, daten?.ausgeliefert);
  const invitro = zahlwort(anzahlNachArt('in-vitro'));
  return (
    <section
      className="qb-st-sektion"
      id="kundenstimmen"
      aria-labelledby="kundenstimmen-titel"
      data-section="studien-kundenstimmen"
    >
      <h2 id="kundenstimmen-titel">{KUNDENSTIMMEN_TITEL}</h2>
      {satz ? (
        <p className="qb-st-antwort-text">
          <span data-note-satz="google">{satz}</span>{' '}
          {BEWERTUNGEN_SEITE.herkunft.absaetze[0]}
        </p>
      ) : null}
      <p className="qb-st-karte-text">
        In {invitro} Laborstudien zeigten Zellkulturen neben einem
        Qi-Blanco-Gerät unter Handystrahlung oder chemischem Stress bessere
        Messwerte als Vergleichskulturen ohne Gerät. Eine weitere Arbeit wertet
        171 Erfahrungsberichte aus; am häufigsten nennen sie mehr Ruhe und
        tieferen Schlaf. Gemessen wurde an Zellen in der Laborschale, und was
        Menschen im Alltag bemerken, erzählen sie selbst.
      </p>
      <div className="qb-st-verwandt-grid" data-qb-weg="kundenstimmen">
        {KUNDENSTIMMEN_WEGE.map((w) => (
          <Link key={w.pfad} to={w.pfad} className="qb-st-verwandt-karte">
            <span className="qb-st-verwandt-kicker">{w.kicker}</span>
            <strong>{w.titel}</strong>
            <span className="qb-st-verwandt-text">{w.text}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * Die HRV-Messreihe — unverändert übernommen aus der Vorgaengerseite, nur in
 * das Token-System der Sektion überfuehrt. Inhaltlich identisch: dieselben
 * Messungen, dieselben Bilder, dieselben Zahlen, dieselbe Anmerkung am Ende.
 * Neu ist ausschließlich die Überschrift-Ebene, die klarstellt, dass dies
 * KEINE der Publikationen ist. Die Anzahl im Hinweistext kommt aus den Daten:
 * genau dieser Satz wäre beim Ergänzen der fuenften Studie still falsch
 * geworden — und er ist der inhaltlich wichtigste der Seite, weil er die
 * hausinterne Messreihe von den Fachpublikationen trennt.
 */
function HrvMessreihe() {
  const rang = [
    {
      lage: ['Messung 1: Start', 'Stressor: inaktiv', 'Qi Blanco Systeme: inaktiv'],
      src: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/diagram_1-1-1024x883.jpg_1.webp?v=1667543752',
      alt: 'Rangdiagramm der HRV-Messung 1 ohne Stressor und ohne Qi Blanco System',
      bild: 'biol. HRV-Alter (Kurzzeit-HRV): 56 Jahre',
    },
    {
      lage: ['Messung 2: nach 13 min', 'Stressor: aktiv', 'Qi Blanco Systeme: inaktiv'],
      src: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/diagram_2-1-1024x883.jpg_1.webp?v=1667543774',
      alt: 'Rangdiagramm der HRV-Messung 2 mit aktivem WLAN-Stressor, ohne Qi Blanco System',
      bild: 'biol. HRV-Alter (Kurzzeit-HRV): 61 Jahre',
    },
    {
      lage: ['Messung 7: nach 60 min', 'Stressor: aktiv', 'Qi Blanco Systeme: aktiv'],
      src: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/diagram_3-1-1024x883.jpg_1.webp?v=1667543810',
      alt: 'Rangdiagramm der HRV-Messung 7 mit aktivem Stressor und aktivem Qi Blanco System',
      bild: 'biol. HRV-Alter (Kurzzeit-HRV): 47 Jahre',
    },
  ];
  const ans = [
    {
      lage: ['Messung 1: Start', 'Stressor: inaktiv', 'Qi Blanco Systeme: inaktiv'],
      src: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/ANS_1.png_1.webp?v=1667543906',
      alt: 'ANS-Status der Messung 1 ohne Stressor',
    },
    {
      lage: ['Messung 2: nach 13 min', 'Stressor: aktiv', 'Qi Blanco Systeme: inaktiv'],
      src: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/ANS_2.png_1.webp?v=1667543930',
      alt: 'ANS-Status der Messung 2 mit aktivem Stressor',
    },
    {
      lage: ['Messung 7: nach 60 min', 'Stressor: aktiv', 'Qi Blanco Systeme: aktiv'],
      src: 'https://cdn.shopify.com/s/files/1/0279/3095/1750/files/ANS_3.png_1.webp?v=1667543973',
      alt: 'ANS-Status der Messung 7 mit aktivem Stressor und aktivem Qi Blanco System',
    },
  ];

  return (
    <section className="qb-st-sektion" id="hrv" aria-labelledby="hrv-titel">
      <h2 id="hrv-titel">HRV-Messungen</h2>
      <p className="qb-st-sektion-intro">
        <strong>Hinweis zur Einordnung:</strong> Die folgende Messreihe ist
        eine eigene Versuchsreihe an zwei Probanden und gehört <em>nicht</em>{' '}
        zu den {zahlwort(STUDIEN.length)} Fachpublikationen. Sie ist nicht
        peer-reviewed und versteht sich als Einzelnachweis.
      </p>

      <div className="qb-st-volltext">
        <p>
          Nachfolgend ist eine Versuchsreihe bzgl. der Einwirkungen von Qi Blanco
          Systemen auf Probanden dargestellt. Die Auswirkungen auf das vegetative
          Nervensystem sind durch die Herzratenvariabilitätsmessungen [HRV], ein
          hochauflösendes Elektrokardiogramm [EKG], dargestellt.
        </p>
        <p>
          Die HRV-Messung gibt ein „biologisches HRV-Alter“ aus, das das Alter
          des Körpers im Vergleich zum Durchschnittsmenschen widerspiegelt.
          Insgesamt wurden pro Proband 7 HRV-Messungen durchgeführt. Grafisch
          dargestellt sind folgende 3 Messungen:
        </p>
        <ul>
          <li>
            1. Messung: Verhalten des Körpers ohne zusätzlichen Stressor oder Qi
            Blanco Systemen
          </li>
          <li>2. Messung: Verhalten des Körpers mit einem zusätzlichen Stressor</li>
          <li>
            7. Messung: Verhalten des Körpers nach 1 Stunde Einwirkung durch den
            Stressor; Qi Blanco Systeme sind aktiv
          </li>
        </ul>

        <h3>1. Rangdiagramm</h3>
        <div className="qb-st-hrv-grid">
          {rang.map((m, i) => (
            <figure key={i} className="qb-st-hrv-bild">
              <img src={m.src} alt={m.alt} loading="lazy" />
              <figcaption>
                {m.lage.map((z, j) => (
                  <span key={j}>
                    {z}
                    <br />
                  </span>
                ))}
                <strong>{m.bild}</strong>
              </figcaption>
            </figure>
          ))}
        </div>
        <p>
          Trotz WLAN-Signals (Stressor) aus einer Entfernung &lt; 1 m sank bei
          der Aktivierung der Qi Blanco Systeme das biol. HRV-Alter um 14 Jahre.
          Dies entspricht einer Reduktion um 23 % (Messung 2 / Messung 7).
        </p>

        <h3>2. Autonomes Nervensystem [ANS] Status</h3>
        <div className="qb-st-hrv-grid">
          {ans.map((m, i) => (
            <figure key={i} className="qb-st-hrv-bild">
              <img src={m.src} alt={m.alt} loading="lazy" />
              <figcaption>
                {m.lage.map((z, j) => (
                  <span key={j}>
                    {z}
                    <br />
                  </span>
                ))}
              </figcaption>
            </figure>
          ))}
        </div>
        <p>
          Der ANS-Status verbessert sich im Vergleich zum Ausgangszustand, trotz
          Stressor, bei aktiven Qi Blanco Systemen um 20 %.
        </p>

        <h3>3. Versuchsaufbau</h3>
        <p>
          <strong>3.1 Getestete Produkte:</strong>
          <br />
          3.1.1) Qi Blanco – QiOne endless
          <br />
          3.1.2) Qi Blanco – QiOne Master Prototyp
        </p>
        <p>
          <strong>3.2 Messequipment:</strong>
          <br />
          3.2.1) HF Hochfrequenz-Analyser: 59B-HF Analyser Gigahertz Solutions –
          27 MHz – 25 000 MHz
          <br />
          3.2.2) HRV-Messgerät: HRV-Scanner standard Professional – Software
          Version 3.02.05
        </p>
        <p>
          <strong>3.3 Stressor:</strong>
          <br />
          WLAN-Router: NETGEAR WG602 – 54 Mbps / IEEE 802.11b/g / 2,412–2,472 GHz
          | Strahlungsintensität: &gt;20,00 µW/m² – befindet sich ca. 1 m Abstand
          auf Herzhöhe des Probanden.
        </p>

        <h3>4. Versuchsablauf</h3>
        <p>
          Durchgeführt wurden insgesamt 7 Messungen. Testproband: männlich, 32
          Jahre alt; Versuchsdauer: 1:11 h
        </p>
        <figure className="qb-st-hrv-bild">
          <img
            src="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/Strahlung_Messung-1024x357.png_1_600x600.webp?v=1667544462"
            alt="Zeitverlauf des Versuchsablaufs der HRV-Messreihe über sieben Messungen"
            loading="lazy"
          />
        </figure>
        <p>
          Während der 1. Messung waren weder der Stressor noch die Qi Blanco
          Systeme im Einsatz. Der Stressor wurde ab der 2. Messung angeschaltet
          und kontinuierlich bis zur 7. Messung eingesetzt. Die Qi Blanco Systeme
          wurden während der 3., 4., 5. und 7. Messung eingesetzt.
        </p>

        <h3>5. Validierung</h3>
        <p>Testproband: männlich, 43 Jahre alt; Versuchsdauer: 1:40 h</p>
        <figure className="qb-st-hrv-bild">
          <img
            src="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/Strahlung_Messung_Validierung-1024x357.png_1_600x600.webp?v=1667544595"
            alt="Zeitverlauf der Validierungsmessung am zweiten Probanden"
            loading="lazy"
          />
        </figure>
        <p>
          <strong>Merkmale der Validierung:</strong>
        </p>
        <ol>
          <li>
            Die geringe HF-Band Funktion steigt kontinuierlich über die
            Versuchsdauer, bis sie ein Normalniveau von ca. 250 ms² erreicht.
          </li>
          <li>
            Die Deaktivierung der Qi Blanco Systeme in Versuchsreihe 6 zeigt in
            beiden Fällen einen sprungartigen Anstieg der Körperaktivitäten.
          </li>
          <li>
            Die Aktivierung des Stressors ist deutlich in den Aufzeichnungen zu
            erkennen. Der Körper wird stark beansprucht.
          </li>
          <li>
            Mit aktiven Qi Blanco Systemen verbessern sich die Körperfunktionen
            mit zunehmender Einwirkdauer.
          </li>
        </ol>
        <p>Die Validierung ist somit erfolgreich.</p>

        <h3>6. Weiterführende Messungen</h3>
        <p>Testproband: männlich, 32 Jahre alt; Versuchsdauer: 2:29 h</p>
        <figure className="qb-st-hrv-bild">
          <img
            src="https://cdn.shopify.com/s/files/1/0279/3095/1750/files/Strahlung_WeitereMessung-1024x319.png_1_600x600.webp?v=1667544753"
            alt="Zeitverlauf der weiterführenden HRV-Messungen über 2:29 Stunden"
            loading="lazy"
          />
        </figure>

        <h3>Anmerkung zu den Versuchen</h3>
        <p>
          Für weitere Fragen stehen wir unter{' '}
          <a href="mailto:info@qiblanco.com">info@qiblanco.com</a> zur Verfügung.
        </p>
        <p>
          Wir möchten darauf hinweisen, dass es sich hierbei um Einzelnachweise
          handelt. Jeder Mensch ist unterschiedlich und die jeweiligen
          Auswirkungen dadurch individuell. Die hier dargestellten Versuche
          dienen der Möglichkeit, die Auswirkungen der Qi Blanco® Systeme auf den
          menschlichen Körper qualitativ einstufen zu können.
        </p>
      </div>
    </section>
  );
}
