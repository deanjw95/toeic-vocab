import { useMemo, useState } from 'react';
import type { Go } from '../App';
import { groupByStart, sameMeaningGroups, spellingPairs } from '../lib/lookalike';
import { useVocab } from '../lib/store';
import type { Entry } from '../lib/types';
import { Icon, speak } from '../ui';

type View = 'start' | 'meaning' | 'spelling';

/** Look-alikes side by side: words that start the same way (com-, dis-, app-, acc-…), words with the same meaning,
 *  and words spelled a letter or two apart. Group quizzes only use the group's own words as wrong choices. */
export default function Lookalike({ go, initial }: { go: Go; initial?: string }) {
  const { entries } = useVocab();
  const groups = useMemo(() => groupByStart(entries), [entries]);
  const same = useMemo(() => sameMeaningGroups(entries), [entries]);
  const pairs = useMemo(() => spellingPairs(entries), [entries]);
  const [view, setView] = useState<View>('start');
  const [sel, setSel] = useState(groups.some((g) => g.prefix === initial) ? initial! : groups[0]?.prefix);
  const group = groups.find((g) => g.prefix === sel);

  return (
    <main className="page with-tabs">
      <div>
        <h1 className="h1">헷갈리는 단어</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>시작이 같거나, 뜻이 같거나, 철자가 비슷한 내 단어를 묶어서 보여 줘요.</p>
      </div>

      <div className="seg" role="group" aria-label="묶는 방식" style={{ flex: 'none' }}>
        <button aria-pressed={view === 'start'} onClick={() => setView('start')}>시작이 같음 {groups.length}</button>
        <button aria-pressed={view === 'meaning'} onClick={() => setView('meaning')}>뜻이 같음 {same.length}</button>
        <button aria-pressed={view === 'spelling'} onClick={() => setView('spelling')}>철자 비슷 {pairs.length}</button>
      </div>

      {view === 'start' && (!groups.length ? (
        <div className="card empty">아직 묶을 단어가 없어요.<br />com-, dis-, app-, acc-처럼 시작이 같은 단어를 넣으면 여기에 모여요.</div>
      ) : (
        <>
          <div className="lk-picks" role="group" aria-label="시작 글자">
            {groups.map((g) => (
              <button key={g.prefix} className="en" aria-pressed={sel === g.prefix} onClick={() => setSel(g.prefix)}>
                {g.prefix}-<span>{g.words.length}</span>
              </button>
            ))}
          </div>
          {group && <GroupView key={group.prefix} go={go} prefix={group.prefix} entries={group.entries} words={byWord(group.entries)} missing={group.missing} />}
        </>
      ))}

      {view === 'meaning' && (!same.length ? (
        <div className="card empty">뜻이 같은 단어가 아직 없어요.<br />assess와 appraise처럼 같은 뜻으로 적은 다른 단어가 여기에 모여요.</div>
      ) : (
        <div className="list">
          {same.map((g) => {
            const m = byWord(g.entries);
            return (
              <div className="item lk-pair" key={g.meaning}>
                <div className="grow">
                  <div className="w" style={{ fontSize: 16 }}>{g.meaning}</div>
                  {g.words.map((w) => <WordLine key={w} w={w} meaning={(m.get(w) ?? []).map((e) => e.meaning).join(', ')} />)}
                </div>
                <button className="chip" style={{ background: 'var(--surface-2)', border: 0 }} onClick={() => go({ name: 'study', entries: g.entries, title: `뜻이 같은 단어: ${g.meaning}` })}>카드</button>
              </div>
            );
          })}
        </div>
      ))}

      {view === 'spelling' && (!pairs.length ? (
        <div className="card empty">철자가 비슷한 짝이 아직 없어요.<br />adapt와 adopt처럼 한두 글자만 다른 단어가 여기에 모여요.</div>
      ) : (
        <div className="list">
          {pairs.map(([a, b]) => {
            const m = byWord(entries.filter((e) => [a, b].includes(e.word.trim().toLowerCase())));
            const list = [...(m.get(a) ?? []), ...(m.get(b) ?? [])];
            return (
              <div className="item lk-pair" key={a + b}>
                <div className="grow">
                  {[a, b].map((w) => <WordLine key={w} w={w} meaning={(m.get(w) ?? []).map((e) => e.meaning).join(', ')} />)}
                </div>
                <button className="chip" style={{ background: 'var(--surface-2)', border: 0 }} onClick={() => go({ name: 'study', entries: list, title: `${a} / ${b}` })}>카드</button>
              </div>
            );
          })}
        </div>
      ))}
    </main>
  );
}

