// Fictional inspection records. No client-supplied wording or decisions.
const ready = {complete:true, inspection:'passed', floor:'dry'};
export const examples = new Map([
  ['/start-ready', ready],
  ['/start-missing', {...ready,inspection:null}],
  ['/start-conflict', {...ready,floor:'wet'}]
]);

export function decide(record) {
  if (record?.complete !== true) return 'incomplete';
  if (record.inspection === 'closed' && record.floor === 'wet') return 'closed';
  if (record.inspection !== 'passed') return 'missing';
  return record.floor === 'dry' ? 'ready' : 'conflict';
}

export const templates = {
  ready:'The atrium can reopen now.',
  closed:'The atrium is closed.'
};

// Only these simulated evidence changes can advance a session.
const events = new Map([
  ['/signed-dry', {...ready}],
  ['/signed-wet', {...ready,inspection:'closed',floor:'wet'}],
  ['/reinspection', {...ready,inspection:'closed',floor:'wet'}]
]);

export function transition(stage, path) {
  if (!events.has(path)) return null;
  const current = stage.split('/').at(-1);
  if (path === '/reinspection' ? current !== 'ready' : !['missing','conflict'].includes(current)) return null;
  return stage+'/'+decide(events.get(path));
}
