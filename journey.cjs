const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');

async function journey(browser, width, url) {
  const page = await browser.newPage({viewport:{width, height:800}, hasTouch:true});
  page.setDefaultTimeout(8000);
  await page.goto(new URL('live.html', url).href);
  await page.tap('nav a[href="#solo"]');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.tap('#solo a');
  await page.waitForURL(url);
  const tap = id => page.locator('#' + id).tap();
  for (const id of ['check','change','publish']) await tap(id);
  assert.match(await page.innerText('#status'), /blocked/i);
  await tap('client');
  assert.match(await page.innerText('#published'), /No handover/);
  await tap('back');
  await page.fill('#message', 'The atrium is closed until Friday.');
  await tap('check');
  assert.ok(await page.isHidden('#publish'));
  await tap('suggest');
  await tap('check');
  await tap('publish');
  assert.equal(await page.innerText('#published'), 'The atrium is closed. · Inspection R2 at 11:59');
  await tap('back');
  await page.fill('#message', 'The atrium can reopen now.');
  await tap('client');
  assert.doesNotMatch(await page.innerText('#published'), /reopen/);
  await tap('restart');
  assert.ok(await page.isVisible('#desk'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.close();
  console.log(width, 'passed');
}

async function run() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const width of [320,390,1100]) {
      await journey(browser, width, process.argv[2] || 'http://127.0.0.1:18743/inspection.html');
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
