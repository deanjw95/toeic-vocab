import { editDistance } from './quiz';

/** A series of TOEIC words that start the same way and are easy to mix up. */
export interface Family {
  prefix: string;
  /** Reference words (word, short meaning) shown when they are not in the learner's deck yet. */
  words: [string, string][];
}

/** Hand-picked TOEIC words per start. Longer prefixes win, so "accept" lands in acc-, not ac-. */
export const FAMILIES: Family[] = [
  { prefix: 'acc', words: [['accept', '받아들이다'], ['access', '접근, 이용'], ['accommodate', '수용하다, 숙박을 제공하다'], ['accompany', '동반하다'], ['accomplish', '성취하다'], ['accordingly', '그에 따라'], ['account', '계좌, 설명하다(for)'], ['accountant', '회계사'], ['accumulate', '축적하다'], ['accurate', '정확한']] },
  { prefix: 'app', words: [['appeal', '호소하다, 매력'], ['appear', '나타나다, ~인 것 같다'], ['appliance', '가전제품'], ['applicant', '지원자'], ['application', '지원서, 적용'], ['apply', '지원하다, 적용하다'], ['appoint', '임명하다'], ['appraisal', '평가'], ['appreciate', '감사하다, 진가를 알다'], ['approach', '접근하다, 접근법'], ['appropriate', '적절한'], ['approve', '승인하다'], ['approximately', '대략']] },
  { prefix: 'com', words: [['commence', '시작하다'], ['commend', '칭찬하다'], ['commerce', '상업'], ['commission', '수수료, 위원회, 의뢰하다'], ['commit', '전념하다, 약속하다'], ['commodity', '상품, 원자재'], ['commute', '통근하다'], ['compatible', '호환되는'], ['compensate', '보상하다'], ['competent', '유능한'], ['compile', '모으다, 편집하다'], ['complement', '보완하다'], ['compliment', '칭찬(하다)'], ['comply', '준수하다(with)'], ['component', '부품, 구성 요소'], ['comprehensive', '포괄적인'], ['comprise', '구성하다']] },
  { prefix: 'con', words: [['concise', '간결한'], ['conclude', '결론짓다, 체결하다'], ['conduct', '수행하다'], ['confer', '협의하다, 수여하다'], ['confidential', '기밀의'], ['confident', '자신 있는'], ['confirm', '확인하다'], ['conform', '따르다(to)'], ['consecutive', '연속적인'], ['consent', '동의'], ['considerable', '상당한'], ['considerate', '사려 깊은'], ['consistent', '일관된'], ['consult', '상담하다'], ['contract', '계약'], ['contribute', '기여하다'], ['convene', '소집하다'], ['convenient', '편리한']] },
  { prefix: 'dis', words: [['discard', '버리다'], ['disclose', '공개하다'], ['discontinue', '단종하다, 중단하다'], ['discount', '할인'], ['discreet', '신중한'], ['discrete', '별개의'], ['discrepancy', '불일치'], ['dismiss', '해고하다, 묵살하다'], ['dispatch', '발송하다'], ['dispense', '나누어 주다'], ['display', '진열하다'], ['dispose', '처분하다(of)'], ['dispute', '분쟁'], ['disrupt', '방해하다'], ['distinct', '뚜렷한, 별개의'], ['distinguish', '구별하다'], ['distribute', '배포하다']] },
  { prefix: 'ex', words: [['exceed', '초과하다'], ['excel', '뛰어나다'], ['exceptional', '탁월한'], ['excess', '초과'], ['exclusive', '독점적인'], ['execute', '실행하다'], ['exempt', '면제된'], ['exhibit', '전시하다'], ['expand', '확장하다'], ['expedite', '신속히 처리하다'], ['expend', '소비하다'], ['expense', '비용'], ['expire', '만료되다'], ['extend', '연장하다'], ['extensive', '광범위한']] },
  { prefix: 'pre', words: [['precede', '앞서다'], ['preceding', '이전의'], ['precise', '정확한'], ['predict', '예측하다'], ['preliminary', '예비의'], ['premises', '구내, 부지'], ['prescribe', '처방하다'], ['preserve', '보존하다'], ['presume', '추정하다'], ['prevail', '우세하다'], ['prevent', '막다'], ['previous', '이전의']] },
  { prefix: 'pro', words: [['procedure', '절차'], ['proceed', '진행하다'], ['proceeds', '수익금'], ['proficient', '능숙한'], ['prohibit', '금지하다'], ['prolong', '연장하다'], ['promote', '승진시키다, 홍보하다'], ['prompt', '즉각적인, 촉발하다'], ['proportion', '비율'], ['proposal', '제안(서)'], ['prospect', '전망'], ['prosperous', '번영하는'], ['provide', '제공하다'], ['provision', '공급, 조항']] },
  { prefix: 'per', words: [['perceive', '인지하다'], ['perform', '수행하다'], ['perishable', '상하기 쉬운'], ['permanent', '영구적인'], ['permit', '허가하다, 허가증'], ['persist', '지속하다'], ['personal', '개인의'], ['personnel', '직원, 인사과'], ['perspective', '관점'], ['persuade', '설득하다'], ['pertain', '관련되다(to)']] },
  { prefix: 're', words: [['receipt', '영수증, 수령'], ['recipient', '수령인'], ['reimburse', '상환하다'], ['relocate', '이전하다'], ['renew', '갱신하다'], ['renovate', '보수하다'], ['replace', '교체하다'], ['represent', '대표하다'], ['reserve', '예약하다'], ['resign', '사임하다'], ['respectful', '공손한'], ['respective', '각각의'], ['retain', '보유하다'], ['retrieve', '회수하다']] },
  { prefix: 'ad', words: [['adapt', '적응하다, 각색하다'], ['adopt', '채택하다'], ['adept', '능숙한'], ['adhere', '고수하다(to)'], ['adjacent', '인접한'], ['adjourn', '휴회하다'], ['adjust', '조정하다'], ['administer', '관리하다, 시행하다'], ['advance', '진보, 사전의'], ['advise', '조언하다, 알리다']] },
  { prefix: 'ass', words: [['assemble', '조립하다, 모이다'], ['assess', '평가하다'], ['asset', '자산'], ['assign', '배정하다'], ['assist', '돕다'], ['associate', '관련시키다, 동료'], ['assume', '가정하다, 맡다'], ['assure', '보장하다']] },
  { prefix: 'att', words: [['attach', '첨부하다'], ['attain', '달성하다'], ['attempt', '시도하다'], ['attend', '참석하다'], ['attendee', '참석자'], ['attention', '주의'], ['attire', '복장'], ['attract', '끌어들이다'], ['attribute', '~의 탓으로 돌리다(to)']] },
  { prefix: 'sub', words: [['submit', '제출하다'], ['subscribe', '구독하다'], ['subsequent', '이후의'], ['subsidiary', '자회사'], ['substantial', '상당한'], ['substitute', '대체하다'], ['subtract', '빼다']] },
  { prefix: 'in', words: [['incentive', '장려책'], ['incur', '(비용을) 발생시키다'], ['indicate', '나타내다'], ['inform', '알리다'], ['inquire', '문의하다'], ['inspect', '점검하다'], ['install', '설치하다'], ['instruct', '지시하다'], ['insure', '보험에 들다'], ['intend', '의도하다'], ['inventory', '재고']] },
  { prefix: 'im', words: [['immediate', '즉각적인'], ['implement', '시행하다'], ['imply', '암시하다'], ['impose', '부과하다'], ['impress', '감명을 주다'], ['improve', '개선하다']] },
  { prefix: 'de', words: [['decline', '감소하다, 거절하다'], ['dedicate', '헌신하다'], ['defect', '결함'], ['defer', '연기하다'], ['delegate', '위임하다, 대표'], ['deliberate', '신중한, 의도적인'], ['demonstrate', '시연하다'], ['deposit', '보증금, 예금'], ['designate', '지정하다'], ['detach', '떼다'], ['deteriorate', '악화되다'], ['devote', '바치다']] },
];

