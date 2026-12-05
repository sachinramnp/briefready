export interface Clause { start: number; end: number; text: string }

const ABBREVIATION = /(?:\b(?:e\.g|i\.e|etc|rs|mr|mrs|ms|dr|vs|no|approx)|\b[a-z])$/i;

/** Splits text into sentences, keeping each one's position in the original. */
export function sentences(source: string): Clause[] {
  const out: Clause[] = [];
  let from = 0;
  const push = (to: number) => {
    let a = from, b = to;
    while (a < b && /[\s\-*•]/.test(source[a])) a++;
    while (b > a && /\s/.test(source[b - 1])) b--;
    if (b > a) out.push({ start: a, end: b, text: source.slice(a, b) });
    from = to;
  };
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '\n') { push(i); from = i + 1; continue; }
    if (!'.!?;'.includes(c)) continue;
    const next = source[i + 1];
    if (next !== undefined && !/\s/.test(next)) continue;
    const before = source.slice(from, i);
    // "etc." ends a sentence only when a capital letter follows.
    if (c === '.' && ABBREVIATION.test(before) && !/^\s+[A-Z]/.test(source.slice(i + 1))) continue;
    push(i + 1);
  }
  push(source.length);
  return out;
}

/** Splits a sentence at contrast words so that "no X, but Y" does not exclude Y. */
export function clauses(source: string): Clause[] {
  const out: Clause[] = [];
  for (const s of sentences(source)) {
    let from = 0;
    const re = /\b(?:but|however|although|though|except)\b/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s.text))) {
      if (m.index > from) out.push({ start: s.start + from, end: s.start + m.index, text: s.text.slice(from, m.index) });
      from = m.index;
    }
    out.push({ start: s.start + from, end: s.end, text: s.text.slice(from) });
  }
  return out;
}

export function findAll(text: string, pattern: string): { index: number; match: string }[] {
  const re = new RegExp(`(?<![\\w-])(?:${pattern})(?![\\w-])`, 'gi');
  return [...text.matchAll(re)].map((m) => ({ index: m.index!, match: m[0] }));
}
