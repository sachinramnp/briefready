# BriefReady

Paste a client's project request and get an editable draft brief that separates what is **Confirmed**, **Unclear** and **Missing**. Nothing is Confirmed without the client's own words.

**Live site:** https://sachinramnp.github.io/briefready/

## What works

1. Paste one request (up to 5,000 characters, English). The original stays beside the review.
2. Extraction of deliverables, pages, features, exclusions, dates, budget, content responsibility and vague wording.
3. Edit, delete or add points. A point added by hand is Confirmed only if its quote exists in the pasted text.
4. Editable brief and checklist built from Confirmed points only; copy button.
5. Prioritised, editable client questions; copy button.

The three improvements named in Round 1:

- **Source tracing:** select a point to highlight its words.
- **Conflict check:** differing deadlines, budgets or page counts, and features both requested and ruled out.
- **Client reply update:** paste the reply, see proposed changes, apply only the ones you tick.

## Run it

The built site is in `docs/`. Open `docs/index.html`, or serve the folder.

To develop (Node 22):

```
npm install
npm test
npm run typecheck
npm run build
npx playwright install chromium && npm run test:e2e
```

## Architecture

```
pasted text
  -> engine/text.ts      sentences and clauses, with character positions
  -> engine/analyse.ts   rules + word lists (engine/lexicon.ts) -> items with quotes
  -> engine/review.ts    missing decisions, conflicts, prioritised questions
  -> engine/brief.ts     brief and checklist from Confirmed items only
  -> engine/reply.ts     proposals from a client reply, applied only on approval
React interface (src/*.tsx) holds the state in memory.
```

Main decisions:

- **Written rules, no AI model in the product:** repeatable, testable, and every quote is a position in the pasted text.
- **Missing points and questions are derived**, not stored, so they update when items change.
- **No server or storage:** the client's text stays in the browser. A Content Security Policy blocks network connections from the page.
- **Pasted text is rendered as text**, never as HTML.

## Changes from the Round 1 plan

- esbuild is used instead of Vite.
- Node's test runner (through tsx) is used instead of Vitest.

## Libraries and services

React and React DOM (MIT), TypeScript, esbuild, tsx, Playwright. No templates, APIs, datasets or AI models in the product. Hosting: GitHub Pages. The word lists are written for this project.

## AI disclosure

The code, tests and this README were generated with an AI assistant (Claude) during the Round 2 window, from the Round 1 plan. The Round 1 research and plan were also drafted with Claude.

## My contribution

_Describe truthfully what you did yourself: decisions, review, testing, changes, deployment._

## Testing

- Unit tests for the rules: `tests/engine.test.ts`.
- End-to-end browser test: `tests/e2e.cjs` (paste, trace, edit, copy, reply approval, conflicts, HTML input, phone width).
- Problems found and fixed during development: "no need for a blog" was read as a request; "we have no website yet" was marked out of scope; capabilities outside the word lists were dropped; answering a conflict question did not replace the disputed values.

### User testing

Not done yet.

| Tester | Task | What happened | Change made |
| --- | --- | --- | --- |
| | | | |

## Responsible design and accessibility

The output is labelled a draft. Nothing is sent to the client by the app. Labels are written in words as well as colour, controls are labelled and reachable by keyboard. A formal accessibility audit has not been done.

## Known limitations

- English only, aimed at website and app requests.
- Rules miss unusual wording. "We have no website yet. Please build one." does not record a website as the deliverable.
- Complex negation and sarcasm can be misread.
- Conflicts are limited to the kinds listed above.
- Reloading clears the work. Copy the brief to keep it.

## Roadmap

More project types, Indian-language and mixed-language requests, saved version history, PDF export.
