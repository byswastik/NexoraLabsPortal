#!/usr/bin/env node
/**
 * One-time Cloudflare setup for NexoraPlay, run on your own computer from the repo root.
 *
 *   npx wrangler login          (opens the browser; sign in to your Cloudflare account)
 *   npm run setup:cloudflare
 *
 * What it does, in order (safe to run again; finished steps are skipped):
 *   1. Creates the free D1 database `nexoraplay-db` if it does not exist yet.
 *   2. Writes its id into wrangler.toml.
 *   3. Applies every SQL migration in migrations/ to it.
 *   4. Offers to commit and push wrangler.toml (the database id is not a secret).
 *   5. Once the Pages project `nexoraplay` exists, sets its secrets RUN_HMAC_SECRET,
 *      RATE_LIMIT_SALT, ADMIN_TOKEN (random values) and VITE_PUBLIC_CONTACT_EMAIL (asks you).
 *      The values are kept in .secrets/cloudflare-setup.json (gitignored) so a rerun reuses
 *      them. Your admin token for /admin is in .secrets/nexora-admin-token.txt.
 *
 * It never prints a secret. It spends no money: D1 and Pages are on Cloudflare's free plan.
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJECT = 'nexoraplay';
const DB_NAME = 'nexoraplay-db';
const TOML_PATH = path.join(ROOT, 'wrangler.toml');
const SECRETS_DIR = path.join(ROOT, '.secrets');
const STATE_PATH = path.join(SECRETS_DIR, 'cloudflare-setup.json');
const ADMIN_TOKEN_PATH = path.join(SECRETS_DIR, 'nexora-admin-token.txt');
const PLACEHOLDER_ID = '00000000-0000-0000-0000-000000000000';
const isWindows = process.platform === 'win32';

function wrangler(args, { input, capture = false } = {}) {
  const res = spawnSync('npx', ['--yes', 'wrangler', ...args], {
    cwd: ROOT,
    input,
    encoding: 'utf8',
    shell: isWindows,
    stdio: capture || input !== undefined ? ['pipe', 'pipe', 'pipe'] : 'inherit',
    env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }
  });
  return { ok: res.status === 0, stdout: res.stdout || '', stderr: res.stderr || '' };
}

function step(n, text) {
  console.log(`\n[${n}/5] ${text}`);
}

function fail(text) {
  console.error(`\nStopped: ${text}`);
  process.exit(1);
}

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')); } catch (_) { return {}; }
}

function writeState(state) {
  fs.mkdirSync(SECRETS_DIR, { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n', { mode: 0o600 });
}

export function setDatabaseId(toml, id) {
  return toml.replace(/(database_name\s*=\s*"nexoraplay-db"\s*\r?\n\s*database_id\s*=\s*")[^"]*(")/, `$1${id}$2`);
}

export function findDatabaseId(listJson, name = DB_NAME) {
  let rows;
  try { rows = JSON.parse(listJson); } catch (_) { return null; }
  if (!Array.isArray(rows)) return null;
  const row = rows.find((r) => r && r.name === name);
  const id = row && (row.uuid || row.database_id || row.id);
  return typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

async function main() {
  console.log('NexoraPlay one-time Cloudflare setup');

  const who = wrangler(['whoami'], { capture: true });
  if (!who.ok || /not authenticated|You are not logged in/i.test(who.stdout + who.stderr)) {
    fail('Wrangler is not signed in. Run `npx wrangler login` first, then run this again.');
  }

  step(1, `Finding or creating the D1 database ${DB_NAME}`);
  let list = wrangler(['d1', 'list', '--json'], { capture: true });
  let dbId = list.ok ? findDatabaseId(list.stdout) : null;
  if (!dbId) {
    const created = wrangler(['d1', 'create', DB_NAME]);
    if (!created.ok) fail('Cloudflare did not create the database. Read the message above.');
    list = wrangler(['d1', 'list', '--json'], { capture: true });
    dbId = list.ok ? findDatabaseId(list.stdout) : null;
  }
  if (!dbId) fail(`Could not read the id of ${DB_NAME}. Run \`npx wrangler d1 list\` and check it exists.`);
  console.log(`Database ready: ${DB_NAME}`);

  step(2, 'Writing the database id into wrangler.toml');
  const toml = fs.readFileSync(TOML_PATH, 'utf8');
  const updated = setDatabaseId(toml, dbId);
  if (updated === toml && !toml.includes(dbId)) fail('Could not find database_id in wrangler.toml.');
  fs.writeFileSync(TOML_PATH, updated);
  const tomlChanged = updated !== toml;
  console.log(tomlChanged ? 'wrangler.toml updated.' : 'wrangler.toml already had this id.');

  step(3, 'Applying the database migrations (answer "y" if Wrangler asks)');
  const migrated = wrangler(['d1', 'migrations', 'apply', DB_NAME, '--remote']);
  if (!migrated.ok) fail('Migrations did not finish. Read the message above, then run this again.');

  step(4, 'Sending wrangler.toml to GitHub so Cloudflare builds with this database');
  if (!tomlChanged) {
    console.log('Already sent.');
  } else {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = (await rl.question('Commit and push wrangler.toml to main now? [y/N] ')).trim().toLowerCase();
    rl.close();
    if (answer !== 'y' && answer !== 'yes') {
      fail('Skipped. Commit and push wrangler.toml yourself, then run this again.');
    }
    const git = (args) => spawnSync('git', args, { cwd: ROOT, stdio: 'inherit', shell: isWindows }).status === 0;
    if (!git(['add', 'wrangler.toml']) || !git(['commit', '-m', 'Connect the production D1 database']) || !git(['push'])) {
      fail('Git could not commit or push. Commit and push wrangler.toml yourself, then run this again.');
    }
  }

  step(5, `Setting the secrets on the Pages project ${PROJECT}`);
  const projects = wrangler(['pages', 'project', 'list'], { capture: true });
  if (!projects.ok || !new RegExp(`(^|[^a-z0-9-])${PROJECT}([^a-z0-9-]|$)`, 'm').test(projects.stdout)) {
    console.log(`\nThe Pages project "${PROJECT}" does not exist yet.`);
    console.log('Create it in the Cloudflare dashboard (step 3 of docs/deployment-guide.md), then run');
    console.log('`npm run setup:cloudflare` again to finish. Everything done so far is kept.');
    return;
  }
  const state = readState();
  state.RUN_HMAC_SECRET ||= crypto.randomBytes(32).toString('hex');
  state.RATE_LIMIT_SALT ||= crypto.randomBytes(32).toString('hex');
  state.ADMIN_TOKEN ||= crypto.randomBytes(24).toString('base64url');
  if (!state.VITE_PUBLIC_CONTACT_EMAIL) {
    let email = (process.env.VITE_PUBLIC_CONTACT_EMAIL || '').trim();
    if (!email) {
      const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      email = (await rl.question('Public contact email shown on the site (support, privacy, takedowns): ')).trim();
      rl.close();
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('That does not look like an email address.');
    state.VITE_PUBLIC_CONTACT_EMAIL = email;
  }
  writeState(state);
  fs.writeFileSync(ADMIN_TOKEN_PATH, state.ADMIN_TOKEN + '\n', { mode: 0o600 });

  for (const name of ['RUN_HMAC_SECRET', 'RATE_LIMIT_SALT', 'ADMIN_TOKEN', 'VITE_PUBLIC_CONTACT_EMAIL']) {
    const put = wrangler(['pages', 'secret', 'put', name, '--project-name', PROJECT], { input: state[name] + '\n' });
    if (!put.ok) {
      const msg = (put.stderr || put.stdout).split('\n').filter(Boolean).slice(-3).join('\n');
      fail(`Could not set ${name}.\n${msg}`);
    }
    console.log(`Set ${name}`);
  }
  console.log(`Your /admin token is saved in ${path.relative(ROOT, ADMIN_TOKEN_PATH)} (never commit it).`);
  console.log('\nLast step: in the Cloudflare dashboard open the nexoraplay project, go to Deployments,');
  console.log('and press "Retry deployment" on the newest one so the site is built with these secrets.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => fail(err && err.message ? err.message : String(err)));
}
