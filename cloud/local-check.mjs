import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {fixture} from './fixture.mjs';
import assert from 'node:assert/strict';
const {fetch,db}=fixture();
const server=createServer(async(req,res)=>{
  if(req.method==='GET'){
    const path=req.url==='/'?'/index.html':req.url;
    if(!/^\/[\w.-]+\.(html|mjs|js|css|svg)$/.test(path))return res.writeHead(404).end();
    const type=path.endsWith('.svg')?'image/svg+xml':path.endsWith('html')?'text/html':path.endsWith('css')?'text/css':'text/javascript';
    return res.writeHead(200,{'Content-Type':type}).end(readFileSync(new URL('./public'+path,import.meta.url)));
  }
  const chunks=[];
  for await(const chunk of req)chunks.push(chunk);
  const result=await fetch(new Request(origin+req.url,{method:'POST',headers:req.headers,body:Buffer.concat(chunks)}));
  res.writeHead(result.status).end(await result.text());
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser=await chromium.launch({channel:'chrome'});
  // Force a slow first visit so a fast local connection cannot mask a lost click.
  const loading=await browser.newPage();
  let resume;
  const pending=new Promise(resolve=>{resume=resolve});
  await loading.route('**/demo.mjs',async route=>{
    await pending;
    await route.continue();
  });
  try {
    await loading.goto(origin,{waitUntil:'commit'});
    await loading.waitForSelector('#automatic');
    for(const id of ['automatic','start']){
      assert.ok(await loading.isDisabled('#'+id),id+' must be disabled until handlers attach');
    }
  } finally {
    resume();
  }
  await loading.waitForLoadState('load');
  for(const id of ['automatic','start'])assert.ok(await loading.isEnabled('#'+id));
  await loading.close();
  console.log('PASS slow startup');
  for (const scenario of ['ready','missing','conflict']) {
    const desk=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    desk.setDefaultTimeout(9000);
    await desk.goto(origin);
    await desk.check('input[value="'+scenario+'"]');
    await desk.tap('#automatic');
    await desk.waitForSelector('#link');
    const [phone]=await Promise.all([desk.waitForEvent('popup'),desk.tap('#tab')]);
    await phone.setViewportSize({width:320,height:740});
    phone.setDefaultTimeout(9000);
    assert.equal(await desk.isVisible('#draft'),false);
    if (scenario!=='ready') {
      await phone.getByText('Keep the atrium closed while we check.').waitFor();
      await desk.tap(scenario==='missing'?'#dry':'#wet');
    }
    if (scenario!=='conflict') {
      await phone.getByText('The atrium can reopen now.').waitFor();
      await desk.tap('#again');
      if (scenario==='ready') {
        db.exec('UPDATE sessions SET withdrawn=withdrawn-61');
        await desk.getByText('1 exception · Duty supervisor').waitFor();
        await desk.getByText(/Call the facilities manager now/).waitFor();
      }
      await phone.tap('#ack');
      await desk.getByText('Receipt confirmed.').waitFor();
      await desk.getByText('Confirmed · No action needed').waitFor();
    }
    await phone.getByText('The atrium is closed.').waitFor();
    for (const page of [desk,phone]) {
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await desk.tap('#end');
    await desk.waitForSelector('#automatic');
    await desk.close();
    await phone.close();
    console.log('PASS automatic',scenario);
  }
  for(const early of [true,false]){
    const desk=await browser.newPage({viewport:{width:1100,height:800}});
    const phone=await browser.newPage({viewport:{width:320,height:740},hasTouch:true});
    for(const page of [desk,phone])page.setDefaultTimeout(9000);
    await desk.goto(origin);
    await desk.click('#start');
    await desk.waitForSelector('#link');
    const link=await desk.inputValue('#link');
    assert.equal(await desk.getAttribute('#tab','href'),link);
    await phone.goto(link);
    await desk.click('#next');
    if(early){
      await desk.click('#early');
      await phone.getByText('The atrium can reopen now.').waitFor();
    }
    await desk.click('#next');
    await desk.getByText(/Second inspection · Stay closed/).waitFor();
    if(early)await phone.getByText('Do not reopen the atrium.').waitFor();
    await desk.click('#suggest');
    await desk.click('#next');
    await desk.click('#next');
    await phone.getByText('The atrium is closed.').waitFor();
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(early){
      db.exec('UPDATE sessions SET withdrawn=withdrawn-61');
      await desk.getByText(/Call the facilities manager now/).waitFor();
      await phone.tap('#ack');
      await desk.getByText('Receipt confirmed.').waitFor();
    } else assert.equal(await phone.isVisible('#ack'),false);
    await desk.click('#end');
    await phone.getByText('This session has ended.').waitFor();
    await desk.close();
    await phone.close();
    console.log('PASS',early?'post-publication correction':'original walkthrough');
  }
} finally {
  await browser?.close();
  server.close();
}
