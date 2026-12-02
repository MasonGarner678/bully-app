#!/usr/bin/env node
// PostToolUse: run ESLint on an edited mobile/**/*.ts(x) file.
// Lint errors are fed back to Claude (exit 2); warnings are ignored.
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const mobileDir = path.resolve(__dirname, '..', '..', 'mobile');
const eslintBin = path.join(mobileDir, 'node_modules', 'eslint', 'bin', 'eslint.js');

let raw = '';
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  const filePath = input?.tool_input?.file_path;
  if (!filePath || !/\.(ts|tsx)$/.test(filePath)) process.exit(0);

  const abs = path.resolve(filePath);
  const rel = path.relative(mobileDir, abs);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.startsWith('node_modules')) process.exit(0);
  if (!fs.existsSync(eslintBin) || !fs.existsSync(abs)) process.exit(0); // deps not installed

  const result = spawnSync(process.execPath, [eslintBin, '--quiet', rel], {
    cwd: mobileDir,
    encoding: 'utf8',
  });
  if (result.status === 1) {
    process.stderr.write(`ESLint errors in ${rel}:\n${result.stdout}${result.stderr}`);
    process.exit(2);
  }
  process.exit(0);
});
