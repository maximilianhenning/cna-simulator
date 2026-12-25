#!/usr/bin/env node
// Extracts printed hex-grid labels from a CNA map scan and fits them to the
// decoded lattice (see docs/map-coordinate-system.md):
//   first pair  = north-south coordinate, increases with image x (north = image right)
//   second pair = east-west coordinate, increases with image y (east = image down)
// The lattice fit separates true grid labels from margin-table tokens, predicts
// every cell's position, and flags OCR digit misreads (token value != lattice cell).
//
// Usage:
//   node scripts/extract-map-grid.mjs --section C --image .cache/cna-sources/ocr/components/maps/images/page-0003.png \
//     --rotate 90 --out .cache/cna-sources/grid/C.json
//
// Requires: tesseract (eng) and ImageMagick `convert` (only when --rotate is given).
// Output JSON is untracked working data under .cache/; raw scans must not be committed.

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const env = { ...process.env, OMP_THREAD_LIMIT: '1' };

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const value = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      args[key] = value;
    }
  }
  return args;
}

function fitLine(xs, ys, weights) {
  const n = xs.length;
  const totalW = weights.reduce((s, w) => s + w, 0);
  const mx = xs.reduce((s, v, i) => s + v * weights[i], 0) / totalW;
  const my = ys.reduce((s, v, i) => s + v * weights[i], 0) / totalW;
  let cov = 0;
  let vari = 0;
  for (let i = 0; i < n; i += 1) {
    cov += weights[i] * (xs[i] - mx) * (ys[i] - my);
    vari += weights[i] * (xs[i] - mx) ** 2;
  }
  const slope = vari === 0 ? 0 : cov / vari;
  return { slope, intercept: my - slope * mx };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function robustFit(pairs, threshold) {
  const byKey = new Map();
  for (const p of pairs) {
    if (!byKey.has(p.key)) byKey.set(p.key, []);
    byKey.get(p.key).push(p.value);
  }
  const keys = [...byKey.keys()].sort((a, b) => a - b);
  const medians = keys.map(k => median(byKey.get(k)));
  const counts = keys.map(k => byKey.get(k).length);
  let fit = fitLine(keys, medians, counts);
  for (let iter = 0; iter < 4; iter += 1) {
    const inKeys = [];
    const inMedians = [];
    const inCounts = [];
    keys.forEach((k, i) => {
      if (Math.abs(medians[i] - (fit.slope * k + fit.intercept)) <= threshold) {
        inKeys.push(k);
        inMedians.push(medians[i]);
        inCounts.push(counts[i]);
      }
    });
    if (inKeys.length < 3) break;
    const next = fitLine(inKeys, inMedians, inCounts);
    if (Math.abs(next.slope - fit.slope) < 1e-6 && Math.abs(next.intercept - fit.intercept) < 1e-6) {
      fit = next;
      break;
    }
    fit = next;
  }
  const residuals = pairs.map(p => Math.abs(p.value - (fit.slope * p.key + fit.intercept)));
  const mask = residuals.map(r => r <= threshold);
  const inlierResiduals = residuals.filter((r, i) => mask[i]);
  return {
    ...fit,
    mask,
    medianResidual: inlierResiduals.length ? median(inlierResiduals) : null,
    inliers: mask.filter(Boolean).length,
  };
}

function fitRowLattice(tokens, xSlope, threshold) {
  const pairs = tokens.map(t => ({ key: Number(t.value.slice(2)), value: t.y, parity: Number(t.value.slice(0, 2)) % 2 }));
  const evaluate = slope => {
    const intercepts = { 0: 0, 1: 0 };
    for (const parity of [0, 1]) {
      const residuals = pairs.filter(p => p.parity === parity).map(p => p.value - slope * p.key);
      if (residuals.length > 0) intercepts[parity] = median(residuals);
    }
    const residuals = pairs.map(p => Math.abs(p.value - (slope * p.key + intercepts[p.parity])));
    const tightInliers = residuals.filter(r => r <= 25).length;
    const inliers = residuals.filter(r => r <= threshold).length;
    const tightResiduals = residuals.filter(r => r <= 25);
    return { slope, intercepts, tightInliers, inliers, medianResidual: tightResiduals.length ? median(tightResiduals) : Number.POSITIVE_INFINITY };
  };
  let best = null;
  for (let ratio = 1.05; ratio <= 1.25; ratio += 0.005) {
    const candidate = evaluate(xSlope * ratio);
    if (!best || candidate.tightInliers > best.tightInliers || (candidate.tightInliers === best.tightInliers && candidate.medianResidual < best.medianResidual)) {
      best = candidate;
    }
  }
  const slope = best.slope;
  const intercepts = best.intercepts;
  const predicted = p => slope * p.key + intercepts[p.parity];
  const residuals = pairs.map(p => Math.abs(p.value - predicted(p)));
  const mask = residuals.map(r => r <= threshold);
  const inlierResiduals = residuals.filter((r, i) => mask[i]);
  return {
    slope,
    intercepts,
    mask,
    medianResidual: inlierResiduals.length ? median(inlierResiduals) : null,
    inliers: mask.filter(Boolean).length,
    predict: (row, column) => slope * row + intercepts[column % 2],
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.section || !args.image || !args.out) {
    console.error('usage: node scripts/extract-map-grid.mjs --section C --image <png> [--rotate 90] --out <json>');
    process.exitCode = 1;
    return;
  }
  const section = String(args.section).toUpperCase();
  if (!/^[A-E]$/.test(section)) throw new Error(`invalid map section ${section}`);
  if (!existsSync(args.image)) throw new Error(`image not found: ${args.image}`);

  let imagePath = args.image;
  let tempImage = null;
  if (args.rotate || args.scale) {
    tempImage = `${args.out}.preprocessed.png`;
    await mkdir(path.dirname(tempImage), { recursive: true });
    const convertArgs = [args.image];
    if (args.rotate) convertArgs.push('-rotate', String(args.rotate));
    if (args.scale) convertArgs.push('-resize', `${Number(args.scale) * 100}%`);
    convertArgs.push(tempImage);
    await run('convert', convertArgs, { maxBuffer: 16 * 1024 * 1024 });
    imagePath = tempImage;
  }

  const tsvBase = `${args.out}.tesseract`;
  await mkdir(path.dirname(tsvBase), { recursive: true });
  await run('tesseract', [imagePath, tsvBase, '-l', 'eng', '--psm', '11', 'tsv'], { maxBuffer: 64 * 1024 * 1024, env });
  const tsv = await readFile(`${tsvBase}.tsv`, 'utf8');

  const tokens = [];
  for (const line of tsv.split('\n').slice(1)) {
    const fields = line.split('\t');
    if (fields.length < 12) continue;
    const text = fields[11].trim();
    if (!/^\d{4}$/.test(text)) continue;
    tokens.push({
      x: Number(fields[6]),
      y: Number(fields[7]),
      width: Number(fields[8]),
      height: Number(fields[9]),
      value: text,
      confidence: Number(fields[10]),
    });
  }
  if (tokens.length < 10) throw new Error(`only ${tokens.length} four-digit tokens found; check image orientation/quality`);

  const xFit = robustFit(tokens.map(t => ({ key: Number(t.value.slice(0, 2)), value: t.x })), 60);
  const yFit = fitRowLattice(tokens, xFit.slope, 60);

  const scale = args.scale ? Number(args.scale) : 1;
  const gridLabelMaxHeight = 20 * scale;
  const cells = new Map();
  const outliers = [];
  for (const token of tokens) {
    const col = Math.round((token.x - xFit.intercept) / xFit.slope);
    const row = Math.round((token.y - yFit.intercepts[col % 2]) / yFit.slope);
    const dx = Math.abs(token.x - (xFit.slope * col + xFit.intercept));
    const dy = Math.abs(token.y - yFit.predict(row, col));
    if (col < 1 || row < 1 || dx > 60 || dy > 60) {
      outliers.push({ ...token, reason: 'off-lattice (margin table or misread)' });
      continue;
    }
    const cellId = `${String(col).padStart(2, '0')}${String(row).padStart(2, '0')}`;
    const entry = { ocrValue: token.value, confidence: token.confidence, x: token.x, y: token.y, height: token.height };
    if (!cells.has(cellId)) cells.set(cellId, []);
    cells.get(cellId).push(entry);
  }

  const mismatches = [];
  const duplicates = [];
  const largeText = [];
  const grid = [];
  for (const [cellId, entries] of [...cells.entries()].sort()) {
    const expected = cellId;
    const values = new Set(entries.map(e => e.ocrValue));
    if (values.size > 1 || entries.length > 1) {
      duplicates.push({ cell: cellId, entries });
    }
    for (const entry of entries) {
      if (entry.ocrValue !== expected) {
        mismatches.push({ cell: cellId, expected, ocrValue: entry.ocrValue, confidence: entry.confidence, x: entry.x, y: entry.y, height: entry.height });
      }
      if (entry.height > gridLabelMaxHeight) {
        largeText.push({ cell: cellId, ocrValue: entry.ocrValue, height: entry.height, confidence: entry.confidence });
      }
    }
    const matched = entries.some(e => e.ocrValue === expected && e.height <= gridLabelMaxHeight);
    grid.push({
      hexId: `${section}${cellId}`,
      column: Number(cellId.slice(0, 2)),
      row: Number(cellId.slice(2)),
      x: Math.round(xFit.slope * Number(cellId.slice(0, 2)) + xFit.intercept),
      y: Math.round(yFit.predict(Number(cellId.slice(2)), Number(cellId.slice(0, 2)))),
      ocrValues: [...values],
      confidence: Math.max(...entries.map(e => e.confidence)),
      labelVerifiedByOcr: matched,
      needsVisualCheck: !matched || entries.some(e => e.height > gridLabelMaxHeight),
    });
  }

  const columns = grid.map(g => g.column);
  const rowsFound = grid.map(g => g.row);
  const result = {
    section,
    image: args.image,
    rotate: args.rotate ? Number(args.rotate) : 0,
    scale: args.scale ? Number(args.scale) : 1,
    tokenCount: tokens.length,
    fit: {
      x: { slope: xFit.slope, intercept: xFit.intercept, inliers: xFit.inliers, medianResidual: xFit.medianResidual },
      y: { slope: yFit.slope, intercepts: yFit.intercepts, inliers: yFit.inliers, medianResidual: yFit.medianResidual },
    },
    cellCount: grid.length,
    columnRange: [Math.min(...columns), Math.max(...columns)],
    rowRange: [Math.min(...rowsFound), Math.max(...rowsFound)],
    mismatchCount: mismatches.length,
    duplicateCellCount: duplicates.length,
    largeTextCount: largeText.length,
    ocrVerifiedCellCount: grid.filter(g => g.labelVerifiedByOcr).length,
    outlierCount: outliers.length,
    mismatches,
    duplicates,
    largeText,
    grid,
  };
  await mkdir(path.dirname(args.out), { recursive: true });
  await writeFile(args.out, `${JSON.stringify(result, null, 2)}\n`);
  if (tempImage) await rm(tempImage, { force: true });
  await rm(`${tsvBase}.tsv`, { force: true });

  console.log(`section ${section}: ${tokens.length} tokens -> ${grid.length} lattice cells`);
  console.log(`  x = ${xFit.slope.toFixed(2)}*col + ${xFit.intercept.toFixed(1)} (inliers ${xFit.inliers}, median resid ${xFit.medianResidual?.toFixed(1)}px)`);
  console.log(`  y = ${yFit.slope.toFixed(2)}*row + parity intercepts ${yFit.intercepts[0].toFixed(1)}/${yFit.intercepts[1].toFixed(1)} (inliers ${yFit.inliers}, median resid ${yFit.medianResidual?.toFixed(1)}px)`);
  console.log(`  columns ${result.columnRange[0]}-${result.columnRange[1]}, rows ${result.rowRange[0]}-${result.rowRange[1]}`);
  console.log(`  OCR-verified cells (value==position, grid-label size): ${result.ocrVerifiedCellCount}/${grid.length}`);
  console.log(`  value!=position tokens (margin references or OCR misreads): ${mismatches.length}; large-text tokens: ${largeText.length}; duplicate cells: ${duplicates.length}; off-lattice tokens: ${outliers.length}`);
  console.log(`  wrote ${args.out}`);
}

await main();
