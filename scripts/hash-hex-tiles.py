#!/usr/bin/env python3
"""Perceptual-hash + LBP tile classifier for CNA hex terrain.

Pilot for reducing visual-verification burden: compute descriptors (pHash, LBP,
color histogram) for each hex interior crop, then run leave-one-out k-NN
cross-validation against the visually verified hexes in src/scenario/map-terrain.ts.
Reports per-class precision/recall so we can decide which terrain classes (if any)
are reliable enough for auto-acceptance.

Usage:
  python3 scripts/hash-hex-tiles.py --section C \
    --image /tmp/mapC_r90.png --grid .cache/cna-sources/grid/C.json \
    --terrain src/scenario/map-terrain.ts [--k 5] [--half-w 40] [--half-h 50]

Descriptors:
  - pHash: 32x32 grayscale -> DCT-II -> top-left 8x8 (excl. DC) -> median threshold
    -> 63-bit hash. Distance: Hamming.
  - LBP:   8-neighbor uniform-radius-1 local binary pattern, 256-bin normalized
    histogram. Distance: chi-square.
  - Color: 8-bin-per-channel RGB histogram (512 bins). Distance: chi-square.

Known city/holding-box hexes (HOLDING_BOX_HEXES) are excluded from auto-acceptance:
cream label insets on sea hexes mimic Coast patterns, and city hexes have urban
patterns absent from the reference set. Always transcribe these visually.

Analysis tooling only; outputs stay untracked. Python + Pillow + numpy because the
Node stack has no image library and new dependencies are prohibited.
"""

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image


# Known city/holding-box hexes that carry name labels or holding-box insets
# instead of (or in addition to) terrain fill. These must always be transcribed
# visually — auto-classification is unreliable because cream label insets on
# sea hexes mimic the blue/cream split of Coast, and city hexes have urban
# block patterns not represented in the reference set.
#
# Sources: docs/map-coordinate-system.md (city hexes carry name labels instead
# of numbers); pilot v2 spot-check (sea hexes with "Tobruk Holding Box" /
# "Bardia" cream insets misclassified as Coast).
HOLDING_BOX_HEXES: frozenset[str] = frozenset({
    # City hexes (from docs/map-coordinate-system.md and src/scenario/locations.ts)
    'C4807',  # Tobruk
    'C4321',  # Bardia
    'C4021',  # Sollum
    # Sea hexes with cream holding-box label insets (from pilot v2 spot-check)
    'C4725', 'C4726', 'C4727', 'C4728', 'C4729',  # Tobruk holding box area
    'C4524',  # Bardia holding box
    'C5307', 'C5507',  # Tobruk holding box (eastern approach)
})


# ---------------------------------------------------------------------------
# Descriptors
# ---------------------------------------------------------------------------

def _dct_matrix(n):
    m = np.zeros((n, n))
    for u in range(n):
        cu = 1.0 / np.sqrt(2.0) if u == 0 else 1.0
        for x in range(n):
            m[u, x] = cu * np.cos((2 * x + 1) * u * np.pi / (2.0 * n))
    return m


_DCT32 = _dct_matrix(32)


def compute_phash(gray):
    """64-bit perceptual hash from a 2D grayscale array."""
    small = np.asarray(
        Image.fromarray(gray).resize((32, 32), Image.LANCZOS), dtype=float
    )
    coeffs = _DCT32 @ small @ _DCT32.T
    low = coeffs[:8, :8].flatten()
    # Exclude the DC term (index 0) from the median and the hash bits.
    ac = low[1:]
    median = np.median(ac)
    bits = (ac > median).astype(np.uint8)
    return bits  # 63-bit array


def compute_lbp(gray):
    """256-bin normalized LBP histogram (8 neighbors, radius 1)."""
    g = gray.astype(np.int16)
    c = g[1:-1, 1:-1]
    codes = np.zeros(c.shape, dtype=np.uint8)
    neighbors = [
        g[:-2, :-2], g[:-2, 1:-1], g[:-2, 2:],
        g[1:-1, 2:],  g[2:, 2:],   g[2:, 1:-1],
        g[2:, :-2],   g[1:-1, :-2],
    ]
    for k, n in enumerate(neighbors):
        codes |= ((n >= c).astype(np.uint8) << k)
    hist, _ = np.histogram(codes, bins=256, range=(0, 256))
    total = hist.sum()
    return hist.astype(float) / max(total, 1)


