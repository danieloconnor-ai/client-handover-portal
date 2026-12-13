// The single-room scenario accepts only a whole, present-tense status.
const closure = /^(?:the )?atrium (?:is (?:currently |now |still )?closed(?: for now| at present| at the moment| right now| now| to visitors)?|has (?:now )?been closed|must stay closed|remains closed|stays closed|is not ready to reopen|(?:cannot|can’t|can't) (?:reopen|be reopened)(?: yet)?|is unavailable for use)$/i;
const access = /^(?:visitors|staff|people) (?:cannot|can’t|can't) (?:use|enter|return to) the atrium(?: yet| right now)?$/i;

export function reviewClosure(text) {
  if (typeof text !== 'string' || text.length > 500) return false;
  const sentence = text.trim().replace(/[.!]$/, '').trim().replace(/\s+/g, ' ');
  return closure.test(sentence) || access.test(sentence);
}
