/**
 * Sponsor banner suite: the campaign picker, the banner markup, `/api/sponsor/*`,
 * the admin report and the prerendered /advertise page. No network, no browser.
 */

import assert from 'node:assert/strict';
import {
  HOUSE_CAMPAIGN,
  SPONSOR_CAMPAIGNS,
  campaignHref,
  isCampaignLive,
  knownCampaignIds,
  pickCampaign
} from '../shared/sponsor-campaigns.js';
import { renderSponsorMarkup } from '../portal/components/SponsorSlot.js';
import { onRequest as sponsorRoute, VIEW_SAMPLE } from '../functions/api/sponsor/[[path]].js';
import { onRequest as adminRoute } from '../functions/api/admin/[[path]].js';
import { onRequestGet as advertiseGet } from '../functions/advertise.js';
import { createEdgeCache, createSqliteD1 } from './lib/edge-test-harness.js';

const ORIGIN = 'https://nexoraplay.pages.dev';
const ADMIN_TOKEN = 'admin-token-for-tests-0123456789abcdef';
let passed = 0;
async function check(name, fn) {
  await fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

const NOW = Date.parse('2026-12-20T12:00:00Z');
const SPONSOR = { id: 'acme-dec', kind: 'sponsor', title: 'Acme <b>', subtext: 'x', cta: 'Go', url: 'https://acme.example/play', placements: ['game-below'], start: '2026-12-18', end: '2027-01-01' };
const AFFILIATE = { id: 'aff-one', kind: 'affiliate', title: 'Aff', cta: 'Get', url: 'https://aff.example/?ref=1', placements: ['game-below', 'gallery-tile'] };

await check('campaigns: only https links (or the house page) and the dates they run count as live', () => {
  assert.equal(isCampaignLive(SPONSOR, NOW), true);
  assert.equal(isCampaignLive(SPONSOR, Date.parse('2026-12-17T23:59:59Z')), false);
  assert.equal(isCampaignLive(SPONSOR, Date.parse('2027-01-01T00:00:00Z')), false);
  assert.equal(isCampaignLive({ ...SPONSOR, url: 'http://acme.example' }, NOW), false);
  assert.equal(isCampaignLive({ ...SPONSOR, url: 'javascript:alert(1)' }, NOW), false);
  assert.equal(isCampaignLive({ ...SPONSOR, id: 'Bad Id' }, NOW), false);
  assert.equal(isCampaignLive(HOUSE_CAMPAIGN, NOW), true);
});

await check('campaigns: the shipped Opera GX entry stays hidden until a link is pasted', () => {
  const opera = SPONSOR_CAMPAIGNS.find(c => c.id === 'opera-gx');
  assert.ok(opera);
  assert.equal(isCampaignLive(opera, NOW), opera.url ? true : false);
  if (!opera.url) assert.equal(pickCampaign('game-below', { now: NOW }).id, HOUSE_CAMPAIGN.id);
});

await check('picker: a paid sponsor wins, then an affiliate, then the house banner', () => {
  assert.equal(pickCampaign('game-below', { now: NOW, campaigns: [AFFILIATE, SPONSOR] }).id, 'acme-dec');
  assert.equal(pickCampaign('gallery-tile', { now: NOW, campaigns: [AFFILIATE, SPONSOR] }).id, 'aff-one');
  assert.equal(pickCampaign('game-below', { now: Date.parse('2027-02-01T00:00:00Z'), campaigns: [AFFILIATE, SPONSOR] }).id, 'aff-one');
  assert.equal(pickCampaign('game-below', { now: NOW, campaigns: [] }).id, HOUSE_CAMPAIGN.id);
  assert.equal(pickCampaign('nowhere', { now: NOW, campaigns: [] }), null);
});

await check('links carry utm tags and keep the sponsor\'s own', () => {
  const href = new URL(campaignHref(AFFILIATE, 'game-below'));
  assert.equal(href.searchParams.get('ref'), '1');
  assert.equal(href.searchParams.get('utm_source'), 'nexoraplay');
  assert.equal(href.searchParams.get('utm_campaign'), 'aff-one');
  assert.equal(href.searchParams.get('utm_content'), 'game-below');
  assert.equal(campaignHref(HOUSE_CAMPAIGN, 'game-below'), '/advertise');
});

await check('banner markup: labelled Sponsored, rel=sponsored, escaped, no inline style', () => {
  const html = renderSponsorMarkup(SPONSOR, 'game-below');
  assert.match(html, />Sponsored</);
  assert.match(html, /rel="sponsored noopener noreferrer"/);
  assert.match(html, /target="_blank"/);
  assert.ok(!html.includes('<b>'));
  assert.ok(!/\bstyle=/.test(html));
  const tile = renderSponsorMarkup(SPONSOR, 'gallery-tile', { variant: 'tile' });
  assert.match(tile, /class="sponsor-tile"/);
  const house = renderSponsorMarkup(HOUSE_CAMPAIGN, 'game-below');
  assert.match(house, /href="\/advertise"/);
  assert.ok(!house.includes('rel="sponsored'));
  assert.equal(renderSponsorMarkup({ ...SPONSOR, url: 'not a url' }, 'game-below'), '');
  const img = renderSponsorMarkup({ ...SPONSOR, image: { wide: 'https://evil.example/x.png' } }, 'game-below');
  assert.ok(!img.includes('evil.example'));
});

let env;
function fresh() {
  env = { DB: createSqliteD1(), EDGE_CACHE: createEdgeCache(), RATE_LIMIT_SALT: 'salt-sponsor-tests', RUN_HMAC_SECRET: 'run-sponsor-tests', ADMIN_TOKEN };
}
function ev(body, { origin = ORIGIN, ip = '198.51.100.9' } = {}) {
  const headers = { 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' };
  if (origin) headers.Origin = origin;
  return { request: new Request(`${ORIGIN}/api/sponsor/event`, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }), env, params: { path: ['event'] }, waitUntil() {} };
}
function get(pathParts, headers = {}) {
  return { request: new Request(`${ORIGIN}/api/sponsor/${pathParts.join('/')}`, { headers }), env, params: { path: pathParts }, waitUntil() {} };
}

await check('events: real ids are counted, views scaled by the sample, clicks one by one', async () => {
  fresh();
  const id = HOUSE_CAMPAIGN.id;
  assert.equal((await sponsorRoute(ev({ campaign: id, placement: 'game-below', type: 'view' }))).status, 202);
  assert.equal((await sponsorRoute(ev({ campaign: id, placement: 'game-below', type: 'click' }))).status, 202);
  assert.equal((await sponsorRoute(ev({ campaign: id, placement: 'gallery-tile', type: 'view' }))).status, 202);
  const stats = await (await sponsorRoute(get(['stats']))).json();
  assert.equal(stats.bannerViews, VIEW_SAMPLE * 2);
  assert.equal(stats.bannerClicks, 1);
});

await check('events: unknown ids, placements, types, other sites and junk are refused', async () => {
  fresh();
  assert.equal((await sponsorRoute(ev({ campaign: 'made-up', placement: 'game-below', type: 'view' }))).status, 400);
  assert.equal((await sponsorRoute(ev({ campaign: HOUSE_CAMPAIGN.id, placement: 'popup', type: 'view' }))).status, 400);
  assert.equal((await sponsorRoute(ev({ campaign: HOUSE_CAMPAIGN.id, placement: 'game-below', type: 'hover' }))).status, 400);
  assert.equal((await sponsorRoute(ev({ campaign: HOUSE_CAMPAIGN.id, placement: 'game-below', type: 'view' }, { origin: 'https://evil.example' }))).status, 403);
  assert.equal((await sponsorRoute(ev('{nope'))).status, 400);
  assert.equal((await sponsorRoute(ev('x'.repeat(2000)))).status, 413);
  const stats = await (await sponsorRoute(get(['stats']))).json();
  assert.equal(stats.bannerViews, 0);
});

await check('events: one address can\'t pump the numbers past the hourly limit', async () => {
  fresh();
  for (let i = 0; i < 260; i++) await sponsorRoute(ev({ campaign: HOUSE_CAMPAIGN.id, placement: 'game-below', type: 'click' }, { ip: '203.0.113.77' }));
  const stats = await (await sponsorRoute(get(['stats']))).json();
  assert.ok(stats.bannerClicks <= 240, `clicks ${stats.bannerClicks}`);
});

await check('admin report: per campaign by day, only with the admin token', async () => {
  fresh();
  for (const id of knownCampaignIds()) await sponsorRoute(ev({ campaign: id, placement: 'game-below', type: 'click' }));
  const noAuth = await adminRoute({ request: new Request(`${ORIGIN}/api/admin/sponsors`), env, params: { path: ['sponsors'] } });
  assert.equal(noAuth.status, 401);
  const auth = { Authorization: `Bearer ${ADMIN_TOKEN}` };
  const all = await (await adminRoute({ request: new Request(`${ORIGIN}/api/admin/sponsors`, { headers: auth }), env, params: { path: ['sponsors'] } })).json();
  assert.ok(all.rows.some(r => r.campaign === HOUSE_CAMPAIGN.id && r.clicks === 1));
  const one = await (await adminRoute({ request: new Request(`${ORIGIN}/api/admin/sponsors?campaign=${HOUSE_CAMPAIGN.id}`, { headers: auth }), env, params: { path: ['sponsors'] } })).json();
  assert.equal(one.rows.length, 1);
  assert.match(one.rows[0].day, /^\d{4}-\d{2}-\d{2}$/);
  const bad = await adminRoute({ request: new Request(`${ORIGIN}/api/admin/sponsors?campaign=DROP%20TABLE`, { headers: auth }), env, params: { path: ['sponsors'] } });
  assert.equal(bad.status, 400);
});

await check('/advertise is prerendered with its own title, words and no home content', async () => {
  fresh();
  const shell = '<!doctype html><html><head><title>Home</title><meta name="description" content="home"><link rel="canonical" href="x"></head><body><div id="app-viewport-mount" tabindex="-1"><section class="home-hero">HOME HERO</section></div><div id="portal-footer-mount"></div></body></html>';
  env.ASSETS = { fetch: async () => new Response(shell, { status: 200, headers: { 'Content-Type': 'text/html' } }) };
  await sponsorRoute(ev({ campaign: HOUSE_CAMPAIGN.id, placement: 'game-below', type: 'view' }));
  const res = await advertiseGet({ request: new Request(`${ORIGIN}/advertise`), env, waitUntil() {} });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<title>Advertise on NexoraPlay/);
  assert.match(html, /<h1 class="advertise-title">Advertise on NexoraPlay<\/h1>/);
  assert.match(html, /No video, no sound/);
  assert.match(html, /seen 10 times/);
  assert.ok(!html.includes('HOME HERO'));
  assert.ok(html.includes('portal-footer-mount'));
});

console.log(`\nSponsor suite: ${passed} passed`);
