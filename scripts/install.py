#!/usr/bin/env python3
"""Link the collection into selected clients. Preview changes with --dry-run."""

import argparse
import os
from pathlib import Path
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[1]
HOME = Path.home()
CLIENTS = {
    "codex": Path(os.environ.get("CODEX_HOME") or HOME / ".codex") / "skills",
    "claude": Path(os.environ.get("CLAUDE_CONFIG_DIR") or HOME / ".claude") / "skills",
    "agy": HOME / ".gemini/config/skills",
    "copilot": HOME / ".copilot/skills",
    "vibe": HOME / ".vibe/skills",
    "pi": Path(os.environ.get("PI_CODING_AGENT_DIR") or HOME / ".pi/agent") / "skills",
}


def find_skills(folder=ROOT / "skills"):
    """Skill folders, including those inside group folders such as skills/data/."""
    skills = []
    for child in sorted(p for p in folder.iterdir() if p.is_dir()):
        skills.extend([child] if (child / "SKILL.md").is_file() else find_skills(child))
    return skills


def plan(clients, replace):
    skills = find_skills()
    if not skills:
        raise ValueError("No skills found in this checkout")
    names = [s.name for s in skills]
    duplicates = sorted({n for n in names if names.count(n) > 1})
    if duplicates:
        raise ValueError(f"Skill names must be unique across groups: {', '.join(duplicates)}")
    changes = []
    for directory in dict.fromkeys(CLIENTS[c].expanduser().resolve() for c in clients):
        for src in skills:
            dest = directory / src.name
            previous = None
            if dest.is_symlink():
                if dest.resolve() == src:
                    continue
                if not replace:
                    raise ValueError(f"Link already exists at {dest}. Review it before using --replace-links.")
                previous = os.readlink(dest)
            elif dest.exists():
                raise ValueError(f"Refusing to replace a file or directory at {dest}")
            changes.append((dest, src, previous))
    return changes


def link(dest, src, expected):
    if expected is None:
        dest.symlink_to(src, target_is_directory=True)
        return
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        replacement = Path(tmp) / "link"
        replacement.symlink_to(src, target_is_directory=True)
        if not dest.is_symlink() or os.readlink(dest) != expected:
            raise ValueError(f"Destination changed during installation at {dest}")
        os.replace(replacement, dest)


def install(changes):
    done = []
    try:
        for dest, src, previous in changes:
            dest.parent.mkdir(parents=True, exist_ok=True)
            link(dest, src, previous)
            done.append((dest, src, previous))
    except BaseException:
        for dest, src, previous in reversed(done):
            if dest.is_symlink() and os.readlink(dest) == str(src):
                if previous is None:
                    dest.unlink()
                else:
                    link(dest, previous, str(src))
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--client", action="append", choices=sorted(CLIENTS),
                        help="Repeat for specific clients. Default is all clients.")
    parser.add_argument("--replace-links", action="store_true",
                        help="Replace conflicting symlinks only. Never replace real directories or files.")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    try:
        changes = plan(args.client or CLIENTS, args.replace_links)
        for dest, src, previous in changes:
            old = f" (was {previous})" if previous else ""
            print(f"{dest} -> {src}{old}")
        if not args.dry_run:
            install(changes)
        print(f"{len(changes)} links {'planned' if args.dry_run else 'updated'}")
    except (OSError, RuntimeError, ValueError) as exc:
        sys.exit(str(exc))


if __name__ == "__main__":
    main()
