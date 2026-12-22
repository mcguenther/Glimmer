#!/usr/bin/env python3
"""Review or apply a script reader export to the local JSON authoring files."""

import argparse
from collections import Counter, defaultdict
from difflib import unified_diff
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
from tempfile import NamedTemporaryFile


ROOT = Path(__file__).resolve().parents[2]
PLACEHOLDER = re.compile(r"\{([A-Za-z0-9_]+)\}")
INVALID_TEXT = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]")
# Exports from the planned draft name it. Without "source" they target the game catalogue.
DRAFT = "act-i-draft"


def command(*args):
    result = subprocess.run(args, cwd=ROOT, capture_output=True, check=False)
    if result.returncode:
        raise ValueError(result.stderr.decode("utf-8", errors="replace").strip()
                         or f"{args[0]} exited with status {result.returncode}")
    return result.stdout


def head_revision():
    return command("git", "rev-parse", "HEAD").decode("ascii").strip()


def unique_keys(pairs):
    values = {}
    for key, value in pairs:
        if key in values:
            raise ValueError(f"duplicate JSON key {key!r}")
        values[key] = value
    return values


def read_export(path, revision):
    contents = sys.stdin.buffer.read().decode("utf-8") if path == Path("-") else path.read_text(encoding="utf-8")
    batch = json.loads(contents, object_pairs_hook=unique_keys)
    if (not isinstance(batch, dict) or set(batch) - {"source"} != {"version", "revision", "changes"}
            or batch.get("source", DRAFT) != DRAFT
            or type(batch["version"]) is not int or batch["version"] != 1):
        raise ValueError("expected a version 1 script reader export")
    if batch["revision"] != revision:
        raise ValueError(f"incompatible source revision {batch['revision']!r}; checkout HEAD is {revision}")
    if not isinstance(batch["changes"], list) or not batch["changes"]:
        raise ValueError("the export must contain at least one change")
    return batch["changes"], batch.get("source")


def plan_changes(changes, source=None):
    catalogue = json.loads(command("node", "tools/script-reader/locateDialogueEdits.js", *([source] if source else [])))
    sources = {path: source.encode("utf-8") for path, source in catalogue["sources"].items()}
    targets = defaultdict(list)
    locations = Counter()
    for target in catalogue["targets"]:
        targets[target["id"], target["language"]].append(target)
        locations[target["file"], target["start"], target["end"]] += 1

    seen = set()
    errors = []
    replacements = defaultdict(list)
    languages = defaultdict(set)
    for index, change in enumerate(changes, start=1):
        if (not isinstance(change, dict) or set(change) != {"id", "language", "original", "revised"}
                or not all(isinstance(value, str) for value in change.values())):
            errors.append(f"change {index}: expected string fields id, language, original and revised")
            continue
        line_id, language = change["id"], change["language"]
        original, revised = change["original"], change["revised"]
        key = line_id, language
        label = f"{line_id} ({language})"
        matches = targets.get(key, [])
        if language not in {"de", "en"}:
            errors.append(f"{label}: expected language de or en")
        elif key in seen:
            errors.append(f"{label}: duplicate or conflicting edit")
        elif not matches:
            errors.append(f"{label}: unknown line ID")
        elif len(matches) != 1:
            errors.append(f"{label}: ambiguous line ID")
        else:
            target = matches[0]
            file, start, end = target["file"], target["start"], target["end"]
            current = json.loads(sources[file][start:end])
            remaining = PLACEHOLDER.sub("", revised)
            parameters = set(target["parameters"])
            if locations[file, start, end] != 1:
                errors.append(f"{label}: ambiguous source location in {file}")
            elif original != current:
                errors.append(f"{label}: stale original in {file}; current text is {current!r}")
            elif not revised.strip() or revised == original or INVALID_TEXT.search(revised):
                errors.append(f"{label}: revised text must be nonempty, different and free of control characters")
            elif set(PLACEHOLDER.findall(revised)) != parameters or "{" in remaining or "}" in remaining:
                required = ", ".join("{" + name + "}" for name in sorted(parameters)) or "none"
                errors.append(f"{label}: invalid placeholders; required placeholders: {required}")
            else:
                replacements[file].append((start, end, json.dumps(revised, ensure_ascii=False).encode("utf-8")))
                languages[line_id].add(language)
        seen.add(key)

    if errors:
        raise ValueError("\n".join(errors))

    plan = {}
    for file, edits in sorted(replacements.items()):
        path = ROOT / file
        if path.resolve() != path or not path.is_relative_to(ROOT) or not path.is_file():
            raise ValueError(f"{file}: expected a regular source file inside the checkout")
        before = after = sources[file]
        for start, end, replacement in sorted(edits, reverse=True):
            after = after[:start] + replacement + after[end:]
        if path.read_bytes() != before:
            raise ValueError(f"{file}: source changed while planning; retry with a fresh export")
        plan[path] = before, after
    return plan, languages


