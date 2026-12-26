/**
 * One place that knows what a category or tag page shows: its games, its words in the current
 * language and its structured data. The pages in the browser (Category.js, Tag.js) and the ones
 * built ahead of time (scripts/generate-seo.js) both read it, so they cannot tell different stories.
 */

import { playPath, SMALL_GAMES } from './small-games.js';
import { GAMES_DATABASE } from './games-db.js';
import { SITE_CONFIG } from '../../site.config.js';
import { i18n } from '../utils/i18n.js';
import { isLiveGame } from '../components/liveGames.js';

export const CATEGORY_IDS = ['arcade', 'action', 'puzzle', 'racing', '2-player'];

const hasTag = (game, tag) => (game.tags || []).some(t => String(t).toLowerCase() === tag);

/** A written text, or null when nobody wrote one for this name (an address someone made up). */
function text(key, params) {
  const value = i18n.t(key, params);
  return typeof value === 'string' && value !== key ? value : null;
}

export function categoryLabel(id) {
  return id === '2-player' ? i18n.t('navigation.two_player') : text(`common.categories.${id}`) || id;
}

export function tagLabel(id) {
  return text(`tag_names.${id}`) || id;
}

/**
 * @param {'category'|'tag'} kind
 * @param {string} rawId
 * @returns {{ kind: string, id: string, games: Object[], name: string, title: string, about: string, seoTitle: string, seoDesc: string }}
 */
export function listingOf(kind, rawId) {
  const id = String(rawId || '').toLowerCase().trim();
  const site = SITE_CONFIG.name;
  const isCategory = kind === 'category';
  const games = GAMES_DATABASE.filter(game => {
    if (!isCategory) return hasTag(game, id);
    if (id === '2-player') return hasTag(game, id) || Number(game.players) >= 2 || isLiveGame(game.id); // on one screen, or over a link
    return String(game.category || '').toLowerCase() === id;
  });
  const name = isCategory ? categoryLabel(id) : tagLabel(id);
  const title = id === '2-player' ? i18n.t('pages.two_player_title')
    : isCategory ? i18n.t('pages.category_title', { cat: name }) : i18n.t('pages.tag_title', { tag: name });
  const about = text(`tag_about.${id}`) || '';
  return {
    kind, id, games, name, title, about,
    seoTitle: isCategory ? i18n.t('seo.category_title', { cat: name, site }) : i18n.t('seo.tag_title', { tag: name, site }),
    seoDesc: `${about} ${i18n.t('seo.listing_free')}`.trim()
  };
}

/** All the small games, as the page /mini shows them. */
export function smallListing() {
  const count = SMALL_GAMES.length, about = i18n.t('pages.mini_text');
  return { kind: 'mini', id: '', games: SMALL_GAMES, title: i18n.t('pages.mini_all'), seoTitle: i18n.t('pages.mini_seo', { count }), seoDesc: about };
}

/** The page's structured data (schema.org), with every address in the page's own language. */
export function listingSchema(listing, locale = i18n.getLocale()) {
  const base = locale === 'en' ? SITE_CONFIG.url : `${SITE_CONFIG.url}/${locale}`;
  const canonical = `${base}/${listing.kind}${listing.id ? `/${listing.id}` : ''}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${canonical}#${listing.kind}`,
        name: listing.seoTitle,
        description: listing.seoDesc,
        url: canonical,
        inLanguage: locale,
        numberOfItems: listing.games.length,
        isPartOf: { '@type': 'WebSite', name: SITE_CONFIG.name, url: SITE_CONFIG.url }
      },
      {
        '@type': 'ItemList',
        '@id': `${canonical}#itemlist`,
        name: listing.title,
        itemListElement: listing.games.slice(0, 24).map((game, i) => ({
          '@type': 'ListItem', position: i + 1, name: game.title, url: `${base}${playPath(game.id)}`
        }))
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: i18n.t('seo.breadcrumb_home'), item: locale === 'en' ? `${base}/` : base },
          { '@type': 'ListItem', position: 2, name: listing.title, item: canonical }
        ]
      }
    ]
  };
}
