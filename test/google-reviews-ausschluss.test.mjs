import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, writeFileSync, unlinkSync} from 'node:fs';
import {
  GOOGLE_REVIEWS_AUSSCHLUSS,
  AUSSCHLUSS_IDS,
  wendeAusschlussAn,
} from '../app/lib/googleReviewsAusschluss.server.js';
import {GOOGLE_RATING_FALLBACK, anzeigeWert} from '../app/lib/googleRating.js';

/**
 * googleRating.server.js benutzt den Vite-Alias `~/lib/…`, den node nicht kennt —
 * das Hausmuster (test/datumsfelder-zone-naht.test.mjs) liest solche Module
 * deshalb als TEXT. Text allein kann den Filter aber nicht AUSFUEHREN, und
 * ein Rot-Nachweis am Quelltext belegt nur die Schreibweise.
 *
 * Also: dieselbe Datei, `~/lib/` auf `./` umgeschrieben, als Geschwisterdatei
 * neben dem Original abgelegt — dort lösen die relativen Importe und
 * node_modules genauso auf wie im Bau. Der Name trägt die PID, weil zwei
 * gleichzeitige Läufe sonst denselben Pfad wählen (die Kollision ist
 * korreliert, nicht zufällig). Die Datei wird in jedem Fall wieder entfernt.
 */
const originalUrl = new URL('../app/lib/googleRating.server.js', import.meta.url);
const schattenUrl = new URL(
  `../app/lib/.test-googleRating-server-${process.pid}.mjs`,
  import.meta.url,
);
writeFileSync(
  schattenUrl,
  readFileSync(originalUrl, 'utf8').replace(
    /from '~\/lib\/([A-Za-z0-9_.-]+)'/g,
    (_m, name) => `from './${name}${name.endsWith('.js') ? '' : '.js'}'`,
  ),
);
let normalisiereFeedAntwort;
let schnappschussMitAusschluss;
let GOOGLE_REVIEWS_FALLBACK_GEFILTERT;
let auslieferbar;
let ladeGoogleRating;
let BEWERTUNGS_EXPORT_URL;
try {
  ({
    normalisiereFeedAntwort,
    schnappschussMitAusschluss,
    GOOGLE_REVIEWS_FALLBACK_GEFILTERT,
    auslieferbar,
    ladeGoogleRating,
    BEWERTUNGS_EXPORT_URL,
  } = await import(schattenUrl.href));
} finally {
  unlinkSync(schattenUrl);
}

/**
 * Hermetischer Wächter des Rezensions-Ausschlusses.
 *
 * ROT-ARM IST C1: er baut eine Feed-Antwort, die eine ausgeschlossene
 * Rezension enthält, und fährt sie durch dieselbe Funktion, die im
 * root-Loader läuft. Vor dem Bau vom 2026-09-18 kam sie dort heil heraus —
 * das war der Live-Zustand, nicht ein gestellter. Ein Rückbau des Filters
 * rötet genau diesen Arm.
 *
 * Die Fixture NENNT den Ausschluss nicht, sie LIEST ihn: die Testdaten
 * entstehen aus GOOGLE_REVIEWS_AUSSCHLUSS. Wird ein Eintrag entfernt oder
 * kommt einer dazu, wandert der Test mit, statt zu verfallen. Ist die Liste
 * leer, gibt es nichts zu prüfen — das meldet C0 als Messausfall und nie
 * als Erfolg.
 */

function feedMit(reviews) {
  return {business: [{rating: 4.8, reviewsNumber: 440, reviews}]};
}
/**
 * Baut eine Roh-Rezension. ERSTES ARGUMENT IST DIE GOOGLE-`id` — der stabile
 * Schlüssel, an dem der Ausschluss hängt. Die `hashId` wird bewusst
 * ABWEICHEND gesetzt (Präfix `wandert-`): sie ist im echten Feed nicht
 * stabil (gemessen 2026-09-20: Sprung bei unverändertem Text), und kein
 * Testfall darf versehentlich über sie greifen und dadurch grün werden.
 */
