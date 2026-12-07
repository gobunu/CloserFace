#!/usr/bin/env python3
"""Refresh CloserFace's public, read-only audience-statistics images.

The site's live image records a visit in the browser. This maintenance tool
only downloads the public aggregate display (Stats4U's documented rl=1) and
never forwards visitor information. A failed refresh keeps the prior images.
Requires cairosvg, defusedxml and Pillow.
"""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import tempfile
from datetime import datetime, timezone
from urllib.parse import urlsplit
from urllib.request import ProxyHandler, Request, build_opener

import cairosvg
from defusedxml import ElementTree as ET
from PIL import Image

BASE = "https://www.stats4u.net/c/9445593695"
MAP_URL = BASE + "-4502.png?rl=1"
TOTAL_URL = BASE + "-950.png?form=unterstrich&pal=slate&rl=1"
DOCUMENTATION = "https://www.stats4u.net/muster"
MAX_BYTES = 500_000
# Render only the inert SVG vocabulary used by the provider's map and counter.
SVG_TAGS = {
    "svg", "g", "rect", "path", "line", "circle", "ellipse", "polygon",
    "polyline", "text", "tspan", "defs", "linearGradient", "radialGradient",
    "stop", "style", "title", "desc", "clipPath",
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def localname(name):
    return name.rsplit("}", 1)[-1]


def check_css(text):
    if re.search(r"@import|(?:javascript|https?|file|data):", text, re.I):
        raise ValueError("external or active SVG content")
    for ref in re.findall(r"url\s*\(\s*([^)]*)\)", text, re.I):
        if not re.fullmatch(r"#[\w.-]+", ref.strip().strip("\"'")):
            raise ValueError("external SVG reference")


def read_svg(opener, url, kind):
    request = Request(url, headers={"User-Agent": "CloserFace/1.0 (read-only audience snapshot)"})
    with opener.open(request, timeout=15) as response:
        origin = urlsplit(response.geturl())
        if response.status != 200 or origin.scheme != "https" or origin.hostname != "www.stats4u.net":
            raise ValueError("unexpected statistics response")
        if response.headers.get_content_type() != "image/svg+xml":
            raise ValueError("expected vector statistics image")
        raw = response.read(MAX_BYTES + 1)
    if not (100 < len(raw) <= MAX_BYTES):
        raise ValueError("unexpected image size")
    root = ET.fromstring(raw)
    if localname(root.tag) != "svg" or not root.get("aria-label", "").startswith("Stats4U:"):
        raise ValueError("unexpected statistics image")
    for node in root.iter():
        if localname(node.tag) not in SVG_TAGS:
            raise ValueError("unrecognised SVG element")
        for key, value in node.attrib.items():
            key = localname(key)
            if key.lower().startswith("on"):
                raise ValueError("active SVG attribute")
            if key == "href" and not re.fullmatch(r"#[\w.-]+", value):
                raise ValueError("external SVG link")
            check_css(value)
        if localname(node.tag) == "style":
            check_css(node.text or "")
    width, height = float(root.attrib["width"]), float(root.attrib["height"])
    texts = [
        "".join(node.itertext()).strip() for node in root.iter()
        if localname(node.tag) == "text"
    ]
    if kind == "map":
        if width != 520 or not 270 <= height <= 300 or not any(t.startswith("Today:") for t in texts):
            raise ValueError("unexpected dotted-map design")
        point_count = sum(
            (node.get("d", "").count("M") + node.get("d", "").count("m"))
            if localname(node.tag) == "path" else int(localname(node.tag) == "circle")
            for node in root.iter()
        )
        if point_count < 100:
            raise ValueError("incomplete dotted map")
        pageviews = None
    else:
        if not 1 < width <= 400 or height != 20:
            raise ValueError("unexpected total-counter design")
        numbers = [t for t in texts if re.fullmatch(r"[0-9][0-9.,\s\u00a0\u202f]*", t)]
        if len(numbers) != 1:
            raise ValueError("total pageviews not found")
        pageviews = int(re.sub(r"[^0-9]", "", numbers[0]))
    png = cairosvg.svg2png(bytestring=raw, scale=2, unsafe=False)
    with Image.open(io.BytesIO(png)) as image:
        if image.format != "PNG" or image.width < width * 1.9 or image.height < height * 1.9:
            raise ValueError("invalid rasterised snapshot")
        image.verify()
    return png, digest(raw), pageviews


def publish_files(output, files):
    pending = {}
    try:
        for name, data in files.items():
            with tempfile.NamedTemporaryFile(dir=output, prefix=".audience-", delete=False) as stream:
                pending[name] = Path(stream.name)
                stream.write(data)
                stream.flush()
                os.fsync(stream.fileno())
            pending[name].chmod(0o644)
        # Publish the timestamp/receipt last, after both images are ready.
        for name in files:
            os.replace(pending[name], output / name)
    finally:
        for path in pending.values():
            path.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", required=True, type=Path, help="the page's assets directory")
    args = parser.parse_args()
    if not args.output_dir.is_dir():
        raise SystemExit("assets directory does not exist")
    opener = build_opener(ProxyHandler({}))  # Always direct; do not use personal proxies.
    map_png, map_sha, _ = read_svg(opener, MAP_URL, "map")
    total_png, total_sha, total = read_svg(opener, TOTAL_URL, "total")
    fetched = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    metadata = {
        "provider": "Stats4U",
        "counter_id": "9445593695",
        "fetched_at": fetched,
        "total_pageviews": total,
        "display_only": True,
        "map_png_sha256": digest(map_png),
        "total_png_sha256": digest(total_png),
        "map_source_sha256": map_sha,
        "total_source_sha256": total_sha,
    }
    publish_files(args.output_dir, {
        "audience-map.png": map_png,
        "audience-total.png": total_png,
        "audience-snapshot.json": (json.dumps(metadata, indent=2) + "\n").encode(),
    })
    print(json.dumps(metadata, separators=(",", ":")))


if __name__ == "__main__":
    main()
