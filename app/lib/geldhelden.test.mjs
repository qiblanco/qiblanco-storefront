import test from 'node:test';
import assert from 'node:assert/strict';
import {geldheldenZiel, mitGeldheldenRabatt} from './geldhelden.js';

test('5 % je Stück, auf den Cent abgeschnitten', () => {
  assert.equal(mitGeldheldenRabatt('1238.0'), 1176.1);
  assert.equal(mitGeldheldenRabatt('1248.40'), 1185.98);
  assert.equal(mitGeldheldenRabatt('99.99'), 95); // 4,9995 -> 4,99
});

test('ohne lesbaren Preis keine Zahl', () => {
  for (const x of [null, undefined, '', 'abc', 0]) assert.equal(mitGeldheldenRabatt(x), null);
});

test('alte Adresse behält die Abfrage', () => {
  assert.equal(
    geldheldenZiel('https://qiblanco.com/pages/exclusive-solutions?utm_source=x&sca_ref=1.ab'),
    '/pages/geldhelden?utm_source=x&sca_ref=1.ab',
  );
  assert.equal(geldheldenZiel('https://qiblanco.com/pages/exclusive-solutions'), '/pages/geldhelden');
});
