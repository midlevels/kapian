import assert from 'node:assert/strict';
import test from 'node:test';
import { characters } from './characters.js';
import { selectSessionCharacters } from './quiz.js';

test('selects one character when the requested count is one', () => {
  const session = selectSessionCharacters(characters, 1);

  assert.equal(session.length, 1);
});

test('selects the full deck without duplicate characters', () => {
  const session = selectSessionCharacters(characters, 300);
  const glyphs = session.map((character) => character.simplified);

  assert.equal(session.length, 300);
  assert.equal(new Set(glyphs).size, 300);
  assert.deepEqual(new Set(session), new Set(characters));
});

test('rejects counts outside the available deck', () => {
  for (const count of [0, 301, 1.5, Number.NaN]) {
    assert.throws(() => selectSessionCharacters(characters, count), RangeError);
  }
});
