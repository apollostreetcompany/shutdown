#!/usr/bin/env node
// Dry run by default. Only promote a complete batch after independent verification.
import { readFileSync, writeFileSync, realpathSync, renameSync, unlinkSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join, resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const args = process.argv.slice(2);
const write = args.includes('--write');
const wave = resolve('var/research/wave1');
// Keep the original batch as the default. Later batches must be named explicitly.
const firstWave = ['DE', 'CA', 'TX', 'NY', 'FL', 'IL', 'NJ', 'WA', 'GA', 'WY'];
const requested = args.filter(x => x !== '--write' && x !== '--dry-run');
const codes = requested.length ? [...new Set(requested)] : firstWave;
assert.ok(!write || !args.includes('--dry-run'), 'Conflicting import options');
const load = path => JSON.parse(readFileSync(path, 'utf8'));
const index = 'data/states/index.json';
const registry = load(index);
const outputs = new Map();
let failures = 0;
for (const code of codes) {
  try {
    assert.ok(/^[A-Z]{2}$/.test(code) && Object.hasOwn(registry, code), 'Unknown state code');
    const dir = join(wave, code);
    const original = readFileSync(join(dir, 'packet.json'));
    let packet = JSON.parse(original);
    const reviewed = join(dir, 'packet.reviewed.json');
    if (existsSync(reviewed)) {
      const review = load(reviewed);
      assert.equal(review.originalSha256, createHash('sha256').update(original).digest('hex'),
        'Harvest changed since review. Reconcile the reviewed packet first.');
      packet = review.packet;
      console.log(code, 'using reviewed packet');
    }
    if (write && registry[code]?.schemaVersion === 2) assert.ok(existsSync(reviewed), 'Missing reviewed packet');
    const old = registry[code];
    const file = 'data/states/' + code + '.json';
    assert.ok(isDeepStrictEqual(old, load(file)), 'Registry out of sync');
    assert.ok(packet.code === code && packet.name === old.name, 'State identity mismatch');
    assert.ok(!packet.disputes || Object.keys(packet.disputes).length === 0, 'Unresolved disputes');
    const sources = packet.sources.map(source => {
      const { id, agency, title, url, retrievedAt, quote, coversFields } = source;
      const raw = realpathSync(resolve(dir, source.rawPath ?? join('raw', source.snapshot)));
      assert.equal(dirname(raw), realpathSync(join(dir, 'raw')), 'Snapshot outside state raw directory');
      return {
        id, agency, title, url, retrievedAt, quote, coversFields,
        snapshot: basename(raw), sha256: source.sha256 ?? source.sourceSnapshotId,
        httpStatus: source.httpStatus ?? source.status,
      };
    });
    // Preserve existing public identity and commerce. Never inherit unverified facts.
    const { name, slug, guide } = old;
    const candidate = { schemaVersion: 2, code, name, slug, guide, sources };
    for (const key of ['agency', 'agencyAbbr', 'address', 'email', 'website', 'phone', 'onlinePortal',
      'officialHosts', 'filingChannel', 'entities', 'tax', 'timeline', 'requirements', 'taxAccounts',
      'stateTraps', 'expedite', 'es', 'provenance']) {
      if (key in packet) candidate[key] = packet[key];
    }
    assert.ok(!/"(?:rawPath|textPath|paidContent|kit|snapshotPath)"\s*:/.test(JSON.stringify(candidate)), 'Private packet field');
    registry[code] = candidate;
    outputs.set(file, candidate);
    console.log(`${code}: ${sources.length} source records, LLC/corporation fees ${['llc', 'corporation'].map(k =>
      JSON.stringify(old.entities[k].fee) + ' -> ' + JSON.stringify(packet.entities?.[k]?.fee?.amount)).join(', ')}`);
  } catch (error) {
    console.error(code, error.message);
    failures++;
  }
}
const result = spawnSync('python3', ['scripts/lint_shutdown_content.py', '--candidates', '--wave', wave],
  { input: JSON.stringify(registry), stdio: ['pipe', 'inherit', 'inherit'] });
if (failures || result.status !== 0) {
  console.error('Import blocked. No state data written.');
  process.exit(1);
}
if (!write) {
  console.log('Dry run passed. Review the changes before using --write.');
  process.exit(0);
}
outputs.set(index, registry);
const temp = file => file + '.new-' + process.pid;
const originals = new Map();
const completed = [];
const staged = [];
try {
  for (const [file, row] of outputs) {
    originals.set(file, readFileSync(file));
    writeFileSync(temp(file), JSON.stringify(row, null, 2), { flag: 'wx' });
    staged.push(file);
  }
  for (const file of outputs.keys()) {
    renameSync(temp(file), file);
    completed.push(file);
  }
} catch (error) {
  for (const file of completed) writeFileSync(file, originals.get(file));
  throw error;
} finally {
  for (const file of staged) if (existsSync(temp(file))) unlinkSync(temp(file));
}
console.log(`Imported ${codes.length} verified state records. Rebuild before checking rendered pages.`);
