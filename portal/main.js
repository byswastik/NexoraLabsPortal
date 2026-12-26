/**
 * Nexora Portal Shell Core Bootstrapper
 * Orchestrates main layout scaffolding, registers SPA routing pathways, and initializes global events.
 * Upgraded with global synthesized click SFX wrappers, neural profile modals, achievements registries, and theme Matrix loads.
 */

import './utils/savedState.js';
import { watchCovers } from './creator/coverPack.js';
import { Router } from './router/router.js';
import { renderSidebar, initSidebar, updateSidebarActive } from './components/Sidebar.js';
import { renderHeader, initHeader, updateHeaderActive } from './components/Header.js';
import { renderMobileNav, initMobileNav, updateMobileNavActive } from './components/MobileNav.js';
import { initPwaPrompt } from './components/PwaPrompt.js';
import { XPManager } from './utils/xpManager.js';
import { escapeHtml } from './utils/escapeHtml.js';
import { AchievementsManager } from './utils/achievements.js';
import { renderFooter } from './components/Footer.js';
import { initConsentManager } from './components/ConsentBanner.js';
import { i18n } from './utils/i18n.js';
import { GamepadNavigation } from './components/GamepadNavigation.js';
import { learnKeyLayout } from './utils/keyLayout.js';
import { listenToOtherTabs } from './utils/otherTabs.js';
import { watchTheDay, NEW_DAY } from './utils/newDay.js';
import { getPortalHostAudioContext, synthDrone, playConsoleBeep } from './utils/audioSynth.js';
import { analytics } from './utils/analytics.js';
import { FocusTrap, announcer, isWriting } from './utils/a11y.js';
import { icon } from './utils/icons.js';
import { StarRoad } from './utils/starRoad.js';
import { PLAIN_AVATARS, PERSON_ICON, heroes, heroPicture, currentAvatar, wearAvatar, renamePlayer, newHeroes } from './utils/playerProfile.js';
import { buildProgressBackup, readProgressBackup, restoreProgress } from './utils/progress.js';
import { downloadText } from './utils/download.js';
import { showToast } from './components/Toast.js';
import { part, PART_MISSING } from './utils/part.js';

/**
 * Global Portal Shell Crash & Unhandled Rejection Boundaries (Domain 18)
 * Ensures every uncaught runtime error carries a real non-empty stack trace
 * or file/line/col location fallback to analytics.trackCrash().
 */
function installGlobalErrorBoundaries() {
  if (typeof window === 'undefined' || window.__nexoraErrorBoundaryAttached) return;
  window.__nexoraErrorBoundaryAttached = true;

  window.addEventListener('error', (event) => {
    try {
      const message = event?.message || event?.error?.message || 'Unhandled Script Error';
      const filename = event?.filename || (window.location ? window.location.pathname : 'unknown');
      const lineno = event?.lineno || 0;
      const colno = event?.colno || 0;
      const fallbackStack = `${message} at ${filename}:${lineno}:${colno}`;
      const stack = (event?.error?.stack && String(event.error.stack).trim())
        ? String(event.error.stack).trim()
        : fallbackStack;

      const errPayload = event?.error instanceof Error
        ? event.error
        : {
            name: event?.error?.name || 'Error',
            message,
            stack,
            filename,
            lineno,
            colno
          };

      analytics.trackCrash('portal-shell', errPayload, {
        boundary: 'window.error',
        filename,
        lineno,
        colno,
        stack
      });
    } catch (_) {}
  });

  window.addEventListener('unhandledrejection', (event) => {
    try {
      const reason = event?.reason;
      const message = reason?.message || (typeof reason === 'string' && reason) || (reason !== undefined && reason !== null ? String(reason) : 'Unhandled Promise Rejection');
      const loc = window.location ? window.location.pathname : '/';
      const fallbackStack = `${message} (unhandledrejection at ${loc})`;
      const stack = (reason?.stack && String(reason.stack).trim())
        ? String(reason.stack).trim()
        : fallbackStack;

      const errPayload = reason instanceof Error
        ? reason
        : {
            name: reason?.name || 'UnhandledRejection',
            message,
            stack
          };

      analytics.trackCrash('portal-shell', errPayload, {
        boundary: 'window.unhandledrejection',
        stack
      });
    } catch (_) {}
  });
}

installGlobalErrorBoundaries();

