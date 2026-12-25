import contextlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "skills/babysit-mr/scripts"))
sys.path.insert(0, str(ROOT / "scripts"))
import install
import mr_status

SKILLS = [folder / "SKILL.md" for folder in install.find_skills()]


def snapshot(**overrides):
    return {
        "iid": 7, "project_id": 11, "target_branch": "main", "source_branch": "feature",
        "state": "opened", "draft": False, "has_conflicts": False, "sha": "abc",
        "detailed_merge_status": "mergeable",
        "head_pipeline": {"id": 20, "sha": "abc", "source": "merge_request_event", "status": "success"},
        **overrides,
    }


class GitLabSnapshots(unittest.TestCase):
    def test_success_needs_recheck(self):
        self.assertEqual(mr_status.classify(snapshot()), (0, "recheck_required"))
        self.assertEqual(mr_status.classify(snapshot(state="merged")), (0, "already_merged"))

    def test_unready_mrs(self):
        for update in [{"state": "closed"}, {"draft": True}, {"has_conflicts": True},
                       {"head_pipeline": None}, {"sha": "new"}, {"sha": None}]:
            with self.subTest(update=update):
                self.assertEqual(mr_status.classify(snapshot(**update))[0], 1)
        for status in ("not_approved", "need_rebase", "discussions_not_resolved", "unknown", None):
            self.assertEqual(mr_status.classify(snapshot(detailed_merge_status=status))[0], 1)

    def test_unusable_pipeline(self):
        for change in [{"source": "push"}, {"source": "schedule"}, {"source": None},
                       {"sha": "synthetic"}, {"id": None}, {"status": "manual"},
                       {"status": "failed"}, {"status": "skipped"}, {"status": "canceled"}]:
            with self.subTest(change=change):
                mr = snapshot()
                mr["head_pipeline"].update(change)
                self.assertEqual(mr_status.classify(mr)[0], 1)

    def test_changed_head_while_waiting(self):
        old = snapshot()
        old["head_pipeline"]["status"] = "running"
        for change in [{"sha": "def"}, {"target_branch": "other"}, {"project_id": 20}]:
            output = io.StringIO()
            with patch.object(mr_status, "read_mr", side_effect=[old, snapshot(**change)]), \
                    patch.object(mr_status.time, "sleep"), contextlib.redirect_stdout(output):
                self.assertEqual(mr_status.watch(7, 60), 1)
            self.assertEqual(json.loads(output.getvalue().splitlines()[-1])["result"], "mr_changed")

    def test_snapshot_pending(self):
        with patch.object(mr_status, "read_mr", return_value=snapshot(detailed_merge_status="checking")), \
                patch.object(mr_status.time, "sleep") as sleep, contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(mr_status.watch(7, 0), 3)
            sleep.assert_not_called()

    def test_cli_uses_read_only_route(self):
        with patch.object(mr_status.subprocess, "run") as run:
            run.return_value.stdout = json.dumps(snapshot())
            self.assertEqual(mr_status.read_mr(7), snapshot())
            self.assertEqual(run.call_args.args[0], ["glab", "api", "--method", "GET",
                                                    "projects/:id/merge_requests/7"])
            with self.assertRaises(ValueError):
                mr_status.read_mr(8)


class SkillFiles(unittest.TestCase):
    def test_names_match_folders(self):
        for skill in SKILLS:
            with self.subTest(skill=skill.parent.name):
                frontmatter = skill.read_text().split("---", 2)[1]
                name = re.search(r"^name:\s*(\S+)\s*$", frontmatter, re.M)
                self.assertEqual(name and name.group(1), skill.parent.name)
                self.assertRegex(frontmatter, r"(?m)^description:\s*\S")

    def test_groups_hold_skills(self):
        self.assertEqual(len(SKILLS), 11)
        self.assertIn(ROOT / "skills/frontend-design/frontend-design/SKILL.md", SKILLS)
        with patch.object(install, "find_skills", return_value=[Path("a/same"), Path("b/same")]):
            with self.assertRaisesRegex(ValueError, "same"):
                install.plan(["codex"], False)

    def test_local_links_stay_in_skills(self):
        # Installed skills are linked side by side, so links must not leave skills/.
        for skill in SKILLS:
            for target in re.findall(r"\]\(([^)#\s]+)", skill.read_text()):
                if re.match(r"[a-z]+:", target):
                    continue
                with self.subTest(skill=skill.parent.name, target=target):
                    path = (skill.parent / target).resolve()
                    self.assertTrue(path.is_relative_to((ROOT / "skills").resolve()))
                    self.assertTrue(path.exists())