function roh(googleId, text, zeitText = 'vor 1 Monat', hashId = null) {
  return {
    id: googleId,
    hashId: hashId === null ? `wandert-${googleId}-${zeitText}` : hashId,
    authorName: 'Test',
    rating: 5,
    text,
    hide: false,
    relativeTimeDescription: zeitText,
    time: 1770000000,
  };
}

test('C0 — die Ausschlussliste hat überhaupt einen Gegenstand', () => {
  assert.ok(
    GOOGLE_REVIEWS_AUSSCHLUSS.length > 0,
    'MESSAUSFALL: leere Ausschlussliste — dieser Test kann nichts belegen.',
  );
  for (const e of GOOGLE_REVIEWS_AUSSCHLUSS) {
    // Der Schlüssel MUSS die Google-id sein, nicht die wandernde hashId.
    // Eine rein numerische Kennung ist genau die alte, verfallene Form —
    // sie hier durchzulassen hiesse, den Fehler wieder einzubauen.
    assert.ok(e.googleId && e.googleId.length > 20, `googleId fehlt/zu kurz: ${e.googleId}`);
    assert.ok(
      !/^-?\d+$/.test(e.googleId),
      `googleId sieht aus wie eine hashId (${e.googleId}) — die wandert und taugt nicht als Schlüssel`,
    );
    assert.ok(e.grund && e.grund.length > 40, `Grund zu dünn bei ${e.googleId}`);
    assert.match(e.belegtAm, /^\d{4}-\d{2}-\d{2}$/);
  }
  assert.equal(AUSSCHLUSS_IDS.size, GOOGLE_REVIEWS_AUSSCHLUSS.length, 'doppelte googleId');
});

test('C1 (ROT-ARM) — eine ausgeschlossene Rezension verlässt den Chokepoint nicht', () => {
  const eintrag = GOOGLE_REVIEWS_AUSSCHLUSS[0];
  const out = normalisiereFeedAntwort(
    feedMit([
      roh(eintrag.googleId, 'Ausgeschlossener Text, lang genug zum Durchkommen.'),
      roh('99999901', 'Eine echte, begeisterte Rezension — die bleibt.'),
    ]),
  );
  const quellIds = out.reviews.map((r) => r.quellId);
  assert.ok(
    !quellIds.includes(eintrag.googleId),
    `LECK: ${eintrag.googleId} wurde ausgeliefert`,
  );
  assert.ok(quellIds.includes('99999901'), 'der Filter hat zu viel weggenommen');
  assert.equal(out.ausschlussTreffer[eintrag.googleId], 1);
});

test('C2 — der Ausschluss greift VOR dem Deckel, kostet also keinen Platz', () => {
  const eintrag = GOOGLE_REVIEWS_AUSSCHLUSS[0];
  const viele = [roh(eintrag.googleId, 'Ausgeschlossen, steht ganz vorn.')];
  for (let i = 0; i < 60; i++) viele.push(roh(`8${i}`, `Echte Rezension Nummer ${i}.`));
  const out = normalisiereFeedAntwort(feedMit(viele));
  assert.equal(out.reviews.length, 50, 'MAX_REVIEWS nicht ausgeschöpft');
  assert.ok(!out.reviews.map((r) => r.quellId).includes(eintrag.googleId));
});

test('C3 — keine Übergriffigkeit: ohne Ausschlussfall bleibt alles stehen', () => {
  const out = normalisiereFeedAntwort(
    feedMit([roh('77770001', 'Begeistert!'), roh('77770002', 'Großartig, danke!')]),
  );
  assert.equal(out.reviews.length, 2);
  for (const e of GOOGLE_REVIEWS_AUSSCHLUSS) {
    assert.equal(out.ausschlussTreffer[e.googleId], 0);
  }
});

test('C4 — der bestehende Rahmen bleibt unangetastet (5 Sterne, !hide, Text)', () => {
  const out = normalisiereFeedAntwort(
    feedMit([
      roh('66660001', 'Fünf Sterne, sichtbar.'),
      {...roh('66660002', 'Versteckt.'), hide: true},
      {...roh('66660003', 'Vier Sterne.'), rating: 4},
      roh('66660004', '   '),
    ]),
  );
  assert.deepEqual(out.reviews.map((r) => r.quellId), ['66660001']);
});

