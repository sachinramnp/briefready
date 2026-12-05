import { useState } from 'react';
import { MAX_LENGTH } from './engine/analyse';
import { proposals, type Proposal } from './engine/reply';
import { LABELS } from './ItemRow';
import { TOPIC_NAMES } from './engine/review';
import type { Item, Question } from './engine/types';

interface Props {
  items: Item[];
  sent: Question[];
  source: number;
  onApply: (reply: string, accepted: Proposal[]) => void;
}

export function ReplyPanel({ items, sent, source, onApply }: Props) {
  const [reply, setReply] = useState('');
  const [found, setFound] = useState<Proposal[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const reset = () => { setFound(null); setChosen([]); };
  return (
    <section className="card" aria-labelledby="reply-h">
      <h2 id="reply-h">Client reply</h2>
      <p className="hint">Paste the client’s answer. Numbered answers (“1. …”) are matched to the numbered questions you copied. Nothing changes until you approve it.</p>
      <label htmlFor="reply">Reply text</label>
      <textarea id="reply" rows={5} maxLength={MAX_LENGTH} value={reply} onChange={(e) => { setReply(e.target.value); reset(); }} />
      <button disabled={!reply.trim()} onClick={() => { setFound(proposals(reply, source, items, sent)); setChosen([]); }}>Check reply</button>
      {found && !found.length && <p role="status">No changes found. The open points stay open.</p>}
      {found && found.length > 0 && (
        <>
          <p role="status">{found.length} proposed change{found.length === 1 ? '' : 's'}. Tick the ones you accept.</p>
          <ul className="proposals">
            {found.map((p) => (
              <li key={p.id}>
                <label>
                  <input type="checkbox" checked={chosen.includes(p.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, p.id] : chosen.filter((c) => c !== p.id))} />
                  <span>
                    <span className={`badge ${p.add.label}`}>{LABELS[p.add.label]}</span> <b>{TOPIC_NAMES[p.add.topic]}:</b> {p.add.text}
                    <small>{p.reason}</small>
                    <q>{reply.slice(p.add.spans[0].start, p.add.spans[0].end)}</q>
                    {p.removes.map((id) => <small key={id} className="removes">Replaces: {items.find((i) => i.id === id)?.text}</small>)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <button className="primary" disabled={!chosen.length} onClick={() => {
            onApply(reply, found.filter((p) => chosen.includes(p.id)));
            setReply(''); reset();
          }}>Apply {chosen.length || ''} selected</button>
        </>
      )}
    </section>
  );
}
