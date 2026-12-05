import { DELIVERABLES, FEATURES, TECHNOLOGY, VAGUE } from './lexicon';
import { clauses, findAll, type Clause } from './text';
import type { Item, Label, Topic } from './types';

export const MAX_LENGTH = 5000;

const HEDGE = /\b(?:maybe|perhaps|possibly|might|may need|if possible|not sure|unsure|optional(?:ly)?|later|thinking (?:of|about)|could|can you also|undecided|to be decided|not decided|depends)\b/i;
const NEGATOR_BEFORE = /(?:\bno(?!t\b)(?!\s+later\b)|\bwithout|\b(?:don['’]?t|do not|doesn['’]?t|does not|won['’]?t|will not)\s+(?:need|want|include|require|add|have to add)|\bnot (?:need(?:ing)?|including|include|add)|\bno need (?:for|to (?:add|include))|\bskip|\bexclude|\bexcluding)\s+(?:(?:a|an|the|any|online|user)\s+)?(?:[\w-]+(?:\s*,\s*|\s+(?:or|and|nor)\s+)(?:(?:a|an|the|any)\s+)?)*$/i;
const NEGATOR_AFTER = /^\s*(?:feature\s+)?(?:(?:is|are)\s+)?(?:not (?:needed|required|necessary|wanted)|isn['’]?t (?:needed|required)|aren['’]?t (?:needed|required)|is out of scope)/i;

const NUMBER = '\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const EXACT_DATE = `\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}(?:,?\\s+\\d{4})?|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|\\d{4}-\\d{2}-\\d{2}`;
const RELATIVE_DATE = `(?:next|this|coming)\\s+(?:week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend)|(?:by\\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight)|end of (?:the |this |next )?(?:week|month|year)|(?:with)?in\\s+(?:a|an|${NUMBER})\\s+(?:days?|weeks?|months?)|(?:before|by)\\s+(?:diwali|christmas|new year|the (?:launch|event|festival))`;
const MONEY = '(?:₹|rs\\.?|inr|usd|\\$|€|£)\\s?\\d[\\d,]*(?:\\.\\d+)?(?:\\s?(?:k|lakhs?|thousand))?(?:\\s?(?:-|to)\\s?(?:₹|rs\\.?|inr|\\$|€|£)?\\s?\\d[\\d,]*(?:\\s?(?:k|lakhs?|thousand))?)?|\\d[\\d,]*(?:\\.\\d+)?\\s?(?:rupees|dollars|inr|usd|lakhs?)';
const PAGE_NAME = '(?:home|about(?: us)?|contact(?: us)?|services?|pricing|faq|products?|gallery|blog|portfolio|team|careers|menu|booking)';
const CONTENT_WORD = /\b(?:content|text|copy|images?|photos?|pictures?|videos?|logo|write-?ups?|descriptions?|menu|product details)\b/i;
const PROVIDE = '(?:will\\s+|can\\s+|shall\\s+|need(?:s)? to\\s+|should\\s+|have to\\s+|going to\\s+)(?:be\\s+)?(?:provid|send|giv|shar|suppl|writ|creat|handl|arrang|tak|upload|manag|do)\\w*';

// "We have no website yet" describes what is lacking; it does not rule anything out.
const LACKING = /\b(?:(?:don['’]?t|do not|doesn['’]?t|does not) (?:yet )?have|(?:have|has|got) no|haven['’]?t got)\s+(?:(?:a|an|any|the)\s+)?$/i;
const CAPABILITY = /\b(?:(?:users?|visitors?|customers?|students?|members?|people|clients?|admins?)\s+(?:should(?: be able to)?|can|must(?: be able to)?|need to|to|will(?: be able to)?)\s+|(?:let|allow)s?\s+(?:the\s+)?(?:users?|visitors?|customers?|students?|members?|people|clients?|admins?)(?:\s+to)?\s+)([^.,;!?]+)/i;

export function analyse(request: string, source = 0): Item[] {
  const items: Item[] = [];
  let n = 0;

  const add = (topic: Topic, label: Label, text: string, c: Clause, index: number, length: number, note?: string) => {
    const span = { source, start: c.start + index, end: c.start + index + length };
    const same = items.find((i) => i.topic === topic && i.label === label && i.text.toLowerCase() === text.toLowerCase());
    if (same) { same.spans.push(span); return; }
    items.push({ id: `s${source}-${++n}`, topic, label, text, spans: [span], note });
  };

  for (const c of clauses(request)) {
    const t = c.text;
    const hedge = HEDGE.exec(t);
    const isQuestion = t.trim().endsWith('?');
    const openNote = hedge ? `The wording “${hedge[0]}” leaves this open` : isQuestion ? 'Asked as a question' : undefined;
    // Hedged or questioned points are never Confirmed; the quote widens to show why.
    const put = (topic: Topic, text: string, index: number, length: number, unclearNote?: string) => {
      const note = unclearNote ?? openNote;
      if (openNote && !unclearNote) add(topic, 'unclear', text, c, 0, t.length, note);
      else add(topic, note ? 'unclear' : 'confirmed', text, c, index, length, note);
    };
    const taken: [number, number][] = [];
    const free = (i: number, len: number) => !taken.some(([a, b]) => i < b && i + len > a);
    const claim = (i: number, len: number) => taken.push([i, i + len]);

    // Deadlines
    for (const f of findAll(t, EXACT_DATE)) {
      claim(f.index, f.match.length);
      // Keep what the date is for, so a content date is not read as the launch date.
      const lead = t.slice(0, f.index).split(',').pop()!;
      const stage = /\b(draft|first version|prototype|design|mock-?up|launch|content|photos|review)\b/i.exec(lead)?.[1].toLowerCase();
      put('deadline', stage ? `${f.match} (${stage})` : f.match, f.index, f.match.length);
    }
    for (const f of findAll(t, RELATIVE_DATE)) {
      if (!free(f.index, f.match.length)) continue;
      claim(f.index, f.match.length);
      put('deadline', f.match, f.index, f.match.length, 'No calendar date is given');
    }

    // Budget
    for (const f of findAll(t, MONEY)) {
      const approx = /\b(?:around|about|approx\w*|roughly|up ?to|under|max\w*)\b/i.test(t.slice(Math.max(0, f.index - 25), f.index));
      claim(f.index, f.match.length);
      put('budget', f.match, f.index, f.match.length, approx ? 'The amount is approximate or only a limit' : undefined);
    }
    if (/\bbudget\b/i.test(t) && !findAll(t, MONEY).length) add('budget', 'unclear', 'Budget mentioned without an amount', c, 0, t.length);

    // Page count and named pages
    for (const m of t.matchAll(new RegExp(`\\b(${NUMBER})(?:\\s*(?:-|to|or)\\s*(${NUMBER}))?[- ]pages?\\b|\\b(?:one|single)[- ]page\\b`, 'gi'))) {
      const range = Boolean(m[2]);
      const first = (m[1] ?? 'one').toLowerCase();
      const count = WORDS[first] ?? Number(first);
      claim(m.index!, m[0].length);
      const limit = /\b(?:no more than|up ?to|at least|at most|around|about|roughly)\s+$/i.exec(t.slice(0, m.index));
      const from = limit ? limit.index : m.index!;
      const exact = !range && !limit;
      put('pages', exact ? `${count} page${count === 1 ? '' : 's'}` : t.slice(from, m.index! + m[0].length), from, m.index! + m[0].length - from, exact ? undefined : 'A range or limit, not a fixed number');
    }
    const list = new RegExp(`\\b${PAGE_NAME}(?:(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+|\\s*&\\s*)(?:an?\\s+)?${PAGE_NAME})*\\s+pages?\\b`, 'gi');
    for (const m of t.matchAll(list)) {
      if (NEGATOR_BEFORE.test(t.slice(0, m.index))) continue;
      claim(m.index!, m[0].length);
      for (const p of m[0].matchAll(new RegExp(`\\b${PAGE_NAME}\\b`, 'gi'))) {
        const name = p[0][0].toUpperCase() + p[0].slice(1).toLowerCase();
        put('pages', `${name} page`, m.index! + p.index!, p[0].length);
      }
    }

    // Responsibilities
    const who = new RegExp(`\\b(we|i|you|our \\w+|the client)(?:\\s+|(?=['’]ll))(?:${PROVIDE}|['’]ll\\s+(?:provid|send|giv|shar|suppl|writ|creat|handl|arrang|tak|upload|manag|do)\\w*)`, 'i').exec(t);
    const have = /\b(we|i)\s+(?:already\s+)?have\s+(?:the |our |all (?:the )?)?(?:content|text|photos|images|logo|pictures)\b/i.exec(t);
    const passive = /\b(?:content|text|photos|images|logo|copy)\b[^,]*\b(?:will be (?:provided|sent|shared|given)|(?:will )?come(?:s)? from) (?:by )?(?:us|me|you|our \w+)\b/i.exec(t);
    const duty = who ?? have ?? passive;
    if (duty) {
      const phrase = t.slice(duty.index).replace(/[.!?;]+$/, '').trim();
      const about: Topic = CONTENT_WORD.test(phrase) ? 'content' : /\b(?:host\w*|domain)\b/i.test(phrase) ? 'hosting' : 'responsibility';
      put(about, phrase, duty.index, phrase.length);
      if (about === 'content') claim(duty.index, phrase.length);
    } else if (/\b(?:content|text|photos|images)\b.*\b(?:not ready|later|don['’]t have|do not have|haven['’]t)\b|\b(?:don['’]t|do not|haven['’]t)\b.*\b(?:content|text|photos|images)\b/i.test(t)) {
      add('content', 'unclear', 'Content is not ready; provider or date is open', c, 0, t.length);
      claim(0, t.length);
    }

    // Definition of done
    const done = /\b(?:(?:it(?:['’]s| is)|project is|work is)\s+(?:done|complete|finished)\s+(?:when|once)|(?:done|complete) when|definition of done|acceptance criteria|success (?:means|is))\b.*$/i.exec(t);
    if (done) put('done', done[0].replace(/[.!?;]+$/, ''), done.index, done[0].replace(/[.!?;]+$/, '').length);

    // Hosting, design direction, technology
    for (const f of findAll(t, 'hosting|domain(?: name)?')) if (free(f.index, f.match.length)) put('hosting', f.match, f.index, f.match.length, 'Mentioned, but who provides it is not settled');
    const brand = /\b(?:(?:use|follow|match)\w*\s+(?:our|the)\s+(?:existing\s+)?(?:brand\s+)?(?:colou?rs?|logo|guidelines|fonts?|theme)[^.,;!?]*|(?:colou?r(?:s| scheme| theme)?)\s+(?:should be|must be|:)\s*[^.,;!?]+)/i.exec(t);
    if (brand) { put('design', brand[0].trim(), brand.index, brand[0].trim().length); claim(brand.index, brand[0].length); }
    for (const f of findAll(t, TECHNOLOGY)) put('technology', f.match, f.index, f.match.length);

    // Deliverables and features, with exclusions
    for (const [topic, list2] of [['features', FEATURES], ['deliverable', DELIVERABLES]] as const) {
      for (const [name, pattern] of list2) {
        for (const f of findAll(t, pattern)) {
          const len = f.match.length;
          if (!free(f.index, len)) continue;
          claim(f.index, len);
          if (LACKING.test(t.slice(0, f.index))) {
            add(topic === 'features' ? 'features' : 'design', 'unclear', `${name}: said not to exist yet`, c, 0, t.length, 'Ask whether this is part of the work');
            continue;
          }
          const before = NEGATOR_BEFORE.exec(t.slice(0, f.index));
          const after = NEGATOR_AFTER.exec(t.slice(f.index + len));
          if (before || after) {
            const from = before ? before.index : f.index;
            const to = after ? f.index + len + after[0].length : f.index + len;
            put('exclusion', `Not included: ${name.toLowerCase()}`, from, to - from);
          } else {
            put(topic, name, f.index, len);
          }
        }
      }
    }

    // Capabilities the word lists do not cover, kept in the client's own words
    const able = CAPABILITY.exec(t);
    if (able && !FEATURES.some(([, p]) => findAll(able[0], p).length)) {
      const phrase = able[0].trim();
      put('features', phrase[0].toUpperCase() + phrase.slice(1), able.index, phrase.length);
    }

    // Vague wording is always Unclear
    for (const [word, pattern] of VAGUE) {
      for (const f of findAll(t, pattern)) add('wording', 'unclear', `“${word}”`, c, f.index, f.match.length, 'Vague term: agree what it means');
    }
  }
  return items;
}
