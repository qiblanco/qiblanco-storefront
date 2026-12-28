/**
 * Chat-Widget über dem Kaufknopf: die reine Entscheidung, hermetisch.
 *
 * Anlass: Job 20260926-chat-widget-verdeckt-kaufknopf-desktop. Live am
 * 2026-09-26 bei 1280x800 trafen 12 von 20 Punkten der Knopf-Mittellinie den
 * Kaufknopf, der Rest das geschlossene Widget. Die Lagen unten sind diese
 * gemessenen Rechtecke.
 *
 * Ein grüner Test hier ist KEIN Wirkungsnachweis. Ob der Knopf im gerenderten
 * Shop treffbar ist, misst der Hit-Test am Rand (Job-Ordner,
 * pruefungen/probe_kaufknopf_chat_frei.py).
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';

import {
  ABSTAND_PX,
  ueberdecktKaufknopf,
} from '../app/lib/kaufknopf-chat.js';

const r = (left, top, right, bottom) => ({left, top, right, bottom});

// Gemessen live 1280x800, Ruhelage: Knopf und geschlossenes Widget samt Blase.
const KNOPF_1280 = r(701, 715, 1101, 785);
const RAHMEN_1280 = r(926, 640, 1258, 793);

const lage = (abweichung = {}) => ({
  rahmen: RAHMEN_1280,
  knoepfe: [KNOPF_1280],
  fensterHoehe: 800,
  angedockt: false,
  beruehrt: false,
  ...abweichung,
});

test('der gemessene Befund: geschlossenes Widget über dem Knopf wird unterdrückt', () => {
  assert.equal(ueberdecktKaufknopf(lage()), true);
});

test('Knopf weit oberhalb des Widgets: Widget bleibt stehen', () => {
  assert.equal(ueberdecktKaufknopf(lage({knoepfe: [r(701, 365, 1101, 435)]})), false);
});

test('Knopf knapp neben dem Widget (innerhalb der Luft) zählt als Überdeckung', () => {
  const knapp = r(701, 715, RAHMEN_1280.left - ABSTAND_PX + 1, 785);
  assert.equal(ueberdecktKaufknopf(lage({knoepfe: [knapp]})), true);
  const frei = r(701, 715, RAHMEN_1280.left - ABSTAND_PX - 1, 785);
  assert.equal(ueberdecktKaufknopf(lage({knoepfe: [frei]})), false);
});

test('der offene Chat wird nie unterdrückt: angedockt', () => {
  assert.equal(ueberdecktKaufknopf(lage({angedockt: true})), false);
});

test('der offene Chat wird nie unterdrückt: höher als 60 % des Fensters', () => {
  // Offenes Overlay auf dem Handy: fast so hoch wie der Schirm.
  assert.equal(
    ueberdecktKaufknopf(lage({rahmen: r(8, 40, 406, 848), fensterHoehe: 896,
      knoepfe: [r(10, 700, 404, 770)]})),
    false,
  );
});

test('der offene Chat wird nie unterdrückt: der Kunde hat hineingeklickt', () => {
  assert.equal(ueberdecktKaufknopf(lage({beruehrt: true})), false);
});

test('ohne Rahmen, ohne Kasten oder ohne Knopf: keine Unterdrückung', () => {
  assert.equal(ueberdecktKaufknopf(lage({rahmen: null})), false);
  assert.equal(ueberdecktKaufknopf(lage({rahmen: r(0, 0, 0, 0)})), false);
  assert.equal(ueberdecktKaufknopf(lage({knoepfe: []})), false);
  assert.equal(ueberdecktKaufknopf(lage({knoepfe: [r(0, 0, 0, 0)]})), false);
});

test('ein zweiter Knopf, der überdeckt, genügt', () => {
  assert.equal(
    ueberdecktKaufknopf(lage({knoepfe: [r(701, 100, 1101, 170), KNOPF_1280]})),
    true,
  );
});

// NAHT Signal -> app.css (Nachzug 2026-09-28, Vollzug ov1f0335e4ad): der Loader
// läuft vor der Hydration, das Signal danach. app.css muss das Widget
// ausblenden, solange genau das Attribut fehlt, das die Komponente setzt.
// Zwei Namen, zwei Dateien: nur dieser Test hält sie zusammen.
test('app.css blendet das Widget aus, bis das Signal bereit ist', async () => {
  const {readFileSync} = await import('node:fs');
  const {BEREIT_ATTRIBUT, RAHMEN_ID} = await import('../app/lib/kaufknopf-chat.js');
  const css = readFileSync(new URL('../app/styles/app.css', import.meta.url), 'utf8');
  const regel = new RegExp(
    `html:not\\(\\[${BEREIT_ATTRIBUT}\\]\\)\\s*#${RAHMEN_ID}\\s*\\{[^}]*visibility:\\s*hidden`,
  );
  assert.match(css, regel);
  const komponente = readFileSync(
    new URL('../app/components/KaufknopfChatSignal.jsx', import.meta.url),
    'utf8',
  );
  assert.match(komponente, /setAttribute\(BEREIT_ATTRIBUT/);
});

// LP-Knöpfe (Job 20261001-lp-kaufknoepfe-chatblase-verdeckt): die Ausgänge
// einer Landingpage zur Kaufseite zählen als Kaufknopf, am Pfad entschieden.
test('LP-Kaufausgang: genau die Kaufziele des LP-Blocks, nicht ihre Nachbarpfade', async () => {
  const {istLpKaufausgang, LP_KAUFZIELE, LP_KAUFAUSGANG_VORFILTER} = await import(
    '../app/lib/kaufknopf-chat.js'
  );
  assert.deepEqual(
    [...LP_KAUFZIELE].sort(),
    ['/pages/qibracelet', '/pages/qihome-air', '/pages/qione-2-pro'],
  );
  for (const pfad of LP_KAUFZIELE) {
    assert.equal(istLpKaufausgang(pfad), true, pfad);
    assert.equal(istLpKaufausgang(pfad + '/'), true, pfad + '/');
    assert.ok(LP_KAUFAUSGANG_VORFILTER.includes(`main a[href*="${pfad}"]`));
  }
  for (const pfad of [
    '/pages/qione-2-pro-details',
    '/pages/qione-2-pro-2x',
    '/products/qione-2-pro',
    '/pages/E-Smog-Schutz',
    '/',
    '',
    undefined,
  ]) {
    assert.equal(istLpKaufausgang(pfad), false, String(pfad));
  }
});

// Öffentlicher Block (Job 20261001-oeffentlicher-block-chatblase-verdeckt-
// produktknoepfe): Knöpfe zur Produkt- bzw. Kaufseite, erkannt an Ziel und
// Knopf-Optik. Die Werte unten sind die im Zensus gemessenen.
test('öffentliches Produktziel: jede /products/<handle> und die Detailseiten, sonst nichts', async () => {
  const {
    istOeffentlichesProduktziel,
    OEFFENTLICHE_DETAILZIELE,
    OEFFENTLICH_KNOPF_VORFILTER,
  } = await import('../app/lib/kaufknopf-chat.js');
  assert.deepEqual(
    [...OEFFENTLICHE_DETAILZIELE].sort(),
    ['/pages/qibracelet-details', '/pages/qihome-details', '/pages/qione-2-pro-details'],
  );
  assert.ok(OEFFENTLICH_KNOPF_VORFILTER.includes('main a[href*="/products/"]'));
  for (const pfad of [
    '/products/qione-2-pro',
    '/products/qione-2-pro/',
    '/products/qi-master',
    '/products/crystal-cacao-create',
    ...OEFFENTLICHE_DETAILZIELE,
  ]) {
    assert.equal(istOeffentlichesProduktziel(pfad), true, pfad);
    if (OEFFENTLICHE_DETAILZIELE.includes(pfad)) {
      assert.ok(OEFFENTLICH_KNOPF_VORFILTER.includes(`main a[href*="${pfad}"]`));
    }
  }
  for (const pfad of [
    '/products',
    '/products/',
    '/products/qione-2-pro/reviews',
    '/pages/partner-details',
    '/pages/qione-2-pro',
    '/pages/erfahrungen',
    '/collections/zeremonie-kakao',
    '/collections/zeremonie-kakao/products/crystal-cacao-create',
    '/cart',
    '/',
    '',
    undefined,
  ]) {
    assert.equal(istOeffentlichesProduktziel(pfad), false, String(pfad));
  }
});

test('Knopf-Optik: Fläche oder Rahmen an vier Seiten, kein Textlink, keine Karte', async () => {
  const {hatKnopfOptik, KNOPF_MAX_HOEHE_PX} = await import('../app/lib/kaufknopf-chat.js');
  const optik = (abweichung = {}) => ({
    display: 'block',
    flaeche: false,
    raender: [0, 0, 0, 0],
    hoehe: 58,
    hatBild: false,
    ...abweichung,
  });
  // erf__weiter auf /pages/erfahrungen: inline-block, gefüllt, ohne Rahmen
  assert.equal(hatKnopfOptik(optik({display: 'inline-block', flaeche: true})), true);
  // btn--secondary: 2 px sichtbarer Rahmen, keine Fläche
  assert.equal(hatKnopfOptik(optik({raender: [2, 2, 2, 2], hoehe: 73})), true);
  // btn--text qb-gv__weg (Geschwister-Vergleich): 2 px Rahmen in durchsichtiger
  // Farbe; die Komponente meldet ihn deshalb als 0 und der Link ist kein Knopf
  assert.equal(hatKnopfOptik(optik({raender: [0, 0, 0, 0], hoehe: 47})), false);
  // UpsellLink „Mehr erfahren" in der Produktkarte: block, weder Fläche noch Rahmen
  assert.equal(hatKnopfOptik(optik({hoehe: 29})), false);
  // qbp__produkt auf /pages/podcasts: nur eine Unterlinie
  assert.equal(hatKnopfOptik(optik({raender: [0, 0, 1, 0], hoehe: 25})), false);
  // Link im Fließtext, auch mit Marker-Hintergrund
  assert.equal(hatKnopfOptik(optik({display: 'inline', flaeche: true, hoehe: 18})), false);
  // Produktkarte mit Fläche: zu hoch (lp-pw-produkt 186 px) oder mit Bild
  assert.equal(hatKnopfOptik(optik({flaeche: true, hoehe: 186})), false);
  assert.equal(hatKnopfOptik(optik({flaeche: true, hoehe: 72, hatBild: true})), false);
  assert.equal(hatKnopfOptik(optik({flaeche: true, hoehe: KNOPF_MAX_HOEHE_PX})), true);
  assert.equal(hatKnopfOptik(optik({flaeche: true, hoehe: KNOPF_MAX_HOEHE_PX + 1})), false);
  // ohne Kasten oder mit kaputter Eingabe: kein Knopf
  assert.equal(hatKnopfOptik(optik({flaeche: true, hoehe: 0})), false);
  assert.equal(hatKnopfOptik(optik({raender: [2, 2, 2]})), false);
  assert.equal(hatKnopfOptik(optik({raender: undefined})), false);
});

test('farbeDeckt: transparent und Alpha 0 decken nicht, beide Schreibweisen', async () => {
  const {farbeDeckt} = await import('../app/lib/kaufknopf-chat.js');
  for (const farbe of ['rgb(0, 0, 0)', 'rgb(199, 162, 88)', 'rgba(0, 0, 0, 0.5)',
    'rgb(0 0 0 / 0.5)', 'rgb(0 0 0 / 40%)', 'rgb(12 34 56)', 'oklch(0.7 0.1 80)',
    'color(srgb 0 0 0 / 1)']) {
    assert.equal(farbeDeckt(farbe), true, farbe);
  }
  for (const farbe of ['rgba(0, 0, 0, 0)', 'rgb(0 0 0 / 0)', 'rgb(0 0 0 / 0%)',
    'rgba(255, 255, 255, 0.04)', 'transparent', '', undefined, null]) {
    assert.equal(farbeDeckt(farbe), false, String(farbe));
  }
});

// ─── s03 (25.10.2026): das Gesicht rutscht über die Kaufleiste ─────────────
// Gemessen live 25.10.2026, /products/qione-2-pro, 390x844: Kugel-Rahmen
// [309,763,74,74], Leiste [0,781,390,63], Knopf der Leiste ab y≈789.
const KUGEL = {left: 309, top: 763, right: 383, bottom: 837};
const LEISTE = {left: 0, top: 781, right: 390, bottom: 844};
const LEISTEN_KNOPF = {left: 150, top: 789, right: 374, bottom: 836};

test('chatHub: Unterkante des Rahmens 8 px über der Leiste, aus beiden Rechtecken', async () => {
  const {chatHub, ABSTAND_PX} = await import('../app/lib/kaufknopf-chat.js');
  const hub = chatHub({ruhe: KUGEL, leisten: [LEISTE], fensterHoehe: 844, angedockt: false, an: true});
  assert.equal(hub, 837 - 781 + ABSTAND_PX);
  // Blase (größer) rutscht um dieselbe Regel, nicht um eine Konstante
  const blase = {left: 85, top: 612, right: 383, bottom: 837};
  assert.equal(chatHub({ruhe: blase, leisten: [LEISTE], fensterHoehe: 844, angedockt: false, an: true}), 64);
  // höhere Leiste -> größerer Hub
  assert.equal(chatHub({ruhe: KUGEL, leisten: [{...LEISTE, top: 760}], fensterHoehe: 844,
    angedockt: false, an: true}), 837 - 760 + 8);
});

test('chatHub: kein Hub ohne Leiste, bei offenem Chat, angedockt, Schalter aus', async () => {
  const {chatHub} = await import('../app/lib/kaufknopf-chat.js');
  const basis = {ruhe: KUGEL, leisten: [LEISTE], fensterHoehe: 844, angedockt: false, an: true};
  assert.equal(chatHub({...basis, leisten: []}), 0);
  assert.equal(chatHub({...basis, angedockt: true}), 0);
  assert.equal(chatHub({...basis, an: false}), 0);
  // offenes Fenster auf dem Handy (fast so hoch wie der Schirm)
  assert.equal(chatHub({...basis, ruhe: {left: 8, top: 60, right: 382, bottom: 836}}), 0);
  // Leiste unter dem Fenster (versteckt: translateY(110%)) zählt nicht
  assert.equal(chatHub({...basis, leisten: [{left: 0, top: 850, right: 390, bottom: 913}]}), 0);
  // Leiste nicht waagrecht unter dem Rahmen
  assert.equal(chatHub({...basis, leisten: [{left: 0, top: 781, right: 200, bottom: 844}]}), 0);
  // Rahmen ohne Kasten (display:none bei offenem Dialog)
  assert.equal(chatHub({...basis, ruhe: {left: 0, top: 0, right: 0, bottom: 0}}), 0);
  // Rahmen schon frei über der Leiste
  assert.equal(chatHub({...basis, ruhe: {left: 309, top: 600, right: 383, bottom: 700}}), 0);
});

test('Hochrutschen: Zielrechteck deckt den Knopf der Leiste nicht, die Ruhelage schon', async () => {
  const {chatHub, verschoben, ueberdecktKaufknopf} = await import('../app/lib/kaufknopf-chat.js');
  const lage = (rahmen) => ueberdecktKaufknopf({rahmen, knoepfe: [LEISTEN_KNOPF], fensterHoehe: 844,
    angedockt: false, beruehrt: false});
  assert.equal(lage(KUGEL), true, 'Stand vor s03: Ausblenden');
  const hub = chatHub({ruhe: KUGEL, leisten: [LEISTE], fensterHoehe: 844, angedockt: false, an: true});
  assert.equal(lage(verschoben(KUGEL, hub)), false);
});

// ─── #80 (01.11.2026): ausweichen auch vor Knöpfen im Seiteninhalt ──────────
// Gemessen live 31.10.2026 ~23:50Z, /pages/start-b, 390x844: Blasenrahmen
// [85,649, 298x188] über dem Hero-Knopf, iframe ab dem Laden visibility:hidden.
// Die Knopf-Lage ist eine Rechenlage in dieser Zone, kein Messwert.
const BLASE_START_B = {left: 85, top: 649, right: 383, bottom: 837};
const HERO_KNOPF = {left: 16, top: 700, right: 374, bottom: 756};
// Diese Tests beschreiben das Ausweichen von #80. Seit s06 (16.11.2026) gilt
// es nur noch mit KNOPF_FEST_AN = false (Rückweg) oder ab Desktop-Breite; die
// feste Lage auf Handy und Tablet prüfen die s06-Tests weiter unten.
const ruhig = {leisten: [], pfeile: [], fensterHoehe: 844, angedockt: false, fest: false};

test('ausweichStrecke: die Blase rutscht über den Hero-Knopf, statt zu verschwinden', async () => {
  const {ausweichStrecke, verschoben, ueberdecktKaufknopf} = await import('../app/lib/kaufknopf-chat.js');
  const vorher = ueberdecktKaufknopf({rahmen: BLASE_START_B, knoepfe: [HERO_KNOPF], fensterHoehe: 844,
    angedockt: false, beruehrt: false});
  assert.equal(vorher, true, 'Stand vor #80: Ausblenden');
  const {hub, frei} = ausweichStrecke({...ruhig, ruhe: BLASE_START_B, knoepfe: [HERO_KNOPF]});
  assert.equal(frei, true);
  assert.equal(hub, 837 - 700 + ABSTAND_PX);
  assert.equal(ueberdecktKaufknopf({rahmen: verschoben(BLASE_START_B, hub), knoepfe: [HERO_KNOPF],
    fensterHoehe: 844, angedockt: false, beruehrt: false}), false);
});

test('ausweichStrecke: ohne Hindernis Ruhelage, ohne Leiste zählen Slider-Pfeile nicht', async () => {
  const {ausweichStrecke} = await import('../app/lib/kaufknopf-chat.js');
  assert.deepEqual(ausweichStrecke({...ruhig, ruhe: KUGEL, knoepfe: []}), {hub: 0, frei: true});
  // Schnitt von OEFFENTLICH_KNOPF_VORFILTER unverändert: in der Ruhelage weicht der Chat nur Kaufknöpfen
  const pfeil = {left: 330, top: 770, right: 370, bottom: 810};
  assert.deepEqual(ausweichStrecke({...ruhig, ruhe: KUGEL, knoepfe: [], pfeile: [pfeil]}), {hub: 0, frei: true});
  // Knopf links neben der Kugel verdrängt nichts
  assert.deepEqual(ausweichStrecke({...ruhig, ruhe: KUGEL, knoepfe: [{left: 16, top: 770, right: 290, bottom: 826}]}),
    {hub: 0, frei: true});
});

test('ausweichStrecke: über der Leiste hüpft die Kugel auch über die Slider-Pfeile (qione-2-pro-b@412)', async () => {
  const {ausweichStrecke, chatHub, verschoben} = await import('../app/lib/kaufknopf-chat.js');
  const basis = chatHub({ruhe: KUGEL, leisten: [LEISTE], fensterHoehe: 844, angedockt: false, an: true});
  const ziel = verschoben(KUGEL, basis);
  // Pfeil genau unter der hochgerutschten Kugel (s05-Nachtrag: zwei runde Pfeile unter der Kugel)
  const pfeil = {left: 334, top: ziel.top + 10, right: 374, bottom: ziel.top + 50};
  const {hub, frei} = ausweichStrecke({...ruhig, ruhe: KUGEL, leisten: [LEISTE], knoepfe: [LEISTEN_KNOPF],
    pfeile: [pfeil]});
  assert.equal(frei, true);
  assert.equal(hub, Math.ceil(KUGEL.bottom - pfeil.top + ABSTAND_PX));
  assert.ok(hub > basis);
  // ohne Pfeil bleibt es beim Hub der Leiste (die Kaufleiste behält ihren Weg)
  assert.deepEqual(ausweichStrecke({...ruhig, ruhe: KUGEL, leisten: [LEISTE], knoepfe: [LEISTEN_KNOPF]}),
    {hub: basis, frei: true});
});

test('ausweichStrecke: die kleinste freie Strecke, auch über zwei Knöpfe', async () => {
  const {ausweichStrecke} = await import('../app/lib/kaufknopf-chat.js');
  const unten = {left: 16, top: 790, right: 374, bottom: 846};
  const darueber = {left: 16, top: 700, right: 374, bottom: 756};
  const {hub, frei} = ausweichStrecke({...ruhig, ruhe: KUGEL, knoepfe: [unten, darueber]});
  assert.equal(frei, true);
  // über den unteren allein (837-790+8=55) läge die Kugel auf dem oberen
  assert.equal(hub, 837 - 700 + ABSTAND_PX);
});

test('ausweichStrecke: Rückfall nur, wenn keine Strecke frei ist; Schalter aus = Stand vor #80', async () => {
  const {ausweichStrecke, RAND_PX} = await import('../app/lib/kaufknopf-chat.js');
  // Knöpfe bis an den Seitenkopf: jede Strecke deckt einen oder ragt über den Rand
  const stapel = [];
  for (let y = 0; y < 844; y += 60) stapel.push({left: 16, top: y, right: 374, bottom: y + 56});
  const r = ausweichStrecke({...ruhig, ruhe: KUGEL, knoepfe: stapel});
  assert.equal(r.frei, false);
  assert.ok(KUGEL.top - r.hub >= RAND_PX);
  const aus = ausweichStrecke({...ruhig, ruhe: BLASE_START_B, knoepfe: [HERO_KNOPF], ausweichen: false});
  assert.deepEqual(aus, {hub: 0, frei: false});
  // offener Chat und angedockt: nie Rückfall, nie Verschiebung
  const offen = {left: 8, top: 60, right: 382, bottom: 836};
  assert.deepEqual(ausweichStrecke({...ruhig, ruhe: offen, knoepfe: [HERO_KNOPF]}), {hub: 0, frei: true});
  assert.deepEqual(ausweichStrecke({...ruhig, ruhe: KUGEL, knoepfe: [HERO_KNOPF], angedockt: true}),
    {hub: 0, frei: true});
  assert.deepEqual(ausweichStrecke({...ruhig, ruhe: null, knoepfe: [HERO_KNOPF]}), {hub: 0, frei: true});
});

test('ausweichStrecke: Desktop 1280 (Job 20260926), die Blase weicht dem Warenkorb-Knopf nach oben', async () => {
  const {ausweichStrecke, verschoben, ueberdecktKaufknopf} = await import('../app/lib/kaufknopf-chat.js');
  // Desktop-Breite: das Ausweichen gilt dort auch mit KNOPF_FEST_AN (s06).
  const {hub, frei} = ausweichStrecke({leisten: [], pfeile: [], fensterHoehe: 800, fensterBreite: 1280,
    angedockt: false, ruhe: RAHMEN_1280, knoepfe: [KNOPF_1280]});
  assert.equal(frei, true);
  assert.equal(ueberdecktKaufknopf(lage({rahmen: verschoben(RAHMEN_1280, hub)})), false);
});

test('verschiebungY/ruhelage: Zwischenwert des Übergangs wird herausgerechnet', async () => {
  const {verschiebungY, ruhelage} = await import('../app/lib/kaufknopf-chat.js');
  assert.equal(verschiebungY('none'), 0);
  assert.equal(verschiebungY(''), 0);
  assert.equal(verschiebungY(undefined), 0);
  assert.equal(verschiebungY('matrix(1, 0, 0, 1, 0, -31.5)'), -31.5);
  assert.equal(verschiebungY('matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -64, 0, 1)'), -64);
  assert.equal(verschiebungY('matrix(kaputt)'), 0);
  // mitten im Hochrutschen gemessen: top 731.5 bei ty -31.5 -> Ruhelage 763
  const r = ruhelage({left: 309, top: 731.5, right: 383, bottom: 805.5}, -31.5);
  assert.deepEqual(r, KUGEL);
  assert.equal(ruhelage(null, 3), null);
});

test('rahmenOffen: angedockt oder höher als der Deckel', async () => {
  const {rahmenOffen} = await import('../app/lib/kaufknopf-chat.js');
  assert.equal(rahmenOffen({rahmen: KUGEL, fensterHoehe: 844, angedockt: false}), false);
  assert.equal(rahmenOffen({rahmen: KUGEL, fensterHoehe: 844, angedockt: true}), true);
  assert.equal(rahmenOffen({rahmen: {left: 8, top: 60, right: 382, bottom: 836}, fensterHoehe: 844,
    angedockt: false}), true);
  assert.equal(rahmenOffen({rahmen: null, fensterHoehe: 844, angedockt: false}), false);
});

test('jede Sticky-Kaufleiste trägt data-qb-chat-weicht (s03-r2, Christian 26.10.: Gesicht rutscht hoch)', async () => {
  // Eigenschaft statt Liste: jede Komponente, die eine Leiste per
  // `<name>-sticky--sichtbar` bzw. `qb-kaufleiste--sichtbar` einblendet, muss
  // der Kugel sagen, dass sie ausweichen soll. Belegfall: /pages/start-b
  // (StickyKaufknopf) - die Kugel lag auf „Jetzt kaufen“.
  const {readFileSync, readdirSync, statSync} = await import('node:fs');
  const {join} = await import('node:path');
  const wurzel = new URL('../app/components/', import.meta.url).pathname;
  const dateien = [];
  const lauf = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) lauf(p);
      else if (n.endsWith('.jsx')) dateien.push(p);
    }
  };
  lauf(wurzel);
  // Zweites Merkmal (s03-r5, 31.10.): data-section="…sticky-kaufknopf" am
  // eigenen Element. Die Apple-Fassung von LP B blendet ihren festen Knopf per
  // `szs-fest--sichtbar` ein und fiel durch den Klassennamen-Zaun.
  const leisten = dateien.filter((p) =>
    /(-sticky|qb-kaufleiste)--sichtbar|data-section="[^"]*sticky-kaufknopf"/.test(readFileSync(p, 'utf8')));
  assert.ok(leisten.length >= 4, `zu wenige Leisten gefunden: ${leisten.length}`);
  const ohne = leisten.filter((p) => !readFileSync(p, 'utf8').includes("data-qb-chat-weicht={sichtbar ? '' : undefined}"));
  assert.deepEqual(ohne, []);
});

test('Träger (WebKit): die Ruhelage zieht iframe- UND Träger-Verschiebung ab', async () => {
  const {verschiebungKetteY, ruhelage, TRAEGER_ID} = await import('../app/lib/kaufknopf-chat.js');
  assert.equal(TRAEGER_ID, 'qiblanco-salesbot-widget-traeger');
  // ohne Träger (Blink): wie verschiebungY allein
  assert.equal(verschiebungKetteY(['matrix(1, 0, 0, 1, 0, -31.5)', 'none']), -31.5);
  // mit Träger: iframe unverschoben, Träger -64 (Endlage des Rutschens, gemessen 03.11.2026)
  assert.equal(verschiebungKetteY(['none', 'matrix(1, 0, 0, 1, 0, -64)']), -64);
  assert.equal(verschiebungKetteY([undefined, 'matrix(kaputt)']), 0);
  assert.equal(verschiebungKetteY(null), 0);
  const r = ruhelage({left: 309, top: 699, right: 383, bottom: 773}, verschiebungKetteY(['none', 'matrix(1, 0, 0, 1, 0, -64)']));
  assert.deepEqual(r, KUGEL);
});

test('Träger: CSS-Hälfte nie ohne JS-Hälfte (sonst sinkt Anna auf die Leiste)', async () => {
  const {readFileSync} = await import('node:fs');
  const {HUB_ATTRIBUT, RAHMEN_ID, TRAEGER_ID} = await import('../app/lib/kaufknopf-chat.js');
  const css = readFileSync(new URL('../app/styles/app.css', import.meta.url), 'utf8');
  assert.match(css, new RegExp(`html\\[${HUB_ATTRIBUT}\\]\\s*#${TRAEGER_ID}\\s*\\{[^}]*transform:\\s*translate3d`));
  assert.match(css, new RegExp(`#${TRAEGER_ID}\\s+#${RAHMEN_ID}\\s*\\{[^}]*transform:\\s*none\\s*!important`));
  const komponente = readFileSync(
    new URL('../app/components/KaufknopfChatSignal.jsx', import.meta.url),
    'utf8',
  );
  assert.match(komponente, /closest\(`#\$\{TRAEGER_ID\}`\)/);
  assert.match(komponente, /verschiebungKetteY\(/);
});

// ─── Preis (Job 20261106-salesbot-blasen-verdecken-preis-tablet768) ──────────
// Gemessen live 10.11.2026, /pages/qione-2-pro-b, 768x1024, Zustimmung alle:
// Rahmen in Ruhelage [463,787, 298x230], Kaufknopf [440,807, 328x70],
// Preisblock „1.087 € 1.238 €“ [440,685, 328x102]. Hub live 219 px: Anna
// wich dem Knopf aus und landete auf dem Preis.
const RAHMEN_768 = {left: 463, top: 787, right: 761, bottom: 1017};
const KNOPF_768 = {left: 440, top: 807, right: 768, bottom: 877};
const PREIS_768 = {left: 440, top: 685, right: 768, bottom: 787};
const tablet = {leisten: [], pfeile: [], fensterHoehe: 1024, angedockt: false, fest: false};
const deckt = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

test('Preis: Stand vor dem Bau landet Anna auf dem Preis (Rot, qione-2-pro-b@768)', async () => {
  const {ausweichStrecke, verschoben} = await import('../app/lib/kaufknopf-chat.js');
  const alt = ausweichStrecke({...tablet, ruhe: RAHMEN_768, knoepfe: [KNOPF_768], preise: [PREIS_768],
    preisWeicht: false});
  assert.equal(alt.hub, Math.ceil(1017 - 807 + ABSTAND_PX));
  assert.equal(deckt(verschoben(RAHMEN_768, alt.hub), PREIS_768), true, 'der gemessene Befund');
});

test('Preis: Anna weicht Knopf UND Preis aus und deckt keinen von beiden', async () => {
  const {ausweichStrecke, verschoben} = await import('../app/lib/kaufknopf-chat.js');
  const {hub, frei} = ausweichStrecke({...tablet, ruhe: RAHMEN_768, knoepfe: [KNOPF_768], preise: [PREIS_768]});
  assert.equal(frei, true);
  assert.equal(hub, Math.ceil(1017 - 685 + ABSTAND_PX));
  const ziel = verschoben(RAHMEN_768, hub);
  assert.equal(deckt(ziel, PREIS_768), false);
  assert.equal(deckt(ziel, KNOPF_768), false);
  assert.ok(ziel.top >= 8, 'bleibt im Fenster');
});

test('Preis: ein Preis allein unter der Ruhelage verdrängt die Blase ebenfalls', async () => {
  const {ausweichStrecke} = await import('../app/lib/kaufknopf-chat.js');
  const preis = {left: 440, top: 900, right: 768, bottom: 950};
  const {hub, frei} = ausweichStrecke({...tablet, ruhe: RAHMEN_768, knoepfe: [], preise: [preis]});
  assert.equal(frei, true);
  assert.equal(hub, Math.ceil(1017 - 900 + ABSTAND_PX));
  // links neben dem Rahmen verdrängt er nichts
  assert.deepEqual(ausweichStrecke({...tablet, ruhe: RAHMEN_768, knoepfe: [],
    preise: [{left: 16, top: 900, right: 300, bottom: 950}]}), {hub: 0, frei: true});
});

test('Preis: ohne Preis-Rechtecke bleibt alles wie vorher (kein Seiteneffekt)', async () => {
  const {ausweichStrecke} = await import('../app/lib/kaufknopf-chat.js');
  assert.deepEqual(ausweichStrecke({...tablet, ruhe: RAHMEN_768, knoepfe: [KNOPF_768]}),
    {hub: Math.ceil(1017 - 807 + ABSTAND_PX), frei: true});
});

test('Preis: das Merkmal sitzt an allen Preisblöcken der Kaufseiten', async () => {
  const {readFile} = await import('node:fs/promises');
  const {PREIS_SELEKTOR} = await import('../app/lib/kaufknopf-chat.js');
  assert.equal(PREIS_SELEKTOR, 'main [data-qb-preis]');
  for (const datei of ['../app/components/ProductPrice.jsx', '../app/components/product-pages/AlphaVorlage.jsx',
    '../app/components/campaign/TheAlphaShop.jsx']) {
    const src = await readFile(new URL(datei, import.meta.url), 'utf8');
    assert.match(src, /data-qb-preis=""/, datei);
  }
  const signal = await readFile(new URL('../app/components/KaufknopfChatSignal.jsx', import.meta.url), 'utf8');
  assert.match(signal, /PREIS_SELEKTOR/);
  assert.match(signal, /selectNodeContents\(p\)/, 'Inhalt, nicht Kasten');
  assert.match(signal, /^\s+preise,\n/m);
});

// ─── s06 (Grossjob 20261115-...-anna-knopf-fest, 16.11.2026) ────────────────
// Christian 15.11.: „das Gesicht [...] faehrt mit hoch. Vor allem, wenn die
// Blase angezeigt wird [...] Auf dem iPhone.“ Gemessen live 15.11. (s02,
// WebKit 402x800): Hub 10-179 px ohne Kaufleiste. Unter FEST_UNTER_BREITE_PX
// hebt nur noch die sichtbare Kaufleiste den Knopf, und ausgeblendet wird nie.
const handy = {leisten: [], pfeile: [], fensterHoehe: 844, fensterBreite: 390, angedockt: false};

test('s06 Rot: Stand vor s06 (Schalter aus) hebt die Kugel am Inhalts-Knopf und die Blase am Hero-Knopf', async () => {
  const {ausweichStrecke} = await import('../app/lib/kaufknopf-chat.js');
  const knopf = {left: 16, top: 790, right: 374, bottom: 846};
  assert.ok(ausweichStrecke({...handy, ruhe: KUGEL, knoepfe: [knopf], fest: false}).hub > 0);
  assert.ok(ausweichStrecke({...handy, ruhe: BLASE_START_B, knoepfe: [HERO_KNOPF], fest: false}).hub > 0);
});

test('s06: auf dem Handy steht die Kugel fest über Kaufknopf, Preis und Pfeil, und sie bleibt sichtbar', async () => {
  const {ausweichStrecke} = await import('../app/lib/kaufknopf-chat.js');
  const knopf = {left: 16, top: 790, right: 374, bottom: 846};
  const preis = {left: 200, top: 760, right: 380, bottom: 800};
  const pfeil = {left: 330, top: 770, right: 370, bottom: 810};
  assert.deepEqual(ausweichStrecke({...handy, ruhe: KUGEL, knoepfe: [knopf], preise: [preis], pfeile: [pfeil]}),
    {hub: 0, frei: true});
  // Die Blase ebenso (Christian: „vor allem, wenn die Blase angezeigt wird“)
  assert.deepEqual(ausweichStrecke({...handy, ruhe: BLASE_START_B, knoepfe: [HERO_KNOPF]}), {hub: 0, frei: true});
  // Kein Ausblenden mehr, auch nicht im Stapel bis an den Seitenkopf
  const stapel = [];
  for (let y = 0; y < 844; y += 60) stapel.push({left: 16, top: y, right: 374, bottom: y + 56});
  assert.deepEqual(ausweichStrecke({...handy, ruhe: KUGEL, knoepfe: stapel}), {hub: 0, frei: true});
});

test('s06: die sichtbare Kaufleiste hebt den Knopf weiter, genau um den Hub der Leiste, Pfeile hin oder her', async () => {
  const {ausweichStrecke, chatHub} = await import('../app/lib/kaufknopf-chat.js');
  const basis = chatHub({ruhe: KUGEL, leisten: [LEISTE], fensterHoehe: 844, angedockt: false, an: true});
  assert.ok(basis > 0);
  const pfeil = {left: 334, top: KUGEL.top - basis + 10, right: 374, bottom: KUGEL.top - basis + 50};
  assert.deepEqual(ausweichStrecke({...handy, ruhe: KUGEL, leisten: [LEISTE], knoepfe: [LEISTEN_KNOPF],
    pfeile: [pfeil]}), {hub: basis, frei: true});
  // mit Blase: derselbe Bezug (Unterkante), also dieselbe Strecke
  const blase = {...BLASE_START_B, bottom: KUGEL.bottom};
  assert.equal(ausweichStrecke({...handy, ruhe: blase, leisten: [LEISTE], knoepfe: [HERO_KNOPF]}).hub,
    chatHub({ruhe: blase, leisten: [LEISTE], fensterHoehe: 844, angedockt: false, an: true}));
});

test('s06: Tablet 768 fest, Desktop ab 1024 weicht weiter aus; knopfStehtFest an der Grenze', async () => {
  const {ausweichStrecke, knopfStehtFest, FEST_UNTER_BREITE_PX} = await import('../app/lib/kaufknopf-chat.js');
  assert.equal(FEST_UNTER_BREITE_PX, 1024);
  assert.equal(knopfStehtFest(1023), true);
  assert.equal(knopfStehtFest(1024), false);
  assert.equal(knopfStehtFest(undefined), true, 'ohne Breite gilt der Handy-Fall');
  assert.equal(knopfStehtFest(390, false), false, 'Rückweg: Schalter aus');
  const t = {leisten: [], pfeile: [], fensterHoehe: 1024, angedockt: false};
  assert.deepEqual(ausweichStrecke({...t, fensterBreite: 768, ruhe: RAHMEN_768, knoepfe: [KNOPF_768],
    preise: [PREIS_768]}), {hub: 0, frei: true});
  assert.ok(ausweichStrecke({...t, fensterBreite: 1024, ruhe: RAHMEN_768, knoepfe: [KNOPF_768],
    preise: [PREIS_768]}).hub > 0);
});

test('s06: die Komponente reicht die Fensterbreite durch (sonst gälte fest auch auf dem Desktop)', async () => {
  const {readFile} = await import('node:fs/promises');
  const quelle = await readFile(new URL('../app/components/KaufknopfChatSignal.jsx', import.meta.url), 'utf8');
  assert.match(quelle, /fensterBreite:\s*window\.innerWidth/);
});

// Job 20261129-anna-desktop-einwilligungsleiste-ecke: live gemessen 29.11.2026 auf qiblanco.com/.
// Desktop 1440x900: Leiste #qb-einwilligung [0,831 1440x69], Annas Kugel [1351,811 82x82].
// iPhone 390x844: Blatt [0,582 390x262], Kugel unten rechts 74x74 im Rand 7.
test('Einwilligungsleiste: Anna steht ganz über dem offenen Hinweis, Desktop und Handy', async () => {
  const lib = await import('../app/lib/kaufknopf-chat.js');
  // Geprüft wird das Verhalten, nicht der Schalterwert: der Rückweg EINWILLIGUNG_HEBT_AN = false
  // lässt diesen Test grün (ausweichStrecke kennt den Schalter nicht, die Komponente liest ihn).
  assert.equal(lib.EINWILLIGUNG_LEISTE_SELEKTOR, '#qb-einwilligung:not([hidden])');
  const desktopKugel = r(1351, 811, 1433, 893);
  const desktopLeiste = r(0, 831, 1440, 900);
  const d = lib.ausweichStrecke({
    ruhe: desktopKugel, leisten: [desktopLeiste], knoepfe: [], fensterHoehe: 900,
    fensterBreite: 1440, angedockt: false,
  });
  assert.equal(d.hub, 893 - 831 + lib.ABSTAND_PX);
  assert.equal(d.frei, true);
  // Ziellage deckt die Leiste nicht mehr: Unterkante ABSTAND_PX über ihrer Oberkante.
  assert.equal(desktopKugel.bottom - d.hub, desktopLeiste.top - lib.ABSTAND_PX);
  const handyKugel = r(309, 763, 383, 837);
  const handyBlatt = r(0, 582, 390, 844);
  const h = lib.ausweichStrecke({
    ruhe: handyKugel, leisten: [handyBlatt], knoepfe: [], fensterHoehe: 844,
    fensterBreite: 390, angedockt: false,
  });
  assert.equal(h.hub, 837 - 582 + lib.ABSTAND_PX);
  // Geschlossen hat die Leiste kein Rechteck: kein Hub.
  assert.equal(lib.chatHub({ruhe: desktopKugel, leisten: [r(0, 0, 0, 0)], fensterHoehe: 900, angedockt: false}), 0);
});

test('der offene Chat endet über dem offenen Einwilligungshinweis', async () => {
  const {hinweisKuerzung} = await import('../app/lib/kaufknopf-chat.js');
  const hinweis = r(0, 831, 1440, 900);
  const fall = {offen: true, hinweis, fensterHoehe: 900, an: true};
  assert.equal(hinweisKuerzung(fall), 69);
  assert.equal(hinweisKuerzung({...fall, offen: false}), 0, 'geschlossen: nichts kürzen');
  assert.equal(hinweisKuerzung({...fall, hinweis: null}), 0, 'kein Hinweis: volle Höhe');
  assert.equal(hinweisKuerzung({...fall, an: false}), 0, 'Rückweg');
  // Handy hoch: Blatt ab y 582 von 844; Handy quer: zu wenig Platz, unverändert.
  assert.equal(hinweisKuerzung({...fall, hinweis: r(0, 582, 390, 844), fensterHoehe: 844}), 262);
  assert.equal(hinweisKuerzung({...fall, hinweis: r(0, 240, 844, 390), fensterHoehe: 390}), 0);
});
