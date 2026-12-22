import {AbsichtText} from '~/components/campaign/AbsichtText';
import {ABSENDER} from '~/data/absicht';
import {
  ABGRENZUNG,
  BEWUSSTSEIN,
  GESCHICHTE,
  HYPOTHESEN,
  KETTE,
  STAND,
} from '~/data/hypothesen';
import {
  QUELLEN,
  QUELLENART,
  QUELLEN_NACH_ID,
  VIDEOS,
} from '~/data/hypothesen-quellen';
import {YoutubeTimestamp} from '~/components/reusables/YoutubeTimestamp';

/**
 * /pages/hypothesen — die Modell-Fläche.
 *
 * ABGRENZUNG ZU /pages/kritik, und sie ist der Wert dieser beiden Seiten:
 *   kritik     = das ist gemessen, das nicht, mehr behaupten wir nicht.
 *   hypothesen = das ist unser Modell, das spricht dafür, das dagegen,
 *                und hier sind die Quellen.
 * Die Erkennungsfrage im Zweifel: fängt diese Seite an, etwas als BELEGT
 * darzustellen, was eine Annahme ist, ist sie die falsche Seite geworden.
 *
 * „HYPOTHESE" IST DIE ÜBERSCHRIFT, NICHT DAS KLEINGEDRUCKTE. Die Seite
 * entschuldigt sich nirgends dafür, ein Modell zu sein — sie erklärt es und
 * benennt seine Grenzen selbst. Der Befund aus einer fremden Arbeit bleibt im
 * Wortlaut stehen, auch der Gold-Befund in h3.
 *
 * WAS SEIT 2026-09-19 NICHT MEHR GEHT (Christian, wörtlich: „das braucht ein
 * Updaten für unsere Chancen, nicht für unsere Niederlage"): eine Überschrift,
 * die den Vorbehalt trägt statt der Sache. Deshalb heißt das Feld jetzt „Was
 * offen ist" und nicht „Was dagegen spricht", und die Grenze (`bedeutetNicht`)
 * steht als EINE ruhige Zeile statt als zweiter Absatz mit eigenem Fettdruck.
 * Eine Abgrenzung wirkt einmal; sechsmal wiederholt wird sie zur Botschaft.
 * Was hier NICHT passiert ist: ein Quellenbefund wurde nicht entfernt und
 * nicht abgeschwächt — gestrichen sind ausschließlich Urteile über uns selbst.
 *
 * AUFBAU — die Reihenfolge ist eine Entscheidung:
 *   1. Geschichte      warum es das gibt (Christians Worte, unverändert)
 *   2. Abgrenzung      was diese Seite ist und was nicht — im Kopf, nicht im Fuß
 *   3. Hypothesen      sechs Glieder, je vier Felder, als Kette von stark nach schwach
 *   4. Kette           wo sie hält und wo sie reißt
 *   5. Videos          mit Einordnung, nie nackt eingebettet
 *   6. Quellen         alle, je mit Reichweite und „sagt nichts über uns"
 *   7. Bewusstsein     Christians eigene Sicht, baulich getrennt, ohne Quellen
 *
 * KEIN KAUFKNOPF, KEIN PRODUKTBILD, KEIN PREIS. Wer ein Modell prüfen will,
 * will nicht verkauft bekommen; ein Kaufweg hier würde die Seite zu genau der
 * Werbefläche machen, als die ein Kritiker sie ohnehin lesen will. Ausgehende
 * Links gehen auf /pages/kritik, /pages/studien und /pages/superhuman.
 *
 * SPRACHE: der Shop duzt, durchgehend. Echte Umlaute (Hausregel für
 * kundensichtbaren Web-Content).
 *
 * KEIN LOADER: der Inhalt sind zwei committete Datenmodule (app/data/
 * hypothesen.js, app/data/hypothesen-quellen.js). Oxygen läuft am Edge und
 * kann shared-state zur Laufzeit nicht lesen — dieselbe Bauform wie
 * /pages/kritik und /pages/erfahrungen.
 */
