#!/usr/bin/env python3
"""Prepare a temporary Prisma schema folder containing DB-1.0 models only."""

from __future__ import annotations

import argparse
import json
import re
import shutil
from pathlib import Path


def strip_excluded_enums(text: str, excluded: set[str]) -> str:
    lines = text.splitlines(keepends=True)
    output: list[str] = []
    index = 0

    while index < len(lines):
        match = re.match(r"^\s*enum\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{", lines[index])
        if not match or match.group(1) not in excluded:
            output.append(lines[index])
            index += 1
            continue

        depth = lines[index].count("{") - lines[index].count("}")
        index += 1
        while index < len(lines) and depth > 0:
            depth += lines[index].count("{") - lines[index].count("}")
            index += 1

        while index < len(lines) and not lines[index].strip():
            index += 1

    return "".join(output)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()

    repository_root = Path(__file__).resolve().parents[2]
    manifest_path = repository_root / args.manifest
    output_root = repository_root / args.output
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

    source_root = repository_root / manifest["schemaRoot"]
    excluded_files = {Path(item).as_posix() for item in manifest["excludedFiles"]}
    excluded_enums = set(manifest["excludedEnums"])

    if output_root.exists():
        shutil.rmtree(output_root)
    output_root.mkdir(parents=True)

    copied = 0
    for source in sorted(source_root.rglob("*.prisma")):
        relative = source.relative_to(source_root)
        if relative.as_posix() in excluded_files:
            continue

        target = output_root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        content = strip_excluded_enums(source.read_text(encoding="utf-8"), excluded_enums)
        target.write_text(content, encoding="utf-8")
        copied += 1

    schema_file = output_root / "schema.prisma"
    if not schema_file.exists():
        raise SystemExit("DB-1.0 schema preparation failed: schema.prisma is missing")

    combined = "\n".join(path.read_text(encoding="utf-8") for path in output_root.rglob("*.prisma"))
    for enum_name in excluded_enums:
        if re.search(rf"\benum\s+{re.escape(enum_name)}\b", combined):
            raise SystemExit(f"Excluded DB-2.0 enum remains in prepared schema: {enum_name}")

    if "Version: DB-2.0" in combined:
        raise SystemExit("A DB-2.0 Prisma file remains in the DB-1.0 prepared schema")

    model_count = len(re.findall(r"(?m)^model\s+", combined))
    enum_count = len(re.findall(r"(?m)^enum\s+", combined))
    print(f"Prepared DB-1.0 schema: {copied} files, {model_count} models, {enum_count} enums")


if __name__ == "__main__":
    main()
