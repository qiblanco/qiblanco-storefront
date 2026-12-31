// Link-Vorschau 1200x630 (Christian 30.11.2026): jede Hauptseite zeigt ihr
// Produkt bzw. das BF-Banner, nie das Logo.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  TEILEN_BILDER,
  MARKENBILD,
  teilenBildTags,
  teilenSatz,
  rueckfallBildTags,
} from '../app/lib/teilen-vorschau.js';

test('jedes Teilbild ist 1200x630, liegt auf dem Shopify-CDN und ist kein Logo', () => {
  for (const [pfad, b] of Object.entries(TEILEN_BILDER)) {
    assert.equal(b.breite, 1200, pfad);
    assert.equal(b.hoehe, 630, pfad);
    assert.match(b.url, /^https:\/\/cdn\.shopify\.com\/.+qb-teilbild-.+-1200x630\.jpg\?v=\d+$/, pfad);
    assert.doesNotMatch(b.url.toLowerCase(), /logo/, pfad);
    assert.ok(b.alt.length > 5, pfad);
  }
});

test('Produkt zeigt sein Produkt, BF-Seite das BF-Banner, Startseite das Markenbild', () => {
  assert.match(TEILEN_BILDER['/products/qibracelet'].url, /qibracelet/);
  assert.match(TEILEN_BILDER['/products/qione-2-pro'].url, /qione/);
  assert.match(TEILEN_BILDER['/products/qi-alpha'].url, /qialpha/);
  assert.match(TEILEN_BILDER['/products/qihome-air'].url, /qihome/);
  assert.match(TEILEN_BILDER['/pages/bf-deals'].url, /black-friday-de/);
  assert.equal(TEILEN_BILDER['/'], MARKENBILD);
});

test('ohne eigenes Teilbild entsteht kein Tag (kein Doppel neben dem Bestand)', () => {
  assert.deepEqual(teilenBildTags('/pages/gibt-es-nicht'), []);
  assert.deepEqual(teilenSatz('/pages/gibt-es-nicht', {titel: 'x'}), []);
});

test('teilenSatz der BF-Seite: Titel mit Nutzen, genau ein og:image, Karte gedeckt', () => {
  // Feste Uhr im Aktionszeitraum: nach BF_DEAL_ENDE liefert die Seite richtig das Markenbild.
  const t = teilenSatz(
    '/pages/bf-deals',
    {titel: 'Black Friday Deals | Qi Blanco'},
    Date.parse('2026-12-01T12:00:00Z'),
  );
  const wert = (k) => t.filter((x) => x.property === k || x.name === k).map((x) => x.content);
  assert.deepEqual(wert('og:title'), ['Black Friday: spare bis zu 500 € | Qi Blanco']);
  assert.equal(wert('og:image').length, 1);
  assert.deepEqual(wert('twitter:card'), ['summary_large_image']);
  assert.equal(wert('og:url')[0], 'https://qiblanco.com/pages/bf-deals');
});

// PR-Manager r1 (30.11.2026): 4,8 Sterne und über 14.000 Anwender sind auf der Seite zwei
// getrennte Angaben; „bewertet mit 4,8 von über 14.000" hätte sie zu einer verschmolzen.
test('BF-Beschreibung nennt Sterne und Anwender getrennt, wie auf der Seite', () => {
  const t = teilenSatz('/pages/bf-deals', {}, Date.parse('2026-12-01T12:00:00Z'));
  const d = t.find((x) => x.property === 'og:description').content;
  assert.match(d, /4,8 Sterne, über 14\.000 zufriedene Anwender\./);
  assert.doesNotMatch(d, /[Bb]ewertet mit/);
});

// r2 (30.11.2026, PR-Manager letztes Wort): ein abgelaufener Betrag wird nie geteilt.
// Die Uhr ist die Deal-Uhr der Seite (BF_DEAL_ENDE), keine zweite Uhrzeit.
test('BF-Seite: Banner und Betrag nur bis BF_DEAL_ENDE, danach Markenbild und Seitentitel', async () => {
  const {BF_DEAL_ENDE} = await import('../app/components/black-friday-2026/bf-deals-daten.js');
  const ende = Date.parse(BF_DEAL_ENDE);
  const davor = teilenSatz('/pages/bf-deals', {titel: 'Black Friday Deals | Qi Blanco'}, ende - 1000);
  const danach = teilenSatz('/pages/bf-deals', {titel: 'Black Friday Deals | Qi Blanco'}, ende + 1000);
  const wert = (t, k) => t.filter((x) => x.property === k).map((x) => x.content);
  assert.match(wert(davor, 'og:image')[0], /black-friday-de/);
  assert.deepEqual(wert(davor, 'og:title'), ['Black Friday: spare bis zu 500 € | Qi Blanco']);
  assert.equal(wert(danach, 'og:image')[0], MARKENBILD.url);
  assert.deepEqual(wert(danach, 'og:title'), ['Black Friday Deals | Qi Blanco']);
  assert.deepEqual(wert(danach, 'og:description'), []);
  assert.doesNotMatch(JSON.stringify(danach), /500/);
});

test('Produktseiten hängen an keiner Aktionsuhr', () => {
  const spaeter = Date.parse('2027-06-01T00:00:00Z');
  assert.match(teilenBildTags('/products/qibracelet', spaeter)[0].content, /qibracelet/);
});

test('Qi-Alpha-Vorschauseite: Karte statt Favicon-Logo', () => {
  const t = teilenSatz('/products/qi-alpha', {titel: 'Qi Alpha® | Qi Blanco', typ: 'product'});
  const bild = t.filter((x) => x.property === 'og:image').map((x) => x.content);
  assert.equal(bild.length, 1);
  assert.match(bild[0], /qialpha/);
  assert.doesNotMatch(bild[0].toLowerCase(), /logo/);
});

// 31.12.2026 (Christian: das alte QiOne-Bild wird nicht mehr verwendet; keine Seite ohne Vorschaubild)
test('Rückfall: Seite ohne og:image bekommt genau eins, Seite mit og:image kein zweites', () => {
  const bild = (tags) => tags.filter((x) => x.property === 'og:image').map((x) => x.content);
  assert.deepEqual(bild(rueckfallBildTags([{name: 'robots'}, null], '/pages/uebersicht')), [MARKENBILD.url]);
  assert.deepEqual(bild(rueckfallBildTags([], undefined)), [MARKENBILD.url]);
  assert.deepEqual(bild(rueckfallBildTags([], '/products/qibracelet')), [TEILEN_BILDER['/products/qibracelet'].url]);
  assert.deepEqual(rueckfallBildTags([{property: 'og:image'}], '/pages/uebersicht'), []);
});

test('Geldhelden zeigt den QiOne 2 Pro, das Markenbild ist die Fassung v3', () => {
  assert.match(TEILEN_BILDER['/pages/geldhelden'].url, /qb-teilbild-qione-v2/);
  assert.match(MARKENBILD.url, /marke-energie-v3/);
});
