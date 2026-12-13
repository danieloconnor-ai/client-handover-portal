import {inspectionDemo} from './inspection-policy.mjs';
const el = id => document.getElementById(id);
const draft = el('message');
let model;
function role(client) {
  el('desk').hidden = client;
  el('client-panel').hidden = !client;
  el('client').setAttribute('aria-pressed',String(client));
  el('operator').setAttribute('aria-pressed',String(!client));
  const report = model.published;
  el('published').textContent = report ? report.text + ' · Inspection ' + report.id + ' at ' + report.time : 'No handover has been published for Juniper House.';
  el(client ? 'client-title' : 'desk-title').focus();
}
function recordLine() {
  const {time,id,state} = model.record;
  const line = document.createElement('li');
  line.textContent = time + ' · ' + id + ' · Supervisor marked the atrium ' + (state === 'ready' ? 'ready to reopen.' : 'closed.');
  el('log').append(line);
}
function reset() {
  model = inspectionDemo(matchRule);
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
  el('change').hidden = !ready || !ok;
  el('publish').hidden = ready || !ok;
  el('publish').textContent = 'Publish corrected update';
  el('status').textContent = ok ? (ready ? 'R1 supports this draft. Receive the later inspection before publishing.' : 'R2 supports your corrected draft. You can publish it to the client.')
    : ready ? 'R1 says the atrium can reopen. For example, “The atrium can reopen now.”' : 'R2 marks the atrium closed. Update the room status, for example “The atrium is closed.” Then check your draft again.';
};
el('change').onclick = () => {
  model.closeRoom(); recordLine(); el('publish').textContent = 'Test publishing the earlier draft'; el('change').hidden = true; el('publish').hidden = false;
  el('status').textContent = 'Inspection changed. R2 closes the atrium and replaces R1. Your draft is still here. Correct it and check it again.';
  draft.focus();
};
draft.oninput = () => {
  model.invalidate(); draft.removeAttribute('aria-invalid'); el('change').hidden = el('publish').hidden = true;
  el('status').textContent = 'Draft changed. Check the new wording before publishing.';
};
el('publish').onclick = () => {
  if (model.publish(draft.value)) role(true);
  else el('status').textContent = 'Publication blocked. The latest inspection (R2) says the atrium is closed. Correct the draft and choose Check draft.';
};
el('operator').onclick = () => role(false);
el('client').onclick = () => role(true);
el('restart').onclick = () => { reset(); role(false); };
reset();
