import type { Conflict, Item, Question, Topic } from './types';

export const TOPIC_NAMES: Record<Topic, string> = {
  deliverable: 'Deliverable', pages: 'Pages', features: 'Features', content: 'Content', deadline: 'Deadline',
  done: 'Definition of done', budget: 'Budget', design: 'Design direction', hosting: 'Domain and hosting',
  technology: 'Technology', responsibility: 'Responsibilities', exclusion: 'Out of scope', wording: 'Vague wording',
};

/** Decisions a project needs, in order of importance, with the question to ask. */
const DECISIONS: { topic: Topic; webOnly?: boolean; ask: string }[] = [
  { topic: 'deliverable', ask: 'What exactly should be delivered (for example a website, app or design)?' },
  { topic: 'pages', webOnly: true, ask: 'How many pages do you need, and what should each one be?' },
  { topic: 'features', ask: 'What must visitors or users be able to do with it?' },
  { topic: 'content', ask: 'Who will provide the text and images, and by when?' },
  { topic: 'deadline', ask: 'What date do you need it by?' },
  { topic: 'done', ask: 'How will we agree that the work is complete?' },
  { topic: 'budget', ask: 'What is your budget?' },
  { topic: 'design', ask: 'Do you have brand colours, a logo or examples you like?' },
  { topic: 'hosting', webOnly: true, ask: 'Do you already have a domain and hosting, or should these be arranged?' },
];

export const OPTIONAL_TOPICS: Topic[] = DECISIONS.map((d) => d.topic);

function isWeb(items: Item[]): boolean {
  const named = items.filter((i) => i.topic === 'deliverable');
  return !named.length || named.some((i) => /website|site|page|web app|portfolio|store/i.test(i.text));
}

/** Missing entries are derived from what is present, so they never go stale. */
export function missing(items: Item[]): Item[] {
  return DECISIONS
    .filter((d) => (!d.webOnly || isWeb(items)) && !items.some((i) => i.topic === d.topic && i.label !== 'missing'))
    .map((d) => ({ id: `m-${d.topic}`, topic: d.topic, label: 'missing' as const, text: TOPIC_NAMES[d.topic], spans: [], note: 'The request does not settle this' }));
}

function unclearQuestion(i: Item): string {
  const word = i.text.replace(/[“”]/g, '');
  switch (i.topic) {
    case 'wording':
      if (/^(ASAP|soon|urgent|quickly)$/.test(word)) return `You wrote “${word}”. What exact date do you need it by?`;
      if (word === 'some' || word === 'etc.') return `You wrote “${word}”. Can you list everything you mean?`;
      return `What does “${word}” mean to you? An example would help.`;
    case 'deadline': return `You mentioned “${i.text}”. Which calendar date is that?`;
    case 'budget': return 'Can you confirm the exact budget or its upper limit?';
    case 'content': return 'Who will provide the text and images, and by when?';
    case 'hosting': return 'Who will provide and pay for the domain and hosting?';
    case 'pages': return 'What is the exact number of pages, and what are they?';
    default: return `Can you confirm whether this is needed: ${i.text.replace(/^Not included: /, 'excluding ')}?`;
  }
}

export function conflicts(items: Item[]): Conflict[] {
  const out: Conflict[] = [];
  const stated = items.filter((i) => i.label !== 'missing');
  const stage = (i: Item) => /\(([^)]+)\)$/.exec(i.text)?.[1] ?? '';
  const clash = (topic: Topic, message: (values: string) => string, key: (i: Item) => string) => {
    const group = stated.filter((i) => i.topic === topic);
    if (new Set(group.map(key)).size < 2) return;
    out.push({ id: `c-${topic}`, message: message(group.map((i) => `“${i.text}”`).join(' and ')), itemIds: group.map((i) => i.id) });
  };

  const dates = stated.filter((i) => i.topic === 'deadline');
  const stages = dates.map(stage);
  const differentStages = stages.every(Boolean) && new Set(stages).size === stages.length;
  if (!differentStages) clash('deadline', (v) => `Different deadlines: ${v}`, (i) => i.text.toLowerCase().replace(/^by\s+|\s*\([^)]*\)$|(?<=\d)(?:st|nd|rd|th)/g, ''));
  clash('budget', (v) => `Different budget figures: ${v}`, (i) => i.text.toLowerCase().replace(/[\s,]/g, ''));

  const counts = stated.filter((i) => i.topic === 'pages' && /^\d+ pages?$/.test(i.text));
  if (new Set(counts.map((i) => i.text)).size > 1) {
    out.push({ id: 'c-count', message: `Different page counts: ${counts.map((i) => i.text).join(' and ')}`, itemIds: counts.map((i) => i.id) });
  }
  const named = stated.filter((i) => i.topic === 'pages' && / page$/.test(i.text) && !/^\d/.test(i.text));
  for (const c of counts) {
    if (named.length > parseInt(c.text, 10)) {
      out.push({ id: `c-named-${c.id}`, message: `${c.text} requested, but ${named.length} pages are named`, itemIds: [c.id, ...named.map((i) => i.id)] });
    }
  }
  for (const ex of stated.filter((i) => i.topic === 'exclusion')) {
    const name = ex.text.replace(/^Not included: /, '');
    const wanted = stated.find((i) => (i.topic === 'features' || i.topic === 'deliverable') && i.text.toLowerCase() === name);
    if (wanted) out.push({ id: `c-ex-${ex.id}`, message: `“${wanted.text}” is both requested and ruled out`, itemIds: [wanted.id, ex.id] });
  }
  return out;
}

/** Prioritised: conflicts, then core missing decisions, then unclear points, then the rest. */
export function questions(items: Item[], found: Conflict[]): Question[] {
  const gaps = missing(items);
  const ask = (m: Item): Question => ({ id: `q-${m.id}`, topic: m.topic, itemId: m.id, text: DECISIONS.find((d) => d.topic === m.topic)!.ask });
  const core = gaps.filter((g) => !['budget', 'design', 'hosting'].includes(g.topic));
  const rest = gaps.filter((g) => ['budget', 'design', 'hosting'].includes(g.topic));
  const list: Question[] = [
    ...found.map((c) => ({ id: `q-${c.id}`, replaces: c.itemIds, topic: items.find((i) => i.id === c.itemIds[0])?.topic ?? 'wording' as Topic, text: `${c.message}. Which is correct?` })),
    ...core.map(ask),
    ...items.filter((i) => i.label === 'unclear').map((i) => ({ id: `q-${i.id}`, topic: i.topic, itemId: i.id, text: unclearQuestion(i) })),
    ...rest.map(ask),
  ];
  return list.filter((q, k) => list.findIndex((o) => o.text === q.text) === k);
}
