import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../src/engine/analyse';
import { briefText } from '../src/engine/brief';
import { proposals } from '../src/engine/reply';
import { conflicts, missing, questions } from '../src/engine/review';
import { SAMPLES } from '../src/samples';

const find = (text: string, topic: string) => analyse(text).filter((i) => i.topic === topic);
const names = (text: string, topic: string) => find(text, topic).map((i) => i.text);

test('the brief example: website confirmed, modern and quickly unclear, decisions missing', () => {
  const items = analyse('Build a modern website quickly');
  assert.deepEqual(items.map((i) => [i.label, i.text]), [['confirmed', 'Website'], ['unclear', '“modern”'], ['unclear', '“quickly”']]);
  const gaps = missing(items).map((i) => i.topic);
  for (const t of ['pages', 'features', 'content', 'deadline', 'done']) assert.ok(gaps.includes(t as never), t);
  assert.match(briefText(items, []), /Pages: To be confirmed/);
});

test('every quote is a real slice of its text', () => {
  for (const s of SAMPLES) for (const i of analyse(s.text)) {
    assert.ok(i.spans.length, i.text);
    for (const sp of i.spans) assert.ok(sp.start >= 0 && sp.end <= s.text.length && s.text.slice(sp.start, sp.end).trim(), `${s.name}: ${i.text}`);
  }
});

test('exclusions are not requested features', () => {
  const t = 'We do not need a blog or online payments, but we want a contact form. Login is not required.';
  assert.deepEqual(names(t, 'features'), ['Contact form']);
  assert.deepEqual(names(t, 'exclusion').sort(), ['Not included: blog', 'Not included: online payments', 'Not included: user login']);
});

test('"no later than" and "don’t forget" are not exclusions', () => {
  assert.equal(find('Deliver the website no later than 20 December.', 'exclusion').length, 0);
  assert.equal(find('Don’t forget the contact form.', 'exclusion').length, 0);
});

test('hedged and questioned points are unclear', () => {
  for (const t of ['Maybe add online payments.', 'Can the site take payments?', 'We might want a blog later.']) {
    const f = find(t, 'features');
    assert.equal(f.length, 1, t);
    assert.equal(f[0].label, 'unclear', t);
  }
});

test('pages, dates, budget, responsibility and done are extracted', () => {
  const t = 'I need a 5-page website with Home, About and Contact pages by 20 December. Budget is ₹25,000. We will provide the text and photos. It is done when it is live on our domain.';
  assert.ok(names(t, 'pages').includes('5 pages'));
  assert.ok(names(t, 'pages').includes('About page'));
  assert.deepEqual(names(t, 'deadline'), ['20 December']);
  assert.deepEqual(names(t, 'budget'), ['₹25,000']);
  assert.match(names(t, 'content')[0], /We will provide the text and photos/);
  assert.equal(find(t, 'done').length, 1);
});

test('relative dates are unclear', () => {
  assert.equal(find('Launch it next week.', 'deadline')[0].label, 'unclear');
});

test('nothing is extracted from unrelated text', () => {
  assert.deepEqual(analyse('Hello, hope you are well. Talk tomorrow?').filter((i) => i.topic !== 'deadline'), []);
});

test('conflicting deadlines and feature rulings are flagged; staged dates are not', () => {
  const bad = 'Website needed by 10 December. We must have it by 20 December. Add a blog. No blog.';
  assert.deepEqual(conflicts(analyse(bad)).map((c) => c.id.slice(0, 4)).sort(), ['c-de', 'c-ex']);
  const ok = 'Send the draft by 10 December, and launch by 20 December.';
  assert.equal(conflicts(analyse(ok)).length, 0);
});

test('disputed values stay out of the confirmed brief', () => {
  const t = 'Website by 10 December. Website by 20 December.';
  const items = analyse(t);
  assert.match(briefText(items, conflicts(items)), /Deadline: To be confirmed/);
});

test('numbered client answers become proposals that quote the reply', () => {
  const items = analyse('Build a website.');
  const sent = questions(items, []);
  const reply = '1. Five pages\n2. Not sure yet\n';
  const got = proposals(reply, 1, items, sent);
  assert.equal(got.length, 1);
  const s = got[0].add.spans[0];
  assert.equal(reply.slice(s.start, s.end), 'Five pages');
  assert.equal(got[0].add.topic, 'pages');
});

test('a new deadline in a reply replaces the old one only through a proposal', () => {
  const items = analyse('Website by 10 December.');
  const got = proposals('Please deliver by 18 December instead.', 1, items, []);
  const p = got.find((x) => x.add.topic === 'deadline')!;
  assert.deepEqual(p.removes, [items.find((i) => i.topic === 'deadline')!.id]);
});

test('"no need for" excludes; "have no website" does not', () => {
  assert.deepEqual(names('No need for a blog.', 'features'), []);
  assert.deepEqual(names('No need for a blog.', 'exclusion'), ['Not included: blog']);
  assert.equal(find('We have no website yet.', 'exclusion').length, 0);
  assert.equal(find('I don’t have a logo.', 'design')[0].label, 'unclear');
});

test('unlisted capabilities are kept in the client’s words', () => {
  assert.match(names('Members should be able to track their workouts.', 'features')[0], /track their workouts/);
  assert.deepEqual(names('Students should order food and pay online.', 'features').sort(), ['Online ordering', 'Online payments']);
});

test('a content date is labelled so it is not read as the launch date', () => {
  assert.deepEqual(names('Content will be ready by 12 December, launch on 20 December.', 'deadline'), ['12 December (content)', '20 December (launch)']);
});

test('answering a conflict question replaces both disputed values', () => {
  const items = analyse('Website by 10 December. Website by 20 December.');
  const sent = questions(items, conflicts(items));
  const [p] = proposals('1. 20 December', 1, items, sent);
  assert.equal(p.removes.length, 2);
});

test('a bare yes or no never becomes a made-up value', () => {
  const items = analyse('Maybe add a blog.');
  const sent = questions(items, []);
  const blog = sent.findIndex((q) => q.text.includes('Blog')) + 1;
  assert.equal(proposals(`${blog}. No`, 1, items, sent)[0].add.text, 'Not included: blog');
  const pages = sent.findIndex((q) => q.topic === 'pages') + 1;
  assert.ok(proposals(`${pages}. Yes`, 1, items, sent).every((p) => p.add.topic !== 'pages'));
});

test('the copied brief quotes the request and separates unclear from missing', () => {
  const t = 'Build a modern website quickly';
  const items = analyse(t);
  const brief = briefText(items, [], [t]);
  assert.match(brief, /ORIGINAL REQUEST\n"Build a modern website quickly"/);
  assert.match(brief, /UNCLEAR WORDING\n- Vague wording: “modern” \(client wrote: "modern"\)/);
  assert.match(brief, /MISSING DECISIONS\n- Pages/);
});
