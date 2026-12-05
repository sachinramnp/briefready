import { useEffect, useMemo, useState } from 'react';
import { AddItem } from './AddItem';
import { ItemRow, LABELS } from './ItemRow';
import { ReplyPanel } from './ReplyPanel';
import { Source } from './Source';
import { analyse, MAX_LENGTH } from './engine/analyse';
import { briefText } from './engine/brief';
import type { Proposal } from './engine/reply';
import { conflicts, missing, questions, TOPIC_NAMES } from './engine/review';
import type { Item, Label, Question, Span } from './engine/types';
import { SAMPLES } from './samples';

const SHORT_LIST = 8;

export function App() {
  const [input, setInput] = useState('');
  const [texts, setTexts] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<Label | 'all'>('all');
  const [brief, setBrief] = useState<{ text: string; from: string } | null>(null);
  const [wording, setWording] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [sent, setSent] = useState<Question[] | null>(null);
  const [status, setStatus] = useState('');
  const [counter, setCounter] = useState(0);
  const [leaving, setLeaving] = useState(false);

  const reviewing = texts.length > 0;
  const found = useMemo(() => conflicts(items), [items]);
  const gaps = useMemo(() => (reviewing ? missing(items) : []), [items, reviewing]);
  const all = [...items, ...gaps];
  const generated = useMemo(() => briefText(items, found, texts), [items, found, texts]);
  const asked = reviewing ? questions(items, found) : [];
  const isPicked = (q: Question, k: number) => picked[q.id] ?? k < SHORT_LIST;
  const outgoing = asked.filter(isPicked).map((q) => ({ ...q, text: wording[q.id] ?? q.text }));
  const questionText = outgoing.map((q, k) => `${k + 1}. ${q.text}`).join('\n');
  const spans: Span[] = useMemo(() => items.find((i) => i.id === selected)?.spans ?? [], [items, selected]);

  // Nothing is saved, so warn before a reload would lose the review.
  useEffect(() => {
    if (!reviewing) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [reviewing]);

  const start = () => {
    setTexts([input]); setItems(analyse(input)); setSelected(null); setFilter('all');
    setBrief(null); setWording({}); setPicked({}); setSent(null); setStatus('');
  };

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(`${what} copied.`);
    } catch {
      setStatus(`Copying is blocked here. Select the ${what.toLowerCase()} text and copy it yourself.`);
    }
  };

  const applyReply = (reply: string, accepted: Proposal[]) => {
    const gone = new Set(accepted.flatMap((p) => p.removes));
    setTexts([...texts, reply]);
    setItems([...items.filter((i) => !gone.has(i.id)), ...accepted.map((p) => p.add)]);
    setSent(null); setPicked({}); setWording({}); setSelected(null);
    setStatus(`${accepted.length} change${accepted.length === 1 ? '' : 's'} applied.`);
  };

  const count = (l: Label) => all.filter((i) => i.label === l).length;

  return (
    <>
      <header>
        <h1>BriefReady</h1>
        <p>Turn a client’s request into a draft brief. What they said, what is vague, and what to ask. No guesses.</p>
      </header>
      <main>
        {!reviewing ? (
          <section className="card intake">
            <label htmlFor="request">Paste the project request</label>
            <textarea id="request" rows={9} maxLength={MAX_LENGTH} value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. Build a modern website quickly" />
            <p className="hint">{input.length} / {MAX_LENGTH} characters. English only. Your text stays in this browser.</p>
            <button className="primary" disabled={!input.trim()} onClick={start}>Review request</button>
            <div className="samples">
              <span>Try an example:</span>
              {SAMPLES.map((s) => <button key={s.name} onClick={() => setInput(s.text)}>{s.name}</button>)}
            </div>
          </section>
        ) : (
          <>
            <p className="draft-note">This is a draft made by written rules. They can miss or misread things, so check it against the original.
              {leaving ? (
                <span className="row">
                  Lose this review?
                  <button onClick={() => { setTexts([]); setItems([]); setInput(''); setStatus(''); setLeaving(false); }}>Yes, start again</button>
                  <button onClick={() => setLeaving(false)}>Keep it</button>
                </span>
              ) : <button onClick={() => setLeaving(true)}>New request</button>}
            </p>
            <div className="columns">
              <aside className="card">
                <h2>Original wording</h2>
                {texts.map((t, k) => <Source key={k} title={k ? `Client reply ${k}` : 'Request'} text={t} index={k} spans={spans} />)}
                <p className="hint">Select a point to highlight its words here.</p>
              </aside>
              <div>
                {found.length > 0 && (
                  <section className="card conflicts" aria-labelledby="conflict-h">
                    <h2 id="conflict-h">Conflicts to settle ({found.length})</h2>
                    {found.map((c) => (
                      <div key={c.id}>
                        <p><b>{c.message}</b></p>
                        <div className="row">
                          {items.filter((i) => c.itemIds.includes(i.id)).map((i) => (
                            <span key={i.id} className="chip">
                              <button onClick={() => setSelected(i.id)}>Show “{i.text}”</button>
                              <button onClick={() => setItems(items.filter((o) => o.id !== i.id))} aria-label={`Remove ${i.text}`}>Remove</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </section>
                )}
                <section className="card" aria-labelledby="points-h">
                  <h2 id="points-h">Points</h2>
                  <div className="row filters" role="group" aria-label="Filter points">
                    {(['all', 'confirmed', 'unclear', 'missing'] as const).map((l) => (
                      <button key={l} aria-pressed={filter === l} onClick={() => setFilter(l)}>
                        {l === 'all' ? `All ${all.length}` : `${LABELS[l]} ${count(l)}`}
                      </button>
                    ))}
                  </div>
                  <ul className="items">
                    {all.filter((i) => filter === 'all' || i.label === filter).map((i) => i.label === 'missing' ? (
                      <li key={i.id} className="item gap"><span className="badge missing">Missing</span><strong>{TOPIC_NAMES[i.topic]}</strong><small>{i.note}</small></li>
                    ) : (
                      <ItemRow key={`${i.id}:${texts.length}`} item={i} selected={selected === i.id}
                        quotes={i.spans.slice(0, 2).map((s) => texts[s.source].slice(s.start, s.end))}
                        onSelect={() => setSelected(selected === i.id ? null : i.id)}
                        onChange={(next) => setItems(items.map((o) => (o.id === next.id ? next : o)))}
                        onDelete={() => setItems(items.filter((o) => o.id !== i.id))} />
                    ))}
                  </ul>
                  <AddItem texts={texts} onAdd={(item) => { setItems([...items, { ...item, id: `u${counter}` }]); setCounter(counter + 1); }} />
                </section>
              </div>
            </div>

            <section className="card" aria-labelledby="brief-h">
              <h2 id="brief-h">Editable brief and checklist</h2>
              <p className="hint">Built from Confirmed points only. Edit freely.</p>
              {brief && brief.from !== generated && <p className="warn" role="status">The points changed after you edited this text. Rebuild to include them (your edits will be replaced).</p>}
              <textarea aria-labelledby="brief-h" rows={18} value={brief?.text ?? generated} onChange={(e) => setBrief({ text: e.target.value, from: brief?.from ?? generated })} />
              <div className="row">
                <button className="primary" onClick={() => copy(brief?.text ?? generated, 'Brief')}>Copy brief</button>
                <button disabled={!brief} onClick={() => setBrief(null)}>Rebuild from points</button>
              </div>
            </section>

            <section className="card" aria-labelledby="q-h">
              <h2 id="q-h">Questions for the client</h2>
              <p className="hint">Most important first. The first {SHORT_LIST} are ticked.</p>
              <ol className="questions">
                {asked.map((q, k) => (
                  <li key={q.id}>
                    <input type="checkbox" aria-label={`Include question ${k + 1}`} checked={isPicked(q, k)} onChange={(e) => setPicked({ ...picked, [q.id]: e.target.checked })} />
                    <input type="text" aria-label={`Question ${k + 1}`} value={wording[q.id] ?? q.text} onChange={(e) => setWording({ ...wording, [q.id]: e.target.value })} />
                  </li>
                ))}
              </ol>
              {!asked.length && <p>No open questions.</p>}
              <button className="primary" disabled={!outgoing.length} onClick={() => { setSent(outgoing); copy(questionText, 'Questions'); }}>Copy {outgoing.length} questions</button>
              <details><summary>Preview the copied text</summary><pre>{questionText}</pre></details>
            </section>

            <ReplyPanel key={texts.length} items={items} sent={sent ?? outgoing} source={texts.length} onApply={applyReply} />
          </>
        )}
        <p className="status" role="status" aria-live="polite">{status}</p>
      </main>
      <footer>No account, no server, nothing saved. Closing or reloading the page clears your work.</footer>
    </>
  );
}
