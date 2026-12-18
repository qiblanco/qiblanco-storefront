/**
 * Wächter: ENDFASSUNG DER QI-ALPHA-LANDINGPAGES A/B/C (node --test, ohne
 * Bundler). Job 20261027-the-alpha-film-seiten-dunkler-kopf-z52, Christians
 * Nachträge vom 27.10.2026 (Z258–Z299):
 *  - die Seite endet mit dem roten Knopf (Z258–Z263), B ohne Live/Fragen,
 *  - der Schluss-Titel heißt „Qi Alpha®“ und steht in der Schluss-Szene
 *    über Limited First Edition (Z264, Z268–Z274),
 *  - Shop-Kopf, Band, Fuß und AI Anna fehlen auf den Film-Routen (Z275–Z279),
 *    über das Routen-Merkmal handle.filmSeite, nicht über einen Pfad,
 *  - Wörter bauen sich mit dem Scrollen auf (Z294), das Wörterbuch trägt die
 *    Fettungen der Vorlage bei unverändertem Wortlaut (Z289).
 * ROT VOR GRÜN: auf origin/main ee31b030 fehlen handle.filmSeite, istFilmSeite
 * und tapWorte, THE_ALPHA_MARKE ist 'THE ALPHA', B rendert Live und Fragen.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const lies = (f) => readFileSync(join(WURZEL, f), 'utf8');
const daten = await import(join(WURZEL, 'app/components/campaign/the-alpha-daten.js'));

const FILM_ROUTEN = [
  'app/routes/pages.Qi-Alpha.jsx',
  'app/routes/pages.Qi-Alpha-B.jsx',
  'app/routes/pages.Qi-Alpha-C.jsx',
];

test('Film-Routen tragen das Merkmal handle.filmSeite', () => {
  for (const r of FILM_ROUTEN) {
    assert.match(lies(r), /export const handle = \{filmSeite: true\};/, r);
  }
  // Gegenprobe: die Shopseite bleibt ein Shop (Kopf, Band, Anna nach Standard).
  assert.doesNotMatch(lies('app/routes/products.qi-alpha.jsx'), /filmSeite/);
});

test('root.jsx: Film-Seite ohne PageLayout und ohne Assistent', () => {
  const root = lies('app/root.jsx');
  assert.match(root, /export function istFilmSeite\(matches\)/);
  assert.match(root, /match\?\.handle\?\.filmSeite === true/);
  assert.match(root, /!filmSeite &&\s*\(salesbotSeite \|\| salesbotDeutscherShop\)/);
  assert.match(root, /filmSeite \? \(\s*(\/\/[^\n]*\n\s*)*<main data-film-seite="">/);
  // Kein Pfad-Literal der Film-Seiten im Layout.
  assert.doesNotMatch(root, /The-Alpha/);
});

test('Schluss-Titel heißt Qi Alpha® und steht in der Schluss-Szene', () => {
  assert.equal(daten.THE_ALPHA_MARKE, 'Qi Alpha®');
  assert.equal(daten.QI_ALPHA_LEISTE, 'QI ALPHA®');
  const p = lies('app/components/campaign/TheAlphaPremium.jsx');
  const edition = p.slice(p.indexOf('export function TapEdition'));
  const name = edition.indexOf('tap-marke-name');
  const titel = edition.indexOf('tap-edition-titel');
  const knopf = edition.indexOf('<TheAlphaKauf');
  assert.ok(name > 0 && name < titel && titel < knopf, 'Reihenfolge Qi Alpha® < Edition < Knopf');
  assert.doesNotMatch(p, /tap-marke-szene/, 'kein eigener Namens-Bildschirm mehr');
});

test('Seitenende: nach dem roten Knopf kommt nichts (A, B, C)', () => {
  const ende = (f) => {
    const s = lies(f);
    const nach = s.slice(s.lastIndexOf('</TapEdition>') >= 0 ? s.lastIndexOf('</TapEdition>') : s.lastIndexOf('<TapEdition />'));
    return nach.replace(/<\/?TapEdition[^>]*>/, '').split('</TapSeite>')[0].trim();
  };
  for (const f of [
    'app/components/campaign/TheAlpha.jsx',
    'app/components/campaign/TheAlphaVarianteB.jsx',
    'app/components/campaign/TheAlphaVarianteC.jsx',
  ]) {
    assert.equal(ende(f), '', `${f}: nach TapEdition steht noch etwas`);
  }
  const b = lies('app/components/campaign/TheAlphaVarianteB.jsx');
  assert.doesNotMatch(b, /<Live \/>|<Fragen \/>|TheAlphaLiveAnmeldung/);
});

test('Wörter bauen sich mit dem Scrollen auf (tapWorte)', async () => {
  const src = lies('app/components/campaign/TheAlphaPremium.jsx');
  assert.match(src, /data-tap-scrub=""/);
  assert.match(src, /data-tap-schritt=""/);
  // Die reine Zerlegung ohne Bundler nachrechnen (Funktion als Quelltext).
  const body = src.slice(src.indexOf('export function tapWorte'), src.indexOf('function Worte('));
  const tapWorte = new Function(`${body.replace('export ', '')}; return tapWorte;`)();
  assert.deepEqual(tapWorte('- Ultra High Vibe Mode -'), ['- Ultra', 'High', 'Vibe', 'Mode -']);
  assert.deepEqual(tapWorte('Klare Eingebung.'), ['Klare', 'Eingebung.']);
});

test('Wörterbuch: Wortlaut unverändert, Fettungen der Vorlage', () => {
  const wb = daten.THE_ALPHA_WOERTERBUCH;
  const text = wb.bedeutungen.map((b) => b.map((t) => t.text).join(''));
  assert.equal(text[0], 'extrem positive Ausstrahlung.');
  assert.ok(text[1].startsWith('Es beschreibt einen Zustand, in dem du voller Lebensenergie'));
  assert.ok(text[1].endsWith('die positive Erlebnisse, Erfolg und gesunde Beziehungen wie ein Magnet anzieht.'));
  const fett = wb.bedeutungen.flat().filter((t) => t.fett).map((t) => t.text);
  assert.ok(fett.includes('voller Lebensenergie, Freude, innerem Frieden und Dankbarkeit'));
  // Christian 03.11.2026: „Mach Google AI weg“, die Quellenzeile entfällt.
  assert.equal(wb.quelle, undefined);
});

test('Schluss-Szene ohne Preis und Detailzeile, kein zweiter Knopf (A, B, C)', () => {
  // Christian, Nachtrag 27.10.2026 ~21:40 Bangkok: „der knopf kommt raus“
  // (umrandeter Zwischenknopf in C) und Preis samt Detailzeile raus. Schluss
  // genau: Qi Alpha® / Limited First Edition / 111/111 / roter Knopf / Ende.
  for (const f of [
    'app/components/campaign/TheAlpha.jsx',
    'app/components/campaign/TheAlphaVarianteB.jsx',
    'app/components/campaign/TheAlphaVarianteC.jsx',
  ]) {
    const s = lies(f);
    assert.match(s, /<TapEdition \/>/, `${f}: Schluss-Szene ohne eingeschobene Kinder`);
    assert.doesNotMatch(s, /data-tac-zwischen|data-tac-preis|data-tac-sicher|data-tab-preis/, f);
    assert.equal((s.match(/<TheAlphaKauf/g) || []).length, 0, `${f}: kein eigener Knopf neben dem roten`);
  }
  for (const r of ['app/routes/pages.Qi-Alpha-B.jsx', 'app/routes/pages.Qi-Alpha-C.jsx']) {
    assert.doesNotMatch(lies(r), /PREIS_QUERY|preis=/, `${r}: lädt keinen Preis mehr`);
  }
});

/*
 * „WIE IM FILM“, ZEILEN, SCHLUSS-SZENE, ETIKETT, TON (Christian 28.10.2026,
 * Z6, Z10–Z12; Grossjob 20261028-qi-alpha-kopf-99-registered-hochgestellt-
 * ohne-bewertungen-chat-ratenzahlung, s07). Nur Variante A schaltet um; B und
 * C behalten ihren Stand. Die Kanten selbst misst die Browser-Probe
 * claude-jobs/<grossjob>/s07/probe_film_kanten.py, hier steht der Bauplan.
 * ROT VOR GRÜN: auf origin/main e12e3b88 fehlen film="szene", ton="an",
 * THE_ALPHA_ETIKETT, die Zeilen-Schritte und die Schluss-Bühne.
 */
