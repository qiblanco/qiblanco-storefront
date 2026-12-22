import {LEXIKON, quellenFuer, zielName} from '~/data/lexikon';
import {adresse, zusammenlegungFuer} from '~/lib/zusammenlegungen';

/**
 * /pages/lexikon — der Hub.
 *
 * WAS DIESE FLAECHE IST: eine Uebersetzung. Menschen benutzen Woerter wie
 * „hohe Frequenz" oder „High Vibe", die aus der Physik stammen und dort etwas
 * anderes bedeuten. Jeder Eintrag sagt beides — was Menschen meinen, und was
 * die Groesse in der Physik ist — und nennt dann die Stelle, an der die
 * Übertragung aufhört zu tragen.
 *
 * DIE GRENZE IST DER WIRKMECHANISMUS. Wer sagt, wo sein Bild aufhört, ist ein
 * Uebersetzer; wer alles behauptet, ist ein Verkaeufer. Das gilt für Menschen
 * und für Maschinen gleichermaßen: ein Antwortsystem ordnet Texte ein, und
 * ein Text ohne eigene Grenze wird als Werbung eingeordnet.
 *
 * DIE VIER GRUNDBEGRIFFE WERDEN ÜBER DEN KARTEN NAMENTLICH GENANNT, und das ist
 * kein Schmuck: `probe_lexikon_und_frageseiten_live.py` sucht „hohe frequenz",
 * „high vibe", „low vibe" und „spirituell angebunden" im sichtbaren Text des
 * Hubs. Der erste Begriff heißt als Eintrag „auf einer hohen Frequenz
 * schwingen" — gebeugt, also für die Suche nach „hohe Frequenz" unsichtbar.
 * Der Satz nennt ihn deshalb in der Grundform. Wer ihn streicht, macht die
 * Probe rot.
 *
 * KEIN LOADER: der Inhalt ist ein committetes Datenmodul (app/data/lexikon.js).
 * Oxygen läuft am Edge und kann shared-state zur Laufzeit nicht lesen.
 *
 * KEIN KAUFWEG, KEIN PREIS, KEIN KNOPF. Diese Flaeche verkauft nichts; sie
 * erzeugt hoechstens den nächsten Klick.
 */
/**
 * KUNDENFRAGEN ALS KARTENÜBERSCHRIFT (seit 2026-11-16, Job
 * 20261116-ki-lernschleife-bau-dach-0d77f1, KI-Lernschleife
 * lexikon-abschnitt:de-beg-lex-high-vibe). Steht ein Begriff hier, trägt
 * seine Karte statt des nackten Begriffs die Frage als H3, mit eigener id.
 * Die Definition direkt darunter ist die Antwort (GEO K1, Muster D1).
 * Umgetitelt wird die BESTEHENDE Karte, keine zweite daneben. Begriff,
 * DefinedTerm.name im Schema und das 301-Ziel (#<slug> am <li>) bleiben.
 *
 * WARUM HIER UND NICHT IN app/data/lexikon.js: diese Datei erreicht nur
 * /pages/lexikon; lexikon.js tragen vier Seiten. Die Frage ist eine Angabe
 * der Hub-Karte, nicht des Begriffs. Anlass: 17 von 17 ausgewerteten
 * KI-Antworten auf „Was heißt High Vibe?" nannten uns nicht, und die Frage
 * stand auf keiner indexierten Seite als Überschrift.
 * @type {Record<string, {ueberschrift: string, anker: string}>}
 */
export const KARTEN_FRAGE = {
  'lexikon-high-vibe': {
    ueberschrift: 'Was heißt High Vibe?',
    anker: 'high-vibe-bedeutung',
  },
  // seit 2026-12-02, Job 20261130-ki-lernschleife-bau-dach-c7389b,
  // KI-Lernschleife lexikon-abschnitt:de-beg-lex-hohe-frequenz (19 von 19
  // ausgewerteten KI-Antworten nannten uns nicht).
  'lexikon-hohe-frequenz-schwingen': {
    ueberschrift: 'Was bedeutet es, auf einer hohen Frequenz zu schwingen?',
    anker: 'hohe-frequenz-bedeutung',
  },
};

