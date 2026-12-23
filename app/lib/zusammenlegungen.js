import {redirect} from 'react-router';

/**
 * ZUSAMMENGELEGTE SEITEN — welche alte Adresse per 301 in welcher Seite
 * aufgegangen ist.
 *
 * HERKUNFT: Entscheidung vom 07.10.2026 (Coworker A im Auftrag Christians):
 * „18 dünne Seiten per 301 in 8 bestehende zusammenlegen. Nichts löschen."
 * Gebaut von Job 20261007-seo-zusammenlegung-duenne-seiten-301-umsetzen. Die
 * Liste von → Ziel führt seo-manager/exports/seo-strategie.json
 * `zusammenlegungen[]`; welche Paare frei waren, entschied die Vorprüfung im
 * Wirkungskreislauf (seo-manager/exports/wirkungskreislauf.json
 * `zusammenlegung.paare[].erlaubt`). Hier stehen NUR die vollzogenen Paare.
 *
 * NICHT HIER, MIT GRUND:
 *  - /pages/lexikon-elektrosmog und /pages/kann-elektrosmog-den-schlaf-stoeren
 *    tragen eigene Impressionen mit Position ≤ 10 (Bedingung 1 der
 *    Entscheidung). Sie bleiben eigene Seiten.
 *  - /pages/wie-funktioniert-der-gitterchip-im-qione ist zurückgestellt: die
 *    Seite stand bis 01.10. auf noindex, ihre null Impressionen im
 *    Prüffenster sind eine Folge der Sperre und kein „nie gelesen".
 *
 * EIN TRÄGER FÜR ALLE LESER. Die Routen der Quellseiten werfen den 301 über
 * `leiteUm()`, `pages.$handle.jsx` (Shopify-Seite support-1) und
 * `products.$handle.jsx` (Shopify-Produkte) fragen `zusammenlegungFuer()`, und jeder
 * Link-Baustein, der eine Adresse aus einem Datenmodul rendert (Lexikon,
 * Frageseiten, FAQ-Liste), geht über `adresse()`. So zeigt kein interner Link
 * auf eine Weiterleitung, auch wenn ein Datenmodul die alte Adresse noch als
 * Kennung trägt.
 *
 * DER ANKER zeigt auf den Abschnitt, in den der Inhalt übernommen wurde, und
 * heißt wie die alte Adresse (`anker: true` -> Slug der Quelle). Im
 * 301 steht er HINTER dem Query-String (`/ziel?fbclid=…#anker`): so bleiben
 * Klick-IDs und UTM über die Weiterleitung erhalten, und der Browser springt
 * an die richtige Stelle. Suchmaschinen werten den Anker nicht aus; für sie
 * zählt das Ziel.
 *
 * RÜCKWEG: einen Eintrag entfernen und die Quell-Route auf ihren Stand vor
 * dem Merge zurücksetzen (`hb-deploy revert --sha <merge>` macht beides).
 * Fällt eine Zielseite im Wirkungskreislauf ab, reiht er den Rückweg selbst
 * ein (Hypothese `rueckweg-301`).
 *
 * ZURÜCKGENOMMEN (Eintrag entfernt, Quell-Route wieder mit eigenem Inhalt):
 *  - /pages/lexikon-kohaerentes-wasser seit 16.10.2026. Die Zielseite
 *    /pages/was-ist-kohaerentes-wasser fiel am Kontrollpunkt Tag 7 ab;
 *    Folgeauftrag des Wirkungskreislaufs zur Hypothese H-537022f708. Der
 *    übernommene Abschnitt auf der Zielseite bleibt stehen
 *    (KohaerentesWasserSeite.jsx, BegriffPhysik).
 *  - /pages/armband-duschen-sauna seit 23.10.2026. Die Zielseite /pages/faq
 *    fiel am Kontrollpunkt Tag 14 ab; Folgeauftrag des Wirkungskreislaufs zur
 *    Hypothese H-395796ad98. Der übernommene Abschnitt auf der FAQ bleibt
 *    stehen (FaqSeite.jsx, FrageAbschnitt; sein Anker hängt am Slug, nicht an
 *    dieser Liste).
 *  - /pages/wie-funktioniert-schutz-vor-elektrosmog und
 *    /pages/wie-weit-reicht-elektrosmog-schutz seit 24.10.2026. Die Zielseite
 *    /pages/technologie fiel am Kontrollpunkt Tag 14 ab (Position 10,4 ->
 *    21,1); Folgeauftrag des Wirkungskreislaufs zur Hypothese H-11352f2aff.
 *    Die übernommenen Abschnitte auf der Technologieseite bleiben stehen
 *    (pages.technologie.jsx, FrageAbschnitt; ihr Anker hängt am Slug).
 *  - /products/qione-1 seit 05.11.2026. Die Zielseite /products/qione-2-pro
 *    fiel am Kontrollpunkt Tag 28 ab (Impressionen zur Domain 0,47, Position
 *    4,7 -> 8,1); Folgeauftrag des Wirkungskreislaufs zur Hypothese
 *    H-b61a593538. Die Produktseite hat keine eigene Route: sie antwortet
 *    wieder über products.$handle.jsx mit dem Shopify-Produkt. Auf der
 *    Zielseite war nichts übernommen, dort bleibt alles, wie es ist.
 *    Seit 23.12.2026 leitet sie nur im US-Markt weiter, siehe NUR_IM_MARKT.
 *
 * @type {Readonly<Record<string, {ziel: string, anker: boolean}>>}
 */
