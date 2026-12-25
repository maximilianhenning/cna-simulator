#!/usr/bin/env python3
"""Build labeled contact sheets of hex-interior crops for visual verification of
the broad color classes produced by scripts/sample-hex-colors.py.

Usage:
  python3 scripts/make-hex-contact-sheet.py --colors .cache/cna-sources/grid/C-colors.json \
    --image /tmp/mapC_r90.png --class desert-golden --limit 12 \
    --out /tmp/sheet-desert.png

Sheets are review aids only; they are never committed (they contain scan imagery).
"""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--colors", required=True)
    parser.add_argument("--image", required=True)
    parser.add_argument("--class", dest="klass", default=None)
    parser.add_argument("--hexes", default=None, help="comma-separated explicit hex IDs (overrides --class)")
    parser.add_argument("--limit", type=int, default=12)
    parser.add_argument("--out", required=True)
    parser.add_argument("--half-w", type=int, default=45)
    parser.add_argument("--half-h", type=int, default=55)
    parser.add_argument("--cols", type=int, default=4)
    args = parser.parse_args()

    data = json.loads(Path(args.colors).read_text())
    if args.hexes:
        wanted = [h.strip().upper() for h in args.hexes.split(",") if h.strip()]
        by_id = {c["hexId"]: c for c in data["cells"]}
        cells = [by_id[h] for h in wanted if h in by_id]
        missing = [h for h in wanted if h not in by_id]
        if missing:
            print(f"warning: not in colors file: {missing}")
    else:
        if not args.klass:
            raise SystemExit("either --class or --hexes is required")
        cells = [c for c in data["cells"] if c["class"] == args.klass][: args.limit]
    if not cells:
        raise SystemExit("no cells selected")

    image = Image.open(args.image).convert("RGB")
    cw, ch = args.half_w * 2, args.half_h * 2
    label_h = 22
    rows = (len(cells) + args.cols - 1) // args.cols
    sheet = Image.new("RGB", (args.cols * cw, rows * (ch + label_h)), (30, 30, 30))
    draw = ImageDraw.Draw(sheet)
    for index, cell in enumerate(cells):
        cx, cy = cell["x"], cell["y"]
        patch = image.crop((cx - args.half_w, cy - args.half_h, cx + args.half_w, cy + args.half_h))
        col = index % args.cols
        row = index // args.cols
        ox, oy = col * cw, row * (ch + label_h)
        sheet.paste(patch, (ox, oy + label_h))
        draw.text((ox + 4, oy + 4), cell["hexId"], fill=(255, 255, 0))
    sheet = sheet.resize((sheet.size[0] * 2, sheet.size[1] * 2), Image.LANCZOS)
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    sheet.save(args.out)
    label = args.klass if not args.hexes else "explicit list"
    print(f"wrote {args.out}: {len(cells)} cells ({label}), sheet {sheet.size}")


if __name__ == "__main__":
    main()
