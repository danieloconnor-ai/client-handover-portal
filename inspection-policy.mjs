// This exercise has one room, two ordered inspections and one status statement.
export function inspectionDemo(matchRule) {
  const ready = {id:'R1', time:'11:42', state:'ready'};
  const closed = {id:'R2', time:'11:59', state:'closed'};
  let current = ready;
  let checked = null;
  let published = null;

  function supports(text) {
    const clause = text.trim().replace(/[.!]$/, '').trim();
    if (current.state === 'ready') return matchRule(clause)?.[1] === 'inspection';
    return /^(?:the )?atrium (?:is (?:now |still )?closed|must stay closed|remains closed|stays closed|is not ready to reopen|cannot reopen(?: yet)?|can’t reopen|can't reopen)$/i.test(clause.replace(/\s+/g,' '));
  }
  return {
    get record() { return {...current}; },
    get published() { return published && {...published}; },
    check(text) {
      checked = supports(text) ? {text, id:current.id} : null;
      return Boolean(checked);
    },
    invalidate() { checked = null; },
    closeRoom() { current = closed; },
    publish(text) {
      if (current !== closed || checked?.id !== current.id || checked.text !== text || !supports(text)) return false;
      published = {text, id:current.id, time:current.time};
      return true;
    }
  };
}