export const ZUSAMMENGELEGT = Object.freeze({
  '/pages/lexikon-energie': {ziel: '/pages/lexikon', anker: true},
  '/pages/lexikon-frequenz': {
    ziel: '/pages/lexikon',
    anker: true,
  },
  '/pages/lexikon-high-vibe': {
    ziel: '/pages/lexikon',
    anker: true,
  },
  '/pages/lexikon-hohe-frequenz-schwingen': {
    ziel: '/pages/lexikon',
    anker: true,
  },
  '/pages/lexikon-low-vibe': {
    ziel: '/pages/lexikon',
    anker: true,
  },
  '/pages/lexikon-ordnung': {ziel: '/pages/lexikon', anker: true},
  '/pages/lexikon-spirituell-angebunden-sein': {
    ziel: '/pages/lexikon',
    anker: true,
  },
  '/pages/was-senkt-elektrosmog-im-alltag': {
    ziel: '/pages/was-ist-elektrosmog',
    anker: true,
  },
  '/pages/gibt-es-studien-zu-elektrosmog-schutz': {
    ziel: '/pages/studien',
    anker: true,
  },
  '/pages/support-1': {ziel: '/pages/support', anker: false},
});

/**
 * WEITERLEITUNG NUR IN EINEM MARKT, und nur, wenn das Produkt dort fehlt.
 *
 * /products/qione-1 (Hypothese GS-483, Job zs-seo-gewinner-halten-20261223):
 * Das Vorgängermodell ist im US-Markt nicht veröffentlicht. Googlebot crawlt
 * aus den USA und bekam deshalb 404, während die Seite in DE und der EU mit
 * 200 antwortet (ausverkauft, mit Hinweis auf den Nachfolger). Im US-Markt
 * geht die Adresse jetzt per 301 auf den Nachfolger; DE und EU bleiben gleich.
 *
 * NICHT IN `ZUSAMMENGELEGT`: jene Liste gilt in jedem Markt und schreibt über
 * `adresse()` auch die internen Links um. Beides nähme deutschen Kunden die
 * Seite. Hier entscheidet erst der 404-Zweig von products.$handle.jsx. Wird
 * das Produkt später im US-Markt veröffentlicht, antwortet es wieder selbst.
 *
 * @type {Readonly<Record<string, {ziel: string, markt: string}>>}
 */