test('C5 — wendeAusschlussAn zählt und fällt nicht auf Unrat herein', () => {
  assert.deepEqual(wendeAusschlussAn(null).reviews, []);
  assert.deepEqual(wendeAusschlussAn(undefined).reviews, []);
  const eintrag = GOOGLE_REVIEWS_AUSSCHLUSS[0];
  const r = wendeAusschlussAn([{quellId: eintrag.googleId}, {quellId: null}, {}]);
  assert.equal(r.treffer[eintrag.googleId], 1);
  assert.equal(r.reviews.length, 2);
  // RÜCKFALL: liefert der Feed einmal keine hashId, legt
  // normalisiereFeedAntwort die Google-id in `id` ab. Auch dann muss der
  // Eintrag greifen — sonst macht ein Feld-Ausfall den Ausschluss still
  // wirkungslos.
  const r2 = wendeAusschlussAn([{id: eintrag.googleId}]);
  assert.equal(r2.treffer[eintrag.googleId], 1);
  assert.equal(r2.reviews.length, 0);
});

test('C6 (ANLASSFALL) — die hashId wandert, der Ausschluss greift trotzdem', () => {
  // DER FALL, DER DIESEN UMBAU AUSGELÖST HAT, gemessen am DACH-Live-Feed
  // 2026-09-20: dieselbe Rezension, unveränderter Text (1954 Zeichen),
  // unveränderte Google-id — hashId aber von -582554336 auf -1130994804
  // gesprungen. Der erste Bau (2026-09-18) hing an der hashId und wäre nach
  // dem Merge still wirkungslos gewesen.
  //
  // Zwei Abrufe DESSELBEN Gegenstands mit VERSCHIEDENER hashId; beide Male
  // muss die Rezension verschwinden. Hinge der Filter wieder an der hashId,
  // wäre höchstens einer der beiden Arme grün.
  const eintrag = GOOGLE_REVIEWS_AUSSCHLUSS[0];
  const text = 'Derselbe Text, zweimal abgerufen — nur die hashId wandert.';
  for (const [lauf, hashId] of [
    ['vorher', '-582554336'],
    ['nachher', '-1130994804'],
  ]) {
    const out = normalisiereFeedAntwort(
      feedMit([
        roh(eintrag.googleId, text, 'vor 9 Monaten', hashId),
        roh('99999902', 'Eine echte Rezension — die bleibt.'),
      ]),
    );
    assert.ok(
      !out.reviews.map((r) => r.quellId).includes(eintrag.googleId),
      `LECK im Lauf '${lauf}' (hashId ${hashId}): der Ausschluss hängt wieder an der wandernden Kennung`,
    );
    assert.equal(out.ausschlussTreffer[eintrag.googleId], 1, `Lauf '${lauf}'`);
    assert.equal(out.reviews.length, 1, `Lauf '${lauf}': zu viel weggenommen`);
  }
});

/**
 * C7..C10 — Job 20260926-rezensions-ausschluss-serverseitig.
 * ROT-ARM IST C7: der Notfall-Schnappschuss lief bis hierher NICHT durch den
 * Ausschluss. Er trägt keine Google-id, nur Reputons wandernde hashId —
 * deshalb greift dort der Namens-Arm. Die Fixture liest den Namen aus der
 * Ausschlussliste, statt ihn zu nennen.
 */
test('C7 (ROT-ARM) — der Notfall-Schnappschuss läuft durch den Ausschluss (per Name)', () => {
  const eintrag = GOOGLE_REVIEWS_AUSSCHLUSS[0];
  const schnappschuss = [
    {id: '-582554336', name: eintrag.autor, text: 'ausgeschlossen', rating: 5},
    {id: '-582554337', name: `  ${eintrag.autor.toUpperCase()} `, text: 'Schreibweise', rating: 5},
    {id: '123456789', name: 'Echte Kundin', text: 'bleibt', rating: 5},
  ];
  const out = schnappschussMitAusschluss(schnappschuss);
  assert.deepEqual(
    out.map((r) => r.id),
    ['123456789'],
    `LECK im Notfall-Schnappschuss: ${eintrag.autor} wird bei Feed-Ausfall ausgeliefert`,
  );
});

