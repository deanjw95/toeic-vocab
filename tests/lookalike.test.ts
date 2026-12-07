import { describe, expect, it } from 'vitest';
import { groupByStart, sameMeaningGroups, spellingPairs } from '../src/lib/lookalike';

const w = (...words: string[]) => words.map((word) => ({ word }));

describe('groupByStart', () => {
  it('puts words in the longest matching family', () => {
    const g = groupByStart(w('accept', 'accompany', 'adjust', 'commission', 'commute', 'concise'));
    const acc = g.find((x) => x.prefix === 'acc')!;
    expect(acc.words).toEqual(['accept', 'accompany']);
    expect(g.find((x) => x.prefix === 'ad')!.words).toEqual(['adjust']);
    expect(g.find((x) => x.prefix === 'com')!.words).toEqual(['commission', 'commute']);
    expect(acc.missing.some(([m]) => m === 'accept')).toBe(false);
    expect(acc.missing.some(([m]) => m === 'accurate')).toBe(true);
  });
  it('finds other shared starts only with two or more words', () => {
    const g = groupByStart(w('vendor', 'vending', 'quota', 'Vendor'));
    expect(g.map((x) => x.prefix)).toEqual(['vend']);
    expect(groupByStart(w('venue', 'venture', 'Venue'))).toEqual([]);
  });
  it('skips phrases and short words', () => {
    expect(groupByStart(w('out of stock', 'out of order', 'due', 'dues'))).toEqual([]);
  });
});

describe('spellingPairs', () => {
  it('pairs words a letter or two apart, not inflections', () => {
    expect(spellingPairs(w('adapt', 'adopt', 'approve', 'approved', 'discreet', 'discrete'))).toEqual([
      ['adapt', 'adopt'],
      ['discreet', 'discrete'],
    ]);
  });
});

describe('sameMeaningGroups', () => {
  it('groups different words with the same sense, ignoring 하다/되다 endings', () => {
    const g = sameMeaningGroups([
      { word: 'assess', meaning: '평가하다' },
      { word: 'appraise', meaning: '평가, 감정하다' },
      { word: 'evaluate', meaning: '평가 하다' },
      { word: 'assess', meaning: '부과하다' },
      { word: 'compensate', meaning: '보상하다' },
    ]);
    expect(g).toHaveLength(1);
    expect(g[0].words).toEqual(['appraise', 'assess', 'evaluate']);
  });
  it('needs two different words', () => {
    expect(sameMeaningGroups([{ word: 'fee', meaning: '수수료' }, { word: 'Fee', meaning: '수수료' }])).toEqual([]);
  });
});