// Asynchronous Route Registry enabling dynamic chunk code-splitting (DEF-BOOT-02, DEF-BOOT-04, DEF-39-03)
const ROUTES = [
  { path: '/', loader: () => import('./pages/Home.js').then(m => m.HomeView) },
  { path: '/game/:id', loader: () => import('./pages/GamePlayer.js').then(m => m.GamePlayerView) },
  { path: '/mini', loader: () => import('./pages/Mini.js').then(m => m.MiniView) },
  { path: '/mini/:mini', loader: () => import('./pages/CartridgePlay.js').then(m => m.CartridgePlayView) },
  { path: '/cartridge/:id', loader: () => import('./pages/CartridgePlay.js').then(m => m.CartridgePlayView) },
  { path: '/c/:id', loader: () => import('./pages/CartridgePlay.js').then(m => m.CartridgePlayView) },
  { path: '/g/:gameId', loader: () => import('./pages/CartridgePlay.js').then(m => m.CartridgePlayView) },
  { path: '/explore', loader: () => import('./pages/Explore.js').then(m => m.ExploreView) },
  { path: '/jam', loader: () => import('./pages/Jam.js').then(m => m.JamView) },
  { path: '/jam/:week', loader: () => import('./pages/Jam.js').then(m => m.JamView) },
  { path: '/made-with/:tool', loader: () => import('./pages/Explore.js').then(m => m.ExploreView) },
  { path: '/best-ai-for-games', loader: () => import('./pages/ToolRanking.js').then(m => m.ToolRankingView) },
  { path: '/builds', loader: () => import('./pages/Builds.js').then(m => m.BuildsView) },
  { path: '/word', loader: () => import('./pages/Word.js').then(m => m.WordView) },
  { path: '/night', loader: () => import('./pages/Night.js').then(m => m.NightView) },
  { path: '/me', loader: () => import('./pages/MyGames.js').then(m => m.MyGamesView) },
  { path: '/u/:creatorId', loader: () => import('./pages/CreatorProfile.js').then(m => m.CreatorProfileView) },
  { path: '/admin', loader: () => import('./pages/Admin.js').then(m => m.AdminView) },
  { path: '/category/:id', loader: () => import('./pages/Category.js').then(m => m.CategoryView) },
  { path: '/tag/:tag', loader: () => import('./pages/Tag.js').then(m => m.TagView) },
  { path: '/search', loader: () => import('./pages/Search.js').then(m => m.SearchView) },
  { path: '/favorites', loader: () => import('./pages/Favorites.js').then(m => m.FavoritesView) },
  { path: '/advertise', loader: () => import('./pages/Advertise.js').then(m => m.AdvertiseView) },
  { path: '/crew/:code', loader: () => import('./pages/Home.js').then(m => m.HomeView) },
  { path: '/create', loader: () => import('./pages/Home.js').then(m => m.HomeView) },
  { path: '/privacy', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/terms', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/about', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/contact', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/dmca', loader: () => import('./pages/Legal.js').then(m => m.LegalView) },
  { path: '/legal/:section', loader: () => import('./pages/Legal.js').then(m => m.LegalView) }
];

/**
 * Procedural Space Ambient Drone Synthesizer Node
 * Creates breathing reactor hums using low-frequency oscillators.
 * Decoupled strictly from game audio mute (nexora_game_muted) per GEMINI.md Rule 6.
 * Ambient synth defaults to OFF on fresh boot.
 */
try {
  localStorage.setItem('nexora_ambient_on', 'false');
} catch (_) {}

/**
 * Single-Context Audio Multiplexing (FEEL-P0-03, AUD-P0-03)
 * Mobile Safari enforces a strict process-wide ceiling of 4-6 hardware AudioContexts.
 * Multiplex host portal UI audio and ambient synth through a single shared AudioContext from audioSynth.js.
 */
window.getPortalHostAudioContext = getPortalHostAudioContext;
window.synthDrone = synthDrone;
window.playConsoleBeep = playConsoleBeep;

// Auto-suspend portal ambient synth when tab is hidden or while playing a game (DEF-AUD-04)
document.addEventListener('visibilitychange', () => {
  if (!window.synthDrone?.isPlaying) return;
  const hasGameIframe = !!document.querySelector('iframe');
  const onGamePage = document.body.classList.contains('on-game-page') ||
    (typeof window !== 'undefined' && (window.location.hash || window.location.pathname || '').includes('/game/')) ||
    hasGameIframe;
  if (document.hidden || onGamePage) {
    window.synthDrone.suspendDrone();
  } else {
    window.synthDrone.resumeDrone();
  }
});

window.addEventListener('nexora:route', (e) => {
  if (!window.synthDrone?.isPlaying) return;
  const hasGameIframe = !!document.querySelector('iframe');
  const isGameRoute = (e.detail?.path || '').startsWith('/game/') ||
    (e.detail?.path || '').startsWith('/cartridge/') ||
    (e.detail?.path || '').startsWith('/mini/') ||
    (e.detail?.path || '').startsWith('/c/') ||
    (e.detail?.path || '').startsWith('/g/') ||
    (typeof window !== 'undefined' && (window.location.hash || window.location.pathname || '').includes('/game/')) ||
    hasGameIframe;
  if (isGameRoute) {
    window.synthDrone.suspendDrone();
  } else if (!document.hidden) {
    window.synthDrone.resumeDrone();
  }
});

/**
 * Loads the player's saved theme from localStorage and applies it to body
 */
function applySavedTheme() {
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('nexora_theme');
  } catch (_) {}

  // Night Arcade (oled) is the default; Sunlit only when the player picked it.
  const normalized = (savedTheme === 'sunlit' || savedTheme === 'hyperpop' || savedTheme === 'cyan')
    ? 'sunlit'
    : 'oled';

  document.documentElement.setAttribute('data-theme', normalized);
  document.body.setAttribute('data-theme', normalized);
  document.body.classList.forEach(cls => { if (cls.startsWith('theme-')) document.body.classList.remove(cls); });
  document.body.classList.add(`theme-${normalized}`);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', normalized === 'oled' ? 'dark' : 'only light');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', normalized === 'oled' ? '#0a0912' : '#f4f6fb');
}


