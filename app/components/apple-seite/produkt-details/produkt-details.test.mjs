// Apple-Fassungen der Produkt-LPs und Detailseiten (Grossjob 20261029-GROSSJOB-
// alle-shop-seiten-apple-niveau-ausser-seo-geo, s05).
// node --test app/components/apple-seite/produkt-details/produkt-details.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pruefeSeite} from '../apple-seite-logik.js';
import {APPLE_SEITEN} from '../../../lib/apple-seiten.js';
import {QIONE_2_PRO_DETAILS, TECHNIK} from './qione-2-pro-details-daten.js';
import {KONJUNKTIV, texteVon} from '../apple-seite-logik.js';
import {QIHOME_DETAILS} from './qihome-details-daten.js';
import {QIBRACELET_DETAILS} from './qibracelet-details-daten.js';
import {VARIANTE} from '../../product-pages/qibracelet-alpha-daten.js';
import {FRAGEN} from '../../../data/fragen.js';

const DETAILS = {
  'qione-2-pro-details': [QIONE_2_PRO_DETAILS, '/products/qione-2-pro'],
  'qihome-details': [QIHOME_DETAILS, '/products/qihome-air'],
  'qibracelet-details': [QIBRACELET_DETAILS, '/products/qibracelet'],
};

const nurBaukasten = (liste) => liste.filter((s) => !['video', 'mikroskop', 'technik', 'frage'].includes(s.art));

test('Detailseiten: Baukasten-Regeln ohne Mangel (Hero zuerst, Anna, kein Preisanker, kein Konjunktiv)', () => {
  for (const [seite, [daten]] of Object.entries(DETAILS)) {
    assert.deepEqual(pruefeSeite(nurBaukasten(daten)), [], seite);
  }
});

test('Detailseiten: jeder Kaufknopf führt auf die eigene Kaufseite', () => {
  for (const [seite, [daten, kaufseite]] of Object.entries(DETAILS)) {
    const kaeufe = daten.filter((s) => s.cta?.text === 'Jetzt kaufen');
    assert.ok(kaeufe.length >= 2, `${seite}: Kopf und Abschluss tragen einen Kaufknopf`);
    for (const s of kaeufe) assert.equal(s.cta.href, kaufseite, `${seite} ${s.art}`);
  }
});

test('Routen lesen genau ihren Schalter und behalten C', () => {
  const routen = {
    'qione-2-pro-details': ['pages.qione-2-pro-details.jsx', '<QiOne />'],
    'qihome-details': ['pages.qihome-details.jsx', '<QiHomeLanding />'],
    'qibracelet-details': ['pages.qibracelet-details.jsx', '<QiBracelet />'],
    'qione-2-pro-shop': ['pages.qione-2-pro.jsx', '<QiOne2ProSeite'],
    'qihome-air': ['pages.qihome-air.jsx', '<QiHomeAirSeite'],
    qibracelet: ['pages.qibracelet.jsx', '<QiBraceletSeite'],
  };
  for (const [seite, [datei, alt]] of Object.entries(routen)) {
    assert.ok(APPLE_SEITEN[seite], `${seite} hat eine Zeile in apple-seiten.js`);
    const quelle = readFileSync(new URL(`../../../routes/${datei}`, import.meta.url), 'utf8');
    assert.ok(quelle.includes(`appleSeiteLaden(context, '${seite}')`), `${datei} liest ${seite}`);
    assert.ok(quelle.includes(`seite="${seite}"`), `${datei} setzt den Marker ${seite}`);
    assert.ok(quelle.includes(alt), `${datei} behält C`);
  }
});

test('Kampagnen-Zwillinge rendern dieselben Daten wie die Kaufseite', () => {
  for (const [datei, daten] of [
    ['QiOneKampagneApple.jsx', 'qione-2-pro-alpha-daten'],
    ['QiHomeAirKampagneApple.jsx', 'qihome-air-alpha-daten'],
    ['QiBraceletKampagneApple.jsx', 'qibracelet-alpha-daten'],
  ]) {
    const quelle = readFileSync(new URL(`../produkt-lp/${datei}`, import.meta.url), 'utf8');
    assert.ok(quelle.includes(`product-pages/${daten}'`), datei);
    assert.ok(quelle.includes('<AlphaVorlage'), datei);
    assert.ok(quelle.includes('APPLE_SEITE_ATTR'), datei);
  }
});

