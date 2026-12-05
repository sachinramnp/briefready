import { useState } from 'react';
import { ITEM_TOPICS } from './ItemRow';
import { TOPIC_NAMES } from './engine/review';
import type { Item, Span, Topic } from './engine/types';

/** A point added by hand is Confirmed only if its quote really appears in a pasted text. */
export function AddItem({ texts, onAdd }: { texts: string[]; onAdd: (item: Omit<Item, 'id'>) => void }) {
  const [topic, setTopic] = useState<Topic>('features');
  const [text, setText] = useState('');
  const [quote, setQuote] = useState('');
  const needle = quote.trim().toLowerCase();
  const source = needle ? texts.findIndex((t) => t.toLowerCase().includes(needle)) : -1;
  const spans: Span[] = source < 0 ? [] : [{ source, start: texts[source].toLowerCase().indexOf(needle), end: texts[source].toLowerCase().indexOf(needle) + needle.length }];
  return (
    <details className="add">
      <summary>Add a point the rules missed</summary>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onAdd({ topic, text: text.trim(), label: spans.length ? 'confirmed' : 'unclear', spans, addedByUser: true, note: spans.length ? undefined : 'No quote from the client yet' });
        setText(''); setQuote('');
      }}>
        <label>Category
          <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)}>
            {ITEM_TOPICS.map((t) => <option key={t} value={t}>{TOPIC_NAMES[t]}</option>)}
          </select>
        </label>
        <label>Point<input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} /></label>
        <label>Client’s exact words (optional)<input value={quote} maxLength={300} onChange={(e) => setQuote(e.target.value)} /></label>
        <p className="hint">{!needle ? 'Without a quote this is added as Unclear.' : spans.length ? 'Quote found: this will be Confirmed.' : 'Quote not found: this will be Unclear.'}</p>
        <button type="submit" disabled={!text.trim()}>Add point</button>
      </form>
    </details>
  );
}
