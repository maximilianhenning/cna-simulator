#!/usr/bin/env python3
"""Sample dominant colors per hex cell on a CNA map scan and classify broad
terrain classes using the printed TERRAIN KEY (src/scenario/terrain-key.ts).

This is analysis tooling, not shipped simulator code. Python + Pillow + numpy are
used because the repository's Node stack has no image-decoding library and adding
dependencies is prohibited; the script is tracked so the pipeline is reproducible
in future sessions.

Usage:
  python3 scripts/sample-hex-colors.py --section C \
    --image /tmp/mapC_r90.png --grid .cache/cna-sources/grid/C.json \
    --out .cache/cna-sources/grid/C-colors.json

The grid JSON must come from scripts/extract-map-grid.mjs (same image orientation).
The tool enumerates the FULL lattice (including unlabeled sea/city cells), samples
an interior patch around each predicted label position, and classifies each cell
into a broad color class. Pattern-level distinctions (Clear vs Gravel vs Salt
Marsh) and all linear features still require visual verification; cells are
flagged accordingly. Raw scans and outputs stay untracked under .cache/.
"""

import argparse
import json
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image


def load_lattice(grid_path):
    data = json.loads(Path(grid_path).read_text())
    fit = data["fit"]
    return {
        "section": data["section"],
        "a": fit["x"]["slope"],
        "b": fit["x"]["intercept"],
        "c": fit["y"]["slope"],
        "i0": fit["y"]["intercepts"]["0"],
        "i1": fit["y"]["intercepts"]["1"],
        "column_range": data["columnRange"],
        "row_range": data["rowRange"],
    }


def cell_position(lattice, col, row):
    x = lattice["a"] * col + lattice["b"]
    y = lattice["c"] * row + (lattice["i0"] if col % 2 == 0 else lattice["i1"])
    return int(round(x)), int(round(y))


def sample_patch(image, cx, cy, half_w=30, half_h=35):
    h, w, _ = image.shape
    x0, x1 = max(0, cx - half_w), min(w, cx + half_w)
    y0, y1 = max(0, cy - half_h), min(h, cy + half_h)
    patch = image[y0:y1, x0:x1].reshape(-1, 3).astype(int)
    brightness = patch.sum(axis=1)
    keep = (brightness > 240) & (brightness < 720)
    return patch[keep]


def classify(patch):
    """Return (broad_class, detail) from a patch of RGB pixels.

    Classes follow the printed TERRAIN KEY color semantics. Pattern-level
    distinctions within cream hexes are left to visual review.
    """
    if len(patch) == 0:
        return "unsampled", {}
    r, g, b = patch[:, 0], patch[:, 1], patch[:, 2]
    total = len(patch)
    blue = ((b > r + 40) & (b > g + 10)).mean()
    green = ((g > r + 15) & (g > b + 15)).mean()
    golden = ((r > 200) & (g > 150) & (g < 215) & (b < 130)).mean()
    orange = ((r > 200) & (g > 110) & (g < 180) & (b < 90)).mean()
    brown = ((r > 110) & (r < 205) & (g > 90) & (g < 175) & (b < 140) & (r >= g) & (g > b)).mean()
    cream = ((r > 200) & (g > 200) & (b > 130) & (b < 215)).mean()
    dark = ((r + g + b) < 300).mean()
    detail = {
        "blue": round(float(blue), 3),
        "green": round(float(green), 3),
        "golden": round(float(golden), 3),
        "orange": round(float(orange), 3),
        "brown": round(float(brown), 3),
        "cream": round(float(cream), 3),
        "dark": round(float(dark), 3),
        "pixels": int(total),
    }
    if blue > 0.75:
        return "sea", detail
    if blue > 0.25 and cream > 0.25:
        return "coast-mixed", detail
    if blue > 0.5:
        return "sea", detail
    if green > 0.35:
        return "vegetation", detail
    if golden + orange > 0.45:
        return "desert-golden", detail
    if brown > 0.45:
        return "rough-brown", detail
    if dark > 0.35:
        return "dark-urban", detail
    if cream > 0.5:
        return "clear-cream", detail
    return "mixed", detail


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--section", required=True)
    parser.add_argument("--image", required=True)
    parser.add_argument("--grid", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--half-w", type=int, default=30)
    parser.add_argument("--half-h", type=int, default=35)
    args = parser.parse_args()

    lattice = load_lattice(args.grid)
    image = np.asarray(Image.open(args.image).convert("RGB"))
    col_lo, col_hi = lattice["column_range"]
    row_lo, row_hi = lattice["row_range"]

    cells = []
    counts = Counter()
    for col in range(max(1, col_lo), col_hi + 1):
        for row in range(max(1, row_lo), row_hi + 1):
            x, y = cell_position(lattice, col, row)
            if not (0 <= x < image.shape[1] and 0 <= y < image.shape[0]):
                continue
            patch = sample_patch(image, x, y, args.half_w, args.half_h)
            broad, detail = classify(patch)
            counts[broad] += 1
            cells.append({
                "hexId": f"{args.section.upper()}{col:02d}{row:02d}",
                "column": col,
                "row": row,
                "x": x,
                "y": y,
                "class": broad,
                "detail": detail,
                "needsVisualCheck": broad not in ("sea",),
            })

    out = {
        "section": args.section.upper(),
        "image": args.image,
        "grid": args.grid,
        "patch": {"halfW": args.half_w, "halfH": args.half_h},
        "classCounts": dict(counts.most_common()),
        "cellCount": len(cells),
        "cells": cells,
    }
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(json.dumps(out, indent=1) + "\n")
    print(f"section {args.section.upper()}: {len(cells)} cells sampled")
    for name, n in counts.most_common():
        print(f"  {name}: {n}")
    print(f"wrote {args.out}")


if __name__ == "__main__":
    main()