class Installation(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.skills = SKILLS

    def install(self, *args, ok=True):
        env = {**os.environ, "HOME": str(self.home)}
        for key in ("CODEX_HOME", "CLAUDE_CONFIG_DIR", "PI_CODING_AGENT_DIR"):
            env.pop(key, None)
        p = subprocess.run([sys.executable, str(ROOT / "scripts/install.py"), *args],
                           env=env, capture_output=True, text=True)
        self.assertEqual(p.returncode, 0 if ok else 1, p.stderr)
        return p.stdout

    def test_skips_missing_harnesses_and_prunes_removed_skills(self):
        # Empty home creates nothing unless --client is passed.
        self.assertIn("0 links updated", self.install())
        self.assertEqual(list(self.home.iterdir()), [])

        # Present harnesses get all skills; missing .claude is not recreated.
        present = [".codex", ".gemini", ".copilot", ".vibe", ".pi/agent"]
        for root in present:
            (self.home / root).mkdir(parents=True)

        # Seed a stale link into this repo and an unrelated external link.
        codex_skills = self.home / ".codex/skills"
        codex_skills.mkdir(parents=True)
        stale = codex_skills / "old-removed-skill"
        stale.symlink_to(ROOT / "skills/old-removed-skill", target_is_directory=True)
        external_target = self.home / "external-skill"
        external_target.mkdir()
        external = codex_skills / "external-skill"
        external.symlink_to(external_target, target_is_directory=True)

        self.install("--dry-run")
        self.assertTrue(stale.is_symlink())

        out = self.install()
        self.assertIn("remove ", out)
        self.assertFalse(stale.exists() or stale.is_symlink())
        self.assertTrue(external.is_symlink())
        self.assertFalse((self.home / ".claude").exists())

        for skills_dir in [".codex/skills", ".gemini/config/skills", ".copilot/skills",
                           ".vibe/skills", ".pi/agent/skills"]:
            for skill in self.skills:
                link = self.home / skills_dir / skill.parent.name
                self.assertTrue(link.is_symlink())
                self.assertTrue((link / "SKILL.md").samefile(skill))
        self.assertIn("0 links updated", self.install())

    def test_explicit_client_creates_missing_root(self):
        self.install("--client", "claude")
        for skill in self.skills:
            link = self.home / ".claude/skills" / skill.parent.name
            self.assertTrue(link.is_symlink())
            self.assertTrue((link / "SKILL.md").samefile(skill))
        self.assertFalse((self.home / ".codex").exists())

    def test_replace_only_links(self):
        folder = self.home / ".claude/skills"
        folder.mkdir(parents=True)
        link = folder / "council"
        link.symlink_to("../../previous")
        self.install("--client", "claude", ok=False)
        self.assertFalse((self.home / ".codex").exists())
        self.install("--replace-links", "--client", "claude")
        self.assertTrue(link.samefile(ROOT / "skills/council"))
        self.assertFalse((self.home / ".codex").exists())

    def test_preserves_local_directories(self):
        own = self.home / ".copilot/skills/land"
        own.mkdir(parents=True)
        (own / "SKILL.md").write_text("local")
        self.install("--replace-links", ok=False)
        self.assertEqual((own / "SKILL.md").read_text(), "local")
        self.assertFalse((self.home / ".codex").exists())


if __name__ == "__main__":
    unittest.main()