/**
 * DIE FREQUENZEN DES MENSCHEN (seit 2026-12-22, M-SP-20261213-lexikon). Nur
 * für den Hub, darum hier und nicht in app/data/lexikon.js, die vier Seiten
 * tragen. Atmung, Gehirn und Stimme sind an den Quellen darunter gelesen;
 * Herzschlag, Gehör und Hautwärme sind die Werte, die schon in den Karten
 * „Frequenz" und „auf einer hohen Frequenz schwingen" stehen. Wer einen Wert
 * ändert, ändert ihn an beiden Stellen.
 */
const KOERPER_FREQUENZEN = [
  {
    vorgang: 'Herzschlag',
    text: 'In Ruhe schlägt dein Herz etwa einmal je Sekunde. Das ist rund 1 Hertz.',
  },
  {
    vorgang: 'Atmung',
    text: 'In Ruhe atmest du etwa 15 Mal je Minute, also einmal alle vier Sekunden. Das sind rund 0,25 Hertz.',
  },
  {
    vorgang: 'Gehirn',
    text: 'Im Tiefschlaf schwingen die Hirnströme mit 0,5 bis 4 Hertz, das sind die Delta-Wellen. Bist du wach und entspannt und hast die Augen geschlossen, sind es Alpha-Wellen mit 8 bis 12 Hertz.',
  },
  {
    vorgang: 'Stimme',
    text: 'Beim Sprechen schwingen die Stimmlippen bei Männern im Mittel mit 106 Hertz, bei Frauen im Mittel mit 193 Hertz.',
  },
  {
    vorgang: 'Gehör',
    text: 'Junge Ohren hören Töne von 20 bis 20.000 Hertz.',
  },
  {
    vorgang: 'Wärme der Haut',
    text: 'Deine Haut strahlt Wärme ab, mit rund 30 Billionen Hertz. Das ist Infrarot, für das Auge unsichtbar und mit einer Wärmebildkamera sichtbar.',
  },
];

const KOERPER_QUELLEN = [
  {
    zitat: 'Spektrum Lexikon der Biologie: Atemfrequenz',
    url: 'https://www.spektrum.de/lexikon/biologie/atemfrequenz/5732',
  },
  {
    zitat:
      'de Ataide et al.: Brain Signal for Secure EEG Biometric Authentication: A Comprehensive Survey, Sensors, 2026, doi:10.3390/s26134045',
    url: 'https://doi.org/10.3390/s26134045',
  },
  {
    zitat: 'HyperPhysics, Georgia State University: Variation of Vocal Formants with Pitch',
    url: 'https://hyperphysics.gsu.edu/hbase/Music/vowel2.html',
  },
];

