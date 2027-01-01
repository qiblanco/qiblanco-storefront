/**
 * Das alte Bild des QiOne® 2 Pro kommt im Shop-Code nicht mehr vor.
 *
 * Anlass: Christian, 31.12.2026: „hier wird z.b. immer noch das alte qione
 * bild angezeigt. das sollten wir generlel nicht mehr verwenden.“ Die Serie
 * liegt unter vielen Dateinamen im Shop; Ersatzwerte und abgelöste Fassungen
 * trugen sie weiter, ohne dass es auf einer Seite zu sehen war.
 *
 * Die Namen stehen hier selbst, weil der Shop-Code die Sperrliste des Servers
 * nicht liest (Eintrag „shop-qione-2-pro-alte-serie“, Stand 31.12.2026). Kommt
 * dort ein Name dazu, gehört er auch hierher.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Anfänge gesperrter Dateinamen: alles, was so beginnt, gehört zur alten Serie. */
const GESPERRTE_ANFAENGE = [
  'QiOne2Pro_01',
  'QiOne2Pro_02',
  'QiOne2Pro_03_transparent',
  'QiOne2Pro_mit-Siegel',
  'QiOne2Pro_mit_Siegel',
  '2xQiOne2Pro',
  'qiblanco-com-qione-2-pro-transparent',
  'qiblanco-com-qione2pro-01-dartsch-transparent',
  'ezgif-5-b78604ff40',
  'QiOne_Necklace_Bundle_v3',
  'QiOne_NecklaceBundlev3',
  'QiOne_Bracelet_Bundle_v2_Transparent',
  'qiblanco-QiOne-Kette-angebot-1',
  'QiOne-bundle-black-friday-4',
  'Wohlfuehlpaket-Bundle-min',
  'bundle-2x-qione-2-pro',
  'bundle-qione-2-pro-necklace',
  'a59f4a649602763e0660002b26c55532',
  'edacd6dd-c947-4012-88bc-2ba654c206ae-2',
  'Bildschirmfoto_2026-05-13_um_18.29.19',
  'Bildschirmfoto_2026-05-13_um_18.55.00',
  'mail-bf2026-2x-qione-2-pro-siegel',
  'mail-bf2026-qione-2-pro-necklace',
  'qb-mail-raster--2xqione2pro-studio--f36043776875',
  'qb-partner-details--partner-details-02-partnerprogramm--f67abced6296',
  'qb-teilbild-black-friday-de-1200x630',
  'qb-teilbild-black-friday-us-1200x630',
  'qb-teilbild-marke-energie-1200x630',
  'qb-teilbild-marke-energie-v2-',
];
/** Allerweltsnamen: nur der ganze Dateiname ist gesperrt. */
const GESPERRTE_DATEIEN = ['temp_MHTbnxg.jpg', 'product7.png', 'icon-qione.png'];

/** Elinas Aktionsseiten: über diese Bilder entscheidet sie selbst. */
const AKTIONSDATEIEN = new Set([
  'app/components/campaign/TenYearsDealPage.jsx',
  'app/data/ten-years-deals.js',
  'app/components/black-friday-2026/bf-deals-daten.js',
  // nennt das alte Foto nur in einem Kommentar, rendert aber die Deal-Seiten
  'app/components/black-friday-2026/bf-deal-seite.server.js',
]);

/**
 * Die Kursseite SUCHT den alten Namen im Lektionstext aus Shopify und tauscht
 * ihn gegen das neue Bild. Ohne diesen Suchbegriff käme das alte Bild zurück.
 * Erlaubt ist je Datei genau dieser eine Ausdruck, einmal.
 */
const SUCHBEGRIFF = new Map([
  ['app/components/apple-seite/lp/kurs-bilder.js', "['qiblanco-com-qione-2-pro-transparent_1.webp', {datei: 'qb-qione-2-pro-frei-vorn-v1-"],
  ['app/components/apple-seite/lp/lp.test.mjs', 'scharfeLektionsbilder(`<img src="${cdn}qiblanco-com-qione-2-pro-transparent_1.webp?'],
]);

/**
 * Noch offen, weil ältere Befunde im Livegang-Tor die Seiten sperren:
 * - QiOne2Pro und bestandsbloecke zeichnen nur /pages/qione-2-pro-b und
 *   /products/qione-2-pro-b (Symbole vor den Aufzählungspunkten, Regel D1).
 * - SchlafZellenSchutzV2 und V3 sind stillgelegte Testseiten ohne Besucher
 *   (Paritäts-Tor); das Bild ist dort nur ein Ersatzwert.
 * - Partner zeichnet /pages/partner: in Safari steht die Animation des letzten
 *   Knopfs, live genauso; das Bild ist auch dort nur ein Ersatzwert.
 * - Die drei Dateien zu /products/qione-kette zeichnet niemand: die Adresse
 *   leitet auf necklace-2 weiter, der Gewinnerschutz sperrt sie deshalb.
 * Erlaubt ist je Datei genau dieses eine Bild. Ist es ersetzt, schlägt der
 * Test an, bis die Zeile hier gestrichen ist.
 */