const A = 'app/components/campaign/TheAlpha.jsx';
const B = 'app/components/campaign/TheAlphaVarianteB.jsx';
const C = 'app/components/campaign/TheAlphaVarianteC.jsx';
const PREMIUM = 'app/components/campaign/TheAlphaPremium.jsx';

test('A: Szenen-Fassung und Ton als Standard, B und C nicht', () => {
  assert.match(lies(A), /<TapSeite variante="a" film="szene" ton="an">/);
  for (const f of [B, C]) {
    assert.doesNotMatch(lies(f), /film="szene"|ton="an"/, `${f} bleibt beim Stand vom 27.10.`);
  }
});

test('A: Etikett am Seitenband heißt THE ALPHA, die Leiste bleibt QI ALPHA®', () => {
  assert.equal(daten.THE_ALPHA_ETIKETT, 'THE ALPHA');
  assert.match(lies(A), /<TapMarke bild=\{SEITENBAND\} etikett=\{THE_ALPHA_ETIKETT\} \/>/);
  assert.equal(daten.QI_ALPHA_LEISTE, 'QI ALPHA®');
});

test('Kapitelzeilen: in der Szenen-Fassung ist jede Zeile EIN Schritt', () => {
  const p = lies(PREMIUM);
  const kapitel = p.slice(p.indexOf('export function TapKapitel'), p.indexOf('function Karte('));
  assert.match(kapitel, /zeilenweise \? \(\s*<li key=\{z\} className="tap-zeile" data-tap-schritt="">\s*\{z\}/);
  assert.match(kapitel, /zeilenweise\s*\?\s*abschnitt\.zeilen\.length/);
});

test('Schluss-Szene der Szenen-Fassung: Bühne, Zeile für Zeile, Knopf zuletzt', () => {
  const p = lies(PREMIUM);
  const ed = p.slice(p.indexOf('export function TapEdition'), p.indexOf('export default TapSeite'));
  const szene = ed.slice(ed.indexOf('if (szene)'), ed.indexOf('return (\n    <section className="tap-edition"'));
  assert.match(szene, /data-tap-scrub=""/);
  assert.match(szene, /data-tap-scrub-start="1"/);
  const reihe = ['tap-marke-name', 'tap-edition-titel', 'tap-zahl', 'tap-schluss-knopf'].map((k) =>
    szene.indexOf(`className="${k}" data-tap-schritt=""`),
  );
  assert.ok(reihe.every((i, n) => i > 0 && (n === 0 || i > reihe[n - 1])), `Reihenfolge ${reihe}`);
  assert.equal((szene.match(/data-tap-schritt=""/g) || []).length, 4, 'genau vier Zeilen');
  assert.ok(szene.indexOf('</div>') > szene.indexOf('<TheAlphaKauf'), 'nach dem Knopf schließt die Bühne');
});

test('Einblenden erst, wenn die Szene davor aus dem Bild ist (bottom <= 0)', () => {
  const p = lies(PREMIUM);
  // Szenen-Kette (31.10.2026): eine ausgeblendete Szene (tap-aus) ist weg.
  assert.match(p, /const frei = !vor \|\| vor\.classList\.contains\('tap-aus'\) \|\| unterkante\(vor\) <= 0;/);
  assert.match(p, /if \(still \|\| \(frei && \(ganz \|\| r\.top < 0\)\)\)/);
  // Jede Szene trägt die Marke, in Dokument-Reihenfolge gelesen.
  for (const k of ['tap-titelkarte', 'tap-woerterbuch', 'tap-film', 'tap-kapitel-buehne', 'tap-karten', 'tap-marke', 'tap-edition-szene']) {
    const i = p.indexOf(k);
    assert.ok(i > 0 && p.slice(i, i + 400).includes('data-tap-szene=""'), `${k} trägt data-tap-szene`);
  }
});

test('® klein hochgestellt in Leiste und Etikett (Z1)', () => {
  const p = lies(PREMIUM);
  assert.match(p, /<span className="tap-leiste-marke">\s*<MarkenName marke=\{QI_ALPHA_LEISTE\} \/>/);
  assert.match(p, /<figcaption className="tap-etikett">\s*<MarkenName marke=\{bild\.etikett\} \/>/);
});

test('Ton als Standard: Start nur mit Aktivierungsgeste, Schalter rechts unten', () => {
  const t = lies('app/components/campaign/TheAlphaTon.jsx');
  const gesten = t.match(/const GESTEN = \[([^\]]*)\]/);
  assert.ok(gesten, 'GESTEN fehlt');
  assert.doesNotMatch(gesten[1], /scroll|wheel|touchmove|touchstart/, 'Scrollen ist keine Aktivierung');
  assert.match(gesten[1], /'touchend'/);
  assert.match(gesten[1], /'keydown'/);
  assert.match(t, /export function TapTon\(\{wurzel, standard = 'fenster'\}\)/);
  const css = lies('app/styles/the-alpha-premium.css');
  assert.match(css, /\.tap-seite\[data-tap-ton-standard='an'\] \.tap-ton-schalter \{\s*left: auto;\s*right: calc\(env\(safe-area-inset-right, 0px\) \+ 20px\);/);
});

test('Wörterbuch ohne Quelle: keine leere Zeile, kein leerer Scrollschritt', () => {
  // Christian 03.11.2026: „Mach Google AI weg“. ROT VOR GRÜN: auf origin/main
  // 47664891 rendert TapWoerterbuch die Quelle immer und zählt sie mit.
  const src = lies('app/components/campaign/TheAlphaPremium.jsx');
  const wb = src.slice(src.indexOf('export function TapWoerterbuch'), src.indexOf('export function TapVollbild'));
  assert.match(wb, /'--tap-schritte': eintrag\.bedeutungen\.length \+ \(eintrag\.quelle \? 1 : 0\)/);
  assert.match(wb, /\{eintrag\.quelle \? \(\s*<p className="tap-wb-quelle"/);
  for (const f of ['TheAlpha.jsx', 'TheAlphaVarianteB.jsx', 'TheAlphaVarianteC.jsx', 'the-alpha-daten.js']) {
    const code = lies(`app/components/campaign/${f}`).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.doesNotMatch(code, /Google AI/, `${f}: „Google AI“ im Code`);
  }
});
