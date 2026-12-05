// End-to-end run of the main workflow against the built site.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', 'docs');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

(async () => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, req.url === '/' ? 'index.html' : path.basename(req.url));
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] });
    res.end(fs.readFileSync(file));
  }).listen(0);
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
  const shot = async (name) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };

  await page.goto(url);
  await shot('1-start');
  await page.getByRole('button', { name: 'Bakery email' }).click();
  await page.getByRole('button', { name: 'Review request' }).click();

  await page.locator('button.trace', { hasText: 'Contact form' }).click();
  assert.equal(await page.locator('mark').first().innerText(), 'contact form');

  const brief = page.getByRole('textbox', { name: 'Editable brief and checklist' });
  assert.match(await brief.inputValue(), /\[ \] Contact form/);
  assert.match(await brief.inputValue(), /Budget: To be confirmed/);
  await shot('2-review');

  await brief.fill('My edited brief');
  await page.getByRole('button', { name: 'Copy brief' }).click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'My edited brief');
  await page.getByRole('button', { name: 'Rebuild from points' }).click();

  await page.getByRole('button', { name: /^Copy \d+ questions$/ }).click();
  const questions = (await page.evaluate(() => navigator.clipboard.readText())).split('\n');
  assert.ok(questions.length >= 4 && questions[0].startsWith('1. '));

  const budgetAt = questions.findIndex((q) => q.includes('budget')) + 1;
  assert.ok(budgetAt > 0, questions.join('|'));
  await page.getByLabel('Reply text').fill(`${budgetAt}. Rs 15,000`);
  await page.getByRole('button', { name: 'Check reply' }).click();
  assert.match(await brief.inputValue(), /Budget: To be confirmed/, 'unchanged before approval');
  await page.locator('.proposals input').first().check();
  await shot('3-reply');
  await page.getByRole('button', { name: /^Apply/ }).click();
  assert.match(await brief.inputValue(), /Budget: Rs 15,000/);

  // Add by hand: no real quote means Unclear.
  await page.getByText('Add a point the rules missed').click();
  await page.getByLabel('Point', { exact: true }).fill('Online ordering');
  await page.getByLabel(/exact words/).fill('words the client never wrote');
  await page.getByRole('button', { name: 'Add point' }).click();
  assert.equal(await page.locator('li.item', { hasText: 'Online ordering' }).locator('.badge').innerText(), 'Unclear');

  // Edit and delete.
  await page.getByRole('button', { name: 'Edit Online ordering' }).click();
  await page.getByLabel('Text', { exact: true }).fill('Pre-orders');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Delete Pre-orders' }).click();
  assert.equal(await page.locator('li.item', { hasText: 'Pre-orders' }).count(), 0);

  // Conflicts.
  await page.getByRole('button', { name: 'New request' }).click();
  await page.getByRole('button', { name: 'Yes, start again' }).click();
  await page.getByRole('button', { name: 'Conflicting details' }).click();
  await page.getByRole('button', { name: 'Review request' }).click();
  assert.ok(await page.locator('.conflicts').isVisible());
  await shot('4-conflicts');

  // HTML in a request is shown as text, not run.
  await page.getByRole('button', { name: 'New request' }).click();
  await page.getByRole('button', { name: 'Yes, start again' }).click();
  await page.getByLabel('Paste the project request').fill('<img src=x onerror="window.hacked=1"> website');
  await page.getByRole('button', { name: 'Review request' }).click();
  assert.equal(await page.locator('.original img').count(), 0);

  // Phone width has no sideways scrolling.
  await page.setViewportSize({ width: 375, height: 800 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await shot('5-phone');

  assert.deepEqual(errors, []);
  await browser.close();
  server.close();
  console.log('End-to-end workflow passed');
})().catch((e) => { console.error(e); process.exit(1); });
