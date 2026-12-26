/**
 * Sponsor banners: the one place to add a paid sponsor or an affiliate link.
 *
 * NexoraPlay shows no video ads, no pop-ups and no third-party ad scripts. A sponsor banner is a
 * plain link (with an optional picture we host under /assets/sponsors/) that is always labelled
 * "Sponsored" and opens in a new tab with rel="sponsored". Nothing about the player is sent to the
 * sponsor; the link carries only utm tags so the sponsor can count visits in their own analytics.
 *
 * The browser picks a banner from here, and the server uses the same list to accept view and click
 * counts only for real campaign ids (see functions/api/sponsor).
 *
 * To add a sponsor:
 *   1. Add an entry to SPONSOR_CAMPAIGNS with a short id (a-z, 0-9, dashes), the words, the https
 *      link, the placements, and the dates it runs (start inclusive, end exclusive, UTC).
 *   2. Optional picture: put a 728x90 (wide) and a 320x50 (phone) WebP in public/assets/sponsors/.
 *      Those are the sizes the slot draws (see components/SponsorSlot.js and the Advertise page).
 *   3. Deploy. Views and clicks per day show at /api/admin/sponsors?campaign=<id> with the admin token,
 *      so you can send the sponsor a report.
 *
 * Affiliates (Opera GX, creator tools) are campaigns too, with kind 'affiliate'. They run when no
 * paid sponsor is booked for a placement, and need the link from the affiliate program.
 */

// 'jam-page' is the weekly theme page (/jam). It has no house banner: with nothing booked it shows none.
export const SPONSOR_PLACEMENTS = Object.freeze(['game-below', 'gallery-tile', 'jam-page']);

export const SPONSOR_ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;

/** The house banner shown when nothing is booked: it sells the slot itself. */
export const HOUSE_CAMPAIGN = Object.freeze({
  id: 'house-advertise',
  kind: 'house',
  title: 'Put your game, tool or brand here',
  subtext: 'One banner, no video, no pop-ups. Seen by people who play and make AI games.',
  cta: 'Advertise',
  url: '/advertise',
  placements: ['game-below', 'gallery-tile']
});

export const SPONSOR_CAMPAIGNS = Object.freeze([
  // Paid sponsors (kind 'sponsor') win over affiliates for the dates they run. Example:
  // {
  //   id: 'acme-dec-2026',
  //   kind: 'sponsor',
  //   title: 'Acme Engine: ship your AI game to Steam',
  //   subtext: 'Free export for NexoraPlay creators this month.',
  //   cta: 'Try it',
  //   url: 'https://example.com/nexora',
  //   image: { wide: '/assets/sponsors/acme-728x90.webp', phone: '/assets/sponsors/acme-320x50.webp' },
  //   placements: ['game-below', 'gallery-tile'],
  //   start: '2026-12-20',
  //   end: '2027-01-20',
  //   weight: 1
  // },
  {
    id: 'opera-gx',
    kind: 'affiliate',
    title: 'Opera GX, the browser built for gamers',
    subtext: 'Free. Limits how much memory and CPU your tabs use, so games run smoother.',
    cta: 'Get Opera GX',
    // Paste the tracking link from the Opera GX affiliate program here. Left empty, it never shows.
    url: '',
    placements: ['game-below'],
    weight: 1
  }
]);

function dayMs(iso) {
  if (!iso) return null;
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(t) ? t : null;
}

/** True when a campaign is well formed, has a usable link, and runs at `now`. */
export function isCampaignLive(c, now = Date.now()) {
  if (!c || !SPONSOR_ID_RE.test(String(c.id || ''))) return false;
  const url = String(c.url || '');
  if (c.kind === 'house') {
    if (!url.startsWith('/')) return false;
  } else if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) {
    return false;
  }
  const start = dayMs(c.start);
  const end = dayMs(c.end);
  if (start !== null && now < start) return false;
  if (end !== null && now >= end) return false;
  return true;
}

/** Every id the server may count: live or not, so late beacons from yesterday still land. */
export function knownCampaignIds() {
  return new Set([HOUSE_CAMPAIGN.id, ...SPONSOR_CAMPAIGNS.map(c => c.id).filter(id => SPONSOR_ID_RE.test(id))]);
}

/**
 * Picks the banner for a placement: a live paid sponsor first, then a live affiliate, then the
 * house banner. Ties are broken by weight with `rand` (0..1), so tests can pass a fixed value.
 */
export function pickCampaign(placement, { now = Date.now(), rand = Math.random(), campaigns = SPONSOR_CAMPAIGNS } = {}) {
  const live = campaigns.filter(c => isCampaignLive(c, now) && Array.isArray(c.placements) && c.placements.includes(placement));
  for (const kind of ['sponsor', 'affiliate']) {
    const pool = live.filter(c => c.kind === kind);
    if (!pool.length) continue;
    const total = pool.reduce((s, c) => s + Math.max(0.0001, Number(c.weight) || 1), 0);
    let roll = Math.min(0.999999, Math.max(0, rand)) * total;
    for (const c of pool) {
      roll -= Math.max(0.0001, Number(c.weight) || 1);
      if (roll < 0) return c;
    }
    return pool[pool.length - 1];
  }
  return HOUSE_CAMPAIGN.placements.includes(placement) ? HOUSE_CAMPAIGN : null;
}

/** The outgoing link with utm tags, so the sponsor can see visits from NexoraPlay. */
export function campaignHref(c, placement) {
  if (c.kind === 'house') return c.url;
  try {
    const u = new URL(c.url);
    if (!u.searchParams.has('utm_source')) u.searchParams.set('utm_source', 'nexoraplay');
    if (!u.searchParams.has('utm_medium')) u.searchParams.set('utm_medium', 'banner');
    if (!u.searchParams.has('utm_campaign')) u.searchParams.set('utm_campaign', c.id);
    if (!u.searchParams.has('utm_content')) u.searchParams.set('utm_content', placement);
    return u.toString();
  } catch (_) {
    return '';
  }
}