test('C8 — der Namens-Arm bleibt im Live-Feed aus (Google-id trägt dort)', () => {
  const eintrag = GOOGLE_REVIEWS_AUSSCHLUSS[0];
  const namensvetter = {...roh('55550001', 'Andere Person, gleicher Name.'), authorName: eintrag.autor};
  const out = normalisiereFeedAntwort(feedMit([namensvetter]));
  assert.deepEqual(out.reviews.map((r) => r.quellId), ['55550001']);
  // Feed ohne verwertbare Rezension -> gefilterter Schnappschuss, nie der rohe.
  const leer = normalisiereFeedAntwort(feedMit([]));
  assert.equal(leer.reviews, GOOGLE_REVIEWS_FALLBACK_GEFILTERT);
  const namen = new Set(GOOGLE_REVIEWS_AUSSCHLUSS.map((e) => e.autor.toLowerCase()));
  for (const r of GOOGLE_REVIEWS_FALLBACK_GEFILTERT) {
    assert.ok(!namen.has(String(r.name).trim().toLowerCase()), `ausgeschlossen im Schnappschuss: ${r.name}`);
  }
  assert.ok(GOOGLE_REVIEWS_FALLBACK_GEFILTERT.length > 0, 'Schnappschuss leer gefiltert');
});

test('C9 — ausschlussTreffer (Google-ids) verlässt den Server nicht', async () => {
  const eintrag = GOOGLE_REVIEWS_AUSSCHLUSS[0];
  assert.deepEqual(auslieferbar({rating: 4.8, ausschlussTreffer: {x: 1}}), {rating: 4.8});
  const altFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify(feedMit([roh(eintrag.googleId, 'weg'), roh('44440001', 'bleibt')])),
      {status: 200, headers: {'content-type': 'application/json'}},
    );
  try {
    const wert = await ladeGoogleRating({env: {}});
    // Die Attrappe beantwortet jede Adresse: seit 12.11.2026 trifft sie zuerst den
    // Business-API-Export (gleiches Format, gleicher Normalisierer, gleicher Ausschluss).
    assert.equal(wert.source, 'google-api');
    assert.ok(!('ausschlussTreffer' in wert), 'ausschlussTreffer im Loader-Wert');
    assert.ok(!JSON.stringify(wert).includes(eintrag.googleId), 'Google-id des Ausschlusses im Loader-Wert');
    globalThis.fetch = async () => {
      throw new Error('Feed weg');
    };
    const notfall = await ladeGoogleRating({env: {}});
    assert.equal(notfall.source, 'fallback');
    assert.equal(notfall.reviews, GOOGLE_REVIEWS_FALLBACK_GEFILTERT);
  } finally {
    globalThis.fetch = altFetch;
  }
});

test('C10 — das Client-Modul importiert weder Ausschluss noch Schnappschuss', () => {
  const client = readFileSync(new URL('../app/lib/googleRating.js', import.meta.url), 'utf8');
  const importe = [...client.matchAll(/^import[^;]*from\s+'([^']+)'/gm)].map((m) => m[1]);
  assert.deepEqual(importe, ['react-router'], `Client-Importe: ${importe.join(', ')}`);
  for (const e of GOOGLE_REVIEWS_AUSSCHLUSS) {
    assert.ok(!client.includes(e.autor), `Verfassername im Client-Modul: ${e.autor}`);
  }
});

/**
 * BEWERTUNGSLEISTE MIT 50 KARTEN (Christian 12.11.2026, Job 20261112-prio1-bewertungsleiste-
 * neueste-50-google-bewertungen-laden: „ruhig mal die letzten 50 Bewertungen laden und anzeigen“).
 * Der Reputon-Feed führt nur rund 40 Fünf-Sterne-Texte; die 50 kommen aus dem Business-API-Export
 * (BEWERTUNGS_EXPORT_URL). ROT-ARM: am Stand vor diesem Bau liest der Loader nur Reputon, und
 * BEWERTUNGSLEISTE_ANZAHL ist 20.
 */
function feed(n, praefix) {
  const jetzt = Math.floor(Date.now() / 1000);
  return {
    business: [
      {
        rating: 4.8,
        reviewsNumber: 447,
        reviews: Array.from({length: n}, (_, i) => ({
          id: `${praefix}${i}`,
          hashId: `${praefix}${i}`,
          authorName: `Name ${i}`,
          profilePhotoUrl: '',
          rating: 5,
          text: `Text ${i}`,
          time: jetzt - i * 86400,
          relativeTimeDescription: '',
          images: [],
          hide: false,
        })),
      },
    ],
  };
}

