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
    if (url.pathname === '/start') {
      const limit = await env.START_LIMIT.limit({key:req.headers.get('CF-Connecting-IP') || 'local'});
      if (!limit.success) return reply({},429);
      const operator = crypto.randomUUID();
      const client = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO sessions(operator,client,expires) VALUES(?,?,unixepoch()+3600)')
        .bind(await digest(operator),await digest(client)).run();
      return reply({operator,client});
    }
    const auth = req.headers.get('Authorization') || '';
    if (!/^Bearer [a-f0-9-]{36}$/.test(auth)) return reply({},403);
    const key = await digest(auth.slice(7));
    if (url.pathname === '/read') {
      const row = await env.DB.prepare('SELECT note FROM sessions WHERE client=? AND expires>unixepoch()').bind(key).first();
      return row ? reply(row) : reply({},410);
    }
    let statement, note;
    if (url.pathname === '/close') {
      statement = env.DB.prepare('UPDATE sessions SET closed=1 WHERE operator=? AND expires>unixepoch() AND closed=0').bind(key);
    } else if (url.pathname === '/publish') {
      if (Number(req.headers.get('content-length') ?? Infinity)>2000) return reply({},413);
      note = await req.text();
      if (!reviewClosure(note)) return reply({},422);
      statement = env.DB.prepare('UPDATE sessions SET note=? WHERE operator=? AND closed=1 AND expires>unixepoch() AND note IS NULL').bind(note,key);
    } else if (url.pathname === '/end') {
      statement = env.DB.prepare('DELETE FROM sessions WHERE operator=?').bind(key);
    } else return reply({},404);
    if ((await statement.run()).meta.changes === 1 || url.pathname === '/end') return reply({ok:true});
    const row = await env.DB.prepare('SELECT closed,note FROM sessions WHERE operator=? AND expires>unixepoch()').bind(key).first();
    if (!row) return reply({},410);
    if (url.pathname === '/close' && row.closed) return reply({ok:true});
    if (url.pathname === '/publish' && row.note === note) return reply({ok:true});
    return reply({},409);
  }
};