/* 360-Grad (s02, Christian 30.10.2026): kein 360-Ersatzbild ohne Drehung, und
   die Drehung passt zum Gerät im Dateinamen. Hero zuerst, damit der Kopf dreht. */
const DREHUNG_AUS_DATEI = {"360-qione-front": "qione", "360-qibracelet-winkel": "qibracelet", "360-qihome-front": "qihome"};
function pruefe360(bilder, name) {
  let n = 0;
  for (const b of bilder) {
    const m = /qb-video360-ersatzbild--(360-[a-z]+-[a-z]+)(?:-\d+)?--/.exec(b?.url || "");
    if (!m) continue;
    n++;
    assert.equal(b.drehung, DREHUNG_AUS_DATEI[m[1]], `${name}: ${m[1]} steht als Standbild`);
  }
  return n;
}

test('360: der Kopf jeder Detailseite dreht (kein Standbild)', () => {
  for (const [name, s, d] of [['qione-2-pro-details', QIONE_2_PRO_DETAILS, 'qione'], ['qihome-details', QIHOME_DETAILS, 'qihome'], ['qibracelet-details', QIBRACELET_DETAILS, 'qibracelet']]) {
    assert.equal(s[0].art, 'hero', name);
    assert.equal(s[0].bild.drehung, d, `${name}: der Kopf dreht`);
    pruefe360(s.map((x) => x.bild), name);
  }
});

