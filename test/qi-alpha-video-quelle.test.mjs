/**
 * Wächter: QI ALPHA A (The-Alpha / Qi-Alpha), das Film-Video bleibt in Safari
 * nie schwarz, wenn der Browser keine Quelle abspielen kann (node --test, ohne
 * Bundler). Job 20261218-folge-the-alpha-safari-video-schwarz: das WebKit-Tor
 * meldete live in macos-safari „Video-Feld schwarz (kein Bild, kein Poster)“.
 * Ursache (gemessen, Playwright-WebKit Desktop Safari): play() auf ein Video
 * mit networkState NETWORK_NO_SOURCE schaltet WebKit vom gesetzten Poster auf
 * das leere Videobild. ROT VOR GRÜN: auf origin/main b138a04c fehlt
 * the-alpha-video-quelle.js (Import scheitert) und spiele() ruft play() ohne
 * Prüfung.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const q = await import(
  join(WURZEL, 'app/components/campaign/the-alpha-video-quelle.js')
);

test('keine Quelle: networkState NO_SOURCE und keine currentSrc', () => {
  assert.equal(q.KEINE_QUELLE, 3);
  assert.equal(q.ohneQuelle({networkState: 3, currentSrc: ''}), true);
});

test('Quelle gewählt, Wahl läuft oder noch nicht begonnen: abspielen', () => {
  assert.equal(
    q.ohneQuelle({networkState: 1, currentSrc: 'https://x/v.m3u8'}),
    false,
    'IDLE mit Quelle',
  );
  assert.equal(
    q.ohneQuelle({networkState: 2, currentSrc: 'https://x/v.mp4'}),
    false,
    'LOADING',
  );
  assert.equal(
    q.ohneQuelle({networkState: 0, currentSrc: ''}),
    false,
    'EMPTY: play() startet die Wahl selbst',
  );
  assert.equal(
    q.ohneQuelle({networkState: 3, currentSrc: 'https://x/v.mp4'}),
    false,
    'Quelle da, Netz weg',
  );
  assert.equal(q.ohneQuelle(null), false);
});

test('TapFilm: spiele() prüft die Quelle vor play() und holt bei loadstart nach', () => {
  const t = readFileSync(
    join(WURZEL, 'app/components/campaign/TheAlphaTon.jsx'),
    'utf8',
  );
  const spiele = t.slice(
    t.indexOf('const spiele = (v) =>'),
    t.indexOf('p = v.play();'),
  );
  assert.ok(spiele.length > 0, 'spiele() gefunden');
  assert.match(
    spiele,
    /if \(!iv && ohneQuelle\(v\)\)/,
    'Prüfung vor play(), nur ausserhalb des iPhone-Zweigs',
  );
  assert.match(
    spiele,
    /addEventListener\('loadstart', nachgewaehlt, \{once: true\}\)/,
    'Nachholen bei loadstart',
  );
  assert.match(
    t,
    /import \{ohneQuelle\} from '~\/components\/campaign\/the-alpha-video-quelle'/,
  );
});
