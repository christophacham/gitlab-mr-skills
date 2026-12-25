#!/usr/bin/env python3
"""Link the collection into installed clients and prune removed skills."""

import argparse
import os
from pathlib import Path
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parents[1]
SKILLS_ROOT = (ROOT / "skills").resolve()


def client_paths(home=None):
    base = Path(home) if home else Path.home()
    codex_root = Path(os.environ.get("CODEX_HOME") or base / ".codex")
    claude_root = Path(os.environ.get("CLAUDE_CONFIG_DIR") or base / ".claude")
    pi_root = Path(os.environ.get("PI_CODING_AGENT_DIR") or base / ".pi/agent")
    return {
        "codex": (codex_root, codex_root / "skills"),
        "claude": (claude_root, claude_root / "skills"),
        "agy": (base / ".gemini", base / ".gemini/config/skills"),
        "copilot": (base / ".copilot", base / ".copilot/skills"),
        "vibe": (base / ".vibe", base / ".vibe/skills"),
        "pi": (pi_root, pi_root / "skills"),
    }


CLIENTS = {name: skills_dir for name, (_, skills_dir) in client_paths().items()}


def is_link(path):
    if path.is_symlink():
        return True
    is_junction = getattr(os.path, "isjunction", None)
    if is_junction:
        return bool(is_junction(path))
    if os.name == "nt":
        try:
            os.readlink(path)
            return True
        except OSError:
            return False
    return False


def read_link(path):
    target = os.readlink(path)
    if os.name == "nt" and target.startswith("\\\\?\\"):
        target = target[4:]
    return target


def normalize_path(path):
    return Path(os.path.normcase(os.path.normpath(os.path.abspath(path))))


def resolve_link_target(dest):
    raw = Path(read_link(dest))
    if not raw.is_absolute():
        raw = dest.parent / raw
    return normalize_path(raw)


def points_into_repo(dest, skills_root=SKILLS_ROOT):
    try:
        target = resolve_link_target(dest)
    except OSError:
        return False
    root = normalize_path(skills_root)
    try:
        target.relative_to(root)
        return True
    except ValueError:
        return False


def find_skills(folder=ROOT / "skills"):
    """Skill folders, including nested groups such as skills/frontend-design/."""
    skills = []
    for child in sorted(p for p in folder.iterdir() if p.is_dir()):
        skills.extend([child] if (child / "SKILL.md").is_file() else find_skills(child))
    return skills


def target_directories(clients=None, home=None):
    mapping = client_paths(home)
    explicit = clients is not None
    selected = clients if explicit else list(mapping)
    dirs = []
    for name in selected:
        root_dir, skills_dir = mapping[name]
        if not explicit and not root_dir.expanduser().exists():
            continue
        resolved = skills_dir.expanduser().resolve()
        if resolved not in dirs:
            dirs.append(resolved)
    return dirs


def plan(clients, replace, home=None):
    skills = find_skills()
    if not skills:
        raise ValueError("No skills found in this checkout")
    names = [s.name for s in skills]
    duplicates = sorted({n for n in names if names.count(n) > 1})
    if duplicates:
        raise ValueError(f"Skill names must be unique across groups: {', '.join(duplicates)}")
    expected = {s.name: s.resolve() for s in skills}
    changes = []
    for directory in target_directories(clients, home=home):
        if directory.is_dir():
            for entry in sorted(directory.iterdir()):
                if not is_link(entry):
                    continue
                if entry.name not in expected and points_into_repo(entry):
                    changes.append((entry, None, read_link(entry)))
        for src in skills:
            dest = directory / src.name
            src_resolved = src.resolve()
            previous = None
            if is_link(dest):
                if resolve_link_target(dest) == normalize_path(src_resolved):
                    continue
                if not replace:
                    raise ValueError(f"Link already exists at {dest}. Review it before using --replace-links.")
                previous = read_link(dest)
            elif dest.exists():
                raise ValueError(f"Refusing to replace a file or directory at {dest}")
            changes.append((dest, src_resolved, previous))
    return changes


def remove_link(dest):
    if os.name == "nt" and not dest.is_symlink():
        os.rmdir(dest)
    else:
        dest.unlink()


def create_link(dest, src):
    if os.name == "nt":
        try:
            dest.symlink_to(src, target_is_directory=True)
            return
        except OSError:
            subprocess.run(["cmd", "/c", "mklink", "/J", str(dest), str(src)],
                           check=True, capture_output=True, text=True)
            return
    dest.symlink_to(src, target_is_directory=True)


def apply_link(dest, src, expected):
    if src is None:
        if not is_link(dest) or read_link(dest) != expected:
            raise ValueError(f"Destination changed during pruning at {dest}")
        remove_link(dest)
        return
    if expected is None:
        create_link(dest, src)
        return
    if os.name == "nt":
        if not is_link(dest) or read_link(dest) != expected:
            raise ValueError(f"Destination changed during installation at {dest}")
        remove_link(dest)
        create_link(dest, src)
        return
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        replacement = Path(tmp) / "link"
        replacement.symlink_to(src, target_is_directory=True)
        if not is_link(dest) or read_link(dest) != expected:
            raise ValueError(f"Destination changed during installation at {dest}")
        os.replace(replacement, dest)


def install(changes):
    done = []
    try:
        for dest, src, previous in changes:
            if src is not None:
                dest.parent.mkdir(parents=True, exist_ok=True)
            apply_link(dest, src, previous)
            done.append((dest, src, previous))
    except BaseException:
        for dest, src, previous in reversed(done):
            if src is None:
                if not dest.exists() and not is_link(dest):
                    create_link(dest, Path(previous))
            elif is_link(dest) and resolve_link_target(dest) == normalize_path(src):
                if previous is None:
                    remove_link(dest)
                else:
                    apply_link(dest, Path(previous), read_link(dest))
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--client", action="append", choices=sorted(CLIENTS),
                        help="Repeat for specific clients. Default is all installed clients.")
    parser.add_argument("--replace-links", action="store_true",
                        help="Replace conflicting symlinks only. Never replace real directories or files.")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    try:
        changes = plan(args.client, args.replace_links)
        for dest, src, previous in changes:
            if src is None:
                print(f"remove {dest} (was {previous})")
            else:
                old = f" (was {previous})" if previous else ""
                print(f"{dest} -> {src}{old}")
        if not args.dry_run:
            install(changes)
        print(f"{len(changes)} links {'planned' if args.dry_run else 'updated'}")
    except (OSError, RuntimeError, ValueError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))


if __name__ == "__main__":
    main()
