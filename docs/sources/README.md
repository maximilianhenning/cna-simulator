# Pre-rendered Source Pages

Pre-rendered pages from the S1 rulebook PDF (Campaign for North Africa, SPI/GMP 1982).
These are committed to eliminate per-worker PDF downloads (128 MiB each).

## Contents

| Pages | Content | Format | Source PDF pages |
|-------|---------|--------|-----------------|
| page-188.jpg – page-192.jpg | Map sections A–E + TERRAIN KEY | JPEG q90, 150 DPI | S1 PDF 188–192 |
| page-96.png – page-111.png | Common charts (CP costs, initiative, CRTs) | PNG, 150 DPI | S1 PDF 96–111 |

## Usage

Worker sandboxes receive these pages in the repository tarball. The orchestrator
seed hook copies them to `.cache/sources/` where worker prompts reference them.
No PDF download is needed for tasks covered by these pages.

## Regenerating

If the source PDF changes, regenerate with:

```bash
# Map pages (JPEG q90 for size — full-color scans)
for p in 188 189 190 191 192; do
  pdftoppm -jpeg -r 150 -jpegopt quality=90 -f $p -l $p s1.pdf page-$p
done

# Data pages (PNG for lossless text/charts)
for p in $(seq 96 111); do
  pdftoppm -png -r 150 -f $p -l $p s1.pdf page-$p
done
```
