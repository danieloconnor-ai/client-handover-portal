"""Persistence example. The caller supplies the already authenticated principal."""
import sqlite3


def setup(db):
    db.executescript("""
      CREATE TABLE membership(principal TEXT, site TEXT, role TEXT,
                              PRIMARY KEY(principal,site));
      CREATE TABLE report(site TEXT, day TEXT, revision INTEGER, note TEXT,
                          PRIMARY KEY(site,day,revision));
    """)


class StaleRevision(ValueError):
    """The caller edited a revision that has since been replaced."""


def publish(db, principal, site, day, note, *, expected_revision=None):
    with db:
        result = db.execute("""
          INSERT INTO report(site,day,revision,note)
          SELECT ?,?,1+(SELECT COALESCE(MAX(revision),0) FROM report
                         WHERE site=? AND day=?),?
          WHERE EXISTS(SELECT 1 FROM membership WHERE principal=?
                       AND site=? AND role='supervisor')
          AND (? IS NULL OR ? = (SELECT COALESCE(MAX(revision),0) FROM report
                                  WHERE site=? AND day=?))
        """, (site, day, site, day, note, principal, site, expected_revision, expected_revision, site, day))
        if result.rowcount != 1:
            authorized = db.execute(
                "SELECT 1 FROM membership WHERE principal=? AND site=? AND role='supervisor'",
                (principal, site),
            ).fetchone()
            if authorized:
                raise StaleRevision("A newer handover exists. Read it before publishing.")
            raise PermissionError("Site unavailable")


def latest(db, principal, site, day):
    return db.execute("""
      SELECT r.revision,r.note FROM report r JOIN membership m ON m.site=r.site
      WHERE m.principal=? AND r.site=? AND r.day=? ORDER BY revision DESC LIMIT 1
    """, (principal, site, day)).fetchone()
