import {matchRule} from "./reviewer/claim-language.js";
import {inspectionDemo} from './inspection-policy.mjs';
const el = id => document.getElementById(id);
const draft = el('message');
let model;
function stage(number) {
  const steps = [...el('steps').children];
  steps.forEach((item, index) => {
    if (index + 1 === number) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
  el('step').textContent = number === 5 ? 'Published' : 'Step ' + number + ' of 4 · ' + steps[number - 1].textContent;
  el('visibility').textContent = model.published ? 'The manager sees the last published update. Edits stay private.' : 'Your draft is private. The manager has no update yet.';
  el('suggest').hidden = number !== 3 || draft.value.trim() === 'The atrium is closed.';
  el('status').classList.toggle('hold', number === 3);
  el('check').hidden = [2, 4, 5].includes(number);
}
function role(client) {
  el('desk').hidden = client;
  el('client-panel').hidden = !client;
  el('client').setAttribute('aria-pressed',String(client));
  el('operator').setAttribute('aria-pressed',String(!client));
  el('progress').hidden = client;
  const report = model.published;
  el('receipt').textContent = report ? 'Checked by the site supervisor on 13 December 2026 at 11:59 GMT. Published at noon in this scenario.' : 'The operator must check and publish an update before it appears here.';
  el('published').textContent = report ? report.text + ' · Inspection ' + report.id + ' at ' + report.time : 'No handover has been published for Juniper House.';
  el(client ? 'client-title' : 'desk-title').focus();
}
function recordLine() {
  const {time,id,state} = model.record;
  const line = document.createElement('li');
  line.textContent = time + ' · ' + id + ' · Supervisor marked the atrium ' + (state === 'ready' ? 'ready to reopen.' : 'closed.');
  const previous = el('log').firstElementChild;
  if (previous) previous.textContent = 'Earlier · R1 at 11:42 · Ready to reopen. Replaced by R2.';
  line.textContent = 'Current · ' + line.textContent;
  el('log').prepend(line);
}
function reset() {
  model = inspectionDemo(matchRule);
  stage(1);
  draft.removeAttribute("aria-invalid");
  draft.value = 'The atrium can reopen now.';
  el('log').replaceChildren(); recordLine();
  el('publish').hidden = el('change').hidden = true;
  el('status').textContent = 'Check your draft against the first inspection.';
}
el('check').onclick = () => {
  const ok = model.check(draft.value);
  draft.setAttribute("aria-invalid",String(!ok));
  const ready = model.record.state === 'ready';
  stage(ready ? (ok ? 2 : 1) : (ok ? 4 : 3));
  el('change').hidden = !ready || !ok;
  el('publish').hidden = ready || !ok;
  el('publish').textContent = 'Publish corrected update';
  el('status').textContent = ok ? (ready ? 'R1 supports this draft. Receive the later inspection before publishing.' : 'R2 supports your corrected draft. You can publish it to the client.')
    : ready ? 'R1 says the atrium can reopen. For example, “The atrium can reopen now.”' : 'R2 only confirms the atrium is closed. Give the room status in one sentence. Leave out reasons and reopening times, or use the suggestion below.';
  if (ok) el(ready ? 'change' : 'publish').focus();
  else el('status').focus();
};
el('change').onclick = () => {
  model.closeRoom(); recordLine(); el('publish').textContent = 'Test publishing the earlier draft'; el('change').hidden = true; el('publish').hidden = false;
  el('status').textContent = 'Inspection changed. R2 closes the atrium and replaces R1. Your draft is still here. Correct it and check it again.';
  stage(3);
  el('desk-title').focus();
};
draft.oninput = () => {
  stage(model.record.state === 'ready' ? 1 : 3);
  model.invalidate(); draft.removeAttribute('aria-invalid'); el('change').hidden = el('publish').hidden = true;
  el('status').textContent = 'Draft changed. Check the new wording before publishing.';
};
el('publish').onclick = () => {
  if (model.publish(draft.value)) {
    stage(5);
    el('publish').hidden = true;
    el('status').textContent = 'Published. Edit the text to prepare a replacement.';
    role(true);
  }
  else {
    el('status').textContent = 'Publication blocked. The latest inspection (R2) says the atrium is closed. Correct the draft and choose Check draft.';
    el('status').focus();
  }
};
el('suggest').onclick = () => {
  draft.value = 'The atrium is closed.';
  draft.dispatchEvent(new Event('input'));
  el('suggest').hidden = true;
  el('check').focus();
};
el('back').onclick = () => role(false);
el('operator').onclick = () => role(false);
el('client').onclick = () => role(true);
el('restart').onclick = () => { reset(); role(false); };
reset();
