"""Verify the Pages entry points without relying on a developer's local scanner."""
from html.parser import HTMLParser
from pathlib import Path
import unittest


POLICY = ("default-src 'none'; script-src 'self'; style-src 'self'; "
          "base-uri 'none'; form-action 'none'")


class PageAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.assets = []

    def handle_starttag(self, tag, attrs):
        if tag == "meta" and dict(attrs).get("http-equiv"):
            self.assets.append((tag, sorted(attrs)))
        elif tag in {"script", "link", "base", "style", "iframe", "object"}:
            self.assets.append((tag, sorted(attrs)))
        for name, _ in attrs:
            if name.startswith("on") or name == "style":
                raise ValueError("Unexpected inline behaviour")


class PortalAssets(unittest.TestCase):
    def test_pages_apply_policy_before_loading_local_assets(self):
        for page, module in [("index.html", "app.mjs"), ("inspection.html", "inspection.mjs")]:
            with self.subTest(page=page):
                parser = PageAssets()
                parser.feed(Path(page).read_text(encoding="utf-8"))
                parser.close()
                self.assertEqual(parser.assets, [
                    ("meta", [("content", POLICY), ("http-equiv", "Content-Security-Policy")]),
                    ("link", [("href", "style.css"), ("rel", "stylesheet")]),
                    ("script", [("src", module), ("type", "module")]),
                ])
                for asset in [module, "style.css"]:
                    self.assertTrue(Path(asset).is_file())
                    self.assertFalse(Path(asset).is_symlink())
