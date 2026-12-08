import type { Character } from './types.js';

export function selectSessionCharacters(
  characters: readonly Character[],
  count: number,
): Character[] {
  if (!Number.isInteger(count) || count < 1 || count > characters.length) {
    throw new RangeError(`Character count must be an integer from 1 to ${characters.length}.`);
  }

  const shuffled = [...characters];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = shuffled[index];
    const swap = shuffled[swapIndex];

    if (current === undefined || swap === undefined) {
      throw new Error('Could not shuffle the character deck.');
    }

    shuffled[index] = swap;
    shuffled[swapIndex] = current;
  }

  return shuffled.slice(0, count);
}
