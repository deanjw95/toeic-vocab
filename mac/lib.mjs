// Pure helpers for the Mac example agent (tested in tests/mac-agent.test.ts).

export const BATCH = 25;
export const POS = ['n.', 'v.', 'adj.', 'adv.', 'prep.', 'conj.', 'phr.'];
/** Bump to regenerate every collocation with the current prompt. 2: complete chunks with a real object. */
export const COLLOC_V = 2;
/** Bump to remake every related-word list. */
export const RELATED_V = 1;

/** What the last check looked at; a changed word or meaning is checked again. */
export const checkKey = (e) => `${String(e.word ?? '').trim()}|${String(e.meaning ?? '').trim()}`;

export const SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          example: { type: 'string' },
          exampleKo: { type: 'string' },
          pos: { type: 'string', enum: POS },
          wordFix: { type: 'string' },
          meaningFix: { type: 'string' },
          collocation: { type: 'string' },
          collocationKo: { type: 'string' },
          related: {
            type: 'array',
            items: {
              type: 'object',
              properties: { word: { type: 'string' }, pos: { type: 'string' }, meaning: { type: 'string' }, kind: { type: 'string', enum: ['form', 'synonym'] } },
              required: ['word', 'pos', 'meaning', 'kind'],
            },
          },
        },
        required: ['id', 'example', 'exampleKo', 'pos', 'wordFix', 'meaningFix', 'collocation', 'collocationKo', 'related'],
      },
    },
  },
  required: ['items'],
};

/** Local calendar date and hour on this Mac (the user lives in KST). */
export function localDay(now) {
  const d = new Date(now);
  const pad = (n) => String(n).padStart(2, '0');
  return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, hour: d.getHours() };
}

/**
 * Whether this tick should generate: an app request newer than the last handled one,
 * or the daily run (first tick at or after 12:00 that the Mac is awake for).
 */
export function shouldRun(state, examples, now, dailyHour = 12) {
  const req = examples?.requestedAt ?? 0;
  if (req > (state.lastRequestHandled ?? 0)) return 'request';
  const { date, hour } = localDay(now);
  if (hour >= dailyHour && state.lastDailyDate !== date) return 'daily';
  return null;
}

/**
 * Live entries that need work, in the order they were added: no example, no part of speech, no collocation,
 * or a word/meaning that hasn't been spell-checked in its current form.
 */
export function entriesToProcess(rows) {
  return rows
    .filter((r) => r.kind === 'entry' && r.data)
    .map((r) => r.data)
    .filter((e) => !String(e.example ?? '').trim() || !e.pos || !e.collocation || e.collocationV !== COLLOC_V || e.relatedV !== RELATED_V || e.checkedFor !== checkKey(e))
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}
/** Kept for older callers: entries with no example. */
export const missingExamples = (rows) => entriesToProcess(rows).filter((e) => !String(e.example ?? '').trim());

/** Latest value of every row after a full pull (later seq wins). */
export function latestRows(rows) {
  const m = new Map();
  for (const r of rows) m.set(`${r.kind}|${r.id}`, r);
  return [...m.values()];
}

export function buildPrompt(batch) {
  const items = batch.map((e) => ({
    id: e.id, word: e.word, meaning: e.meaning, pos: e.pos || undefined,
    example: String(e.example ?? '').trim() || undefined,
  }));
  return [
    'You help a Korean learner preparing for the TOEIC. The learner typed each English word and its Korean meaning by hand.',
    'For each item return:',
    `- pos: the part of speech of the word in the learner's meaning, one of ${POS.join(' ')} (phr. for multi-word phrases and idioms).`,
    '- wordFix: if "word" is misspelled (not a real English word or phrase, e.g. "recieve", "acomodate"), the correct spelling; otherwise "". Do not change correct words, British spellings, plurals or other forms the learner chose.',
    '- meaningFix: if the Korean "meaning" has a real typo or spelling mistake (맞춤법, e.g. "수수로" for "수수료", "몇일"), the corrected Korean with the same sense; otherwise "". Spacing alone (띄어쓰기) is not a mistake. Never add, remove or reword meanings, and do not judge whether the meaning is the best translation.',
    'The same English word can appear several times with different meanings: each item is one meaning, so make its example and collocation clearly about that meaning.',
    '- example: if the item already has an example, return it unchanged. Otherwise write ONE natural English sentence in TOEIC style (Part 5/7: offices, hiring, sales, shipping, finance, events, customer service), using the (corrected) word in the learner\'s meaning, 10 to 22 words.',
    '- exampleKo: a natural Korean translation of the example.',
    '- collocation: the most common TOEIC chunk (2 to 5 words) for the (corrected) word in the learner\'s meaning, the way Korean TOEIC books teach word pairs. It must be a COMPLETE phrase with a concrete everyday business word filled in: never end on a preposition and never use placeholders like ~, A, B, sth, sb, someone, to do. Good: address (해결하다) -> "address a problem", commission (수수료) -> "earn a commission", instrumental (중요한) -> "instrumental in the merger", associate (연관 짓다) -> "associate the brand with quality", intend (의도하다) -> "intend to expand", on the agenda. Bad: "be instrumental in", "associate A with B", "intend to do". If the word is already a phrase, give a typical chunk using it (take over -> "take over a company").',
    '- related: words a TOEIC learner should learn together with this one, at most 4 in total. kind "form": up to 2 other parts of speech from the same word family that appear on the TOEIC (e.g. estimate -> estimation n., estimated adj.; efficient -> efficiency n., efficiently adv.). kind "synonym": up to 2 words that TOEIC Part 7 uses to paraphrase it in this meaning (e.g. estimate (견적) -> quote n., quotation n.; commence -> begin v.). Give each word with its pos (n. v. adj. adv. prep. conj. phr.) and a short Korean meaning. Skip a kind when there is nothing useful; never repeat the word itself.',
    '- collocationKo: a short natural Korean gloss of exactly that collocation (e.g. "문제를 해결하다", "합병에 중요한 역할을 한").',
    'Return every id exactly once. Output only the JSON object.',
    '',
    'Items:',
    JSON.stringify(items, null, 1),
  ].join('\n');
}