// „So wirkt er“ (Auftrag 20261030-update-shop-startseite-detailseite-technologie-
// wissen-mehr-knopf): Christians Reihenfolge Feld -> Wasser -> Körper ->
// Forschung, je Schritt ein kurzer Text, ein Medium und ein „Mehr“.
test('QiOne-Detailseite: So wirkt er in Christians Reihenfolge, jeder Schritt mit Medium und Mehr', () => {
  assert.ok(QIONE_2_PRO_DETAILS.some((s) => s.art === 'technik'), 'Platz in der Sektionsliste');
  assert.deepEqual(TECHNIK.schritte.map((s) => s.id), ['feld', 'wasser', 'zelle', 'forschung']);
  for (const s of TECHNIK.schritte) {
    assert.ok(s.kurz?.length >= 1, `${s.id}: kurzer Text`);
    assert.ok(['bild', 'video', 'animation'].includes(s.medium?.art), `${s.id}: Medium`);
    if (s.medium.art === 'video') {
      assert.match(s.medium.mp4, /^https:\/\/cdn\.shopify\.com\//, `${s.id}: Video vom Shopify-CDN`);
      assert.ok(s.medium.poster, `${s.id}: Vorschaubild`);
    }
    const mehr = [...(s.mehr?.absaetze || []), ...(s.mehr?.liste?.punkte || []).map((x) => x.text)];
    assert.ok(s.mehr?.knopf && mehr.length >= 1, `${s.id}: Mehr mit Text`);
  }
  for (const t of texteVon(TECHNIK)) {
    assert.ok(!KONJUNKTIV.test(t), `Konjunktiv: ${t}`);
    assert.ok(!/™/.test(t), `Gitterchip mit ®: ${t}`);
  }
  for (const z of TECHNIK.schritte.find((s) => s.id === 'forschung').zahlen) {
    assert.match(z.quelle.href, /^\/pages\/studie-/, `${z.titel}: Fundstelle`);
  }
});

// KI-Lernschleife 2026-11-23 (Job 20261123-ki-lernschleife-bau-dach-bd394f):
// die Kundenfrage steht wörtlich als H2 mit festem Anker, die Antwort direkt
// darunter, jede Quelle ist eine eigene Seite, kein Konjunktiv.
test('QiBracelet-Detailseite: Kundenfrage als Abschnitt mit Antwort und Quellen', () => {
  const f = QIBRACELET_DETAILS.filter((s) => s.art === 'frage');
  assert.equal(f.length, 3, 'drei Frage-Abschnitte (Armband, Schutz, Passform)');
  const s = f.find((x) => x.anker === 'armband-schutz-elektrosmog');
  assert.equal(s.titel, 'Wie schützt dich ein Armband gegen Elektrosmog?');
  assert.match(s.anker, /^[a-z0-9-]+$/, 'Anker ohne Umlaut-Ersatz');
  assert.ok(!/ae|oe|ue|ss/.test(s.anker.replace(/[^a-z]/g, ' ').split(' ').filter((w) => /schuetz|heiss|groess/.test(w)).join('')), 'kein ASCII-Digraph');
  assert.ok(s.antwort && s.antwort.length > 40, 'Antwort direkt unter der Frage');
  assert.deepEqual(s.teile.map((t) => t.titel), ['Was gemessen ist']);
  for (const q of s.quellen) assert.match(q.href, /^\/pages\//, q.text);
  for (const t of texteVon(s)) {
    assert.ok(!KONJUNKTIV.test(t), `Konjunktiv: ${t}`);
    assert.ok(!/™/.test(t), `Gitterchip mit ®: ${t}`);
  }
  const quelle = readFileSync(new URL('./ProduktDetailsApple.jsx', import.meta.url), 'utf8');
  assert.ok(quelle.includes("s.art === 'frage'"), 'der Rahmen rendert art frage');
});

// KI-Lernschleife 2026-12-02 (Job 20261130-ki-lernschleife-bau-us-3ea509):
// die Suchanfrage „Qi Blanco Armband“ steht wörtlich als H2 mit festem Anker,
// vor dem Schutz-Abschnitt, Antwort direkt darunter, Produktnamen mit ®.
test('QiBracelet-Detailseite: Abschnitt „Qi Blanco Armband“', () => {
  const i = QIBRACELET_DETAILS.findIndex((s) => s.anker === 'qi-blanco-armband');
  const j = QIBRACELET_DETAILS.findIndex((s) => s.anker === 'armband-schutz-elektrosmog');
  assert.ok(i >= 0 && i < j, 'steht vor dem Schutz-Abschnitt');
  const s = QIBRACELET_DETAILS[i];
  assert.equal(s.art, 'frage');
  assert.equal(s.titel, 'Qi Blanco Armband');
  assert.match(s.antwort, /QiBracelet®/);
  for (const t of texteVon(s)) {
    assert.ok(!KONJUNKTIV.test(t), `Konjunktiv: ${t}`);
    assert.ok(!/™/.test(t), `Gitterchip mit ®: ${t}`);
    assert.ok(!/Gitterchip(?!®)/.test(t), `Gitterchip ohne ®: ${t}`);
  }
});

// SERP-Test m09 (Job 20261221-serp-test-m09-bracelet-details-d2): die Unterfrage
// steht wörtlich als H2 vor dem Abschluss, die Größen stimmen mit der Kaufseite
// überein, die Anteile ergeben 100, die Stimme steht wörtlich in den Bewertungen,
// und /pages/armband-duschen-sauna verlinkt mit genau dieser Frage.
test('QiBracelet-Detailseite: Unterfrage zu Aufbau und Passform', () => {
  const i = QIBRACELET_DETAILS.findIndex((s) => s.anker === 'qibracelet-aufbau-und-passform');
  const s = QIBRACELET_DETAILS[i];
  assert.equal(s?.titel, 'Wie ist das QiBracelet® gemacht, und passt es mir?');
  assert.equal(QIBRACELET_DETAILS[i + 1].art, 'cta', 'steht direkt vor dem Abschluss');
  const text = texteVon(s).join(' ');
  const kauf = JSON.stringify(VARIANTE);
  for (const cm of ['4,5 bis 5 cm', '6 cm', '7 bis 7,5 cm', '5,5 oder 6,5 cm', 'die kleinere Größe']) {
    assert.ok(text.includes(cm), `Abschnitt: ${cm}`);
    assert.ok(kauf.includes(cm), `Kaufseite: ${cm}`);
  }
  const [, S, M, L] = /sind (\d+) in S, (\d+) in M und (\d+) in L/.exec(text).map(Number);
  assert.equal(S + M + L, 100, 'Anteile je 100');
  const stimme = s.teile.at(-1).absaetze[0].replace(/^„|“$/g, '');
  const google = readFileSync(new URL('../../../lib/googleReviewsCurated.js', import.meta.url), 'utf8');
  assert.ok(google.includes(stimme), 'Stimme wörtlich in den Google-Bewertungen');
  const weiter = FRAGEN.flatMap((f) => f.weiter || []).filter((w) => w.pfad === '/pages/qibracelet-details');
  assert.ok(weiter.some((w) => w.text === s.titel), 'interner Link trägt die Unterfrage');
  for (const t of texteVon(s)) {
    assert.ok(!KONJUNKTIV.test(t), `Konjunktiv: ${t}`);
    assert.ok(!/™|Gitterchip(?!®)|QiBracelet(?!®)/.test(t), `Markenzeichen: ${t}`);
  }
});
