import { useState } from 'react';
import { OPTIONAL_TOPICS, TOPIC_NAMES } from './engine/review';
import type { Item, Label, Topic } from './engine/types';

export const LABELS: Record<Label, string> = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing' };
export const ITEM_TOPICS = [...OPTIONAL_TOPICS, 'technology', 'responsibility', 'exclusion', 'wording'] as Topic[];

interface Props {
  item: Item;
  quotes: string[];
  selected: boolean;
  onSelect: () => void;
  onChange: (item: Item) => void;
  onDelete: () => void;
}

export function ItemRow({ item, quotes, selected, onSelect, onChange, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);
  if (editing) {
    return (
      <li className="item editing">
        <label>Text<input value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} /></label>
        <label>Category
          <select value={draft.topic} onChange={(e) => setDraft({ ...draft, topic: e.target.value as Topic })}>
            {ITEM_TOPICS.map((t) => <option key={t} value={t}>{TOPIC_NAMES[t]}</option>)}
          </select>
        </label>
        <label>Label
          <select value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value as Label })}>
            <option value="confirmed" disabled={!item.spans.length}>Confirmed{item.spans.length ? '' : ' (needs a quote)'}</option>
            <option value="unclear">Unclear</option>
          </select>
        </label>
        <div className="row">
          <button className="primary" disabled={!draft.text.trim()} onClick={() => {
            onChange({ ...draft, text: draft.text.trim(), edited: true, note: draft.label === 'confirmed' ? undefined : draft.note });
            setEditing(false);
          }}>Save</button>
          <button onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </li>
    );
  }
  return (
    <li className={`item ${selected ? 'selected' : ''}`}>
      <button className="trace" aria-pressed={selected} onClick={onSelect} title="Show this in the original text">
        <span className={`badge ${item.label}`}>{LABELS[item.label]}</span>
        <span className="topic">{TOPIC_NAMES[item.topic]}</span>
        <strong>{item.text}</strong>
        {quotes.map((q, k) => <q key={k}>{q}</q>)}
        {item.note && <small>{item.note}</small>}
        {(item.edited || item.addedByUser) && <small>{item.addedByUser ? 'Added by you' : 'Edited by you'}</small>}
      </button>
      <div className="actions">
        <button onClick={() => { setDraft(item); setEditing(true); }} aria-label={`Edit ${item.text}`}>Edit</button>
        <button onClick={onDelete} aria-label={`Delete ${item.text}`}>Delete</button>
      </div>
    </li>
  );
}
