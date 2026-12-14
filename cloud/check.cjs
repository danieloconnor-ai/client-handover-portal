const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
async function run() {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const mac = await browser.newPage();
    const phone = await browser.newPage({viewport:{width:390,height:800}});
    const other = await browser.newPage();
    const url = process.argv[2] || 'http://localhost:18951';
    await mac.goto(url);
    await mac.click('#start');
    await mac.waitForSelector('#link',{timeout:6000});
    const link = await mac.inputValue('#link');
    await phone.goto(link);
    await other.goto(url);
    await other.click('#start');
    await other.waitForSelector('#link',{timeout:6000});
    const separate = await other.inputValue('#link');
    await other.close();
    const independent = await browser.newPage();
    await independent.goto(separate);
    await independent.getByText(/Waiting for a published/).waitFor({timeout:5000});
    await mac.click('#next');
    await mac.click('#next');
    await mac.getByText(/Second inspection · Stay closed/).waitFor({timeout:5000});
    await mac.fill('#draft','The atrium is closed.');
    await mac.click('#next');
    await mac.click('#next');
    await phone.getByText('The atrium is closed.').waitFor({timeout:12000});
    assert.match(await independent.innerText('#status'),/Waiting/);
    await mac.click('#end');
    await mac.waitForSelector('#start');
    await phone.reload();
    await phone.getByText('This session has ended.').waitFor({timeout:5000});
    console.log('PASS published correction, independent client, revoked link');
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
