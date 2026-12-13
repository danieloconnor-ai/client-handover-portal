import {matchRule} from './claim-language.js';
import {reviewClosure} from './closure.mjs';
const el = id => document.getElementById(id);
const show = text => { if (el('status').textContent !== text) el('status').textContent = text; };
const client = location.hash.slice(1);
let session, closed = false, checked = null;
async function request(path,key,body) {
  const headers = key ? {Authorization:'Bearer '+key} : {};
  const response = await fetch('/'+path,{method:'POST',headers,body,signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new Error(response.status === 410 ? 'This session has ended.' : 'Update unavailable. Check the connection or start a fresh session.');
  return response.json();
}
if (client) {
  el('desk').remove();
  el('start').remove();
  el('role').textContent = 'Facilities manager · Read only';
  async function refresh() {
    if (document.hidden) return setTimeout(refresh,5000);
    try {
      const result = await request('read',client);
      if (result.note) { show(result.note); return setTimeout(refresh,60000); }
      show(result.note ?? 'Waiting for a published handover. This page updates automatically.');
    } catch (error) {
      show(error.message);
      if (error.message === 'This session has ended.') return;
    }
    setTimeout(refresh,5000);
  }
  refresh();
} else {
  const draft = el('draft');
  const next = el('next');
  function bind(id,action) {
    el(id).onclick = async () => {
      el('desk').inert = true;
      el('start').disabled = true;
      try { await action(); } catch (error) { show(error.message); }
      finally { el('desk').inert = false; el('start').disabled = false; }
    };
  }
  bind('start',async()=>{
    session = await request('start');
    el('start').hidden = true;
    el('desk').hidden = false;
    el('link').value = location.origin+'/#'+session.client;
    el('record').textContent = '11:42 · R1 · Ready to reopen';
    show('Open the client link on your phone. Then check the draft on this device.');
  });
  bind('copy',async()=>{await navigator.clipboard.writeText(el('link').value);show('Client link copied. Open it on your phone.');});
  draft.oninput = ()=>{ checked = null; next.textContent = 'Check draft'; };
  bind('next',async()=>{
    if (checked !== draft.value) {
      const ok = closed ? reviewClosure(draft.value) : matchRule(draft.value.trim().replace(/[.!]$/,''))?.[1] === 'inspection';
      if (!ok) return show(closed ? 'R2 says the atrium is closed. Try “The atrium is closed.”' : 'R1 says the atrium can reopen. Check the room status.');
      checked = draft.value;
      next.textContent = closed ? 'Publish to client' : 'Simulate second inspection';
      show(closed ? 'R2 supports your correction. Publish it to the phone.' : 'R1 supports your draft. Get the next inspection before publishing.');
    } else if (!closed) {
      await request('close',session.operator);
      closed = true;
      el('record').textContent = '11:59 · R2 · Closed · Replaces R1';
      draft.oninput();
      show('The earlier draft is blocked. Change it to “The atrium is closed.” and check again.');
    } else {
      await request('publish',session.operator,checked);
      draft.readOnly = true;
      next.hidden = true;
      show('Published. Check the phone in a few seconds.');
    }
  });
  bind('end',async()=>{await request('end',session.operator); location.reload();});
}
window.addEventListener('hashchange',()=>location.reload());
