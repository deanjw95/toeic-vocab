// Input rules and duplicate checks for adding words by hand.

/** English word or phrase: letters, spaces, hyphen, apostrophe, period. */
export const onlyEnglishWord = (s: string) => s.replace(/[^A-Za-z\s'’\-.]/g, '');
/** English sentence: anything except Korean. */
export const noKorean = (s: string) => s.replace(/[ᄀ-ᇿ㄰-㆏가-힯]/g, '');
/** Korean meaning: Hangul, digits, spaces and light punctuation, no Latin letters. */
export const onlyKorean = (s: string) => s.replace(/[^ᄀ-ᇿ㄰-㆏가-힯0-9\s,./()~·;:\-?!'"…]/g, '');

const norm = (s: string) => s.replace(/[\s,./()~·;:\-?!'"…]/g, '');
const parts = (s: string) => s.split(/[,/;·]/).map(norm).filter(Boolean);

export type MeaningMatch = 'same' | 'similar' | 'different';

/** same: identical apart from spacing/punctuation. similar: one sense overlaps (e.g. "수수료" vs "수수료, 커미션"). */
export function compareMeaning(a: string, b: string): MeaningMatch {
  if (norm(a) === norm(b)) return 'same';
  const pa = parts(a), pb = parts(b);
  for (const x of pa) for (const y of pb) {
    if (x === y) return 'similar';
    if (Math.min(x.length, y.length) >= 2 && (x.includes(y) || y.includes(x))) return 'similar';
  }
  return 'different';
}

export interface DupCheck<T> {
  kind: 'new' | 'other-meaning' | 'similar' | 'same';
  matches: T[];
}

/** How a new (word, meaning) relates to what is already saved. */
export function checkDuplicate<T extends { word: string; meaning: string }>(list: T[], word: string, meaning: string): DupCheck<T> {
  const w = word.trim().toLowerCase();
  const same = list.filter((e) => e.word.trim().toLowerCase() === w);
  if (!w || !same.length) return { kind: 'new', matches: [] };
  if (!meaning.trim()) return { kind: 'other-meaning', matches: same };
  const r = same.map((e) => ({ e, m: compareMeaning(e.meaning, meaning) }));
  const exact = r.filter((x) => x.m === 'same').map((x) => x.e);
  if (exact.length) return { kind: 'same', matches: exact };
  const close = r.filter((x) => x.m === 'similar').map((x) => x.e);
  if (close.length) return { kind: 'similar', matches: close };
  return { kind: 'other-meaning', matches: same };
}

export const POS = ['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'phr.'];

/** "수수료" + "위원회" → "수수료, 위원회" (one card per word, meanings joined). */
export function mergeMeaning(old: string, add: string) {
  const a = old.trim(), b = add.trim();
  if (!a) return b;
  if (!b || compareMeaning(a, b) !== 'different') return a;
  return `${a}, ${b}`;
}

/** "n." + "v." → "n. / v." */
export function mergePos(old: string, add: string) {
  const list = [...old.split('/'), ...add.split('/')].map((s) => s.trim()).filter(Boolean);
  return [...new Set(list)].join(' / ');
}

interface Mergeable { id: string; word: string; pos: string; meaning: string; example: string; exampleKo?: string; encounters?: number; createdAt: number; updatedAt: number }

/** Folds entries that share a word into the oldest one. Returns the merged keepers and the ids to drop. */
export function mergeSameWords<T extends Mergeable>(entries: T[], now: number) {
  const groups = new Map<string, T[]>();
  for (const e of entries) {
    const k = e.word.trim().toLowerCase();
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  const keep: T[] = [];
  const drop: { id: string; into: string }[] = [];
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    g.sort((a, b) => a.createdAt - b.createdAt);
    const [first, ...rest] = g;
    const merged = rest.reduce<T>((acc, e) => ({
      ...acc,
      pos: mergePos(acc.pos, e.pos),
      meaning: mergeMeaning(acc.meaning, e.meaning),
      example: acc.example?.trim() ? acc.example : e.example,
      exampleKo: acc.example?.trim() ? acc.exampleKo : e.exampleKo,
      encounters: (acc.encounters ?? 0) + (e.encounters ?? 0) + (compareMeaning(acc.meaning, e.meaning) === 'different' ? 0 : 1),
    }), first);
    keep.push({ ...merged, updatedAt: now });
    for (const e of rest) drop.push({ id: e.id, into: first.id });
  }
  return { keep, drop };
}

/** Same key the Mac agent stores in `checkedFor` (mac/lib.mjs checkKey). */
export const checkKey = (e: { word: string; meaning: string }) => `${e.word.trim()}|${e.meaning.trim()}`;

/** Words the Mac agent still has to look at: no example, no part of speech, or not spell-checked as written. */
/** Same as COLLOC_V in mac/lib.mjs. */
export const COLLOC_V = 2;
/** Same as RELATED_V in mac/lib.mjs. */
export const RELATED_V = 1;
export const needsAgent = (e: { word: string; meaning: string; pos?: string; example?: string; collocation?: string; collocationV?: number; relatedV?: number; checkedFor?: string }) =>
  !e.example?.trim() || !e.pos || !e.collocation || e.collocationV !== COLLOC_V || e.relatedV !== RELATED_V || e.checkedFor !== checkKey(e);

/** "수수료, 위원회" → ["수수료", "위원회"]: one card per meaning. */
export const splitMeanings = (m: string) => [...new Set(m.split(/\s*[,;]\s*/).map((x) => x.trim()).filter(Boolean))];

interface Splittable { id: string; pos: string; meaning: string; example: string; exampleKo?: string; createdAt: number; updatedAt: number; encounters?: number; collocation?: string; collocationKo?: string; check?: unknown; checkedFor?: string }

/**
 * Splits entries that hold several meanings into one entry per meaning. The first meaning keeps
 * the id (and so its card, logs and example); the others get stable ids `${id}~${n}` so every
 * device that runs this produces the same records. Timestamps stay close to the original so
 * anything newer from another device (e.g. examples the Mac filled) wins on sync.
 */
export function splitEntries<T extends Splittable>(entries: T[]) {
  const out: T[] = [];
  for (const e of entries) {
    const ms = splitMeanings(e.meaning);
    if (ms.length < 2) continue;
    const pos = e.pos.includes('/') ? '' : e.pos;
    out.push({ ...e, meaning: ms[0], pos, check: undefined, updatedAt: e.updatedAt + 1 });
    ms.slice(1).forEach((m, i) => out.push({
      ...e, id: `${e.id}~${i + 2}`, meaning: m, pos: '', example: '', exampleKo: undefined, encounters: 0,
      collocation: undefined, collocationKo: undefined, check: undefined, checkedFor: undefined,
      createdAt: e.createdAt + i + 1, updatedAt: e.updatedAt + 1,
    }));
  }
  return out;
}