const familyOf = (w: string) =>
  FAMILIES.filter((f) => w.startsWith(f.prefix)).sort((a, b) => b.prefix.length - a.prefix.length)[0];

export interface Group<T> {
  /** "com" for a hand-picked family, or the shared first letters for one found in the deck. */
  prefix: string;
  family?: Family;
  /** The learner's entries in this group, all meanings of each word. */
  entries: T[];
  /** Distinct words of the learner's in this group. */
  words: string[];
  /** Reference words of the family the learner doesn't have yet. */
  missing: [string, string][];
}

const key = (s: string) => s.trim().toLowerCase();

/**
 * Groups the learner's words by how they start: hand-picked families first (longest prefix wins),
 * then any other first-four-letter start shared by two or more of their words. Single words are left out,
 * except that a family is kept when it has at least one of the learner's words.
 */
export function groupByStart<T extends { word: string }>(entries: T[]): Group<T>[] {
  const byKey = new Map<string, { family?: Family; entries: T[] }>();
  for (const e of entries) {
    const w = key(e.word);
    if (w.includes(' ') || w.length < 4) continue; // phrases and short words don't form a series
    const f = familyOf(w);
    const k = f ? f.prefix : w.slice(0, 4);
    const g = byKey.get(k) ?? { family: f, entries: [] };
    g.entries.push(e);
    byKey.set(k, g);
  }
  const out: Group<T>[] = [];
  for (const [prefix, g] of byKey) {
    const words = [...new Set(g.entries.map((e) => key(e.word)))].sort();
    if (words.length < 2 && !g.family) continue;
    const have = new Set(words);
    const missing = g.family ? g.family.words.filter(([w]) => !have.has(w)) : [];
    out.push({ prefix, family: g.family, entries: g.entries, words, missing });
  }
  return out.sort((a, b) => b.words.length - a.words.length || a.prefix.localeCompare(b.prefix));
}