const OFFEN = new Map([
  ['app/components/product-pages/QiOne2Pro.jsx', '/files/QiOne2Pro_03_transparent_1.webp?v=1676978032'],
  ['app/components/rookie/shop/bestandsbloecke.jsx', '/files/QiOne2Pro_03_transparent_1.webp?v=1676978032'],
  ['app/components/campaign/Partner.jsx', '/files/QiOne2Pro_mit-Siegel_2a003117-6b48-42ea-be23-c237a78215db.webp?v=1673788196'],
  ['app/components/campaign/SchlafZellenSchutzV2.jsx', '/files/QiOne2Pro_mit-Siegel_2a003117-6b48-42ea-be23-c237a78215db.webp?v=1673788196'],
  ['app/components/campaign/SchlafZellenSchutzV3.jsx', '/files/QiOne2Pro_mit-Siegel_2a003117-6b48-42ea-be23-c237a78215db.webp?v=1673788196'],
  [
    'app/routes/products.qione-kette.jsx',
    '/files/qiblanco-com-qione-2-pro-transparent_1.webp?v=1666591476',
  ],
  [
    'app/versionen/products.qione-kette/gewinner-qione-kette-20261110.jsx',
    '/files/qiblanco-com-qione-2-pro-transparent_1.webp?v=1666591476',
  ],
  [
    'app/versionen/products.qione-kette/neu-qione-kette-20261129.jsx',
    '/files/qiblanco-com-qione-2-pro-transparent_1.webp?v=1666591476',
  ],
]);

const woertlich = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const GESPERRT = new RegExp(
  `(?<![A-Za-z0-9_-])(?:(?:${GESPERRTE_ANFAENGE.map(woertlich).join('|')})|(?:${GESPERRTE_DATEIEN.map(woertlich).join('|')})(?![A-Za-z0-9_-]))`,
);

function gesperrteZeilen(quelle) {
  return quelle
    .split('\n')
    .flatMap((zeile, i) => (GESPERRT.test(zeile) ? [`${i + 1}: ${zeile.match(GESPERRT)[0]}`] : []));
}

function dateien(ordner) {
  return readdirSync(ordner, {withFileTypes: true}).flatMap((e) => {
    const pfad = join(ordner, e.name);
    if (e.isDirectory()) return dateien(pfad);
    return /\.(jsx?|tsx?|mjs|cjs|css|json|html|md|svg|txt)$/.test(e.name) ? [pfad] : [];
  });
}

test('Die Suche erkennt die alten Namen und lässt die neuen durch', () => {
  for (const name of GESPERRTE_ANFAENGE) {
    assert.equal(gesperrteZeilen(`'https://cdn.shopify.com/files/${name}x_1.webp?v=1'`).length, 1, name);
  }
  for (const name of GESPERRTE_DATEIEN) {
    assert.equal(gesperrteZeilen(`"/files/${name}?v=1"`).length, 1, name);
  }
  for (const name of [
    'qb-qione-2-pro-frei-vorn-v1-1024x1024.webp',
    'qb-qione-2-pro-studio-siegel-v1-1080x1080.webp',
    'qb-teilbild-marke-energie-v3-1200x630.jpg',
    'qb-icon-qione-2-pro-v1.png',
    'mein-product7.png',
  ]) {
    assert.deepEqual(gesperrteZeilen(`'/files/${name}'`), [], name);
  }
});

test('Kein Bild der alten QiOne®-Serie im Shop-Code', () => {
  const liste = dateien(join(WURZEL, 'app'));
  assert.ok(liste.length > 500, `nur ${liste.length} Dateien gelesen, die Suche trägt nicht`);
  const funde = [];
  for (const pfad of liste) {
    const name = relative(WURZEL, pfad).split(sep).join('/');
    if (AKTIONSDATEIEN.has(name)) continue;
    let quelle = readFileSync(pfad, 'utf8');
    const erlaubt = SUCHBEGRIFF.get(name) ?? OFFEN.get(name);
    if (erlaubt) {
      assert.ok(quelle.includes(erlaubt), `${name}: erlaubte Stelle fehlt, Ausnahme hier streichen`);
      quelle = quelle.replace(erlaubt, '');
    }
    funde.push(...gesperrteZeilen(quelle).map((z) => `${name}:${z}`));
  }
  assert.deepEqual(funde, [], `Altes QiOne®-Bild gefunden, bitte durch das aktuelle ersetzen:\n${funde.join('\n')}`);
});
