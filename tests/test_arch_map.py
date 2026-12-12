"""Build the bundled diagrams offline, including from outside the checkout."""

import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "skills/t3-arch-map/scripts/build.mjs"


@unittest.skipUnless(shutil.which("node"), "Architecture diagrams require Node.js")
class Maps(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.cwd = Path(directory.name)

    def build(self, *arguments, success=True):
        result = subprocess.run(["node", BUILD, *arguments], cwd=self.cwd,
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, 0 if success else 1, result.stdout + result.stderr)
        return result.stdout

    def test_readme_diagrams(self):
        source = ROOT / "docs/arch.json"
        output = self.cwd / "arch.html"
        self.build(source, output)
        html = output.read_text(encoding="utf-8")
        for diagram in json.loads(source.read_text(encoding="utf-8"))["diagrams"]:
            self.assertIn(diagram["title"], html)
        self.assertNotIn("/*__DATA__*/null", html)

    def test_catalog_includes_all_templates(self):
        self.build("--catalog", "catalog.html", "--check")
        html = (self.cwd / "catalog.html").read_text(encoding="utf-8")
        self.assertIn('"label":"drawing types"', html)
        self.assertNotIn("/*__MAP__*/null", html)
        self.assertTrue((self.cwd / "catalog.check.html").is_file())

    def test_bad_reference_prevents_output(self):
        doc = json.loads((ROOT / "docs/arch.json").read_text(encoding="utf-8"))
        doc["roots"] = {"repo": str(ROOT)}
        doc["diagrams"][0]["nodes"][0]["ref"] = "README.md:999999"
        (self.cwd / "invalid.json").write_text(json.dumps(doc), encoding="utf-8")
        log = self.build("invalid.json", "invalid.html", success=False)
        self.assertIn("README.md:999999", log)
        self.assertFalse((self.cwd / "invalid.html").exists())