// Global click capturer listener to trigger interact SFX (defer cold AudioContext off sub-150ms game-launch path)
document.addEventListener('click', (e) => {
  const interactive = e.target?.closest?.('a, button, .theme-dot, .avatar-card, .profile-card');
  if (interactive) {
    const sfxType = interactive.classList.contains('profile-card') ? 'modal' : 'click';
    const isGameLaunch = !window._nexoraUIAudioCtx && interactive.matches('a[href^="/game/"]');
    const delayMs = isGameLaunch ? 250 : 0;
    setTimeout(() => {
      if (typeof window.playConsoleBeep === 'function') {
        window.playConsoleBeep(sfxType);
      }
    }, delayMs);
  }
}, { capture: true });

/**
 * Global UI overlay: Profile & Achievements Modal Overlay
 * Maps selectable avatars and achievement badge unlocks with full FocusTrap & focus restoration.
 */
window.closeProfileModal = function({ restoreFocus = true } = {}) {
  const modal = document.getElementById('profile-modal');
  if (window._profileModalTrap) {
    try {
      window._profileModalTrap.deactivate({ restoreFocus: false });
    } catch (_) {}
    window._profileModalTrap = null;
  }
  if (modal && modal.parentNode) {
    modal.parentNode.removeChild(modal);
  }
  if (restoreFocus) {
    let opener = window._profileModalOpener;
    if (!opener || opener.isConnected === false || !document.body.contains(opener)) {
      opener = window._profileModalOpenerId ? document.getElementById(window._profileModalOpenerId) : null;
    }
    if (opener && opener !== document.body && typeof opener.focus === 'function' && !opener.disabled) {
      try {
        opener.focus({ preventScroll: true });
      } catch (_) {}
    }
  }
  window._profileModalOpener = null;
  window._profileModalOpenerId = null;
};

/** Badges come the moment they are earned, not the next time the profile is opened. */
function initBadges() {
  AchievementsManager.syncAutomaticAchievements({ quiet: true });
  newHeroes();
  let timer = 0;
  const soon = (e) => {
    if (e?.detail?.elsewhere) return; // the tab it happened in gives the badge
    clearTimeout(timer);
    timer = setTimeout(() => {
      AchievementsManager.syncAutomaticAchievements();
      const [hero] = newHeroes();
      if (hero) showToast(i18n.t('notices.hero', { game: hero.title }), { icon: 'medal' });
    }, 1200);
  };
  ['nexora_highscore_updated', 'nexora_xp_updated', 'nexora_quests_updated', StarRoad.CHANGE_EVENT].forEach((name) => window.addEventListener(name, soon));
  window.addEventListener('nexora:feat', (e) => AchievementsManager.earn(String(e.detail || '')));
}

