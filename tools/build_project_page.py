#!/usr/bin/env python3
"""Build the portable CloserFace GitHub Pages artifact with fresh aggregate stats.

Usage: python tools/build_project_page.py --output-dir _site
Only tracked static page files are included. The read-only snapshot is refreshed
in the artifact, not the source tree; no commits, secrets or local server needed.
An unsuccessful refresh fails before a Pages deployment.
"""
import argparse
from datetime import datetime, timezone
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import shutil
import subprocess
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
STATIC_ROOTS = (".nojekyll", "index.html", "assets", "images")


class RelativeReferences(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key not in ("src", "href") or not value:
                continue
            url = urlsplit(value)
            if not url.scheme and not url.netloc and url.path:
                self.paths.add(url.path)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def copy_static(destination):
    paths = subprocess.check_output(
        ["git", "-C", str(ROOT), "ls-files", "-z", "--", *STATIC_ROOTS]
    ).decode().split("\0")
    selected = [Path(p) for p in paths if p]
    required = {Path(".nojekyll"), Path("index.html")}
    if not required.issubset(selected):
        raise ValueError("required project-page files are not tracked")
    for relative in selected:
        source = ROOT / relative
        if source.is_symlink() or not source.is_file() or not source.resolve().is_relative_to(ROOT):
            raise ValueError(f"not a regular static file: {relative}")
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)


def validate_site(destination):
    html = (destination / "index.html").read_text(encoding="utf-8")
    refs = RelativeReferences()
    refs.feed(html)
    for reference in refs.paths:
        if reference.startswith("/"):
            raise ValueError(f"absolute path breaks project-site deployment: {reference}")
        path = (destination / reference).resolve()
        if not path.is_relative_to(destination) or not path.is_file():
            raise ValueError(f"missing static reference: {reference}")
    assets = destination / "assets"
    meta = json.loads((assets / "audience-snapshot.json").read_text())
    if meta.get("provider") != "Stats4U" or meta.get("counter_id") != "9445593695" or meta.get("display_only") is not True:
        raise ValueError("invalid visitor snapshot metadata")
    for name, key in (
        ("audience-map.png", "map_png_sha256"),
        ("audience-total.png", "total_png_sha256"),
    ):
        if sha(assets / name) != meta.get(key):
            raise ValueError(f"snapshot hash mismatch: {name}")
    time = datetime.fromisoformat(meta["fetched_at"].replace("Z", "+00:00"))
    age = (datetime.now(timezone.utc) - time).total_seconds()
    if not -5 <= age <= 300:
        raise ValueError("snapshot does not belong to this build")
    files = [p for p in destination.rglob("*") if p.is_file()]
    print(json.dumps({
        "static_files": len(files),
        "total_bytes": sum(p.stat().st_size for p in files),
        "checked_relative_references": len(refs.paths),
        "snapshot": meta,
    }, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", required=True, type=Path)
    args = parser.parse_args()
    destination = args.output_dir.resolve()
    if destination == ROOT or any(destination.is_relative_to(ROOT / p) for p in ("assets", "images", "tools", ".github")):
        raise SystemExit("output must be separate from source files")
    destination.mkdir(parents=True, exist_ok=False)
    copy_static(destination)
    subprocess.run([
        sys.executable, str(ROOT / "tools/refresh_visitor_snapshot.py"),
        "--output-dir", str(destination / "assets"),
    ], check=True)
    validate_site(destination)


if __name__ == "__main__":
    main()
