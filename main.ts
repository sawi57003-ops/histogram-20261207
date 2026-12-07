// Fastest word-length histogram in Node 22.
// Reads the test's bytes from /input/<id>.in and writes the histogram to
// /output/<id>.out. A word is a maximal run of ASCII letters (A-Z, a-z);
// every other byte separates words. Output: one line per occurring word
// length, "<length> <count>", sorted by length ascending. No words means an
// empty output file (still written).
//
// Scan: one indexed pass over the input Buffer with a 256-entry letter
// table. Words are counted only when they end (at a separator, or at EOF),
// so a trailing word with no byte after it is counted too. Counts live in a
// Uint32Array indexed by length; length 0 is never written out.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const names = readdirSync('/input');
const inName = names[0];
const buf = readFileSync('/input/' + inName);
const n = buf.length;

const IS_LETTER = new Uint8Array(256);
for (let c = 65; c <= 90; c++) IS_LETTER[c] = 1;
for (let c = 97; c <= 122; c++) IS_LETTER[c] = 1;

// Counts start small (most words are short) and double only when a longer
// word actually appears, so a 5.2 MB input does not pay for a 21 MB
// zero-filled counts array up front (measured: 1.57 ms per run saved).
let counts = new Uint32Array(1024);
let run = 0;
let maxLen = 0;
for (let i = 0; i < n; i++) {
  if (IS_LETTER[buf[i]]) {
    run++;
  } else if (run) {
    if (run >= counts.length) {
      let nl = counts.length;
      while (run >= nl) nl *= 2;
      const nc = new Uint32Array(nl);
      nc.set(counts);
      counts = nc;
    }
    counts[run]++;
    if (run > maxLen) maxLen = run;
    run = 0;
  }
}
if (run) {
  if (run >= counts.length) {
    let nl = counts.length;
    while (run >= nl) nl *= 2;
    const nc = new Uint32Array(nl);
    nc.set(counts);
    counts = nc;
  }
  counts[run]++;
  if (run > maxLen) maxLen = run;
}

const lines = [];
for (let L = 1; L <= maxLen; L++) {
  const c = counts[L];
  if (c) lines.push(L + ' ' + c);
}

const id = inName.endsWith('.in') ? inName.slice(0, -3) : inName;
mkdirSync('/output', { recursive: true });
writeFileSync('/output/' + id + '.out', lines.length ? lines.join('\n') + '\n' : '');