window.openProfileModal = function(options = {}) {
  // Prevent duplicated panels
  if (document.getElementById('profile-modal')) return;

  if (!options.preserveOpener) {
    const active = document.activeElement;
    window._profileModalOpener = (active && active !== document.body && active !== document.documentElement)
      ? active
      : (document.getElementById('profile-open-modal-btn') || null);
    window._profileModalOpenerId = window._profileModalOpener && window._profileModalOpener.id
      ? window._profileModalOpener.id
      : null;
  }

  let profile = {};
  try {
    const profileStr = localStorage.getItem('nexora_user_profile') || '{}';
    profile = JSON.parse(profileStr) || {};
  } catch (e) {
    return;
  }

  const wearing = currentAvatar(profile);
  const heroList = heroes();
  const heroesHeld = heroList.filter(h => h.unlocked).length;
  const avatarGridMarkup = PLAIN_AVATARS.map((svg, index) => `
    <button type="button" class="avatar-card ${index === wearing.plain ? 'active' : ''}" data-plain="${index}"
            aria-pressed="${index === wearing.plain}" aria-label="${escapeHtml(i18n.t('profile.avatar_n', { n: index + 1 }))}">${svg}</button>
  `).concat([...heroList].sort((a, b) => Number(b.unlocked) - Number(a.unlocked)).map(h => (h.unlocked ? `
    <button type="button" class="avatar-card avatar-card--hero ${h.id === wearing.hero ? 'active' : ''}" data-hero="${escapeHtml(h.id)}"
            aria-pressed="${h.id === wearing.hero}" aria-label="${escapeHtml(h.title)}" title="${escapeHtml(h.title)}">${heroPicture(h.id, 56)}</button>
  ` : `
    <button type="button" class="avatar-card avatar-card--hero is-locked" data-locked="${escapeHtml(h.id)}"
            aria-label="${escapeHtml(i18n.t('profile.hero_locked', { game: h.title, score: i18n.formatNumber(h.bronze) }))}">${heroPicture(h.id, 56)}${icon('lock', 14)}</button>
  `))).join('');

  // Earned badges first, then the ones still to earn, the nearest one first.
  const badgesList = AchievementsManager.getAchievementsList();
  const earned = badgesList.filter(b => b.unlocked).length;
  const near = (b) => (b.need === 1 ? 0.4 : b.have / b.need); // one go is all these take
  const badgesGridMarkup = [...badgesList].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || (a.unlocked ? 0 : near(b) - near(a))).map(badge => `
    <li class="badge-card ${badge.unlocked ? 'unlocked' : ''}">
      <div class="badge-icon-wrapper" aria-hidden="true">
        ${icon(badge.icon, 20)}
      </div>
      <div class="badge-title">${escapeHtml(badge.title)}</div>
      <div class="badge-desc">${escapeHtml(badge.desc)}</div>
      ${!badge.unlocked && badge.need > 1 && badge.have > 0 ? `
      <div class="badge-progress"><span class="badge-progress-track" aria-hidden="true"><span class="badge-progress-fill" data-pct="${Math.floor((badge.have / badge.need) * 100)}"></span></span>${i18n.formatNumber(badge.have)} / ${i18n.formatNumber(badge.need)}</div>` : ''}
      <span class="sr-only">${escapeHtml(i18n.t(badge.unlocked ? 'profile.unlocked' : 'profile.locked'))}</span>
    </li>
  `).join('');

  const modal = document.createElement('div');
  modal.id = 'profile-modal';
  modal.className = 'profile-modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'profile-modal-title');
  modal.innerHTML = `
    <div class="profile-modal-box">
      <button type="button" class="profile-modal-close" id="profile-modal-close" aria-label="${escapeHtml(i18n.t('profile.close'))}" title="${escapeHtml(i18n.t('profile.close'))}">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>

      <div class="profile-head">
        <span class="profile-face" id="profile-face" aria-hidden="true">${wearing.markup}</span>
        <div>
          <h2 id="profile-modal-title" class="profile-eyebrow">${escapeHtml(i18n.t('profile.title'))}</h2>
          <label class="profile-name-edit">
            <input type="text" id="profile-modal-name" maxlength="15" size="15" autocomplete="nickname" spellcheck="false"
                   value="${escapeHtml(profile.username || '')}" aria-label="${escapeHtml(i18n.t('sidebar.username_aria'))}">
            ${icon('pencil', 16)}
          </label>
        </div>
      </div>

      <div>
        <h3 class="avatar-selection-title" id="profile-avatars-heading">${escapeHtml(i18n.t('profile.pick_avatar'))}</h3>
        <div class="avatar-grid" role="group" aria-labelledby="profile-avatars-heading">
          ${avatarGridMarkup}
        </div>
        <p class="avatar-note" id="avatar-note" aria-live="polite">${escapeHtml(i18n.t('profile.heroes_note', { have: heroesHeld, total: heroList.length }))}</p>
      </div>

      <div>
        <h3 class="avatar-selection-title">${escapeHtml(i18n.t('profile.badges'))} <span class="profile-badge-count">${escapeHtml(i18n.t('profile.badges_count', { done: earned, total: badgesList.length }))}</span></h3>
        <ul class="achievements-grid">
          ${badgesGridMarkup}
        </ul>
      </div>

      <div class="profile-backup">
        <h3 class="avatar-selection-title">${escapeHtml(i18n.t('profile.backup_title'))}</h3>
        <p>${escapeHtml(i18n.t('profile.backup_body'))}</p>
        <div class="profile-backup-actions">
          <button type="button" class="btn-cyber-outline" id="profile-backup-save">${escapeHtml(i18n.t('profile.backup_save'))}</button>
          <button type="button" class="btn-cyber-outline" id="profile-backup-open">${escapeHtml(i18n.t('profile.backup_open'))}</button>
          <input type="file" class="sr-only" id="profile-backup-file" accept=".json,application/json" tabindex="-1" aria-hidden="true">
        </div>
      </div>
    </div>
  `;

  modal.querySelectorAll('.badge-progress-fill').forEach((bar) => bar.style.setProperty('--badge-pct', `${bar.dataset.pct}%`));
  document.body.appendChild(modal);

  // Delegated avatar selection & backdrop dismissal click listener
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      window.playConsoleBeep('click');
      window.closeProfileModal({ restoreFocus: true });
      return;
    }
    const card = e.target?.closest?.('.avatar-card');
    if (!card) return;
    if (card.dataset.locked) {
      const hero = heroList.find(h => h.id === card.dataset.locked);
      document.getElementById('avatar-note').innerHTML = `${escapeHtml(i18n.t('profile.hero_locked', { game: hero.title, score: i18n.formatNumber(hero.bronze) }))}
        <a href="/game/${encodeURIComponent(hero.id)}" data-link id="avatar-play">${escapeHtml(i18n.t('common.play_now'))}</a>`;
      document.getElementById('avatar-play').addEventListener('click', () => window.closeProfileModal({ restoreFocus: false }));
      return;
    }
    chooseAvatar(card);
  });

  const nameBox = modal.querySelector('#profile-modal-name');
  nameBox.addEventListener('change', () => {
    nameBox.value = renamePlayer(nameBox.value);
    const inMenu = document.getElementById('profile-name-input');
    if (inMenu) inMenu.value = nameBox.value;
    showToast(i18n.t('sidebar.name_updated', { name: nameBox.value }));
  });
  nameBox.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !isWriting(e)) nameBox.blur(); });

  modal.querySelector('#profile-backup-save').addEventListener('click', async () => {
    downloadText(`nexoraplay-progress-${new Date().toISOString().slice(0, 10)}.json`, await buildProgressBackup());
    showToast(i18n.t('profile.backup_saved'));
  });
  const backupFile = modal.querySelector('#profile-backup-file');
  modal.querySelector('#profile-backup-open').addEventListener('click', () => backupFile.click());
  backupFile.addEventListener('change', async () => {
    const text = await (backupFile.files?.[0]?.text() || Promise.resolve('')).catch(() => '');
    backupFile.value = '';
    const backup = readProgressBackup(text);
    if (!backup) {
      showToast(i18n.t('profile.backup_bad'));
      return;
    }
    const when = backup.savedAt ? backup.savedAt.toLocaleDateString(document.documentElement.lang || undefined, { dateStyle: 'medium' }) : '';
    const { askFirst } = await part(() => import('./components/AskSheet.js'));
    if (!await askFirst({ title: i18n.t('profile.backup_open'), text: i18n.t('profile.backup_confirm', { date: when }), button: i18n.t('ask.replace') })) return;
    await restoreProgress(backup);
    showToast(i18n.t('profile.backup_done'));
    setTimeout(() => window.location.reload(), 700);
  });

  // Bind close action
  const closeBtn = document.getElementById('profile-modal-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      window.playConsoleBeep('click');
      window.closeProfileModal({ restoreFocus: true });
    });
  }

  if (window._profileModalTrap) {
    window._profileModalTrap.deactivate({ restoreFocus: false });
    window._profileModalTrap = null;
  }
  window._profileModalTrap = new FocusTrap(modal, {
    initialFocus: () => document.getElementById('profile-modal-close') || modal.querySelector('.avatar-card'),
    returnFocus: false,
    onEscape: () => window.closeProfileModal({ restoreFocus: true })
  });
  window._profileModalTrap.activate();
  announcer.announce(i18n.t('profile.opened'), 'polite');
};

