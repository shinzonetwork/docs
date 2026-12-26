// Run with Node.js and @noble/hashes@1.4.0 installed:
// node scripts/precompile-events.cjs /path/to/shinzohub
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { keccak_256 } = require('@noble/hashes/sha3');

if (!process.argv[2]) {
  console.error('Usage: node scripts/precompile-events.cjs /path/to/shinzohub');
  process.exit(1);
}

const root = join(process.argv[2], 'app', 'precompiles');

function canonicalType(input) {
  if (!input.type.startsWith('tuple')) return input.type;
  const members = input.components.map(canonicalType).join(',');
  return '(' + members + ')' + input.type.slice('tuple'.length);
}

const rows = [];
for (const dir of readdirSync(root, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  const path = join(root, dir.name);
  const artifact = JSON.parse(readFileSync(join(path, 'abi.json'), 'utf8'));
  const source = readFileSync(join(path, dir.name + '.go'), 'utf8');
  const [, address] = source.match(/PrecompileAddress\s*=\s*"0x0{36}([0-9a-fA-F]{4})"/);
  for (const event of artifact.abi ?? artifact) {
    if (event.type !== 'event' || event.anonymous) continue;
    const signature = event.name + '(' + event.inputs.map(canonicalType).join(',') + ')';
    const hash = Buffer.from(keccak_256(signature)).toString('hex');
    rows.push(`| \`0x${address}\` | \`${signature}\` | \`0x${hash}\` |`);
  }
}
console.log('| Address | Event signature | `topic0` |');
console.log('| --- | --- | --- |');
console.log(rows.sort().join('\n'));