export const NUR_IM_MARKT = Object.freeze({
  '/products/qione-1': {ziel: '/products/qione-2-pro', markt: 'US'},
});

/**
 * Der Anker einer alten Adresse auf ihrer Zielseite — oder null.
 * @param {string} pfad
 * @returns {string|null}
 */
export function ankerFuer(pfad) {
  const z = ZUSAMMENGELEGT[pfad];
  if (!z || !z.anker) return null;
  return pfad.slice(pfad.lastIndexOf('/') + 1);
}

/**
 * Die alten Adressen, die in `ziel` aufgegangen sind, in der Reihenfolge
 * dieser Liste. Leer, wenn nichts dort aufgegangen ist.
 *
 * Seit 09.11.2026 (Job 20261105-seo-was-ist-elektrosmog-faqpage-alle-
 * sichtbaren-fragen): Die Zielseite rendert daraus ihre übernommenen
 * Abschnitte, und das FAQPage-Schema liest dieselbe Liste
 * (`anhangSeiten()` in fragen-schema.js). So zeigen Seite und Schema
 * dieselben Fragen, aus einer einzigen Liste statt aus zweien.
 * @param {string} ziel
 * @returns {string[]}
 */
export function aufgegangenIn(ziel) {
  return Object.keys(ZUSAMMENGELEGT).filter(
    (pfad) => ZUSAMMENGELEGT[pfad].ziel === ziel,
  );
}

/**
 * Der Eintrag zu einer alten Adresse — oder undefined.
 * @param {string} pfad
 */
export function zusammenlegungFuer(pfad) {
  return ZUSAMMENGELEGT[pfad];
}

/**
 * Wohin ein interner Link heute zeigen soll: auf das Ziel samt Anker, wenn
 * die Adresse zusammengelegt ist, sonst unverändert.
 * @param {string} pfad
 * @returns {string}
 */
export function adresse(pfad) {
  const z = ZUSAMMENGELEGT[pfad];
  if (!z) return pfad;
  const anker = ankerFuer(pfad);
  return anker ? `${z.ziel}#${anker}` : z.ziel;
}

/**
 * Wirft den 301 für eine zusammengelegte Adresse. Der Query-String der
 * Anfrage bleibt erhalten (fbclid, gclid, UTM gehen über die Grenze mit).
 * Ruft eine Route das für eine Adresse ohne Eintrag auf, ist das ein
 * Baufehler und wird laut, statt still 200 zu liefern.
 * @param {Request} request
 * @param {string} pfad
 */
export function leiteUm(request, pfad) {
  const z = ZUSAMMENGELEGT[pfad];
  if (!z) {
    throw new Error(
      `Keine Zusammenlegung für ${pfad} in app/lib/zusammenlegungen.js`,
    );
  }
  const url = new URL(request.url);
  const anker = ankerFuer(pfad);
  throw redirect(`${z.ziel}${url.search}${anker ? `#${anker}` : ''}`, 301);
}

/**
 * Wirft den 301 für eine Adresse aus NUR_IM_MARKT, wenn `land` ihr Markt ist;
 * sonst passiert nichts, und die Route antwortet wie bisher. Der Query-String
 * bleibt erhalten.
 *
 * `no-store`, weil dieselbe Adresse in einem anderen Markt 200 liefert: ohne
 * den Kopf darf ein Browser den 301 dauerhaft behalten und zeigte ihn auch
 * noch, nachdem der Besucher den Markt gewechselt hat.
 * @param {Request} request
 * @param {string} pfad
 * @param {string|undefined} land Markt, in dem die Produkt-Abfrage lief
 */
export function leiteUmImMarkt(request, pfad, land) {
  if (!Object.hasOwn(NUR_IM_MARKT, pfad)) return;
  const {ziel, markt} = NUR_IM_MARKT[pfad];
  if (land !== markt) return;
  throw redirect(`${ziel}${new URL(request.url).search}`, {
    status: 301,
    headers: {'Cache-Control': 'no-store'},
  });
}
