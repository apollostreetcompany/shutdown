#!/usr/bin/env node

/**
 * Validate the state data registry for completeness and consistency.
 * Run before any build or promotion.
 *
 * Usage: node scripts/validate.mjs
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const REGISTRY_PATH = join(process.cwd(), 'data/states/index.json');

if (!existsSync(REGISTRY_PATH)) {
  console.error('✗ Registry file not found. Run generate-registry.mjs first.');
  process.exit(1);
}

const registry = JSON.parse(readFileSync(REGISTRY_PATH, 'utf-8'));
const states = Object.values(registry);

let errors = 0;
let warnings = 0;

function error(msg) {
  console.error(`  ✗ ERROR: ${msg}`);
  errors++;
}

function warn(msg) {
  console.warn(`  ⚠ WARN: ${msg}`);
  warnings++;
}

console.log('Validating state data registry...\n');

const stateCount = states.filter(s => s.code !== 'DC').length;
if (stateCount !== 50) {
  error(`Expected 50 states, found ${stateCount}`);
}
if (registry.DC?.code !== 'DC' || registry.DC.schemaVersion !== 2 || registry.DC.slug !== 'district-of-columbia') {
  error('Missing or invalid District of Columbia guide');
}

for (const s of states) {
  console.log(`${s.code} ${s.name}:`);

  // Required fields
  if (!s.code) error(`${s.name}: missing code`);
  if (!s.name) error(`${s.code}: missing name`);
  if (!s.slug) error(`${s.code}: missing slug`);
  if (!s.agency) error(`${s.code}: missing agency`);
  if (!s.website) error(`${s.code}: missing website`);

  for (const key of ['llc', 'corporation']) {
    const filing = s.entities?.[key];
    if (!filing) continue;
    const fee = s.schemaVersion === 2 ? filing.fee?.amount : filing.fee;
    if (fee === null && s.schemaVersion === 2) continue;
    if (!Number.isFinite(fee) || fee < 0) error(`${s.code}: invalid ${key} fee`);
    else if (fee > 500) warn(`${s.code}: ${key} fee seems high: $${fee}`);
  }

  // Entity dissolution data
  if (!s.entities?.llc) {
    error(`${s.code}: missing LLC dissolution data`);
  } else {
    if (!s.entities.llc.formName) warn(`${s.code}: missing LLC form name`);
    if (s.entities.llc.fee === undefined || s.entities.llc.fee === null) warn(`${s.code}: missing LLC fee`);
    if (!s.entities.llc.steps || s.entities.llc.steps.length === 0) warn(`${s.code}: missing LLC dissolution steps`);
  }

  if (!s.entities?.corporation) {
    error(`${s.code}: missing corporation dissolution data`);
  } else {
    if (!s.entities.corporation.formName) warn(`${s.code}: missing corp form name`);
    if (s.entities.corporation.fee === undefined || s.entities.corporation.fee === null) warn(`${s.code}: missing corp fee`);
    if (!s.entities.corporation.steps || s.entities.corporation.steps.length === 0) warn(`${s.code}: missing corp dissolution steps`);
  }

  // Tax data
  if (!s.tax) {
    error(`${s.code}: missing tax data`);
  } else {
    if (s.tax.clearanceRequired === undefined) warn(`${s.code}: tax clearance requirement not specified`);
    if (!s.tax.taxAgency) warn(`${s.code}: missing tax agency name`);
  }

  // Timeline
  if (!s.timeline) {
    warn(`${s.code}: missing timeline data`);
  } else {
    if (!s.timeline.standardProcessingDays) warn(`${s.code}: missing processing time`);
  }

  // Requirements
  if (!s.requirements) {
    warn(`${s.code}: missing additional requirements`);
  }

  // Contact
  if (!s.phone) warn(`${s.code}: missing phone number`);

  // Slug format
  if (s.slug && !/^[a-z-]+$/.test(s.slug)) {
    error(`${s.code}: invalid slug format: "${s.slug}"`);
  }

  // URL format checks
  if (s.website && !s.website.startsWith('http')) warn(`${s.code}: website URL missing protocol: ${s.website}`);
}

console.log(`\n${'='.repeat(50)}`);
console.log(`Results: ${errors} errors, ${warnings} warnings`);
console.log(`States: ${stateCount}/50${registry.DC ? " + DC" : ""}`);

if (errors > 0) {
  console.log('\n✗ Validation FAILED');
  process.exit(1);
} else {
  console.log('\n✓ Validation PASSED');
}