def compute_color_hist(rgb):
    """512-bin RGB histogram (8 bins per channel)."""
    r = (rgb[:, :, 0] // 32).flatten()
    g = (rgb[:, :, 1] // 32).flatten()
    b = (rgb[:, :, 2] // 32).flatten()
    idx = r * 64 + g * 8 + b
    hist, _ = np.histogram(idx, bins=512, range=(0, 512))
    total = hist.sum()
    return hist.astype(float) / max(total, 1)


# ---------------------------------------------------------------------------
# Distances
# ---------------------------------------------------------------------------

def hamming(a, b):
    return float(np.count_nonzero(a != b))


def chi2(a, b):
    denom = a + b
    denom[denom == 0] = 1e-10
    return float(0.5 * np.sum((a - b) ** 2 / denom))


# ---------------------------------------------------------------------------
# Crop helper
# ---------------------------------------------------------------------------

def crop_hex(image, x, y, half_w, half_h):
    """Return (rgb_crop, gray_crop) around (x, y), clamped to image bounds."""
    w, h = image.size
    x0, x1 = max(0, x - half_w), min(w, x + half_w)
    y0, y1 = max(0, y - half_h), min(h, y + half_h)
    crop = image.crop((x0, y0, x1, y1)).convert("RGB")
    arr = np.asarray(crop)
    gray = np.asarray(crop.convert("L"))
    return arr, gray


# ---------------------------------------------------------------------------
# Verified-label loading
# ---------------------------------------------------------------------------

def load_verified_labels(terrain_path):
    """Parse `verified({ hexId: 'C0201', base: 'desert' })` rows from map-terrain.ts."""
    text = Path(terrain_path).read_text()
    pattern = re.compile(r"hexId:\s*'([A-E]\d{4})',\s*base:\s*'([a-z-]+)'")
    labels = {}
    for m in pattern.finditer(text):
        labels[m.group(1)] = m.group(2)
    return labels


def is_auto_accept_excluded(hex_id):
    """Return True if this hex must always be visually verified (city/holding-box)."""
    return hex_id in HOLDING_BOX_HEXES


# ---------------------------------------------------------------------------
# k-NN leave-one-out cross-validation
# ---------------------------------------------------------------------------

def loo_cross_validate(descriptors, labels, distance_fn, k):
    """For each sample, find k nearest neighbors (excluding self) and predict
    the majority class. Returns list of (hex_id, true_label, predicted_label)."""
    ids = list(descriptors.keys())
    n = len(ids)
    results = []
    for i in range(n):
        query_id = ids[i]
        query = descriptors[query_id]
        dists = []
        for j in range(n):
            if i == j:
                continue
            d = distance_fn(query, descriptors[ids[j]])
            dists.append((d, ids[j]))
        dists.sort(key=lambda t: t[0])
        neighbors = dists[:k]
        votes = Counter(labels[nid] for _, nid in neighbors)
        # Tie-break: prefer the class of the nearest neighbor among tied classes.
        best_count = max(votes.values())
        tied = {cls for cls, cnt in votes.items() if cnt == best_count}
        predicted = next(labels[nid] for _, nid in neighbors if labels[nid] in tied)
        results.append((query_id, labels[query_id], predicted))
    return results


def report(results, descriptor_name):
    """Print per-class precision/recall and overall accuracy."""
    classes = sorted({true for _, true, _ in results})
    tp = Counter()
    fp = Counter()
    fn = Counter()
    correct = 0
    for _, true, pred in results:
        if true == pred:
            tp[true] += 1
            correct += 1
        else:
            fp[pred] += 1
            fn[true] += 1
    total = len(results)
    print(f"\n=== {descriptor_name} (k-NN LOO) ===")
    print(f"overall accuracy: {correct}/{total} = {correct / max(total, 1):.1%}")
    print(f"{'class':<16} {'n':>4} {'prec':>6} {'rec':>6}")
    for cls in classes:
        n = tp[cls] + fn[cls]
        prec = tp[cls] / max(tp[cls] + fp[cls], 1)
        rec = tp[cls] / max(n, 1)
        print(f"{cls:<16} {n:>4} {prec:>6.1%} {rec:>6.1%}")
    # Confusion detail for misclassified samples
    errors = [(hid, t, p) for hid, t, p in results if t != p]
    if errors:
        print(f"\nmisclassified ({len(errors)}):")
        for hid, t, p in errors:
            print(f"  {hid}: true={t} predicted={p}")
    return correct / max(total, 1)


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--section", required=True)
    parser.add_argument("--image", required=True)
    parser.add_argument("--grid", required=True)
    parser.add_argument("--terrain", required=True)
    parser.add_argument("--k", type=int, default=5)
    parser.add_argument("--half-w", type=int, default=40)
    parser.add_argument("--half-h", type=int, default=50)
    parser.add_argument("--out", default=None, help="optional JSON output path")
    args = parser.parse_args()

    labels = load_verified_labels(args.terrain)
    print(f"loaded {len(labels)} verified hex labels from {args.terrain}")
    class_counts = Counter(labels.values())
    for cls, n in class_counts.most_common():
        print(f"  {cls}: {n}")

    grid_data = json.loads(Path(args.grid).read_text())
    fit = grid_data["fit"]
    lattice = {
        "a": fit["x"]["slope"],
        "b": fit["x"]["intercept"],
        "c": fit["y"]["slope"],
        "i0": fit["y"]["intercepts"]["0"],
        "i1": fit["y"]["intercepts"]["1"],
    }

    def cell_position(col, row):
        x = lattice["a"] * col + lattice["b"]
        y = lattice["c"] * row + (lattice["i0"] if col % 2 == 0 else lattice["i1"])
        return int(round(x)), int(round(y))

    image = Image.open(args.image).convert("RGB")
    print(f"image: {image.size}")

    # Compute descriptors for each verified hex.
    phashes = {}
    lbps = {}
    colors = {}
    missing = []
    for hex_id, label in labels.items():
        section = hex_id[0]
        col = int(hex_id[1:3])
        row = int(hex_id[3:5])
        if section != args.section.upper():
            missing.append((hex_id, "wrong section"))
            continue
        x, y = cell_position(col, row)
        rgb, gray = crop_hex(image, x, y, args.half_w, args.half_h)
        if rgb.size == 0:
            missing.append((hex_id, "empty crop"))
            continue
        phashes[hex_id] = compute_phash(gray)
        lbps[hex_id] = compute_lbp(gray)
        colors[hex_id] = compute_color_hist(rgb)

    if missing:
        print(f"\nskipped {len(missing)} hexes: {missing}")

    # Use only hexes that have all three descriptors for a fair comparison.
    usable = {h for h in phashes if h in lbps and h in colors}
    usable_labels = {h: labels[h] for h in usable}
    print(f"\nusable hexes: {len(usable)}/{len(labels)}")

    ph = {h: phashes[h] for h in usable}
    lb = {h: lbps[h] for h in usable}
    co = {h: colors[h] for h in usable}

    acc_phash = report(
        loo_cross_validate(ph, usable_labels, hamming, args.k), "pHash (Hamming)"
    )
    acc_lbp = report(
        loo_cross_validate(lb, usable_labels, chi2, args.k), "LBP (chi2)"
    )
    acc_color = report(
        loo_cross_validate(co, usable_labels, chi2, args.k), "Color hist (chi2)"
    )

    if args.out:
        out = {
            "section": args.section.upper(),
            "k": args.k,
            "halfW": args.half_w,
            "halfH": args.half_h,
            "usableCount": len(usable),
            "accuracy": {"phash": acc_phash, "lbp": acc_lbp, "color": acc_color},
        }
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(json.dumps(out, indent=1) + "\n")
        print(f"\nwrote {args.out}")


if __name__ == "__main__":
    main()
