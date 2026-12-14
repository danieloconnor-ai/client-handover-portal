import {decide, examples, templates, transition} from './rules.mjs';
import {reviewClosure} from '../reviewer/closure.mjs';
const reply = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function digest(key) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key));
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
export default {
  async scheduled(event,env) {
    await env.DB.prepare('DELETE FROM sessions WHERE expires <= unixepoch()').run();
  },
  async fetch(req,env) {
    const url = new URL(req.url);
    if (req.method !== 'POST' || req.headers.get('Origin') !== url.origin) return reply({},403);
    if (url.pathname === '/start' || examples.has(url.pathname)) {
      const limit = await env.START_LIMIT.limit({key:req.headers.get('CF-Connecting-IP') || 'local'});
      if (!limit.success) return reply({},429);
      const operator = crypto.randomUUID();
      const client = crypto.randomUUID();
      const record = examples.get(url.pathname);
      const stage = record ? decide(record) : null;
      await env.DB.prepare(`
        INSERT INTO sessions(operator,client,expires,automation,note,opened,owner)
        VALUES(?,?,unixepoch()+3600,?,?,CASE WHEN ?='ready' THEN unixepoch() END,?)`)
        .bind(await digest(operator),await digest(client),stage,templates[stage] ?? null,
          stage,record ? 'Duty supervisor' : null).run();
      return reply({operator,client,stage});
    }
    const auth = req.headers.get('Authorization') || '';
    if (!/^Bearer [a-f0-9-]{36}$/.test(auth)) return reply({},403);
    const key = await digest(auth.slice(7));
    if (url.pathname === '/read') {
      const row = await env.DB.prepare('SELECT note,opened,withdrawn,corrected,acknowledged,automation IS NOT NULL AS automatic FROM sessions WHERE client=? AND expires>unixepoch()').bind(key).first();
      return row ? reply(row) : reply({},410);
    }
    if (url.pathname === '/ack-r2') {
      const receipt = await env.DB.prepare(`
        UPDATE sessions SET acknowledged=COALESCE(acknowledged,unixepoch())
        WHERE client=? AND expires>unixepoch() AND corrected IS NOT NULL
        RETURNING acknowledged`).bind(key).first();
      return receipt ? reply(receipt) : reply({},409);
    }
    if (url.pathname === '/progress') {
      const row = await env.DB.prepare(`
        SELECT automation,owner,opened,withdrawn,corrected,acknowledged,
               unixepoch()-withdrawn AS elapsed
        FROM sessions WHERE operator=? AND expires>unixepoch()`).bind(key).first();
      return row ? reply({...row,callDue:!row.acknowledged && row.elapsed>=60}) : reply({},410);
    }
    if (['/signed-dry','/signed-wet','/reinspection'].includes(url.pathname)) {
      const row = await env.DB.prepare(
        'SELECT automation FROM sessions WHERE operator=? AND expires>unixepoch()'
      ).bind(key).first();
      if (!row) return reply({},410);
      const stage = row.automation && transition(row.automation,url.pathname);
      if (!stage) return reply({},409);
      const decision = stage.split('/').at(-1);
      // Replace the notice and start the receipt clock in one write.
      const result = await env.DB.prepare(`
        UPDATE sessions SET automation=?,note=?,closed=?,
          opened=CASE WHEN ?='ready' THEN unixepoch() ELSE opened END,
          withdrawn=CASE WHEN opened IS NOT NULL THEN unixepoch() END,
          corrected=CASE WHEN opened IS NOT NULL THEN unixepoch() END
        WHERE operator=? AND expires>unixepoch() AND automation=?
        RETURNING automation`).bind(stage,templates[decision],Number(decision==='closed'),
          decision,key,row.automation).first();
      return result ? reply({stage:result.automation}) : reply({},409);
    }
    let statement, note;
    if (url.pathname === '/open') {
      // Only the fixed, supported R1 statement may be published.
      statement = env.DB.prepare(`
        UPDATE sessions SET opened=unixepoch(),note='The atrium can reopen now.',owner='Duty supervisor'
        WHERE operator=? AND expires>unixepoch() AND automation IS NULL AND closed=0 AND note IS NULL`).bind(key);
    } else if (url.pathname === '/close') {
      statement = env.DB.prepare('UPDATE sessions SET closed=1,note=NULL,withdrawn=CASE WHEN opened IS NOT NULL THEN unixepoch() END WHERE operator=? AND expires>unixepoch() AND automation IS NULL AND closed=0').bind(key);
    } else if (url.pathname === '/publish') {
      if (Number(req.headers.get('content-length') ?? Infinity)>2000) return reply({},413);
      note = await req.text();
      if (!reviewClosure(note)) return reply({},422);
      statement = env.DB.prepare('UPDATE sessions SET note=?,corrected=CASE WHEN opened IS NOT NULL THEN unixepoch() END WHERE operator=? AND automation IS NULL AND closed=1 AND expires>unixepoch() AND note IS NULL').bind(note,key);
    } else if (url.pathname === '/end') {
      statement = env.DB.prepare('DELETE FROM sessions WHERE operator=?').bind(key);
    } else return reply({},404);
    if ((await statement.run()).meta.changes === 1 || url.pathname === '/end') return reply({ok:true});
    const row = await env.DB.prepare('SELECT automation,closed,note,opened FROM sessions WHERE operator=? AND expires>unixepoch()').bind(key).first();
    if (!row) return reply({},410);
    if (row.automation) return reply({},409);
    if (url.pathname === '/open' && row.opened && !row.closed) return reply({ok:true});
    if (url.pathname === '/close' && row.closed) return reply({ok:true});
    if (url.pathname === '/publish' && row.note === note) return reply({ok:true});
    return reply({},409);
  }
};
