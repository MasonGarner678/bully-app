#!/usr/bin/env node
// PreToolUse guard for Edit/Write/MultiEdit.
// Blocks (exit 2) writes to secret env files and edits to existing Supabase migrations.
const fs = require('fs');
const path = require('path');

let raw = '';
process.stdin.on('data', (chunk) => (raw += chunk));
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0); // not our payload; don't block
  }
  const filePath = input?.tool_input?.file_path;
  if (!filePath) process.exit(0);

  const normalized = path.resolve(filePath).replace(/\\/g, '/');
  const base = path.basename(normalized);

  if (/^\.env(\..+)?$/.test(base) && base !== '.env.example') {
    process.stderr.write(
      `Blocked: ${base} holds local secrets and must not be edited by Claude. ` +
        'Change mobile/.env.example instead and ask the user to update their own .env.\n',
    );
    process.exit(2);
  }

  if (/\/supabase\/migrations\/[^/]+\.sql$/.test(normalized) && fs.existsSync(filePath)) {
    process.stderr.write(
      `Blocked: ${base} is an existing migration and may already be applied. ` +
        'Create a new migration file (YYYYMMDDHHMMSS_description.sql) instead.\n',
    );
    process.exit(2);
  }

  process.exit(0);
});
