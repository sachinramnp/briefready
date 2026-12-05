import { missing, TOPIC_NAMES } from './review';
import type { Conflict, Item, Topic } from './types';

const ORDER: Topic[] = ['deliverable', 'pages', 'features', 'content', 'deadline', 'done', 'budget', 'design', 'hosting'];
const EXTRA: Topic[] = ['technology', 'responsibility', 'exclusion'];

/** The brief is built from Confirmed items only. Everything else stays open. */
export function briefText(items: Item[], found: Conflict[], texts: string[] = []): string {
  const disputed = new Set(found.flatMap((c) => c.itemIds));
  const confirmed = (topic: Topic) => items.filter((i) => i.topic === topic && i.label === 'confirmed' && !disputed.has(i.id));
  const lines = ['PROJECT BRIEF (draft)', ''];
  texts.forEach((t, k) => lines.push(k ? `CLIENT REPLY ${k}` : 'ORIGINAL REQUEST', `"${t.trim()}"`, ''));
  lines.push('CONFIRMED DETAILS');
  for (const topic of [...ORDER, ...EXTRA]) {
    const values = confirmed(topic);
    if (!values.length && EXTRA.includes(topic)) continue;
    const open = items.some((i) => i.topic === topic && (i.label === 'unclear' || disputed.has(i.id)));
    const value = values.length ? values.map((i) => i.text).join('; ') + (open ? ' (more to be confirmed)' : '') : 'To be confirmed';
    lines.push(`${TOPIC_NAMES[topic]}: ${value}`);
  }
  lines.push('', 'DELIVERABLES CHECKLIST');
  const checklist = [...confirmed('deliverable'), ...confirmed('pages'), ...confirmed('features')];
  lines.push(...(checklist.length ? checklist.map((i) => `[ ] ${i.text}`) : ['To be confirmed']));
  const open = items.filter((i) => i.label === 'unclear');
  if (open.length) {
    lines.push('', 'UNCLEAR WORDING');
    lines.push(...open.map((i) => {
      const quote = i.spans[0] && texts[i.spans[0].source]?.slice(i.spans[0].start, i.spans[0].end);
      return `- ${TOPIC_NAMES[i.topic]}: ${i.text}${quote ? ` (client wrote: "${quote}")` : ''}`;
    }));
  }
  if (found.length) lines.push('', 'CONFLICTS TO SETTLE', ...found.map((c) => `- ${c.message}`));
  const gaps = missing(items);
  if (gaps.length) lines.push('', 'MISSING DECISIONS', ...gaps.map((g) => `- ${g.text}`));
  return lines.join('\n');
}
