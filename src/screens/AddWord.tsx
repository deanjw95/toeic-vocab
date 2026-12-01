import { useState, type ChangeEvent } from 'react';
import type { Go } from '../App';
import { useVocab } from '../lib/store';
import { compareMeaning, noKorean, onlyEnglishWord, onlyKorean, POS, splitMeanings } from '../lib/words';
import { Icon } from '../ui';

/** Words are entered by hand: the meaning the learner wrote down sticks better. Examples are optional;
 *  missing ones are filled later by the Mac example agent (see mac/README). Each meaning is its own card:
 *  "수수료, 위원회" saves two cards, and a meaning already saved for the word counts as met again. */
export default function AddWord({ go }: { go: Go }) {
  const { entries, cards, addEntries, reencounter, syncStatus } = useVocab();
  const [word, setWord] = useState('');
  const [pos, setPos] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [saved, setSaved] = useState('');
  const [hint, setHint] = useState<{ field: string; text: string } | null>(null);

  /** Browsers can't switch the keyboard language, so wrong-script characters are dropped with a hint. */
  const filtered = (field: string, clean: (s: string) => string, set: (s: string) => void, text: string) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const v = e.target.value;
      const c = clean(v);
      set(c);
      setSaved('');
      if (c !== v) setHint({ field, text });
      else if (hint?.field === field) setHint(null);
    };

  const w0 = word.trim().toLowerCase();
  const existing = w0 ? entries.filter((e) => e.word.trim().toLowerCase() === w0) : [];
  const parts = splitMeanings(meaning);
  // which saved cards the typed meanings hit (forgot them), and which meanings are new cards
  const known = existing.filter((e) => parts.some((p) => compareMeaning(e.meaning, p) !== 'different'));
  const newParts = parts.filter((p) => !existing.some((e) => compareMeaning(e.meaning, p) !== 'different'));
  const onlyWord = !parts.length && existing.length > 0;
  const mode = !existing.length ? 'new' : onlyWord ? (existing.length === 1 ? 'known' : 'pick') : !newParts.length ? 'known' : known.length ? 'mixed' : 'add';
  const knownTargets = onlyWord && existing.length === 1 ? existing : known;
  const canSave = !!word.trim() && mode !== 'pick' && (mode === 'known' || newParts.length > 0);

  const reset = (msg: string) => {
    setSaved(msg);
    setWord(''); setPos(''); setMeaning(''); setExample(''); setHint(null);
    document.getElementById('word')?.focus();
  };

  const save = async () => {
    if (!canSave) return;
    const w = word.trim().replace(/\s+/g, ' ');
    const msgs: string[] = [];
    if (newParts.length) {
      await addEntries(newParts.map((m, i) => ({ word: w, pos: i === 0 ? pos : '', meaning: m, example: i === 0 ? example.trim() : '', day: 0, source: 'user' as const })));
      msgs.push(`${w} (${newParts.join(', ')}) 카드${newParts.length > 1 ? ` ${newParts.length}장` : ''}을 만들었어요.`);
    }
    for (const e of knownTargets) {
      await reencounter(e.id);
      msgs.push(`${e.word} (${e.meaning}): 또 만난 횟수 ${(e.encounters ?? 0) + 1}번${cards.has(e.id) ? ', 복습 카드로 다시 넣었어요' : ''}.`);
    }
    if (newParts.length && !example.trim()) msgs.push('예문은 Mac에서 채워져요.');
    reset(msgs.join(' '));
  };

  return (
    <main className="page">
      <div className="topbar">
        <button className="icon-btn" aria-label="뒤로" onClick={() => go({ name: 'words' })}><Icon name="back" /></button>
        <h1 className="h1 grow" style={{ fontSize: 20 }}>단어 추가</h1>
      </div>

      <form style={{ display: 'flex', flexDirection: 'column', gap: 16 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="field">
          <label htmlFor="word">영단어</label>
          <input id="word" lang="en" className="input en" value={word} onChange={filtered('word', onlyEnglishWord, setWord, '영단어 칸에는 영어만 들어가요. 키보드를 영어로 바꿔 주세요.')}
            autoCapitalize="none" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="예: commission" autoFocus />
          {hint?.field === 'word' && <span className="note" style={{ color: 'var(--again)' }}>{hint.text}</span>}
        </div>

        <div className="field">
          <label>품사 <span className="muted" style={{ fontWeight: 400 }}>(선택, 비워 두면 Mac이 채워요)</span></label>
          <div className="filters" role="group" aria-label="품사" style={{ flexWrap: 'wrap', overflow: 'visible' }}>
            {POS.map((p) => <button type="button" key={p} className="en" aria-pressed={pos === p} onClick={() => setPos(pos === p ? '' : p)}>{p}</button>)}
          </div>
        </div>

        <div className="field">
          <label htmlFor="meaning">뜻</label>
          <input id="meaning" lang="ko" className="input" value={meaning} onChange={filtered('meaning', onlyKorean, setMeaning, '뜻 칸에는 한국어만 들어가요. 키보드를 한글로 바꿔 주세요.')}
            autoComplete="off" placeholder="예: 수수료" />
          {hint?.field === 'meaning' && <span className="note" style={{ color: 'var(--again)' }}>{hint.text}</span>}
          {existing.length > 0 && (
            <div className="result" style={{ background: 'var(--hard-tint)', color: 'var(--hard)' }} role="status">
              <b>이미 있는 단어예요 · 카드 {existing.length}장</b>
              <span>저장된 뜻: {existing.map((e) => e.meaning).join(' / ')}</span>
              <span>
                {mode === 'pick' ? '어떤 뜻인지 적어 주세요. 저장된 뜻이면 또 만남이 올라가고, 다른 뜻이면 새 카드가 생겨요.'
                  : mode === 'known' ? '같은 뜻이라 저장하면 또 만난 횟수를 올리고 복습 카드로 다시 넣어요.'
                  : mode === 'add' ? '다른 뜻이라 이 뜻으로 새 카드를 만들어요.'
                  : `새 뜻(${newParts.join(', ')})은 새 카드로, 저장된 뜻(${known.map((e) => e.meaning).join(', ')})은 또 만남 +1로 처리해요.`}
              </span>
            </div>
          )}
          {mode === 'new' && parts.length > 1 && <span className="note">뜻이 {parts.length}개라 카드 {parts.length}장으로 나눠 저장해요.</span>}
        </div>

        <div className="field">
          <label htmlFor="example">예문 (선택)</label>
          <textarea id="example" lang="en" className="input en" style={{ fontSize: 17 }} rows={2} value={example}
            onChange={filtered('example', noKorean, setExample, '예문은 영어로 써 주세요.')} autoCapitalize="sentences" />
          {hint?.field === 'example' && <span className="note" style={{ color: 'var(--again)' }}>{hint.text}</span>}
          <span className="note">
            {syncStatus.on
              ? '비워 두면 Mac의 Claude Code가 내가 쓴 뜻에 맞는 토익 예문과 해석을 채워 줘요.'
              : '비워 두면 나중에 Mac에서 예문을 채울 수 있어요. 설정에서 기기 동기화를 먼저 켜 주세요.'}
          </span>
        </div>

        {saved && <div className="result right" role="status"><b>저장했어요</b><span>{saved}</span></div>}
        <button type="submit" className="btn" disabled={!canSave}>{mode === 'known' ? '또 만남 +1' : mode === 'add' ? '새 뜻 카드 추가' : '저장'}</button>
      </form>
      <p className="note" style={{ margin: 0 }}>뜻 하나가 카드 하나예요. 쉼표로 여러 뜻을 적으면 카드가 뜻마다 생기고, 이미 있는 뜻을 넣으면 또 만난 횟수가 올라가요.</p>
    </main>
  );
}
