import assert from 'node:assert/strict';
import test from 'node:test';
import { characterDecks } from './characters.js';
import { selectSessionCharacters } from './quiz.js';

const allCharacters = Object.values(characterDecks).flat();

test('each difficulty contains 300 characters', () => {
  for (const deck of Object.values(characterDecks)) {
    assert.equal(deck.length, 300);
  }
});

test('target glyphs are unique across all difficulty levels', () => {
  const seen = new Set<string>();

  for (const character of allCharacters) {
    for (const glyph of new Set([character.simplified, character.traditional])) {
      assert.equal(seen.has(glyph), false, `${glyph} is assigned to more than one target`);
      seen.add(glyph);
    }
  }
});

test('each character has a two-character example containing its target', () => {
  for (const character of allCharacters) {
    assert.equal(Array.from(character.example.simplified).length, 2);
    assert.equal(Array.from(character.example.traditional).length, 2);
    assert.ok(character.example.pinyin.trim().length > 0);
    assert.equal(character.example.pinyin.trim().split(/\s+/).length, 2);
    assert.ok(character.example.simplified.includes(character.simplified));
  }
});

test('selects the requested number without repeating characters', () => {
  const beginnerSession = selectSessionCharacters(characterDecks.beginner, 1);
  const advancedSession = selectSessionCharacters(characterDecks.advanced, 300);

  assert.equal(beginnerSession.length, 1);
  assert.equal(advancedSession.length, 300);
  assert.equal(new Set(advancedSession.map((character) => character.simplified)).size, 300);
  assert.deepEqual(new Set(advancedSession), new Set(characterDecks.advanced));
});

test('rejects counts outside the available deck', () => {
  for (const count of [0, 301, 1.5, Number.NaN]) {
    assert.throws(() => selectSessionCharacters(characterDecks.beginner, count), RangeError);
  }
});