/** Pairs of the learner's words that differ by a letter or two (adapt / adopt, precede / proceed). */
export function spellingPairs<T extends { word: string }>(entries: T[]): [string, string][] {
  const words = [...new Set(entries.map((e) => key(e.word)).filter((w) => !w.includes(' ') && w.length >= 5))].sort();
  const pairs: [string, string][] = [];
  for (let i = 0; i < words.length; i++)
    for (let j = i + 1; j < words.length; j++) {
      const a = words[i], b = words[j];
      if (Math.abs(a.length - b.length) > 2) continue;
      // an inflection of the same word (approve / approved) isn't a mix-up
      if (a.startsWith(b) || b.startsWith(a)) continue;
      const d = editDistance(a, b);
      if (d === 1 || (d === 2 && Math.min(a.length, b.length) >= 7)) pairs.push([a, b]);
    }
  return pairs;
}

/** The core of one sense: no spacing or punctuation, and 보상하다 / 보상되다 / 보상 count as one. */
const senseCore = (s: string) => s.replace(/[\s,./()~·;:\-?!'"…]/g, '').replace(/(하다|되다|시키다|하는|된|한)$/, '');

export interface SameMeaning<T> {
  /** The sense as the learner first wrote it. */
  meaning: string;
  entries: T[];
  words: string[];
}

/** Different words the learner gave the same meaning (assess / appraise = 평가하다), for Part 7 paraphrases. */
export function sameMeaningGroups<T extends { word: string; meaning: string }>(entries: T[]): SameMeaning<T>[] {
  const byCore = new Map<string, { meaning: string; entries: T[] }>();
  for (const e of entries) {
    const senses = e.meaning.split(/[,/;·]/).map((s) => s.trim()).filter(Boolean);
    for (const s of new Set(senses)) {
      const k = senseCore(s);
      if (k.length < 2) continue; // one syllable is too loose to group on
      const g = byCore.get(k) ?? { meaning: s, entries: [] };
      if (!g.entries.includes(e)) g.entries.push(e);
      byCore.set(k, g);
    }
  }
  const out: SameMeaning<T>[] = [];
  for (const g of byCore.values()) {
    const words = [...new Set(g.entries.map((e) => key(e.word)))].sort();
    if (words.length >= 2) out.push({ meaning: g.meaning, entries: g.entries, words });
  }
  return out.sort((a, b) => b.words.length - a.words.length || a.meaning.localeCompare(b.meaning));
}
