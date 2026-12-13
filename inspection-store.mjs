import {reviewClosure} from './reviewer/closure.mjs';

// The trusted caller supplies the authenticated principal and the job ID.
// Each job represents one inspection sequence for its own atrium.
export function inspectionStore(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS participants (
      job TEXT NOT NULL, principal TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('operator','client','supervisor')),
      PRIMARY KEY(job,principal)
    );
    CREATE TABLE IF NOT EXISTS inspections (
      job TEXT NOT NULL, revision INTEGER NOT NULL,
      state TEXT NOT NULL CHECK(state IN ('ready','closed')),
      PRIMARY KEY(job,revision)
    );
    CREATE TABLE IF NOT EXISTS updates (
      job TEXT NOT NULL, revision INTEGER NOT NULL, note TEXT NOT NULL,
      published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY(job,revision)
    );
  `);
  const inspect = db.prepare(`
    INSERT INTO inspections SELECT ?, COALESCE(
      (SELECT MAX(revision) FROM inspections WHERE job=?), 0) + 1, ?
    WHERE EXISTS (SELECT 1 FROM participants WHERE job=? AND principal=? AND role='supervisor')
    RETURNING revision`);
  const publish = db.prepare(`
    INSERT INTO updates(job,revision,note)
    SELECT i.job,i.revision,? FROM inspections i
    JOIN participants p ON p.job=i.job
    WHERE i.job=? AND p.principal=? AND p.role='operator'
      AND i.state='closed' AND i.revision=?
      AND i.revision=(SELECT MAX(revision) FROM inspections WHERE job=i.job)
    ON CONFLICT(job,revision) DO NOTHING`);
  const read = db.prepare(`
    SELECT u.note,u.revision,u.published_at FROM updates u
    JOIN participants p ON p.job=u.job
    WHERE u.job=? AND p.principal=? AND p.role='client'
    AND u.revision=(SELECT MAX(revision) FROM inspections WHERE job=u.job)`);
  return {
    inspect(job, principal, state) {
      return inspect.get(job, job, state, job, principal)?.revision;
    },
    publish(job, principal, revision, note) {
      if (!Number.isSafeInteger(revision) || !reviewClosure(note)) return false;
      return publish.run(note, job, principal, revision).changes === 1;
    },
    latest(job, principal) {
      return read.get(job, principal);
    }
  };
}
