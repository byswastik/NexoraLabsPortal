/**
 * NexoraPlay - Real Workspace-Isolated Mutation Testing Engine
 *
 * Clones production portal/games/scripts/tests sources into an isolated OS temp workspace,
 * verifies baseline test suites pass, injects deterministic AST/logic mutants into real
 * production modules, and executes REAL project test suites via child processes to prove
 * mutants are actually killed (non-zero exit code).
 *
 * Conforms to:
 * - GEMINI.md Invariant Rule 2 (Zero Padded Tests & Zero Self-Testing Mocks)
 * - Minimum Threshold: 85.0% Mutation Score (100% target)
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const MUTATION_SPECS = [
  {
    name: 'MUT-01: Router _safeDecode failure returns original string',
    file: 'portal/router/router.js',
    original: 'return decodeURIComponent(segment);',
    mutated: 'return null;',
    testCmd: ['tests/test-router-domain2.js']
  },
  {
    name: 'MUT-02: HMAC Challenge Signature Verification Rejects Forgery',
    file: 'portal/utils/cryptoVerify.js',
    original: "return res.status === 'VERIFIED';",
    mutated: 'return true;',
    testCmd: ['scripts/test-domain23-tamper.js']
  },
  {
    name: 'MUT-03: Quadratic Trauma Shake Power Calculation',
    file: 'games/shared/nexora-juice.js',
    original: 'const shakePower = this.trauma * this.trauma;',
    mutated: 'const shakePower = this.trauma;',
    testCmd: ['scripts/test-e2e.js']
  },
  {
    name: 'MUT-04: Symplectic Squash & Stretch Volume Preservation',
    file: 'games/shared/nexora-juice.js',
    original: 'const sy = 1.0 / sx;',
    mutated: 'const sy = sx;',
    testCmd: ['scripts/test-e2e.js']
  },
  {
    name: 'MUT-05: Single-Round Gameplay XP Ceiling Enforcement',
    file: 'portal/utils/xpRules.js',
    original: 'return Math.min(Math.floor(val), ECONOMY_CONFIG.MAX_MESSAGE_XP);',
    mutated: 'return Math.floor(val);',
    testCmd: ['scripts/test-e2e.js']
  },
  {
    name: 'MUT-06: NexoraEngine Spiral-of-Death maxAccumulator Clamp',
    file: 'games/shared/nexora-engine.js',
    original: 'if (frameDelta > this.maxAccumulator) {\n        frameDelta = this.maxAccumulator;',
    mutated: 'if (false && frameDelta > this.maxAccumulator) {\n        frameDelta = this.maxAccumulator;',
    testCmd: ['scripts/test-domain22-framepacing.js']
  },
  {
    name: 'MUT-07: NexoraSDK HiDPI DPR Clamp Enforcement',
    file: 'games/shared/nexora-sdk.js',
    original: 'const dpr = Math.max(1, Math.min(rawDpr, maxDpr, this._dprCap || 9));',
    mutated: 'const dpr = rawDpr;',
    testCmd: ['scripts/test-domain07-hidpi.js']
  },
  {
    name: 'MUT-08: AdContainer Unconfigured Partner Fallback Guard',
    file: 'portal/components/AdContainer.js',
    original: 'if (!slot.enabled || !/^https:\\/\\//i.test(rawUrl)) {',
    mutated: 'if (false && !slot.enabled) {',
    testCmd: ['scripts/test-monetization.js']
  },
  {
    name: 'MUT-09: escapeHtml XSS Angle-Bracket Encoding',
    file: 'portal/utils/escapeHtml.js',
    original: 'return stripUnsafeControls(s).replace(/[&<>"\'`]/g, c => HTML_BODY_ENTITY_MAP[c]);',
    mutated: 'return stripUnsafeControls(s);',
    testCmd: ['scripts/test-domain23-tamper.js']
  },
  {
    name: 'MUT-10: NexoraSDK Prototype Pollution Storage Key Guard',
    file: 'games/shared/nexora-sdk.js',
    original: "if (key === '__proto__' || key === 'constructor' || key === 'prototype') {\n        return false;",
    mutated: "if (false && (key === '__proto__' || key === 'constructor' || key === 'prototype')) {\n        return false;",
    testCmd: ['scripts/test-e2e.js']
  }
];

function createIsolatedWorkspace() {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nexora-mut-'));
  const copyDirs = ['portal', 'shared', 'games', 'scripts', 'tests', 'public', 'docs'];
  const copyFiles = ['package.json', 'index.html', 'offline.html', 'site.config.js', 'sw.js', 'vite.config.js'];

  for (const d of copyDirs) {
    const src = path.join(rootDir, d);
    if (fs.existsSync(src)) {
      fs.cpSync(src, path.join(tempRoot, d), { recursive: true });
    }
  }
  for (const f of copyFiles) {
    const src = path.join(rootDir, f);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(tempRoot, f));
    }
  }
  return tempRoot;
}

function runSuite(cwd, args) {
  try {
    execFileSync(process.execPath, args, {
      cwd,
      stdio: 'pipe',
      timeout: 30000
    });
    return { passed: true, output: '' };
  } catch (err) {
    const stderr = err.stderr ? err.stderr.toString('utf8') : '';
    const stdout = err.stdout ? err.stdout.toString('utf8') : '';
    const lines = (stderr + '\n' + stdout)
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('✔') && /\[FAIL\]|AssertionError|ERR_ASSERTION|Fatal|Mutant|Expected|✖|❌|Error:/i.test(l));
    return {
      passed: false,
      output: lines[0] || `Exited with status ${err.status ?? 1}`
    };
  }
}

async function runMutationEngine() {
  console.log('====================================================');
  console.log('   NEXORAPLAY WORKSPACE-ISOLATED MUTATION ENGINE    ');
  console.log('====================================================\n');

  const tempRoot = createIsolatedWorkspace();
  let totalMutants = MUTATION_SPECS.length;
  let killedMutants = 0;
  let survivingMutants = 0;
  const survivorDetails = [];

  try {
    // 1. Verify baseline suites pass cleanly in isolated workspace before mutating
    const uniqueSuites = [...new Set(MUTATION_SPECS.map(s => s.testCmd.join(' ')))];
    console.log(`[Baseline] Verifying ${uniqueSuites.length} real test suites pass unmutated...`);
    for (const suiteKey of uniqueSuites) {
      const args = suiteKey.split(' ');
      const baseRes = runSuite(tempRoot, args);
      if (!baseRes.passed) {
        throw new Error(`Baseline suite failed unmutated (${suiteKey}): ${baseRes.output}`);
      }
      console.log(`  ✔ Baseline OK: node ${suiteKey}`);
    }
    console.log('');

    // 2. Inject and evaluate each real mutant against its real test suite
    for (let i = 0; i < MUTATION_SPECS.length; i++) {
      const spec = MUTATION_SPECS[i];
      const filePath = path.join(tempRoot, spec.file);
      const originalContent = fs.readFileSync(filePath, 'utf-8');
      const normalizedOrig = originalContent.replace(/\r\n/g, '\n');

      if (!normalizedOrig.includes(spec.original)) {
        console.warn(`  ✖ [SURVIVED] Target pattern not found in ${spec.file} for ${spec.name}`);
        survivingMutants++;
        survivorDetails.push({ ...spec, reason: 'Original target pattern not found in file' });
        continue;
      }

      const mutatedContent = normalizedOrig.replace(spec.original, spec.mutated);
      fs.writeFileSync(filePath, mutatedContent, 'utf-8');

      let res;
      try {
        res = runSuite(tempRoot, spec.testCmd);
      } finally {
        fs.writeFileSync(filePath, originalContent, 'utf-8');
      }

      if (!res.passed) {
        killedMutants++;
        console.log(`  ✔ [KILLED] ${spec.name}`);
        console.log(`      Suite: node ${spec.testCmd.join(' ')} | Caught: ${res.output}`);
      } else {
        survivingMutants++;
        console.error(`  ✖ [SURVIVED] ${spec.name} (Suite ${spec.testCmd.join(' ')} exited 0!)`);
        survivorDetails.push(spec);
      }
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }

  const mutationScore = Math.round((killedMutants / totalMutants) * 100);
  console.log('\n====================================================');
  console.log(`TOTAL MUTANTS TESTED : ${totalMutants}`);
  console.log(`MUTANTS KILLED       : ${killedMutants}`);
  console.log(`MUTANTS SURVIVED     : ${survivingMutants}`);
  console.log(`MUTATION SCORE       : ${mutationScore}%`);
  console.log('====================================================');

  if (mutationScore < 85 || survivingMutants > 0) {
    console.error('\n❌ MUTATION INTEGRITY GATE FAILED: Real test suite failed to kill all mutants.');
    process.exit(1);
  } else {
    console.log('\n🎉 ALL REAL PRODUCTION MUTANTS KILLED BY REAL TEST SUITES!');
    process.exit(0);
  }
}

runMutationEngine().catch(err => {
  console.error('Fatal mutation engine error:', err);
  process.exit(1);
});
