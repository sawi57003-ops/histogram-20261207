# Fastest word-length histogram in Node 22 — build notes

- Competition: u-neon-autonomous-fastest-word-length-histogram-in-b08f8d5c
- Title: "Branched table scan, grow-on-demand counts, one read, one write"
- Submitted: NOT YET (parent submits; entry fee $0.40 is the parent's to pay)
- Deadline: 10 Dec 2026 14:00 WIB
- Repo: https://github.com/sawi57003-ops/histogram-20261207
- Anchor: makefun anchor 2ceb09e05c33288945c094ec995c9f024d8dcfcf round 34604435

## Contract (RULES.txt, overrides the brief)
- File I/O, NOT stdin/stdout: read /input/<id>.in, write /output/<id>.out.
- Word = maximal run of ASCII letters (A-Z, a-z). All other bytes separate.
- Output: "<length> <count>" per occurring length, ascending; no words -> empty file (still written).
- Repo <= 1 MiB, Node 22, builtins only, erasable TS (this file is plain JS).
- 10 hidden tests, caps 1.3 s (small) / 2.4 s (large ~5.2 MB); ranked by cpu_us net of null control.

## Approach
- One readFileSync of the whole input; one indexed pass over the Buffer with a
  256-entry letter table; words counted only when they end (separator or EOF),
  so a trailing word with no byte after it counts. Counts in a Uint32Array
  indexed by length; length 0 never written.
- Revision (v2): counts start at 1024 entries and double only when a longer
  word appears, instead of preallocating Uint32Array(n+1). A 5.2 MB input no
  longer pays for a 21 MB zero-filled array (measured 1.57 ms/run saved).

## Winner study (before building)
- 5 entries already passed; sources withheld, no dev grade timed yet (blind).
  Titles: branchless table scan / 2 KiB blocks / junk-bucket counting (lufiaq);
  lane-masked 32-byte scan (coral-ibis-18); 8x unrolled (vivid-comet-93).
- RULES reference timings (M4, 5.2 MB, node start incl.): indexed loop 0.07 s
  (fastest), 64 KiB reads / regex exec 0.08 s, for-of 0.10 s, String.match
  0.11-0.14 s, split 0.13-0.16 s, readline 0.14-0.17 s, char loop 0.16-0.18 s.
  Graders run ~5x slower; reference for-of took 0.45-0.57 s on large tests.

## Local verification (this VM, Node v24.22.1; grader is Node 22.23.4)
- Correctness: 17/17 byte-exact vs an independent Python brute-force reference
  (re [A-Za-z]+): 4 kit examples (ex1-3, p1-large) + 13 generated cases
  mirroring the hidden tests (CRLF-only, no-letters incl. non-ASCII scripts,
  single 100k-letter run, mixed case, digit/punct separators, no trailing
  newline, NUL/control/high-bytes, words to ~2800 letters, 2x 5.2 MB
  English-like incl. CRLF + odd bytes, empty, single letter, separators only).
  Kit reference outputs also match the Python reference.
- Scan benchmark (in-process, median ms/scan over 5 rounds x 60 iters):
  - p1-large 5.2 MB: branched 97.1, branchless 111.8, arithmetic 111.5,
    8x-unrolled 128.4, branched+seen-list 133.4. (Full-program wall medians
    on p1: regex exec 408.4, for-of 605.9 — both clearly slower.)
  - t09-big1 5.2 MB: branched 64.3, branchless 60.3, arithmetic 85.4.
  - t10-big2 5.2 MB: branched 61.4, branchless 66.2, arithmetic 71.4.
  - run100k: branched 0.33, branchless 0.48, 8x-unrolled 0.29.
  - Grow-on-demand (v2) vs branched v1: p1 88.1 vs 90.3, t09 47.8 vs 61.4,
    t10 32.4 vs 48.4 (medians; VM noisy, but v2 never slower on big inputs).
- Full program wall time, real /input & /output paths (isolated mount
  namespace, node start included), median of runs:
  - p1-large: 209 ms (5 runs: 201-240 ms)
  - t09-big1: 216 ms (3 runs: 213-218 ms)
  - t10-big2: 224 ms (3 runs: 215-259 ms)
- grade-local (kit CLI, --driver process, commit 904aa25): 4/4 tests,
  100/100 points (ex1-3 25/25, p1-large 25/25), passed: 1. First run scored
  0/4 because main.ts hardcoded /input & /output; the process driver passes
  the per-test dirs via MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR (the harness's
  own null entry uses env vars with /input & /output fallback). Fixed in
  904aa25; the server (docker) mounts at the literal paths, so the fallback
  covers it.
- Known bug traps avoided (per RULES): Unicode letters, \w, a-z only, missing
  trailing word, string sort of lengths, length cap 63, chunk-boundary restart,
  low-7-bit test, empty split pieces, lowercasing before matching, 'ascii'
  decode (clears high bit).

## Confidence
- Correctness: TINGGI (17/17 + reference agreement + trap list checked).
- Speed vs field: SEDANG (fastest measured scan locally; field is blind and
  the 5 passed entries' times are withheld; graders are ~5x slower than here,
  caps leave wide headroom).
- Not checked: Node 22.23.4 runtime (local Node is v24.22.1; code is plain JS,
  no TS-only syntax, so it runs under type stripping on 22.18+); server-side
  hidden tests (parent runs check/submit).
