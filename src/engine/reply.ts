import { analyse } from './analyse';
import { TOPIC_NAMES } from './review';
import { sentences } from './text';
import type { Item, Question } from './types';

export interface Proposal {
  id: string;
  add: Item;
  /** Existing items that this answer would replace. */
  removes: string[];
  reason: string;
}

const NON_ANSWER = /\b(?:not sure|don['’]?t know|no idea|let me (?:check|think)|will (?:confirm|decide|let you know)|to be decided|tbd|maybe|perhaps|later)\b/i;
const SINGLE = ['deadline', 'budget'];

/**
 * Matches a client reply to open points. Numbered answers ("2. ...") are tied to the
 * numbered questions that were sent; other text is matched by the extraction rules.
 * Nothing changes until the user approves a proposal.
 */
export function proposals(reply: string, source: number, items: Item[], sent: Question[]): Proposal[] {
  const out: Proposal[] = [];
  const answered: [number, number][] = [];
  let n = 0;
  const push = (add: Item, removes: string[], reason: string) => {
    const id = `r${source}-${++n}`;
    out.push({ id, add: { ...add, id }, removes, reason });
  };

  for (const m of reply.matchAll(/^[ \t]*(\d{1,2})\s*[.):\-]\s*(.+?)[ \t]*$/gm)) {
    const q = sent[Number(m[1]) - 1];
    if (!q) continue;
    const answer = m[2];
    const start = m.index! + m[0].indexOf(answer, m[0].indexOf(m[1]) + m[1].length);
    answered.push([m.index!, m.index! + m[0].length]);
    if (NON_ANSWER.test(answer)) continue; // the point stays open
    const old = q.itemId ? items.find((i) => i.id === q.itemId) : undefined;
    const removes = q.replaces ?? (old ? [old.id] : []);
    const span = { source, start, end: start + answer.length };
    const bare = /^(yes|yeah|yep|ok(?:ay)?|sure|no|nope)[.!]*$/i.exec(answer)?.[1].toLowerCase();
    if (bare) {
      // A bare yes or no only makes sense for "is this needed?" about a feature.
      if (old?.topic !== 'features') continue;
      const no = bare.startsWith('n');
      push({ id: '', topic: no ? 'exclusion' : 'features', label: 'confirmed', text: no ? `Not included: ${old.text.toLowerCase()}` : old.text, spans: [span] }, removes, `Answers question ${m[1]}: ${q.text}`);
      continue;
    }
    const excluded = analyse(answer).find((i) => i.topic === 'exclusion');
    if (excluded) {
      push({ ...excluded, spans: [span] }, removes, `Answers question ${m[1]}: ${q.text}`);
      continue;
    }
    const vague = analyse(answer).some((i) => i.topic === 'wording');
    const topic = old?.topic === 'wording' ? 'design' : q.topic === 'wording' ? 'design' : q.topic;
    const timing = old?.topic === 'wording' && /date/i.test(q.text);
    const label = vague ? 'unclear' : 'confirmed';
    const prefix = old?.topic === 'wording' && !timing ? `${old.text}: ` : '';
    push(
      { id: '', topic: timing ? 'deadline' : topic, label, text: prefix + answer.replace(/[.]+$/, ''), spans: [{ source, start, end: start + answer.length }], note: vague ? 'The answer still uses vague wording' : undefined },
      removes,
      `Answers question ${m[1]}: ${q.text}`,
    );
  }

  for (const found of analyse(reply, source)) {
    const span = found.spans[0];
    if (answered.some(([a, b]) => span.start >= a && span.start < b)) continue;
    if (found.topic === 'wording') continue;
    const same = items.find((i) => i.topic === found.topic && i.text.toLowerCase() === found.text.toLowerCase());
    if (same && (same.label === found.label || same.label === 'confirmed')) continue;
    const replaced = items.filter((i) => i.topic === found.topic && (i.id === same?.id || i.label === 'unclear' || (SINGLE.includes(found.topic) && i.label === 'confirmed')));
    // Do not let a tentative mention remove anything.
    const removes = found.label === 'confirmed' ? replaced.map((i) => i.id) : [];
    push(found, removes, `Found in the reply under ${TOPIC_NAMES[found.topic]}`);
  }

  if (!out.length) {
    for (const s of sentences(reply).slice(0, 8)) {
      push({ id: '', topic: 'responsibility', label: 'unclear', text: s.text, spans: [{ source, start: s.start, end: s.end }], note: 'Not understood by the rules; edit its category' }, [], 'The rules could not match this sentence');
    }
  }
  return out;
}
