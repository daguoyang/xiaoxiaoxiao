#!/usr/bin/env node
// Quick forbidden tokens preflight. Non-destructive. Prints hits for manual review.
const fs = require('fs');
const path = require('path');

const root = process.argv[2] || 'assets/script';
const tokens = [
  'TouchStart', 'TouchMove', 'TouchEnd',
  'ContinueGame', 'Restart',
  'StorageHelper', 'StorageHelperKey',
  'SweetMatchGameView'
];

function walk(dir) {
  const out = [];
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n);
    const st = fs.statSync(p);
    if (st.isDirectory()) out.push(...walk(p));
    else if (p.endsWith('.ts') || p.endsWith('.js')) out.push(p);
  }
  return out;
}

function scanFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const hits = [];
  src.split(/\n/).forEach((line, i) => {
    for (const tk of tokens) if (line.includes(tk)) hits.push({ line: i + 1, tk, lineText: line.trim() });
  });
  if (hits.length) {
    console.log(`\n${file}`);
    hits.forEach(h => console.log(`  [${h.line}:${h.tk}] ${h.lineText}`));
  }
}

if (!fs.existsSync(root)) {
  console.error(`Path not found: ${root}`);
  process.exit(2);
}

walk(root).forEach(scanFile);
console.log('\nPreflight done.');