export function HypothesenSeite() {
  return (
    <div className="hyp">
      {/* ---------------------------------------------------------------- 1 */}
      <section className="hyp__kopf" data-section="hyp-kopf">
        <div className="hyp__inhalt">
          <p className="hyp__vorspann">Qi Blanco: unsere Hypothesen</p>
          {/* KEINE NOTE IM ETIKETT (2026-10-06, Job 20261006-hypothesen-
              titel-selbstbenotung-und-metatext-kern-prio45). Christian
              bestellte am 2026-09-11 das Modell „mit Stärken und Schwächen“:
              gemeint ist der INHALT, je Hypothese „Was dafür spricht“ und
              „Was offen ist“. Der stand schon da und bleibt. Die Überschrift
              trug dieselbe Formel als Note, und seine Frage vom 06.10. („steht
              da also nichts mehr, was uns selbst beleidigt oder klein macht?“)
              ist der Maßstab für das Etikett. Der Vorspann darüber ist sein
              Wortlaut und bleibt. */}
          <h1>Unser Wirkmodell, Annahme für Annahme</h1>
          <p className="hyp__lead">
            Das hier ist das Modell, nach dem wir bauen: sechs Annahmen, die
            aufeinander aufbauen. Zu jeder steht, was dafür spricht, was sie
            für unser Produkt bedeutet und was daran noch offen ist. Jede
            Quelle liegt uns im Volltext vor, und wo wir selbst gemessen
            haben, steht es dabei.
          </p>

          <ul className="hyp__abgrenzung">
            {ABGRENZUNG.map((a) => (
              <li key={a.titel}>
                <strong>{a.titel}.</strong> {a.text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------ Einstiegsfrage */}
      {/* DIE FRAGE DER SUCHENDEN, ALS ANNAHME BEANTWORTET (2026-11-10, Grossjob
          seo-2026-w43-l26-hypothesen-aef6, Maßnahme M-SP-20261017-hypothesen,
          Konzept claude-jobs/<jid>/KONZEPT.md Abschnitt 1a). Die Seite trug
          das Wort der Suchenden („Schutz gegen Elektrosmog“) bis dahin in
          keiner Überschrift. Diese Sektion steht NACH dem Kopf: h1, Lead und
          die vier Abgrenzungs-Notizen rahmen die Antwort als Modell, nicht als
          Befund (Auflage aus seo-manager/conf/sollseiten-begriffe.yaml). Der
          Text folgt dem Konzept wörtlich bis auf einen Satz: „Das ist eine
          Annahme, kein Befund.“ wurde zu „Diese Annahme ist noch nicht
          belegt.“, weil stil-pruefe seit dem Konzept die Formel „X, kein Y“
          (Arm F8) sperrt. Jede Aussage hat ihre Belegstelle in den sechs
          Hypothesen weiter unten. KEIN Kaufknopf, kein Produktlink.
          Rückweg: diese Sektion entfernen (hb-deploy revert).

          SEIT 2026-12-22 (Maßnahme M-SP-20261209-hypothesen, Grossjob
          seo-2026-w51-l26-hypothesen-aef6) führt die Sektion den eigenen
          Begriff der Seite, „geordnetes Wasser“. Die Frage nach dem Schutz am
          Körper beantwortet /pages/wie-funktioniert-schutz-vor-elektrosmog
          (vom 12.11. bis 04.12. in 9 von 9 Google-Messungen auf Platz 1); hier
          ist sie nur noch der Link dorthin.
          Wie geordnetes Wasser entsteht, erklärt /pages/was-ist-kohaerentes-
          wasser; hier steht, was unser Modell darüber annimmt. Deshalb fragt
          die Überschrift nicht „Was ist …?“. Die Absätze 2 bis 4 sind
          unverändert. */}
      <section data-section="hyp-frage">
        <div className="hyp__inhalt">
          <h2>Geordnetes Wasser: was unser Wirkmodell annimmt</h2>
          <p>
            Geordnetes Wasser heißt so, weil sich seine Moleküle an einer
            Oberfläche ordnen, statt wild durcheinanderzuschwirren. Unser
            Modell nimmt an, dass ein Schutz gegen Elektrosmog am Körper über
            geordnetes Wasser in den Zellen wirkt und die Strahlung selbst
            nicht abschirmt. Diese Annahme ist noch nicht belegt.
          </p>
          <p>
            Abstand senkt die Feldstärke, die bei dir ankommt. Unser Anhänger
            setzt nach unserem Modell an einer anderen Stelle an. Das Modell
            dahinter hat sechs Glieder.
          </p>
          <p>
            Wasser ordnet sich an vielen wasserliebenden Oberflächen. Wie weit
            diese Ordnung reicht und woher sie kommt, ist umstritten. In der
            Zelle liegt Wasser fast überall an Oberflächen. Mobilfunkstrahlung
            kann in Zell- und Tierversuchen oxidativen Stress auslösen, ein
            Konsens dazu fehlt. Ein präzise geschnittenes Gitter soll
            benachbartem Wasser als Vorlage dienen, ohne Strom. Für diesen
            Schritt gibt es noch keine eigene Messung, und die eine Arbeit zu
            reinem Gold fand dort keine geordnete Zone. Genau dort setzt unsere
            nächste Messung an.
          </p>
          <p>
            In Zellkulturen unter Mobilfunkstrahlung fiel der gemessene
            Zellschaden mit unserem Anhänger geringer aus als ohne. Diese
            Studien haben wir beauftragt und bezahlt, die Fallzahlen sind klein,
            und eine unabhängige Wiederholung steht aus. Sie zeigen einen
            Unterschied im Zellzustand, nicht den Weg dorthin. Am Menschen ist
            nichts davon gemessen.
          </p>
          <p>
            Mehr dazu:{' '}
            <a href="/pages/wie-funktioniert-schutz-vor-elektrosmog">
              Wie funktioniert ein Schutz gegen Elektrosmog am Körper?
            </a>{' '}
            und <a href="/pages/was-ist-kohaerentes-wasser">Was ist kohärentes Wasser?</a>
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------ Absicht */}
      {/* WER UND WARUM — vor allem anderen.
          Christian, 2026-09-11: eine Hypothese ohne Absender liest sich wie
          eine Behauptung; mit Absender liest sie sich wie eine offene Frage,
          an der jemand seit zwanzig Jahren arbeitet. Deshalb steht dieser
          Abschnitt in der ERSTEN Hälfte und vor den einzelnen Hypothesen:
          erst wer und warum, dann was wir annehmen, dann was dafür und was
          dagegen spricht.

          DER TEXT IST NICHT DOPPELT: <AbsichtText/> ist dasselbe Bauteil, das
          /pages/warum-qi-blanco rendert. Zwei Fassungen würden ab dem Tag
          auseinanderlaufen, an dem jemand eine davon anfasst.

          UEBERSCHRIFTENEBENE 3, weil die h2 hier dem Abschnitt selbst gehört.

          ER SCHWAECHT DIE Schwächen NICHT AB. Das persönliche Wort steht
          NEBEN der Gegen-Seite, nicht vor ihr: wer zwanzig Jahre an einer
          Brücke baut, weiß, wo sie noch nicht trägt. */}
      <section className="hyp__absicht" data-section="hyp-absicht">
        <div className="hyp__inhalt">
          <p className="hyp__vorspann">Die Absicht dahinter</p>
          <h2>Warum ich an dieser Frage arbeite</h2>
          <p className="hyp__einleitung">
            {ABSENDER.name} hat diese Annahmen aufgestellt, und er schreibt
            selbst, warum.
          </p>

          <div className="ab">
            <AbsichtText ebene={3} />
          </div>

          <p className="hyp__absicht-weiter">
            Dieser Text steht auch für sich:{' '}
            <a href="/pages/warum-qi-blanco">Warum es Qi Blanco gibt</a>.
          </p>
        </div>
      </section>

      {/* -------------------------------------------------------- Geschichte */}
      <section className="hyp__geschichte" data-section="hyp-geschichte">
        <div className="hyp__inhalt">
          <p className="hyp__vorspann">{GESCHICHTE.vorspann}</p>
          <h2>{GESCHICHTE.titel}</h2>
          {GESCHICHTE.absaetze.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}

          <blockquote className="hyp__zitat">
            {GESCHICHTE.zitat.absaetze.map((p) => (
              <p key={p.slice(0, 48)}>„{p}“</p>
            ))}
            <cite>{GESCHICHTE.zitat.wer}</cite>
          </blockquote>

          {GESCHICHTE.nachsatz.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------- Hypothesen */}
      <section data-section="hyp-hypothesen">
        <div className="hyp__inhalt">
          <h2>Die sechs Hypothesen</h2>
          <p className="hyp__einleitung">
            Sortiert als Kette: vorne das, was unabhängig von uns gut belegt
            ist, hinten unsere eigenen Messungen. Jede Hypothese hat denselben
            Aufbau, damit du sie vergleichen kannst.
          </p>

          <ol className="hyp__liste">
            {HYPOTHESEN.map((h, i) => (
              <li key={h.id} className="hyp__these" id={h.id}>
                <p className="hyp__nummer">
                  Hypothese {i + 1} · {h.kurz}
                </p>
                <h3>{h.satz}</h3>
                <p
                  className={`hyp__stand hyp__stand--${STAND[h.stand].kuerzel}`}
                >
                  {STAND[h.stand].text}
                </p>

                <div className="hyp__feld">
                  <h4>Was dafür spricht</h4>
                  {h.pro.map((b) => (
                    <p key={b.text.slice(0, 48)}>
                      {b.text} <Belege ids={b.quellen} />
                    </p>
                  ))}
                </div>

                <div className="hyp__feld hyp__feld--dagegen">
                  <h4>Was offen ist</h4>
                  {h.contra.map((b) => (
                    <p key={b.text.slice(0, 48)}>
                      {b.text} <Belege ids={b.quellen} />
                    </p>
                  ))}
                </div>

                <div className="hyp__folgt">
                  <p>
                    <strong>Was das für unser Produkt bedeutet.</strong>{' '}
                    {h.bedeutet}
                  </p>
                  <p className="hyp__folgt-nicht">{h.bedeutetNicht}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* -------------------------------------------------------------- Kette */}
      <section className="hyp__kette" data-section="hyp-kette">
        <div className="hyp__inhalt">
          <h2>{KETTE.titel}</h2>
          {KETTE.absaetze.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}
          <p className="hyp__weiter">
            Was von alldem tatsächlich gemessen ist, steht Punkt für Punkt bei{' '}
            <a href="/pages/kritik">unseren Belegen und offenen Fragen</a>. Die fünf Arbeiten im Original liegen auf{' '}
            <a href="/pages/studien">der Studienübersicht</a>.
          </p>
        </div>
      </section>

      {/* ------------------------------------------------------------- Videos */}
      <section className="hyp__videos" data-section="hyp-videos">
        <div className="hyp__inhalt">
          <h2>Die Vorträge dazu, im Original</h2>
          <p className="hyp__einleitung">
            Gerald Pollack erklärt seine Messungen selbst. Zu jedem Vortrag
            steht, was er zeigt und worüber er nichts sagt.
          </p>

          <ul className="hyp__videoliste">
            {VIDEOS.map((v) => (
              <li key={v.videoId} className="hyp__video">
                {v.einbetten ? (
                  <div className="hyp__videorahmen">
                    <YoutubeTimestamp
                      videoId={v.videoId}
                      titel={v.titel}
                      thumbnail={v.poster}
                    />
                  </div>
                ) : (
                  <p className="hyp__videolink">
                    <a
                      className="hyp__link"
                      href={`https://www.youtube.com/watch?v=${v.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Vortrag auf YouTube ansehen ({v.dauerText})
                    </a>
                    <span className="hyp__sagtnichts">
                      {' '}
                      Nicht als Kachel eingebettet: von diesem Vortrag von 2009
                      gibt es nur ein 480 Pixel breites Standbild, und das wäre
                      auf dieser Fläche sichtbar unscharf.
                    </span>
                  </p>
                )}
                <div className="hyp__videotext">
                  <h3>{v.titel}</h3>
                  <p className="hyp__videometa">
                    {v.kanal} · {v.dauerText} ·{' '}
                    {v.sprache === 'en' ? 'englisch' : 'deutsch'}
                  </p>
                  <p>
                    <strong>Was er zeigt.</strong> {v.zeigt}
                  </p>
                  <p className="hyp__sagtnichts">
                    <strong>Worüber er nichts sagt.</strong> {v.sagtNichts}
                  </p>
                  {v.quellen?.length ? (
                    <p className="hyp__videoquellen">
                      Passende Arbeiten: <Belege ids={v.quellen} />
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------ Quellen */}
      <section className="hyp__quellen" id="quellen" data-section="hyp-quellen">
        <div className="hyp__inhalt">
          <h2>Alle Quellen, je mit ihrer Reichweite</h2>
          <p className="hyp__einleitung">
            {QUELLEN.length} Arbeiten. Zu jeder steht, was untersucht wurde,
            was gezeigt wurde und wie weit die Arbeit trägt. Keine davon hat
            unseren Anhänger untersucht.
          </p>

          <ol className="hyp__quellenliste">
            {QUELLEN.map((q) => (
              <li key={q.id} className="hyp__quelle" id={`q-${q.id}`}>
                <p className="hyp__quellenart">{QUELLENART[q.art]}</p>
                <h3>
                  {q.autor} ({q.jahr}): {q.titel}
                </h3>
                <p className="hyp__quellenort">{q.wo}</p>

                <dl className="hyp__reichweite">
                  <dt>Untersucht wurde</dt>
                  <dd>{q.untersucht}</dd>
                  <dt>Gezeigt wurde</dt>
                  <dd>{q.gezeigt}</dd>
                  <dt>Wie weit die Arbeit trägt</dt>
                  <dd className="hyp__nichtueberuns">{q.nichtUeberUns}</dd>
                </dl>

                {q.zitat ? (
                  <blockquote className="hyp__quellenzitat">
                    <p>„{q.zitat}“</p>
                    {q.zitatOrt ? <cite>{q.zitatOrt}</cite> : null}
                  </blockquote>
                ) : null}

                {q.link ? (
                  <p>
                    <a
                      className="hyp__link"
                      href={q.link}
                      rel="nofollow noopener noreferrer"
                      target="_blank"
                    >
                      {q.linkText || 'Zur Arbeit'}
                    </a>
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* -------------------------------------------------------- Bewusstsein */}
      <section className="hyp__bewusstsein" data-section="hyp-bewusstsein">
        <div className="hyp__inhalt">
          <p className="hyp__vorspann">{BEWUSSTSEIN.vorspann}</p>
          <h2>{BEWUSSTSEIN.titel}</h2>

          <p className="hyp__hinweis">{BEWUSSTSEIN.hinweis}</p>

          {BEWUSSTSEIN.absaetze.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}

          <p>
            <a className="hyp__link" href={BEWUSSTSEIN.verweis.href}>
              {BEWUSSTSEIN.verweis.text}
            </a>
          </p>
        </div>
      </section>
    </div>
  );
}

/**
 * Beleg-Verweise hinter einer Aussage — Autor und Jahr, verlinkt auf den
 * Quelleneintrag weiter unten auf derselben Seite.
 *
 * BEWUSST KEIN ADJEKTIV UND KEINE ZAHL: der Auftrag verlangt „mit Quellen,
 * nicht mit Adjektiven". Eine leere Liste rendert nichts — das ist der Fall
 * h3/dagegen („für diesen Schritt haben wir keine Messung"), und dort wäre ein
 * erfundener Beleg genau der Fehler, den diese Seite vermeiden soll.
 */
const NAMENSPARTIKEL = new Set([
  'del',
  'de',
  'della',
  'van',
  'von',
  'di',
  'da',
  'le',
  'la',
  'der',
  'den',
]);

/**
 * Nachname des Erstautors für den Beleg-Verweis („Pollack 2013").
 *
 * ZWEI FALLEN, BEIDE AM ECHTEN BESTAND AUFGEFALLEN UND NICHT VERMUTET — das
 * naheliegende „letztes Wort vor dem Komma" ist für 6 der 23 Quellen falsch:
 *
 *  (a) KLAMMERZUSATZ: „Peter C. Dartsch (Dartsch Scientific GmbH)" ergibt
 *      „GmbH)" — betrifft alle fünf Dartsch-Arbeiten, also genau unsere
 *      eigenen Studien. „Arbeitsgruppe … (Schweiz)" ergibt „(Schweiz)".
 *      Klammerinhalt ist Zugehörigkeit, nie Name: er fällt zuerst weg.
 *
 *  (b) NAMENSPARTIKEL: „Emilio Del Giudice" ergibt „Giudice" — einen Namen,
 *      den es nicht gibt. Das Partikel gehört zum Nachnamen.
 *
 * Ein falsch geschriebener Autorenname ist auf einer Quellenseite kein
 * Schoenheitsfehler: er ist genau die Sorte Fehler, die einem Leser zeigt,
 * dass die Quellen nicht geprueft wurden.
 */
function nachname(autor) {
  const ohneKlammer = autor.replace(/\([^)]*\)/g, ' ');
  const teile = ohneKlammer.split(',')[0].trim().split(/\s+/).filter(Boolean);
  if (!teile.length) return autor;
  let i = teile.length - 1;
  while (i > 0 && NAMENSPARTIKEL.has(teile[i - 1].toLowerCase())) i -= 1;
  return teile.slice(i).join(' ');
}

function Belege({ids}) {
  if (!ids?.length) return null;
  return (
    <span className="hyp__belege">
      {ids.map((id, i) => {
        const q = QUELLEN_NACH_ID[id];
        if (!q) return null;
        const name = nachname(q.autor);
        return (
          <span key={id}>
            {i > 0 ? ', ' : ''}
            <a href={`#q-${id}`}>
              {name} {q.jahr}
            </a>
          </span>
        );
      })}
    </span>
  );
}
