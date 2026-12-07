import { useMemo, useState } from 'react';
import type { Go } from '../App';
import { groupByStart, spellingPairs } from '../lib/lookalike';
import { useVocab } from '../lib/store';
import type { Entry } from '../lib/types';
import { Icon, speak } from '../ui';

const PAIRS = 'pairs';

/** Words that start the same way (com-, dis-, app-, acc-…) side by side, with a quiz that only uses look-alikes. */
export default function Lookalike({ go, initial }: { go: Go; initial?: string }) {
  const { entries } = useVocab();
  const groups = useMemo(() => groupByStart(entries), [entries]);
  const pairs = useMemo(() => spellingPairs(entries), [entries]);
  const tabs = [
    ...groups.map((g) => ({ key: g.prefix, label: `${g.prefix}- ${g.words.length}` })),
    ...(pairs.length ? [{ key: PAIRS, label: `철자 비슷 ${pairs.length}` }] : []),
  ];
  const [sel, setSel] = useState(tabs.some((t) => t.key === initial) ? initial! : tabs[0]?.key);
  const group = groups.find((g) => g.prefix === sel);

  const byWord = (list: Entry[]) => {
    const m = new Map<string, Entry[]>();
    for (const e of list) {
      const k = e.word.trim().toLowerCase();
      m.set(k, [...(m.get(k) ?? []), e]);
    }
    return m;
  };

  return (
    <main className="page with-tabs">
      <div>
        <h1 className="h1">헷갈리는 단어</h1>
        <p className="muted small" style={{ margin: '4px 0 0' }}>시작이 같거나 철자가 비슷한 내 단어를 묶어서 보여 줘요. 퀴즈 보기도 같은 묶음 단어로만 나와요.</p>
      </div>

      {!tabs.length ? (
        <div className="card empty">아직 묶을 단어가 없어요.<br />com-, dis-, app-, acc-처럼 시작이 같은 단어를 넣으면 여기에 모여요.</div>
      ) : (
        <div className="filters" role="group" aria-label="묶음">
          {tabs.map((t) => (
            <button key={t.key} className="en" aria-pressed={sel === t.key} onClick={() => setSel(t.key)}>{t.label}</button>
          ))}
        </div>
      )}

      {group && <GroupView key={group.prefix} go={go} prefix={group.prefix} entries={group.entries} words={byWord(group.entries)} missing={group.missing} />}

      {sel === PAIRS && (
        <div className="list">
          {pairs.map(([a, b]) => {
            const m = byWord(entries.filter((e) => [a, b].includes(e.word.trim().toLowerCase())));
            const list = [...(m.get(a) ?? []), ...(m.get(b) ?? [])];
            return (
              <div className="item lk-pair" key={a + b}>
                <div className="grow">
                  {[a, b].map((w) => (
                    <div key={w} className="row" style={{ gap: 8 }}>
                      <button className="icon-btn" style={{ background: 'none', width: 32, height: 32 }} aria-label={`${w} 발음 듣기`} onClick={() => speak(w)}><Icon name="sound" size={16} color="var(--muted)" /></button>
                      <span className="w en">{w}</span>
                      <span className="m grow">{(m.get(w) ?? []).map((e) => e.meaning).join(', ')}</span>
                    </div>
                  ))}
                </div>
                <button className="chip" style={{ background: 'var(--surface-2)', border: 0 }} onClick={() => go({ name: 'study', entries: list, title: `${a} / ${b}` })}>카드</button>
              </div>
            );
          })}
        </div>
      )}
    </main>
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
