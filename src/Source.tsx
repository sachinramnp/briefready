import { useEffect, useRef } from 'react';
import type { Span } from './engine/types';

/** Shows pasted text as plain text and highlights the selected quotes. */
export function Source({ title, text, index, spans }: { title: string; text: string; index: number; spans: Span[] }) {
  const first = useRef<HTMLElement>(null);
  const mine = spans.filter((s) => s.source === index).sort((a, b) => a.start - b.start);
  useEffect(() => { first.current?.scrollIntoView({ block: 'nearest' }); }, [spans]);
  const parts = [];
  let at = 0;
  mine.forEach((s, k) => {
    if (s.start < at) return;
    parts.push(text.slice(at, s.start));
    parts.push(<mark key={k} ref={k === 0 ? first : undefined}>{text.slice(s.start, s.end)}</mark>);
    at = s.end;
  });
  parts.push(text.slice(at));
  return (
    <section className="source">
      <h3>{title}</h3>
      <p className="original">{parts}</p>
    </section>
  );
}
