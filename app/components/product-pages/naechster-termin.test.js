// node --test app/components/product-pages/naechster-termin.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {terminAusAntwort, terminText} from './naechster-termin.js';

const slot = (datum, zeit, utc) => ({slot_start: `${datum}T${zeit}:00+01:00`, utc, datum, zeit});
const A = slot('2027-01-07', '13:00', '2027-01-07T12:00:00Z');
const B = slot('2027-01-07', '13:30', '2027-01-07T12:30:00Z');

test('Text: volle Stunde ohne Minuten, halbe mit', () => {
  assert.equal(terminText('2027-01-07', '13:00'), 'Donnerstag, 7. Januar, 13 Uhr');
  assert.equal(terminText('2027-03-04', '09:30'), 'Donnerstag, 4. März, 9:30 Uhr');
  assert.equal(terminText('kaputt', '13:00'), '');
});

test('nimmt den frühesten künftigen Termin, unabhängig von der Reihenfolge', () => {
  const r = terminAusAntwort({buchung_moeglich: true, termine: [B, A]}, new Date('2027-01-02T00:00:00Z'));
  assert.equal(r.slot, A.slot_start);
});

test('ein verstrichener Termin aus dem Cache wird übersprungen', () => {
  const r = terminAusAntwort({buchung_moeglich: true, termine: [A, B]}, new Date('2027-01-07T12:10:00Z'));
  assert.equal(r.slot, B.slot_start);
});

test('nichts buchbar, leer oder unlesbar: null', () => {
  const j = new Date('2027-01-02T00:00:00Z');
  assert.equal(terminAusAntwort({buchung_moeglich: false, termine: [A]}, j), null);
  assert.equal(terminAusAntwort({buchung_moeglich: true, termine: []}, j), null);
  assert.equal(terminAusAntwort(null, j), null);
});