async function mitFetch(antworten, fn) {
  const alt = globalThis.fetch;
  const gerufen = [];
  globalThis.fetch = async (url) => {
    gerufen.push(String(url));
    const a = antworten[String(url)];
    if (!a) return {ok: false, status: 404, json: async () => ({})};
    if (a === 'wirft') throw new Error('Zeitgrenze');
    return {ok: true, status: 200, json: async () => a};
  };
  try {
    return {wert: await fn(), gerufen};
  } finally {
    globalThis.fetch = alt;
  }
}

test('Loader liest zuerst den Business-API-Export und liefert 50 Karten', async () => {
    assert.equal(typeof BEWERTUNGS_EXPORT_URL, 'string', 'BEWERTUNGS_EXPORT_URL fehlt (Altstand: nur Reputon)');
  const {wert, gerufen} = await mitFetch(
    {[BEWERTUNGS_EXPORT_URL]: feed(60, 'api')},
    () => ladeGoogleRating({env: {}}),
  );
  assert.equal(gerufen[0], BEWERTUNGS_EXPORT_URL);
  assert.equal(wert.reviews.length, 50);
  assert.equal(wert.reviews[0].quellId, 'api0', 'neueste zuerst');
  assert.equal(wert.source, 'google-api');
});

/**
 * KEIN REPUTON-RÜCKFALL MEHR (01.12.2026, Grossjob 20261123-eigenbau-google-bewertungen-
 * widget-statt-app s03): die Shopify-App „Google Reviews“ wird gekündigt, ihr Feed fällt weg.
 * ROT-ARM: am Stand vor diesem Bau ruft der Loader bei Export-Ausfall grw.reputon.com ab
 * (ohne Zeitgrenze) und liefert source 'reputon'.
 */
test('faellt der Export aus, liefert der Loader den Schnappschuss und ruft kein Reputon', async () => {
  for (const ausfall of [undefined, 'wirft']) {
    const antworten = {};
    if (ausfall) antworten[BEWERTUNGS_EXPORT_URL] = ausfall;
    const {wert, gerufen} = await mitFetch(antworten, () => ladeGoogleRating({env: {}}));
    assert.equal(wert.source, 'fallback');
    assert.equal(wert.reviews, GOOGLE_REVIEWS_FALLBACK_GEFILTERT);
    assert.ok(
      gerufen.every((u) => !u.includes('reputon')),
      `Reputon-Abruf: ${gerufen.join(', ')}`,
    );
  }
});

test('Loader-Quelltext enthält keinen Reputon-Abruf mehr', () => {
  const quelle = readFileSync(
    new URL('../app/lib/googleRating.server.js', import.meta.url),
    'utf8',
  );
  assert.ok(!/grw\.reputon\.com/.test(quelle), 'grw.reputon.com im Loader');
});

