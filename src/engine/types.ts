export type Label = 'confirmed' | 'unclear' | 'missing';

export type Topic =
  | 'deliverable' | 'pages' | 'features' | 'content' | 'deadline' | 'done'
  | 'budget' | 'design' | 'hosting' | 'technology' | 'responsibility' | 'exclusion' | 'wording';

/** Which pasted text a quote comes from: 0 is the request, 1+ are client replies. */
export interface Span { source: number; start: number; end: number }

export interface Item {
  id: string;
  topic: Topic;
  label: Label;
  text: string;
  spans: Span[];
  note?: string;
  addedByUser?: boolean;
  edited?: boolean;
}

export interface Conflict { id: string; message: string; itemIds: string[] }

export interface Question { id: string; topic: Topic; text: string; itemId?: string; replaces?: string[] }