/** Puts on the avatar of a pressed tile, everywhere it shows, without rebuilding the open window. */
function chooseAvatar(card) {
  window.playConsoleBeep?.('click');
  wearAvatar(card.dataset.hero ? { hero: card.dataset.hero } : { plain: Number(card.dataset.plain) });
  document.querySelectorAll('#profile-modal .avatar-card[aria-pressed]').forEach(tile => {
    tile.classList.toggle('active', tile === card);
    tile.setAttribute('aria-pressed', String(tile === card));
  });
  showAvatar();
  showToast(i18n.t('sidebar.avatar_updated'));
}

/** The face in the menu, the profile window and the top bar. The top bar shows heroes only. */
function showAvatar() {
  const { markup, hero } = currentAvatar();
  document.querySelectorAll('#profile-face, #profile-avatar-btn').forEach(spot => { spot.innerHTML = markup; });
  const pill = document.getElementById('header-face');
  if (pill) pill.innerHTML = hero ? markup : PERSON_ICON;
}

/**
 * Initializes the persistent outer layout scaffolding of Nexora OS
 */
function initLayout() {
  const root = document.getElementById('app');
  if (!root) return;

  // Non-destructive hydration guard (DEF-BOOT-09):
  // If pre-rendered structure already exists, preserve it!
  if (root.querySelector('#app-viewport-mount')) {
    return;
  }

  // Render main structural framework once
  root.innerHTML = `
    <div class="portal-container">
      <div id="portal-sidebar-mount"></div>
      <main class="main-viewport">
        <div id="portal-header-mount"></div>
        <div id="app-viewport-mount" tabindex="-1"></div>
        <div id="portal-footer-mount"></div>
      </main>
    </div>
    <div id="portal-mobile-nav-mount"></div>
  `;
}

/**
 * Synchronizes body.on-game-page before ConsentBanner/Header mount so fixed chrome
 * paints in its final geometry on frame 1 (DEF-39-01).
 */
function syncGamePageBodyClass(pathname = typeof window !== 'undefined' ? window.location.pathname : '/') {
  if (typeof document === 'undefined' || !document.body) return;
  const isGameRoute = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:game|cartridge|c|g)\/[^/]+/i.test(pathname || '/');
  document.body.classList.toggle('on-game-page', isGameRoute);
}

/**
 * A page comes finished from the server, so its buttons are there before their code is. A press in that
 * moment is not lost: it is made up for as soon as the page listens.
 */
function catchEarlyPresses() {
  let early = null;
  const note = (e) => {
    const button = e.target.closest?.('#app-viewport-mount button[id]');
    if (button) early = { id: button.id, at: performance.now() };
  };
  document.addEventListener('click', note, true);
  window.addEventListener('nexora:route', () => {
    document.removeEventListener('click', note, true);
    if (early && performance.now() - early.at < 6000) document.getElementById(early.id)?.click();
  }, { once: true });
}