test('Leiste zeigt 50, der Server rendert davon die ersten 20 (Nachladen)', () => {
  const leiste = readFileSync(
    new URL('../app/components/reusables/GoogleBewertungsleiste.jsx', import.meta.url),
    'utf8',
  );
  assert.match(leiste, /export const BEWERTUNGSLEISTE_ANZAHL = 50;/);
  assert.match(leiste, /startAnzahl=\{BEWERTUNGSLEISTE_ERSTE\}/);
  const slider = readFileSync(
    new URL('../app/components/index-components/ReputonWidget.jsx', import.meta.url),
    'utf8',
  );
  assert.match(slider, /sichtbareReviews\.map\(/, 'Kartenreihe rendert nicht die nachgeladene Liste');
  assert.match(slider, /loading="lazy"/, 'Profilbilder nicht lazy');
});

/**
 * PRODUKTWELT (Christian 21.11.2026, Job 20261121-prio1-bewertungs-widget-
 * kakao-bewertungen-nicht-auf-qione-seiten-de-und-us): „Wenn Leute den Kakao
 * bewerten, sollte das nicht bei unserer 5-Sterne-Anzeige auf den Seiten
 * angezeigt werden." Rot am Stand vor dem Bau: dort nahm der Loader
 * business[0] ungefiltert, und die Kakao-Karten aus dem Reputon-Rückfall
 * standen auf jeder Seite (live 21.11.: 5 Kakao-Texte im HTML der Startseite).
 */
function karte(id, text, produktwelt) {
  return {
    id, hashId: id, authorName: `Name ${id}`, profilePhotoUrl: '', rating: 5,
    text, time: 1795000000, relativeTimeDescription: 'vor 2 Tagen', images: [],
    hide: false, ...(produktwelt ? {produktwelt} : {}),
  };
}
const KAKAO_TEXTE = [
  'Ich liebe diesen Kakao, meine kleines Ritual am Tag',
  'Ich habe wegen einer Rückgabe (Kakao) ziemlichen Stress beim Support veranstaltet',
  'Ich war nie der große Kakao-Fan, aber seit ich die beide Kristall-Kakaos habe',
  'Ich trinke seit 10 Tagen morgen meinen Qui Blanco und meditiere dazu.',
  'Ich werde für immer diesen Zeremonie Cacao bestellen!',
];

test('Produktwelt: Reputon-Rückfall ohne Feld -> keine Kakao-Karte an Qi-Positionen', () => {
  const reviews = [
    ...KAKAO_TEXTE.map((t, i) => karte(`k${i}`, t)),
    karte('q1', 'Seit ich die Kette trage bin ich viel entspannter.'),
    karte('q2', 'Mein Herzklopfen beim Kaffee trinken, ich teste den Qione 14 Tage.'),
  ];
  const wert = normalisiereFeedAntwort(feedMit(reviews));
  assert.deepEqual(wert.reviews.map((r) => r.quellId).sort(), ['q1', 'q2']);
  assert.equal(wert.rating, 4.8);
  assert.equal(wert.total, 440, 'Anzahl ist die des ganzen Profils');
});

test('Produktwelt: Export mit Block je Welt -> Qi-Block, Feld gewinnt vor den Wörtern', () => {
  const daten = {
    business: [
      {produktwelt: 'qi', rating: 4.8, reviewsNumber: 449,
        reviews: [karte('q1', 'Tolle Kette', 'qi'), karte('x1', 'Kakao-Wort, aber von Hand qi', 'qi')]},
      {produktwelt: 'kakao', rating: 4.8, reviewsNumber: 449,
        reviews: [karte('k1', 'Ich liebe diesen Kakao', 'kakao')]},
    ],
  };
  const qi = normalisiereFeedAntwort(daten);
  assert.deepEqual(qi.reviews.map((r) => r.quellId), ['q1', 'x1']);
  assert.equal(qi.total, 449);
  const kakao = normalisiereFeedAntwort(daten, 'kakao');
  assert.deepEqual(kakao.reviews.map((r) => r.quellId), ['k1']);
});

test('Produktwelt: Notfall-Schnappschuss trägt keine Kakao-Karte', () => {
  const aus = schnappschussMitAusschluss([
    {id: 'a', quellId: 'a', name: 'A', text: 'Ein wundervoller Kakao'},
    {id: 'b', quellId: 'b', name: 'B', text: 'Die Kette ist wunderschön'},
  ]);
  assert.deepEqual(aus.map((r) => r.id), ['b']);
  for (const r of GOOGLE_REVIEWS_FALLBACK_GEFILTERT) {
    assert.doesNotMatch(r.text, /ka[ck]ao|cacao|cocoa/i);
  }
});

/**
 * ERSATZWERT = ZULETZT GEMESSEN, MIT DATUM (Christian 30.12.2026, live-Ja 02.01.2027). Vorher stand
 * bei jedem Ausfall eine Zahl vom 08.08.2026 da (4,8 aus 438), während Google 4,7 aus 452 zeigte.
 */
function cacheAttrappe() {
  const ablage = new Map();
  const cache = {
    match: async (req) => ablage.get(req.url)?.clone(),
    put: async (req, res) => void ablage.set(req.url, res),
  };
  return {ablage, caches: {open: async () => cache}};
}

/** Lädt einmal mit Export vom Stand `stand`, dann ohne: 6-Stunden-Eintrag abgelaufen, Export weg. */
async function daUndWeg(stand) {
  const {ablage, caches} = cacheAttrappe();
  globalThis.caches = caches;
  try {
    const lade = () => ladeGoogleRating({env: {}});
    const {wert: da} = await mitFetch({[BEWERTUNGS_EXPORT_URL]: {...feed(3, 'e'), stand}}, lade);
    assert.equal(ablage.size, 2);
    for (const key of ablage.keys()) if (!key.includes('zuletzt')) ablage.delete(key);
    const {wert: weg} = await mitFetch({[BEWERTUNGS_EXPORT_URL]: 'wirft'}, lade);
    return {da, weg};
  } finally {
    delete globalThis.caches;
  }
}

test('fällt der Export aus, kommt der zuletzt gemessene Wert samt Datum', async () => {
  const stand = new Date(Date.now() + 1000).toISOString();
  const {da, weg} = await daUndWeg(stand);
  assert.equal(da.gemessenAm, stand);
  assert.deepEqual({...weg, jetzt: 0}, {...da, source: 'fallback', jetzt: 0});
  assert.equal(anzeigeWert(weg).total, 447);
});

test('ist der eingebaute Wert jünger als der gemerkte, gilt der eingebaute', async () => {
  const {weg} = await daUndWeg('2026-12-01T00:00:00Z');
  assert.equal(weg.total, GOOGLE_RATING_FALLBACK.total);
  assert.equal(weg.gemessenAm, GOOGLE_RATING_FALLBACK.gemessenAm);
});

test('der Zeitpunkt kommt vom Server, und source steht direkt hinter total', async () => {
  const {da, weg} = await daUndWeg(new Date(Date.now() + 1000).toISOString());
  // Die Uhr des Besuchers geht ein Jahr vor: die Anzahl bleibt wie ausgeliefert.
  const echt = Date.now;
  Date.now = () => echt() + 365 * 86400000;
  try {
    assert.equal(anzeigeWert(da).total, 447);
  } finally {
    Date.now = echt;
  }
  // Der Wächter google-rating-live-frisch liest „total,<Zahl>,source“ aus der Seite.
  for (const w of [da, weg, GOOGLE_RATING_FALLBACK]) {
    const felder = Object.keys(w);
    assert.equal(felder[felder.indexOf('total') + 1], 'source');
  }
});

test('die Anzahl entfällt nach sieben Tagen oder ohne Datum, die Note bleibt', () => {
  const wert = {rating: 4.7, total: 452, gemessenAm: '2026-12-30T06:42:16Z'};
  const nach = (tage) => anzeigeWert(wert, Date.parse(wert.gemessenAm) + tage * 86400000);
  assert.equal(nach(7).total, 452);
  assert.equal(nach(7.01).total, '');
  assert.equal(nach(7.01).rating, 4.7);
  assert.equal(anzeigeWert({...wert, gemessenAm: null}).total, '');
  assert.ok(Date.parse(GOOGLE_RATING_FALLBACK.gemessenAm), 'Ersatzwert ohne Datum');
  assert.deepEqual(
    anzeigeWert(undefined, Date.parse(GOOGLE_RATING_FALLBACK.gemessenAm)),
    GOOGLE_RATING_FALLBACK,
  );
});

test('ohne gültige Anzahl bleibt jeder Satz lesbar: leer statt null oder 0', () => {
  const {total} = anzeigeWert({rating: 4.7, total: 452, gemessenAm: null});
  assert.equal(`Alle ${total} Bewertungen ansehen`.replace(/\s+/g, ' '), 'Alle Bewertungen ansehen');
  assert.equal(`${total.toLocaleString('de-DE')} Bewertungen`.trim(), 'Bewertungen');
  // Number('') wäre 0: kein Baustein rechnet die Anzahl um.
  const app = new URL('../app/', import.meta.url);
  const treffer = readdirSync(app, {recursive: true})
    .filter((f) => /\.jsx?$/.test(f) && !f.startsWith('versionen'))
    .filter((f) => /Number\(\w+\.total\)/.test(readFileSync(new URL(f, app), 'utf8')));
  assert.deepEqual(treffer, []);
});