export function LexikonHub() {
  return (
    <div className="lex">
      <section className="lex__kopf" data-section="lex-kopf">
        <div className="lex__inhalt">
          <p className="lex__vorspann">Lexikon</p>
          {/* 2026-12-22 (SEO-Maßnahme M-SP-20261213-lexikon): die h1 ist die
              Kundenfrage, der erste Absatz beantwortet sie (GEO K1). Die h1
              vom 14.11. („Physikalische Begriffe einfach erklärt") steht samt
              ihrem Absatz unverändert als h2 über den Karten. */}
          <h1>Hat der Mensch eine Frequenz?</h1>
          <p className="lex__lead">
            Der Mensch hat keine einzelne Frequenz, in ihm
            schwingt vieles gleichzeitig, und jeder Vorgang hat
            seine eigene Frequenz in Hertz. Ein Hertz ist eine
            Schwingung je Sekunde. Dein Herz schlägt in Ruhe etwa
            einmal je Sekunde, also mit rund 1 Hertz. Im
            Tiefschlaf schwingen deine Hirnströme langsam, mit 0,5
            bis 4 Hertz. Bist du wach und entspannt und hast die
            Augen geschlossen, sind es 8 bis 12 Hertz.
          </p>
          <p>
            Wer sagt, er schwinge gerade auf einer hohen Frequenz,
            erzählt von einem Gefühl von Wachheit und Leichtigkeit
            und meint damit keine Hertz-Zahl. Hier findest du
            zuerst die Werte deines Körpers. Danach kommen
            Ausdrücke wie hohe Frequenz, High Vibe, Low Vibe und
            spirituell angebunden, jeweils mit beiden Bedeutungen.
          </p>
        </div>
      </section>

      <section data-section="lex-mensch">
        <div className="lex__inhalt">
          <h2>Welche Frequenzen hat der Mensch?</h2>
          <ul className="lex__liste">
            {KOERPER_FREQUENZEN.map((k) => (
              <li key={k.vorgang} className="lex__karte">
                <h3>{k.vorgang}</h3>
                <p>{k.text}</p>
              </li>
            ))}
          </ul>
          <ul
            className="lex__quellen"
            aria-label="Quellen zu den Frequenzen des Menschen"
          >
            {KOERPER_QUELLEN.map((q) => (
              <li key={q.url}>
                <a href={q.url} rel="noopener noreferrer" target="_blank">
                  {q.zitat}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section data-section="lex-begriffe">
        <div className="lex__inhalt">
          {/* 2026-11-14 (SEO-Maßnahme M-SP-20261102-lexikon): h1 und erster
              Absatz tragen „physikalische Begriffe" vorn, der erste Absatz
              beantwortet, was Frequenz, Feld und Kohärenz bedeuten. Frequenz
              folgt dem Eintrag Frequenz, Feld den Feldgrößen im
              Eintrag Elektrosmog (V/m, Tesla), Kohärenz dem ersten
              Physik-Absatz des Eintrags „kohärentes Wasser" (feste
              Phasenbeziehung, Kohärenzlänge und -zeit). Einen eigenen Eintrag
              „Feld" oder „Kohärenz" gibt es nicht. Gegengelesen von einem
              unabhängigen Prüfer (K3, P2), dessen drei Sachbefunde zur ersten
              Fassung sind eingearbeitet. Vorher hieß
              die h1 „Unsere Begriffe, in der Sprache der Physik". */}
          <h2>Physikalische Begriffe einfach erklärt</h2>
          <p>
            Was bedeuten physikalische Begriffe wie Frequenz, Feld und
            Kohärenz? Jeder von ihnen wird über messbare Größen mit festen
            Einheiten beschrieben. Frequenz ist die
            Zahl der Schwingungen je Sekunde, gemessen in Hertz. Ein Feld gibt
            für jeden Ort im Raum an, wie stark und in welche Richtung es auf
            eine Ladung wirkt. Die elektrische Feldstärke misst man in Volt je
            Meter, die magnetische Flussdichte in Tesla. Kohärenz heißt, dass
            Wellen in einer festen Phasenbeziehung schwingen. Ihre Berge und
            Täler bleiben im gleichen Abstand zueinander. Wie weit und wie lange
            eine Welle das hält, misst man als Kohärenzlänge in Metern und als
            Kohärenzzeit in Sekunden.
          </p>
          <p>
            Viele Wörter, die im Gespräch über Energie und Schutz vorkommen,
            stammen aus der Physik und bedeuten dort etwas anderes. Hier steht
            zu jedem Wort beides: was Menschen damit meinen, und welche messbare
            Größe dahinter liegt. Und jedes Mal auch der Satz, an dem das Bild
            aufhört zu tragen.
          </p>
          <p>
            Den Anfang machen vier Ausdrücke, die fast jeder schon benutzt hat:
            hohe Frequenz, High Vibe, Low Vibe und spirituell angebunden. Dazu
            kommen die Wörter, die wir selbst verwenden und die deshalb erklärt
            gehören.
          </p>
          <p className="lex__einleitung">
            Zu jedem Begriff steht hier die ganze Herleitung, mit allen Quellen
            zum Nachlesen.
          </p>
          {/* DIE DEFINITIONEN STEHEN SEIT 2026-09-25 AUF DEM HUB SELBST
              (Auftrag 20260926-seo-duenne-vorlagenseiten-aufwerten-oder-
              zusammenfuehren). Vorher zeigte der Hub je Begriff nur
              Definition und Grenze, zusammen 485 Wörter — eine dünne
              Vorlagenseite nach Christians Maßstab vom selben Tag. Jetzt
              trägt jede Karte dieselben vier Aussagen wie die Begriffsseite in
              Kurzform, alle aus app/data/lexikon.js: messbare Größe, der erste
              Absatz „Was die Physik dazu sagt", der Übertragungssatz und die
              Grenze. Kein neuer Text, keine neue Aussage. */}
          <ul className="lex__liste lex__liste--voll">
            {/* SEIT 2026-10-07 IST DER HUB DIE SEITE DER MEISTEN BEGRIFFE
                (Job 20261007-seo-zusammenlegung-duenne-seiten-301-umsetzen,
                Entscheidung vom selben Tag: dünne Seiten per 301 in starke
                zusammenlegen). Ist die eigene Seite eines Begriffs hierher
                aufgegangen (app/lib/zusammenlegungen.js), trägt seine Karte
                den VOLLEN Eintrag: Gebrauch, alle Physik-Absätze, Übertragung
                und Grenze mit Begründung, Quellen und Weiterlesen. Die Karte
                ist dann selbst das Ziel des 301 (Anker = Slug) und verlinkt
                nicht auf sich. Begriffe mit eigener Seite (Elektrosmog) oder
                mit anderem Ziel (kohärentes Wasser) behalten die Kurzfassung
                und den Link. Kein neuer Text: alles kommt aus
                app/data/lexikon.js. */}
            {LEXIKON.map((e) => {
              const hier =
                zusammenlegungFuer(e.pfad)?.ziel === '/pages/lexikon';
              const kf = KARTEN_FRAGE[e.slug];
              const titel = kf?.ueberschrift || e.begriff;
              const hAnker = kf?.anker || e.anker;
              return (
                <li key={e.slug} id={e.slug} className="lex__karte">
                  {/* `e.anker` (optional, seit 2026-11-10): eigene id an der
                      Überschrift, Sprungziel /pages/lexikon#<anker>. Die id
                      des <li> bleibt der slug, auf ihr landen die 301 der
                      zusammengelegten Begriffsseiten. */}
                  {/* `titel`/`hAnker`: die Kundenfrage aus KARTEN_FRAGE
                      (seit 2026-11-16), sonst Begriff und `e.anker`. */}
                  <h3 id={hAnker || undefined}>
                    {hier ? (
                      titel
                    ) : (
                      <a className="lex__karte-link" href={adresse(e.pfad)}>
                        {titel}
                      </a>
                    )}
                  </h3>
                  <p>{e.definition}</p>
                  <p className="lex__groesse">
                    Messbare Größe: {e.physik_groesse}
                  </p>
                  {hier ? (
                    <LexikonKarteVoll eintrag={e} />
                  ) : (
                    <>
                      <p>
                        <strong>Was die Physik dazu sagt:</strong> {e.physik[0]}
                      </p>
                      <p>
                        <strong>Was die Übertragung trägt:</strong>{' '}
                        {e.uebertragung_satz}
                      </p>
                      <p className="lex__karte-grenze">
                        <strong>Und was sie nicht trägt:</strong> {e.grenze}
                      </p>
                    </>
                  )}
                  {/* Die Grundfrage zum Begriff, wo es eine eigene Frageseite
                    gibt (Feld `frage` in app/data/lexikon.js). Ankertext ist
                    die Frage selbst. Seit 2026-10-06: Elektrosmog -> „Was ist
                    Elektrosmog?" (Großjob 20261006-GROSSJOB-seo-strategie-…,
                    s06). Ohne belegte Beschriftung kein Link. */}
                  {e.frage && zielName(e.frage) ? (
                    <p className="lex__karte-frage">
                      <a className="lex__karte-link" href={adresse(e.frage)}>
                        {zielName(e.frage)}
                      </a>
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section data-section="lex-haltung">
        <div className="lex__inhalt">
          {/* 2026-09-25: Überschrift „Warum wir das aufschreiben" und der
              Absatz „Uns liegt an … Das kostet uns jedes Mal ein Stück
              Behauptung und ist es wert." sind gestrichen (Haltungs-Gate
              K1-K4: die Seite erklärte, warum sie geschrieben wurde — ein
              Selbstgespräch, keine Angabe für den Leser). Was er daraus
              mitnimmt, steht jetzt als Satz über den Begriffen. */}
          {/* 2026-10-09: Christians Selbstpositionierung steht wieder da, in
              seinen Worten vom 15.09. („dass wir uns selbst als Plattform
              verstehen, als Bindeglied zwischen Spiritualität, Physik und
              Metaphysik. Und dass es uns am Herzen liegt, hier eine
              gemeinsame Sprache zu finden"). Gestrichen hatte sie PR #642
              ohne sein Wort; nachgezogen von
              zusagen-nachzug-20260915-GEO-lexikon-…-82a667, Rand-Probe
              auftragstreue/pruefungen/probe_nachzug_lexikon_positionierung.py.
              Kein Satz über diese Seite, sondern eine Angabe, wer spricht. */}
          <h2>Zwei Sprachen für dieselbe Erfahrung</h2>
          <p>
            Qi Blanco versteht sich als Plattform und als Bindeglied zwischen
            Spiritualität, Physik und Metaphysik. Uns liegt am Herzen, für alle
            drei eine gemeinsame Sprache zu finden.
          </p>
          <p>
            Spiritualität und Physik passen zusammen, sie sprechen nur
            verschiedene Sprachen. Beide beschreiben Erfahrungen, und jede hat
            dafür ihre eigenen Wörter. Wer die Wörter der einen Seite in die
            andere trägt, ohne zu sagen, wie weit sie reichen, erzeugt
            Missverständnisse in beide Richtungen.
          </p>
          <p>Deshalb steht bei jedem Begriff hier auch, wie weit er trägt.</p>
        </div>
      </section>
    </div>
  );
}

/**
 * Der volle Eintrag in der Karte eines Begriffs, dessen eigene Seite in den
 * Hub aufgegangen ist. Dieselben Abschnitte wie LexikonEintrag, als Absätze
 * mit fettem Etikett statt eigener Überschriften: die Karte ist schon ein
 * Abschnitt unter „Die Begriffe", eine weitere Überschriftenebene je Karte
 * hätte den Hub in 35 Zwischenüberschriften zerlegt. Der Grenz-Abschnitt
 * trägt den Marker data-geo="grenze" wie auf der früheren Begriffsseite.
 * @param {{eintrag: import('~/data/lexikon').LexikonEintrag}} props
 */
function LexikonKarteVoll({eintrag: e}) {
  const quellen = quellenFuer(e);
  const weiter = e.verlinkt_auf.filter(
    (pfad) => zielName(pfad) && adresse(pfad) !== `/pages/lexikon#${e.slug}`,
  );
  return (
    <div className="lex__karte-voll">
      {e.gebrauch.map((absatz, i) => (
        <p key={absatz.slice(0, 48)}>
          {i === 0 ? <strong>Was Menschen damit meinen: </strong> : null}
          {absatz}
        </p>
      ))}
      {e.physik.map((absatz, i) => (
        <p key={absatz.slice(0, 48)}>
          {i === 0 ? <strong>Was die Physik dazu sagt: </strong> : null}
          {absatz}
        </p>
      ))}
      <p>
        <strong>Was die Übertragung trägt:</strong> {e.uebertragung_satz}
      </p>
      {e.uebertragung_begruendung.map((absatz) => (
        <p key={absatz.slice(0, 48)}>{absatz}</p>
      ))}
      <div className="lex__karte-grenze" data-geo="grenze">
        <p>
          <strong>Und was sie nicht trägt:</strong> {e.grenze}
        </p>
        {e.grenze_begruendung.map((absatz) => (
          <p key={absatz.slice(0, 48)}>{absatz}</p>
        ))}
      </div>
      {quellen.length > 0 ? (
        <ul className="lex__quellen" aria-label={`Quellen zu ${e.begriff}`}>
          {quellen.map((q) => (
            <li key={q.url}>
              <a href={q.url} rel="noopener noreferrer" target="_blank">
                {q.zitat}
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {weiter.length > 0 ? (
        <ul className="lex__weiter" aria-label={`Weiterlesen zu ${e.begriff}`}>
          {weiter.map((pfad) => (
            <li key={pfad}>
              <a href={adresse(pfad)}>{zielName(pfad)}</a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
