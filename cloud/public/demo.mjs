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
  document.body.className = 'client';
  el('welcome').remove();
  el('actions').remove();
  el('title').textContent = 'Juniper House';
  el('brief').textContent = 'Atrium · Facilities handover';
  el('detail').hidden = false;
  show('Checking for a handover…');
  el('desk').remove();

  el('role').textContent = 'Facilities manager';
  const ack = el('ack');
  let timer, pending = false;
  ack.onclick = async () => {
    if (pending) return;
    clearTimeout(timer);
    ack.disabled = true;
    try {
      await request('ack-r2',client);
      ack.hidden = true;
      el('detail').textContent = 'Correction acknowledged.';
    } catch {
      el('detail').textContent = 'Receipt unconfirmed. Please retry or contact the duty supervisor.';
    } finally {
      ack.disabled = false;
      timer = setTimeout(refresh,3000);
    }
  };
  async function refresh() {
    if (document.hidden) return timer = setTimeout(refresh,5000);
    pending = true;
    ack.disabled = true;
    try {
      const result = await request('read',client);
      ack.hidden = !result.corrected || !!result.acknowledged;
      document.body.dataset.state = result.withdrawn ? 'hold' : '';
      if (result.withdrawn && !result.corrected) {
        show('Do not reopen the atrium.');
        el('detail').textContent = 'The earlier clearance has been withdrawn. A corrected handover will follow.';
      } else if (result.corrected) {
        show(result.note);
        el('detail').textContent = result.acknowledged ? 'R2 · Correction acknowledged.' :
          'Correction · R2 replaces the earlier permission to reopen. Please confirm below.';
      } else {
        show(result.note || 'Waiting for a published handover.');
        el('detail').textContent = result.opened ? 'R1 · Keep this page open for changes.' :
          result.note ? 'Published following the 11:59 inspection (R2).' : 'Updates appear here automatically.';
      }
    } catch (error) {
      ack.hidden = true;
      el('detail').textContent = 'Confirm access with the duty supervisor.';
      show(error.message);
      if (error.message === 'This session has ended.') return;
    } finally {
      pending = false;
      ack.disabled = false;
    }
    timer = setTimeout(refresh,3000);
  }
  document.addEventListener('visibilitychange',()=>{
    if (!document.hidden && !pending && !ack.disabled) {
      clearTimeout(timer);
      refresh();
    }
  });
  refresh();
} else {
  const draft = el('draft');
  const next = el('next');
  function bind(id,action) {
    el(id).onclick = async () => {
      const button = el(id);
      const caption = button.textContent;
      button.disabled = true;
      if (id !== 'next' || checked === draft.value) button.textContent = 'Working…';
      el('desk').inert = true;
      el('actions').inert = true;
      el('start').disabled = true;
      try { await action(); } catch (error) { show(error.message); }
      finally {
        if (button.textContent === 'Working…') button.textContent = caption;
        button.disabled = false;
        el('actions').inert = el('desk').inert = el('start').disabled = false;
      }
    };
  }
  bind('start',async()=>{
    session = await request('start');
    el('welcome').hidden = true;
    el('actions').hidden = false;
    el('brief').textContent = 'Juniper House · Operator workspace';
    el('title').textContent = 'Atrium handover';
    el('desk').hidden = false;
    el('link').value = location.origin+'/#'+session.client;
    el('record').textContent = '11:42 · R1 · Ready to reopen';
    show('Open the client link on your phone. Then check the draft on this device.');
  });
  bind('copy',async()=>{await navigator.clipboard.writeText(el('link').value);el('copied').textContent = 'Link copied. Open it on your phone.';});
  let early = false;
  const stamp = seconds => new Date(seconds*1000).toLocaleTimeString('en-GB');
  async function progress() {
    const follow = el('follow');
    try {
      const r = await request('progress',session.operator);
      el('history').textContent = [
        'Owner · '+r.owner,
        stamp(r.opened)+' · R1 published',
        r.withdrawn && stamp(r.withdrawn)+' · Clearance withdrawn',
        r.corrected && stamp(r.corrected)+' · R2 published',
        r.acknowledged && stamp(r.acknowledged)+' · Client link acknowledged R2'
      ].filter(Boolean).join('\n');
      follow.dataset.due = String(r.callDue);
      follow.textContent = r.acknowledged ? 'Receipt confirmed.' :
        r.callDue ? 'Call the facilities manager now. No acknowledgement received.' :
        r.withdrawn ? 'Call if unconfirmed in '+(60-r.elapsed)+' seconds.' :
        'Check the phone, then simulate the next inspection.';
      if (r.acknowledged) return;
    } catch (error) {
      follow.textContent = error.message+' Confirm directly with the manager.';
      if (error.message === 'This session has ended.') return;
    }
    setTimeout(progress,3000);
  }
  bind('early',async()=>{
    if (checked !== draft.value || closed || early) return;
    await request('open',session.operator);
    early = true;
    draft.readOnly = true;
    el('label').textContent = 'Published update';
    el('early').hidden = true;
    el('timeline').hidden = false;
    show('R1 published. Check the phone before the second inspection.');
    progress();
  });
  draft.oninput = ()=>{ el('early').hidden = true; checked = null; next.textContent = 'Check draft'; };
  bind('next',async()=>{
    if (checked !== draft.value) {
      const ok = closed ? reviewClosure(draft.value) : matchRule(draft.value.trim().replace(/[.!]$/,''))?.[1] === 'inspection';
      document.body.dataset.state = ok ? 'ready' : 'hold';
      if (!ok) return show(closed ? 'R2 says the atrium is closed. Try “The atrium is closed.”' : 'R1 says the atrium can reopen. Check the room status.');
      checked = draft.value;
      el('early').hidden = closed || checked !== 'The atrium can reopen now.';
      next.textContent = closed ? 'Publish to client' : 'Simulate second inspection';
      show(closed ? 'R2 supports your correction. Publish it to the phone.' : 'R1 supports your draft. Simulate a new inspection now or publish first to try a later correction.');
    } else if (!closed) {
      await request('close',session.operator);
      closed = true;
      draft.readOnly = false;
      el('label').textContent = 'Private draft for the facilities manager';
      document.body.dataset.state = 'hold';
      el('record').textContent = '11:59 · R2 · Closed · Replaces R1';
      draft.oninput();
      show(early ? 'R1 withdrawn. Publish “The atrium is closed.” and confirm receipt.' : 'The earlier draft is blocked. Change it to “The atrium is closed.” and check again.');
    } else {
      await request('publish',session.operator,checked);
      el('label').textContent = 'Published update';
      draft.readOnly = true;
      next.hidden = true;
      show('Published. Check the phone in a few seconds.');
    }
  });
  bind('end',async()=>{await request('end',session.operator); location.reload();});
}
window.addEventListener('hashchange',event=>{
  if (!client && session && location.hash) {
    const link = location.href;
    history.replaceState(null,'',event.oldURL);
    el('copied').textContent = 'This tab is your operator desk. Open the client link on another device.';
    if (link === el('link').value) el('link').select();
  } else location.reload();
});
