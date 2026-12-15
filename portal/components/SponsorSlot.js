/**
 * Sponsor banner: one plain, labelled link from shared/sponsor-campaigns.js.
 *
 * No third-party script, no cookie, no visitor id. The only thing sent anywhere is a count to our
 * own /api/sponsor/event: 1 in VIEW_SAMPLE views (seen at least half on screen for a second) and
 * every click, so a sponsor can be told how many people saw and clicked their banner.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { pickCampaign, campaignHref } from '../../shared/sponsor-campaigns.js';

const VIEW_SAMPLE = 10;
const EVENT_URL = '/api/sponsor/event';

function sendEvent(campaign, placement, type) {
  try {
    const body = JSON.stringify({ campaign, placement, type });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const ok = navigator.sendBeacon(EVENT_URL, new Blob([body], { type: 'application/json' }));
      if (ok) return;
    }
    if (typeof fetch === 'function') {
      fetch(EVENT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin' }).catch(() => {});
    }
  } catch (_) {}
}

function iconSvg(size) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="M12 2l2.4 7.4h7.6l-6.15 4.47 2.35 7.43L12 16.84 5.8 21.3l2.35-7.43L2 9.4h7.6L12 2z"/></svg>`;
}

function safeImagePath(p) {
  return typeof p === 'string' && /^\/assets\/sponsors\/[a-z0-9-]+\.(?:webp|png|jpg)$/.test(p) ? p : '';
}

/**
 * Markup for one campaign. `variant` is 'banner' (728x90 / 320x50 strip) or 'tile' (a card in a
 * game grid). Returns '' when the campaign has no usable link.
 */
export function renderSponsorMarkup(campaign, placement, { variant = 'banner', isMobile = false } = {}) {
  if (!campaign) return '';
  const href = campaignHref(campaign, placement);
  if (!href) return '';
  const isHouse = campaign.kind === 'house';
  const rel = isHouse ? '' : ' target="_blank" rel="sponsored noopener noreferrer"';
  const label = isHouse ? 'Your banner here' : 'Sponsored';
  const title = escapeHtml(campaign.title || '');
  const subtext = escapeHtml(campaign.subtext || '');
  const cta = escapeHtml(campaign.cta || 'Visit');
  const img = campaign.image ? safeImagePath(isMobile ? campaign.image.phone : campaign.image.wide) : '';
  const data = `data-sponsor-id="${escapeAttribute(campaign.id)}" data-sponsor-placement="${escapeAttribute(placement)}"`;

  if (variant === 'tile') {
    return `
      <a href="${escapeAttribute(href)}"${rel} class="sponsor-tile${isHouse ? ' sponsor-tile--house' : ''}" ${data}>
        <span class="sponsor-label">${label}</span>
        <span class="sponsor-tile-title">${title}</span>
        <span class="sponsor-tile-subtext">${subtext}</span>
        <span class="sponsor-tile-cta">${cta}</span>
      </a>`;
  }

  if (img) {
    return `
      <a href="${escapeAttribute(href)}"${rel} class="nexora-partner-slot sponsor-banner sponsor-banner--image" ${data} aria-label="${title}">
        <img class="sponsor-banner-img" src="${escapeAttribute(img)}" alt="${title}" width="${isMobile ? 320 : 728}" height="${isMobile ? 50 : 90}" loading="lazy" decoding="async">
        <span class="sponsor-label sponsor-label--over">${label}</span>
      </a>`;
  }

  return `
    <a href="${escapeAttribute(href)}"${rel} class="nexora-partner-slot sponsor-banner${isHouse ? ' sponsor-banner--house' : ''}" ${data}>
      <div class="nexora-slot-main">
        <div class="nexora-slot-icon nexora-slot-icon--partner">${iconSvg(isMobile ? 16 : 20)}</div>
        <div class="nexora-slot-copy">
          <span class="sponsor-label">${label}</span>
          <span class="nexora-slot-title">${title}</span>
          ${isMobile ? '' : `<span class="nexora-slot-subtext">${subtext}</span>`}
        </div>
      </div>
      <span class="nexora-slot-cta">${cta}</span>
    </a>`;
}

/** Counts a view once the banner has been at least half visible for one second (sampled). */
export function trackSponsorElement(el, { rand = Math.random } = {}) {
  if (!el || el.dataset.sponsorTracked) return;
  el.dataset.sponsorTracked = '1';
  const id = el.dataset.sponsorId;
  const placement = el.dataset.sponsorPlacement;
  if (!id || !placement) return;
  el.addEventListener('click', () => sendEvent(id, placement, 'click'));
  if (rand() >= 1 / VIEW_SAMPLE) return;
  if (typeof IntersectionObserver !== 'function') return;
  let timer = null;
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        if (!timer) {
          timer = setTimeout(() => {
            sendEvent(id, placement, 'view');
            io.disconnect();
          }, 1000);
        }
      } else if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }
  }, { threshold: [0, 0.5, 1] });
  io.observe(el);
}

/**
 * True when a real sponsor or affiliate is booked for `placement`. Player pages show a banner only
 * then: the house banner that sells the slot stays on /advertise, so players never see a
 * "your banner here" placeholder under a game.
 */
export function hasLiveBanner(placement) {
  const c = pickCampaign(placement);
  return Boolean(c && c.kind !== 'house' && campaignHref(c, placement));
}

/** Puts the right banner for `placement` into `container` and starts counting. */
export function mountSponsorSlot(container, placement, { variant = 'banner', isMobile } = {}) {
  if (!container) return null;
  const mobile = isMobile !== undefined ? isMobile : (typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const campaign = pickCampaign(placement);
  const markup = renderSponsorMarkup(campaign, placement, { variant, isMobile: mobile });
  if (!markup) {
    container.innerHTML = '';
    return null;
  }
  container.innerHTML = markup;
  if (typeof container.querySelector === 'function') trackSponsorElement(container.querySelector('[data-sponsor-id]'));
  return campaign;
}
