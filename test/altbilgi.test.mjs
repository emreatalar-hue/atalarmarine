import test from 'node:test';
import assert from 'node:assert/strict';
import { addressLines } from '../lib/contact.js';

test('altbilgi adresi: sokak, numara ve ilçe / il ayrı satırda; ilçe ile il bölünmez', () => {
  assert.deepEqual(addressLines('Mansuroğlu Mah. 288 Sokak No: 31-A Demir Plaza, Bayraklı / İzmir'), ['Mansuroğlu Mah. 288 Sokak', 'No:\u00a031-A Demir Plaza', 'Bayraklı\u00a0/\u00a0İzmir']);
  assert.deepEqual(addressLines('Liman Cad. 5, Kat 2'), ['Liman Cad. 5, Kat 2']);
  assert.deepEqual(addressLines(''), []);
});