function byWord(list: Entry[]) {
  const m = new Map<string, Entry[]>();
  for (const e of list) {
    const k = e.word.trim().toLowerCase();
    m.set(k, [...(m.get(k) ?? []), e]);
  }
  return m;
}

function WordLine({ w, meaning }: { w: string; meaning: string }) {
  return (
    <div className="row" style={{ gap: 8 }}>
      <button className="icon-btn" style={{ background: 'none', width: 32, height: 32 }} aria-label={`${w} 발음 듣기`} onClick={() => speak(w)}><Icon name="sound" size={16} color="var(--muted)" /></button>
      <span className="w en">{w}</span>
      <span className="m grow">{meaning}</span>
    </div>
  );
}

function GroupView({ go, prefix, entries, words, missing }: { go: Go; prefix: string; entries: Entry[]; words: Map<string, Entry[]>; missing: [string, string][] }) {
  const [showAll, setShowAll] = useState(false);
  const title = `${prefix}- 묶음`;
  const quizable = words.size >= 4;
  const shown = showAll ? missing : missing.slice(0, 8);
  return (
    <>
      <div className="tiles">
        <button className="btn soft" disabled={!entries.length} onClick={() => go({ name: 'study', entries, title })}>카드로 학습</button>
        <button className="btn" disabled={!quizable} onClick={() => go({ name: 'quiz', entries, title: `${title} 퀴즈`, pool: entries })}>
          {quizable ? '묶음 퀴즈' : `퀴즈는 ${4 - words.size}개 더`}
        </button>
      </div>

      <div className="list">
        {[...words].map(([w, es]) => (
          <div className="item" key={w}>
            <button className="icon-btn" style={{ background: 'none', width: 36 }} aria-label={`${w} 발음 듣기`} onClick={() => speak(w)}><Icon name="sound" size={18} color="var(--muted)" /></button>
            <div className="grow">
              <div className="w"><b className="lk-pre">{w.slice(0, prefix.length)}</b>{w.slice(prefix.length)} <span className="en muted" style={{ fontStyle: 'italic', fontWeight: 400, fontSize: 15 }}>{es[0].pos}</span></div>
              <div className="m">{es.map((e) => e.meaning).join(', ')}</div>
            </div>
          </div>
        ))}
      </div>

      {missing.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <h2 className="h2">같이 헷갈리는 토익 단어</h2>
            <p className="muted small" style={{ margin: '4px 0 0' }}>아직 내 단어장에 없는 {prefix}- 단어예요. 누르면 단어 추가로 가요. 뜻은 내 말로 적어 주세요.</p>
          </div>
          <div className="lk-ref">
            {shown.map(([w, m]) => (
              <button key={w} onClick={() => go({ name: 'add', word: w, back: { name: 'lookalike', group: prefix } })}>
                <span className="en"><b className="lk-pre">{w.slice(0, prefix.length)}</b>{w.slice(prefix.length)}</span>
                <span className="small muted">{m}</span>
              </button>
            ))}
          </div>
          {missing.length > shown.length && <button className="btn ghost" onClick={() => setShowAll(true)}>{missing.length - shown.length}개 더 보기</button>}
        </section>
      )}
    </>
  );
}