/** Reads `claude -p --output-format json` output, with or without --json-schema support. */
export function parseClaudeOutput(stdout) {
  const outer = JSON.parse(stdout);
  if (outer.is_error) throw new Error(String(outer.result || 'claude error'));
  let body = outer.structured_output;
  if (!body) {
    const text = String(outer.result ?? '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    body = JSON.parse(text);
  }
  if (!Array.isArray(body?.items)) throw new Error('claude did not return items');
  return body.items;
}

/**
 * Sync rows for the processed entries; anything malformed or unknown is dropped.
 * Fills a missing example and part of speech. Spelling suggestions are stored as `check`
 * for the learner to accept or dismiss in the app; nothing the learner wrote is overwritten.
 */
export function filledRows(batch, items, now) {
  const byId = new Map(batch.map((e) => [e.id, e]));
  const out = [];
  for (const it of items) {
    const e = byId.get(it.id);
    if (!e) continue;
    const hadExample = !!String(e.example ?? '').trim();
    const example = hadExample ? e.example : String(it.example ?? '').trim();
    const exampleKo = hadExample ? e.exampleKo : String(it.exampleKo ?? '').trim();
    if (!hadExample && (!example || !exampleKo)) continue;
    byId.delete(it.id);
    const pos = e.pos || (POS.includes(it.pos) ? it.pos : '');
    const wordFix = String(it.wordFix ?? '').trim();
    const meaningFix = String(it.meaningFix ?? '').trim();
    const check = {};
    if (wordFix && wordFix.toLowerCase() !== String(e.word).trim().toLowerCase()) check.word = wordFix;
    // spacing-only changes (띄어쓰기) are not worth a prompt to the learner
    if (meaningFix && meaningFix.replace(/\s+/g, '') !== String(e.meaning).replace(/\s+/g, '')) check.meaning = meaningFix;
    // a changed word or meaning gets a fresh pair; otherwise keep the one already made
    const keepPair = !!e.collocation && e.collocationV === COLLOC_V && e.checkedFor === checkKey(e);
    const collocation = keepPair ? e.collocation : String(it.collocation ?? '').trim() || e.collocation;
    const collocationKo = keepPair ? e.collocationKo : String(it.collocationKo ?? '').trim() || e.collocationKo;
    const data = { ...e, example, exampleKo, pos, checkedFor: checkKey(e), updatedAt: now };
    if (collocation) Object.assign(data, { collocation, collocationKo, collocationV: keepPair ? e.collocationV : COLLOC_V });
    const keepRelated = Array.isArray(e.related) && e.relatedV === RELATED_V && e.checkedFor === checkKey(e);
    if (!keepRelated) {
      const self = String(e.word).trim().toLowerCase();
      const seen = new Set([self]);
      data.related = (Array.isArray(it.related) ? it.related : [])
        .map((r) => ({ word: String(r?.word ?? '').trim(), pos: POS.includes(r?.pos) ? r.pos : '', meaning: String(r?.meaning ?? '').trim(), kind: r?.kind === 'synonym' ? 'synonym' : 'form' }))
        .filter((r) => r.word && r.meaning && !seen.has(r.word.toLowerCase()) && seen.add(r.word.toLowerCase()))
        .slice(0, 4);
      data.relatedV = RELATED_V;
    }
    // a word already checked as written keeps the learner's earlier decision (accepted or dismissed)
    if (e.checkedFor !== checkKey(e)) {
      if (Object.keys(check).length) data.check = check;
      else delete data.check;
    }
    out.push({ kind: 'entry', id: e.id, data, updated_at: now });
  }
  return out;
}

/**
 * One card per meaning: the same split the app does on load (src/lib/words.ts splitEntries),
 * with the same stable ids, so whichever side runs first the records match.
 */
export const splitMeanings = (m) => [...new Set(String(m ?? '').split(/\s*[,;]\s*/).map((x) => x.trim()).filter(Boolean))];
export function splitEntries(entries) {
  const out = [];
  for (const e of entries) {
    const ms = splitMeanings(e.meaning);
    if (ms.length < 2) continue;
    const { check: _c, ...base } = e;
    out.push({ ...base, meaning: ms[0], pos: String(e.pos ?? '').includes('/') ? '' : e.pos, updatedAt: e.updatedAt + 1 });
    ms.slice(1).forEach((m, i) => {
      const { exampleKo: _k, collocation: _co, collocationKo: _ck, checkedFor: _cf, ...rest } = base;
      out.push({ ...rest, id: `${e.id}~${i + 2}`, meaning: m, pos: '', example: '', encounters: 0, createdAt: e.createdAt + i + 1, updatedAt: e.updatedAt + 1 });
    });
  }
  return out;
}
