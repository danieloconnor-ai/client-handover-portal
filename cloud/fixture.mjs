import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from './worker.mjs';

export function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
  const env = {
    START_LIMIT:{limit:()=>({success:true})},
    DB:{prepare(sql){
      const stmt=db.prepare(sql);
      return {bind:(...args)=>({
        first:()=>stmt.get(...args),
        run:()=>({meta:stmt.run(...args)})
      })};
    }}
  };
  return {db,fetch:req=>worker.fetch(req,env)};
}
