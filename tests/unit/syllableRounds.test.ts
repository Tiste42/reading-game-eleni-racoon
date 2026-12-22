import assert from 'node:assert/strict';
import test from 'node:test';
import { getSyllableWords } from '@/content/registry';
import { selectSyllableWords } from '@/content/syllableRounds';

test('every clapping session mixes in long words, and long words rotate', () => {
  for (const packs of [[], ['alphabet-adventure']]) {
    const words = getSyllableWords(packs);
    let recentIds: string[] = [];
    const seenLong = new Set<string>();
    for (let run = 0; run < 60; run += 1) {
      const items = selectSyllableWords(words, { count: 6, seed: `s:${run}`, recentIds, getId: (word) => word.id });
      const beats = items.map((word) => word.syllables);
      assert.equal(new Set(items.map((word) => word.id)).size, 6);
      assert.equal(beats[0], 2);
      assert.equal(beats.filter((count) => count >= 3).length, 3);
      assert.equal(beats.filter((count) => count === 1).length, 1);
      items.filter((word) => word.syllables >= 3).forEach((word) => seenLong.add(word.word));
      recentIds = items.map((word) => word.id);
    }
    assert.equal(seenLong.size, words.filter((word) => word.syllables >= 3).length);
    assert.ok(seenLong.has('watermelon'));
  }
});