def print_diff(plan):
    for path, (before, after) in plan.items():
        name = path.relative_to(ROOT).as_posix()
        for line in unified_diff(before.decode("utf-8").splitlines(), after.decode("utf-8").splitlines(),
                                 fromfile=f"a/{name}", tofile=f"b/{name}", lineterm=""):
            print(line)


def stage_file(path, contents):
    temporary = None
    try:
        with NamedTemporaryFile(dir=path.parent, prefix=f".{path.name}.", delete=False) as staged:
            temporary = Path(staged.name)
            staged.write(contents)
        temporary.chmod(stat.S_IMODE(path.stat().st_mode))
        return temporary
    except BaseException:
        if temporary is not None:
            temporary.unlink(missing_ok=True)
        raise


def apply(plan, revision):
    staged = {}
    backups = {}
    replaced = []
    try:
        for path, (before, after) in plan.items():
            staged[path] = stage_file(path, after)
            backups[path] = stage_file(path, before)
        if head_revision() != revision:
            raise ValueError("checkout HEAD changed while planning; retry with a fresh export")
        for path, (before, _) in plan.items():
            if path.resolve() != path or path.read_bytes() != before:
                raise ValueError(f"{path.relative_to(ROOT)}: source changed while planning; retry with a fresh export")
        for path, (before, _) in plan.items():
            if path.resolve() != path or path.read_bytes() != before:
                raise ValueError(f"{path.relative_to(ROOT)}: source changed during application")
            os.replace(staged[path], path)
            replaced.append(path)
    except (OSError, ValueError, KeyboardInterrupt):
        for path in reversed(replaced):
            backup = backups.pop(path)
            try:
                if path.read_bytes() != plan[path][1]:
                    raise ValueError("source changed again during application")
                os.replace(backup, path)
            except (OSError, ValueError) as error:
                print(f"Could not restore {path}: {error}. Original saved in {backup}", file=sys.stderr)
        raise
    finally:
        for path in (*staged.values(), *backups.values()):
            path.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path, help="JSON exported from the reader, or - for stdin")
    parser.add_argument("--apply", action="store_true", help="write the validated changes to the checkout")
    parser.add_argument("--quiet", action="store_true", help="suppress the diff and status output")
    args = parser.parse_args()
    try:
        revision = head_revision()
        changes, source = read_export(args.export, revision)
        plan, languages = plan_changes(changes, source)
        if not args.quiet:
            print_diff(plan)
        if args.apply:
            apply(plan, revision)
        if not args.quiet:
            # The planned draft is German only during editorial review.
            for line_id, updated in sorted(languages.items() if source != DRAFT else []):
                review = {"de", "en"} - updated
                if review:
                    print(f"Translation review: {line_id}, revised {', '.join(updated)}, review {', '.join(review)}")
            action = "Applied" if args.apply else "Dry run"
            print(f"{action}: {len(changes)} edit(s) across {len(plan)} source file(s).")
    except (OSError, ValueError, KeyboardInterrupt) as error:
        parser.exit(1, f"Dialogue edits rejected: {error or 'interrupted'}\n")


if __name__ == "__main__":
    main()
