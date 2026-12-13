import sqlite3
import unittest
from reports import StaleRevision, latest, publish, setup


class HandoverTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        setup(self.db)
        self.db.executemany("INSERT INTO membership VALUES(?,?,?)", [
            ("crew", "alder", "supervisor"), ("client-a", "alder", "client"),
            ("client-b", "wren", "client"), ("crew-b", "wren", "supervisor")])
        self.day = "2026-01-10"
        publish(self.db, "crew", "alder", self.day, "Two rooms complete")

    def test_clients_see_only_their_site(self):
        publish(self.db, "crew-b", "wren", self.day, "One room complete")
        self.assertEqual(latest(self.db, "client-a", "alder", self.day), (1, "Two rooms complete"))
        self.assertEqual(latest(self.db, "client-b", "wren", self.day), (1, "One room complete"))
        self.assertIsNone(latest(self.db, "client-b", "alder", self.day))
        self.assertIsNone(latest(self.db, "client-a", "wren", self.day))

    def test_read_only_client_and_unassigned_supervisor(self):
        for principal in ("client-a", "crew-b", "unknown"):
            with self.assertRaises(PermissionError):
                publish(self.db, principal, "alder", self.day, "Changed")
        self.assertEqual(latest(self.db, "client-a", "alder", self.day)[0], 1)

    def test_amendment_keeps_history(self):
        publish(self.db, "crew", "alder", self.day, "Three rooms complete")
        self.assertEqual(latest(self.db, "client-a", "alder", self.day), (2, "Three rooms complete"))
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM report").fetchone()[0], 2)

    def test_stale_retry_preserves_published_copy(self):
        publish(self.db, "crew", "alder", self.day, "Updated", expected_revision=1)
        with self.assertRaises(StaleRevision):
            publish(self.db, "crew", "alder", self.day, "Old tab", expected_revision=1)
        self.assertEqual(latest(self.db, "client-a", "alder", self.day), (2, "Updated"))
        with self.assertRaises(PermissionError):
            publish(self.db, "client-b", "alder", self.day, "Old tab", expected_revision=0)
        publish(self.db, "crew", "alder", "new day", "First", expected_revision=0)