/**
 * Platform Bootstrapper Entry Point
 */
function boot() {
  if (import.meta.env?.DEV) {
    console.log('Initiating NexoraPlay Core Bootloader...');
  }

  syncGamePageBodyClass();

  // A translated page arrives with the language in its links, for search engines and for a press before
  // this code is here. From now on the router adds it, and everything that reads a link expects it plain.
  const language = window.location.pathname.match(/^\/(es|pt-br|de|fr|tr|ar|ja|hi)(?=\/|$)/)?.[0];
  if (language) {
    document.querySelectorAll(`a[data-link][href^="${language}"]`).forEach((a) => {
      const to = a.getAttribute('href').slice(language.length);
      if (/^([/?#]|$)/.test(to)) a.setAttribute('href', to.startsWith('/') ? to : `/${to}`);
    });
  }

  // Initialize observability listeners, Core Web Vitals observers, and restore local telemetry ring buffer
  analytics.init();
  analytics.loadPersistedRingBuffer?.().catch?.(() => {});

  // Initialize internationalization engine and synchronize DOM attributes (DEF-I18N-06)
  i18n.init();

  // Ambient synth audio must always default to OFF on page load (GEMINI.md Rule 6, DEF-BOOT-05)
  try {
    localStorage.setItem('nexora_ambient_on', 'false');
  } catch (_) {}

  // 1. Apply active theme settings
  applySavedTheme();

  // 1.1 Reconcile username storage key (P1-27)
  try {
    const legacyUsername = localStorage.getItem('nexora_username');
    if (legacyUsername) {
      const pStr = localStorage.getItem('nexora_user_profile');
      const profile = pStr ? JSON.parse(pStr) : {};
      if (!profile.username || profile.username === 'Cyber Operative') {
        profile.username = legacyUsername;
        localStorage.setItem('nexora_user_profile', JSON.stringify(profile));
      }
      localStorage.removeItem('nexora_username');
    }
  } catch (e) {}

  // 2. Scaffold global DOM layout structures
  initLayout();

  // 2.2 Initialize Consent Manager (GDPR / CCPA / ePrivacy CMP)
  initConsentManager();

  // Initialize PWA Prompts overlay
  initPwaPrompt();
  
  // Check streak
  XPManager.checkStreak();
  initBadges();

  const sidebarMount = document.getElementById('portal-sidebar-mount');
  const headerMount = document.getElementById('portal-header-mount');
  const appViewport = document.getElementById('app-viewport-mount');
  const footerMount = document.getElementById('portal-footer-mount');
  const mobileNavMount = document.getElementById('portal-mobile-nav-mount');

  if (footerMount) {
    footerMount.innerHTML = renderFooter();
  }

  if (!appViewport) {
    console.error('Critical Boot Failure: App viewport mount node not allocated.');
    return;
  }

  // 3. Initialize Router and bind matching routes
  watchCovers(document.body);
  const router = new Router(ROUTES, appViewport);
  // Marks the moment SPA links are handled by the router, for tests and tooling that click links.
  document.documentElement.dataset.router = 'ready';

  // Initialize Spatial Gamepad Navigation for 10-foot couch & console browsing (DEF-27-01)
  window.gamepadNav = new GamepadNavigation(router);
  learnKeyLayout();
  listenToOtherTabs();
  window.addEventListener(NEW_DAY, (e) => {
    if (!e.detail?.turned) return;
    XPManager.checkStreak();
    window.dispatchEvent(new CustomEvent('nexora_quests_updated', { detail: { elsewhere: true } }));
  });
  watchTheDay();
  window.gamepadNav.init();

  // Defer heavy non-critical overlays to idle callback (DEF-BOOT-04)
  const initCommandPalette = () => {
    if (window.commandPalette) return Promise.resolve(window.commandPalette);
    return part(() => import('./components/CommandPalette.js')).then(m => {
      if (!window.commandPalette) window.commandPalette = new m.CommandPalette(router);
      return window.commandPalette;
    }).catch(err => {
      console.warn('CommandPalette lazy load failed:', err);
      return null;
    });
  };

  // Once a minute at most: several parts can go missing on the same bad line
  let toldAt = 0;
  window.addEventListener(PART_MISSING, () => {
    if (Date.now() - toldAt < 60000 || navigator.userActivation?.isActive === false) return; // nobody pressed anything: a part fetched ahead
    toldAt = Date.now();
    showToast(i18n.t('errs.no_answer'));
  });

  const initDailyQuests = () => {
    if (window.dailyQuestsModal) return Promise.resolve(window.dailyQuestsModal);
    return part(() => import('./components/DailyQuestsModal.js')).then(m => {
      if (!window.dailyQuestsModal) window.dailyQuestsModal = new m.DailyQuestsModal();
      return window.dailyQuestsModal;
    }).catch(err => {
      console.warn('DailyQuestsModal lazy load failed:', err);
      return null;
    });
  };

  const initCartridgeStudio = () => {
    if (window.cartridgeStudioModal) return Promise.resolve(window.cartridgeStudioModal);
    return part(() => import('./components/CartridgeStudioModal.js')).then(m => {
      if (!window.cartridgeStudioModal) window.cartridgeStudioModal = new m.CartridgeStudioModal(router);
      return window.cartridgeStudioModal;
    }).catch(err => {
      console.warn('CartridgeStudioModal lazy load failed:', err);
      return null;
    });
  };

  window.openCommandPalette = () => initCommandPalette().then(cp => cp && cp.open());
  window.openDailyQuests = () => initDailyQuests().then(dq => dq && dq.open());
  window.openCartridgeStudio = () => initCartridgeStudio().then(cs => cs && cs.open());
  /** A game that came from outside the page: shared to the app, or opened with it. */
  window.bringGame = (input) => initCartridgeStudio().then(cs => {
    if (!cs) return;
    if (!cs.isOpen()) cs.open();
    return cs.bring(input);
  });

  const initIdleComponents = () => {
    initCommandPalette();
    initDailyQuests();
    // The browser keeps a launch until somebody asks for it, so this can wait for a quiet moment
    if ('launchQueue' in window) import('./creator/sharedGame.js').then((m) => m.followLaunches(window.bringGame)).catch(() => {});
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(initIdleComponents, { timeout: 2000 });
  } else {
    setTimeout(initIdleComponents, 1200);
  }

  // Pre-emptively load if keyboard shortcut occurs before idle timeout
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      if (!window.commandPalette) {
        e.preventDefault();
        initCommandPalette().then(cp => {
          if (cp) cp.open();
        });
      }
    }
  }, { passive: false });

  // 4. Initial shell mount
  const searchParams = new URLSearchParams(window.location.search);
  const searchQuery = searchParams.get('q') || '';

  if (sidebarMount) {
    sidebarMount.innerHTML = renderSidebar(window.location.pathname);
    initSidebar();
  }

  if (headerMount) {
    headerMount.innerHTML = renderHeader(searchQuery, window.location.pathname);
    initHeader(router);
  }


  if (mobileNavMount) {
    mobileNavMount.innerHTML = renderMobileNav(window.location.pathname);
    initMobileNav(router);
  }

  // Re-render Header, Vault Drawer and MobileNav cleanly in sync on SPA locale changes
  if (window._nexoraShellLocaleHandler) {
    window.removeEventListener('nexora:locale_change', window._nexoraShellLocaleHandler);
  }
  window._nexoraShellLocaleHandler = () => {
    const rawPath = window.location.pathname || '/';
    const cleanPath = typeof router._decomposeLocalePath === 'function'
      ? router._decomposeLocalePath(rawPath).cleanPath
      : rawPath;
    if (sidebarMount) {
      sidebarMount.innerHTML = renderSidebar(cleanPath);
      initSidebar();
    }
    if (headerMount) {
      const q = document.getElementById('global-search-input')?.value || '';
      headerMount.innerHTML = renderHeader(q, cleanPath);
      initHeader(router);
    }
    if (mobileNavMount) {
      mobileNavMount.innerHTML = renderMobileNav(cleanPath);
      initMobileNav(router);
    }
  };
  window.addEventListener('nexora:locale_change', window._nexoraShellLocaleHandler);

  // 5. Update active link states on route change without destroying shell DOM (P1-06)
  window.addEventListener('nexora:route', (e) => {
    const { path, query } = e.detail || {};
    const currentPath = path || window.location.pathname;
    syncGamePageBodyClass(currentPath);

    updateHeaderActive(currentPath);
    updateSidebarActive(currentPath);
    updateMobileNavActive(currentPath);

    // Sync header search input value if navigated away from search or to new query
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      if (currentPath === '/search') {
        if (query !== undefined && searchInput.value !== query) {
          searchInput.value = query;
        }
      } else if (searchInput.value) {
        searchInput.value = '';
      }
    }
  });

  // The site's code may stay on the device for a year, and a plain reload takes it from there: a damaged
  // piece would come back for ever. So every piece this page used is asked for again first.
  const fetchCodeAnew = async () => {
    const files = [...new Set(performance.getEntriesByType('resource').map((e) => e.name))]
      .filter((url) => url.startsWith(`${window.location.origin}/assets/`) && url.endsWith('.js'));
    const stores = 'caches' in window ? await caches.keys().catch(() => []) : [];
    await Promise.race([
      Promise.all(files.map(async (url) => {
        await Promise.all(stores.map(async (name) => (await caches.open(name)).delete(url))).catch(() => {});
        await fetch(url, { cache: 'reload' }).catch(() => {});
      })),
      new Promise((done) => setTimeout(done, 5000))
    ]);
  };

  // "Try again" where something did not load (portal/components/FailedPanel.js)
  document.addEventListener('click', (e) => {
    const again = e.target.closest?.('[data-try-again]');
    if (again?.dataset.tryAgain === 'code') fetchCodeAnew().then(() => window.location.reload());
    else if (again) window.location.reload();
    const follow = e.target.closest?.('[data-follow]');
    if (follow) import('./creator/following.js').then((m) => showToast(m.pressFollow(follow)));
  });

  // Performance Prefetching: Pre-warm GamePlayer view & shared engine assets on card hover (120ms) or pointerdown (DEF-BOOT-09, DEF-39-07)
  let prefetchTimer = null;
  const warmGameAssets = (card) => {
    if (!card || (navigator.connection && navigator.connection.saveData)) return;
    const gameRoute = ROUTES.find(r => r.path === '/game/:id');
    const compiledGameRoute = router?.compiledRoutes?.find(r => r.path === '/game/:id');
    if (gameRoute && typeof gameRoute.loader === 'function' && (!gameRoute.view || (compiledGameRoute && !compiledGameRoute.view))) {
      gameRoute.loader().then(ViewClass => {
        if (ViewClass) {
          gameRoute.view = ViewClass;
          if (compiledGameRoute) compiledGameRoute.view = ViewClass;
        }
      }).catch(() => {});
    }
    const rawUrl = card.getAttribute('href') || '';
    const pathname = rawUrl.split('?')[0].split('#')[0];
    const gameId = pathname.split('/').filter(Boolean).pop();
    if (!gameId) return;
    // Once each, and given up when they hang: the cards themselves fetch ahead through the same list
    import('./utils/prefetcher.js').then(({ Prefetcher }) => {
      Prefetcher.prefetchGame(gameId);
      ['lang', 'sdk', 'screens', 'feel'].forEach((name) => Prefetcher.enqueueUrl(`/games/shared/nexora-${name}.js`));
    }).catch(() => {});
  };

  document.addEventListener('mouseover', (e) => {
    if (navigator.connection && navigator.connection.saveData) return;
    const card = e.target?.closest?.('a[href^="/game/"]');
    if (!card) return;
    clearTimeout(prefetchTimer);
    prefetchTimer = setTimeout(() => warmGameAssets(card), 120);
  }, { capture: true, passive: true });

  document.addEventListener('pointerdown', (e) => {
    const card = e.target?.closest?.('a[href^="/game/"]');
    if (card) warmGameAssets(card);
  }, { capture: true, passive: true });

  document.addEventListener('mouseout', (e) => {
    const card = e.target?.closest?.('a[href^="/game/"]');
    if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
      clearTimeout(prefetchTimer);
    }
  }, { capture: true, passive: true });

  // Detect Tier 1 #cart= shared cartridge links on boot and hashchange
  const routeCartHashIfPresent = ({ replace = false } = {}) => {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#cart=')) return false;
    const rawPath = window.location.pathname || '/';
    const cleanPath = typeof router._decomposeLocalePath === 'function'
      ? router._decomposeLocalePath(rawPath).cleanPath
      : rawPath;
    if (cleanPath !== '/cartridge/shared') {
      router.navigateTo(`/cartridge/shared${hash}`, { replace });
      return true;
    }
    router.handleRoute({ isPopState: false });
    return true;
  };

  if (window._nexoraCartHashHandler) {
    window.removeEventListener('hashchange', window._nexoraCartHashHandler);
  }
  window._nexoraCartHashHandler = () => {
    routeCartHashIfPresent({ replace: false });
  };
  window.addEventListener('hashchange', window._nexoraCartHashHandler);

  // 5. Fire initial route match resolution
  if (!routeCartHashIfPresent({ replace: true })) {
    router.handleRoute();
  }

  // 6. Service Worker Registration, Controller Change Handling & Offline Vault Sync
  // Skip it under the Vite dev server: the worker serves /portal/* and /assets/* cache-first, so edits
  // would not show up, and remove a worker left over from an earlier dev session.
  const isViteDev = import.meta.env?.DEV === true;
  if (isViteDev && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations?.()
      .then((regs) => regs.forEach((r) => r.unregister()))
      .catch(() => {});
  }
  if (!isViteDev && 'serviceWorker' in navigator) {
    const initServiceWorker = () => {
      navigator.serviceWorker.register('/sw.js')
        .catch((err) => {
          console.warn('[SW] Registration failed:', err);
        });

      // A new release took over while this page was open: the next link loads the new pages.
      // The very first worker is no news, the page it finds is as new as itself.
      let hadWorker = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadWorker) router.newRelease = true;
        hadWorker = true;
      });

      // Once the page has settled: the other games for people who come back, see offlineGames.js
      const later = () => {
        import('./utils/offlineGames.js').then(m => m.saveAllQuietly()).catch(() => {});
        // The language of this visit was loaded before the worker listened: pass it by once more (from
        // the browser's own store), so the site also speaks it without internet.
        for (const { name } of performance.getEntriesByType?.('resource') || []) {
          if (/\/assets\/locale-[^/]+\.js$/.test(name)) fetch(name).then((res) => res.text()).catch(() => {});
        }
      };
      if ('requestIdleCallback' in window) window.requestIdleCallback(later, { timeout: 8000 });
      else setTimeout(later, 5000);
    };

    if (document.readyState === 'complete') {
      initServiceWorker();
    } else {
      window.addEventListener('load', initServiceWorker, { once: true });
    }
  }
}

// Start once the page is parsed and the visitor's language file (if not English) is in.
function start() {
  catchEarlyPresses();
  i18n.loadLocale(i18n.resolveInitialLocale()).finally(boot);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start);
} else {
  start();
}
