/**
 * Banners from the ad network set in MONETIZATION_CONFIG.bannerNetwork (banner sizes only: no
 * pop-ups, redirects or video). Each banner sits in its own sandboxed frame (/ad/frame/) with no
 * same-origin rights, so the network's script cannot read the page, storage or cookies, or move
 * the page anywhere; a click opens the ad in a new tab. Banners show only after the player allows
 * advertising in the consent prompt, and a booked sponsor always comes first.
 */

import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { escapeAttribute, escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

const KEY_RE = /^[A-Za-z0-9_-]{8,64}$/;
const SIZES = { '728x90': true, '300x250': true, '320x50': true };

/** The network's unit for `slot` ('leaderboard', 'rectangle', 'mobile') when it is filled in. */
export function networkUnit(slot, config = MONETIZATION_CONFIG) {
  const unit = config?.bannerNetwork?.units?.[slot];
  if (!unit || !config.enabled) return null;
  const key = String(unit.key || '').trim();
  const width = Number(unit.width);
  const height = Number(unit.height);
  let src = String(unit.src || '').trim();
  if (!KEY_RE.test(key) || !SIZES[`${width}x${height}`]) return null;
  if (src.startsWith('//')) src = `https:${src}`;
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    src = url.href;
  } catch (_) {
    return null;
  }
  return { key, width, height, src };
}

/** True once any network unit is filled in (the consent prompt then asks about advertising). */
export function hasBannerNetwork(config = MONETIZATION_CONFIG) {
  return ['leaderboard', 'rectangle', 'mobile'].some(s => networkUnit(s, config));
}

function advertisingAllowed() {
  try {
    return Boolean(typeof window !== 'undefined' && window.NexoraConsent && window.NexoraConsent.hasConsent('advertising'));
  } catch (_) {
    return false;
  }
}

/** The unit to show for `slot` now: filled in and allowed by the player, or null. */
export function liveNetworkUnit(slot, { config = MONETIZATION_CONFIG, allowed = advertisingAllowed() } = {}) {
  return allowed ? networkUnit(slot, config) : null;
}

/** The sandboxed frame for one unit, with a small "Ad" label so it never passes for content. */
export function renderNetworkBanner(unit) {
  if (!unit) return '';
  const hash = `k=${encodeURIComponent(unit.key)}&w=${unit.width}&h=${unit.height}&s=${encodeURIComponent(unit.src)}`;
  const label = i18n.t('player.ad_label');
  return `
    <div class="network-banner" data-size="${unit.width}x${unit.height}">
      <span class="network-banner-label">${escapeHtml(label)}</span>
      <iframe class="network-banner-frame" src="/ad/frame/#${escapeAttribute(hash)}" width="${unit.width}" height="${unit.height}"
        title="${escapeAttribute(label)}" loading="lazy" scrolling="no" referrerpolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>
    </div>`;
}
