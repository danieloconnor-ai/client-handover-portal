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
      el('detail').textContent = 'You’ve confirmed the correction. Return to the supervisor tab to see the receipt.';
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
        el('detail').textContent = result.acknowledged ? 'You’ve confirmed the correction. Return to the supervisor tab to see the receipt.' :
          'This replaces the earlier reopening notice. Confirm below, then return to the supervisor tab.';
      } else {
        show(result.note || 'Waiting for a published handover.');
        el('detail').textContent = result.opened ? 'Return to the supervisor tab to run the second inspection. Keep this view open.' :
          result.note ? 'The supervisor published this after the second inspection.' : 'Return to the supervisor tab to publish the first update. This page refreshes automatically.';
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
    document.body.className = 'operator';
    el('welcome').hidden = true;
    el('actions').hidden = false;
    el('brief').textContent = 'Juniper House · Operator workspace';
    el('title').textContent = 'Atrium handover';
    el('desk').hidden = false;
    el('link').value = location.origin+'/#'+session.client;
    el('tab').href = el('link').value;
    el('role').textContent = 'Duty supervisor';
    el('brief').textContent = 'Open the client view, then come back here to check the draft.';
    el('record').textContent = 'First inspection · Ready to reopen';
    show('The first inspection says the room can reopen. Check the draft before you send it.');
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
        stamp(r.opened)+' · Reopening notice sent',
        r.withdrawn && stamp(r.withdrawn)+' · Clearance withdrawn',
        r.corrected && stamp(r.corrected)+' · Correction sent',
        r.acknowledged && stamp(r.acknowledged)+' · Correction acknowledged'
      ].filter(Boolean).join('\n');
      follow.dataset.due = String(r.callDue);
      follow.textContent = r.acknowledged ? 'Receipt confirmed.' :
        r.callDue ? 'Call the facilities manager now. No acknowledgement received.' :
        r.withdrawn ? 'Call if unconfirmed in '+(60-r.elapsed)+' seconds.' :
        'Check the client view, then simulate the next inspection.';
      if (r.callDue && next.hidden) show('The one-minute wait is over. Follow up by phone.');
      if (r.acknowledged) {
        show('The client confirmed the correction. You can end the session now.');
        el('brief').textContent = 'Handover complete. The history below shows when the client responded.';
        return;
      }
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
    next.classList.add('primary');
    next.textContent = 'Simulate second inspection';
    el('brief').textContent = 'Once the reopening notice appears in the client view, run the second inspection here.';
    draft.readOnly = true;
    el('label').textContent = 'Published update';
    el('early').hidden = true;
    el('timeline').hidden = false;
    show('Reopening notice sent. Check the client view before the second inspection.');
    progress();
  });
  bind('suggest',async()=>{
    draft.value = 'The atrium is closed.';
    draft.oninput();
    show('Check the revised draft against the second inspection.');
  });
  draft.oninput = ()=>{
    next.classList.add('primary');
    el('suggest').hidden = !closed || reviewClosure(draft.value);
    show(closed ? 'Check your revised draft.' : 'Check the draft before you publish.');
    el('early').hidden = true;
    checked = null;
    next.textContent = 'Check draft';
  };
  bind('next',async()=>{
    if (checked !== draft.value) {
      const ok = closed ? reviewClosure(draft.value) : matchRule(draft.value.trim().replace(/[.!]$/,''))?.[1] === 'inspection';
      document.body.dataset.state = ok ? 'ready' : 'hold';
      if (!ok) return show(closed ? 'The second inspection says the atrium is closed. Try “The atrium is closed.”' : 'The first inspection says the atrium can reopen. Check the room status.');
      checked = draft.value;
      el('early').hidden = closed || checked !== 'The atrium can reopen now.';
      next.classList.toggle('primary',el('early').hidden);
      next.textContent = closed ? 'Publish to client' : el('early').hidden ? 'Simulate second inspection' : 'Inspect again without sending';
      if (!closed && el('early').hidden) return show('This draft matches the inspection. Inspect again now, or restore “The atrium can reopen now.” to publish first.');
      show(closed ? 'The new draft matches the second inspection. Publish it now.' : 'The draft matches the inspection. Publish the reopening notice, then check the client view.');
    } else if (!closed) {
      await request('close',session.operator);
      closed = true;
      el('brief').textContent = 'The atrium must stay closed. Update the draft and check it again.';
      draft.readOnly = false;
      el('label').textContent = 'Private draft for the facilities manager';
      document.body.dataset.state = 'hold';
      el('record').textContent = 'Second inspection · Stay closed';
      draft.oninput();
      show(early ? 'The client can now see a warning. Replace the old draft with the wording below.' : 'The earlier draft is blocked. Change it to “The atrium is closed.” and check again.');
    } else {
      await request('publish',session.operator,checked);
      el('label').textContent = 'Published update';
      draft.readOnly = true;
      next.hidden = true;
      el('brief').textContent = early ? 'Switch to the client view and confirm the correction. Then come back here.' : 'Open the client view to see your update.';
      show(early ? 'Waiting for the client to confirm. The one-minute timer starts when the reopening notice is withdrawn.' : 'Published. The client view updates automatically.');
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
