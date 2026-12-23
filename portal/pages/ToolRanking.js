/**
 * `/best-ai-for-games`: which AI tool makes the games people play, from the gallery's real counts.
 */
import { failedPanel } from '../components/FailedPanel.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { copyText } from '../utils/clipboard.js';
import { showToast } from '../components/Toast.js';
import { listTools, toolLabel } from '../creator/gamesApi.js';
import { coverSeed } from '../creator/creatorCards.js';
import { formatCount } from '../creator/creatorGamePanel.js';
import { renderStarters } from '../creator/starters.js';
import { RANKING_PATH } from '../../shared/tool-ranking.js';
import { i18n } from '../utils/i18n.js';

/** With fewer plays than this the order says little yet, and the page says so. */
const EARLY = 500;

const kt = (key, params) => i18n.t(`ranking.${key}`, params);
const count = (n, key) => i18n.t(`creator.${key}`, { count: n, n: formatCount(n) });

/** Tools with equally many plays share a place. */
function row(tool, place, most) {
  const name = toolLabel(tool.id);
  const { top } = tool;
  const { hue, pattern } = coverSeed(top.id);
  return `
    <li class="tool-rank" data-place="${place}">
      <span class="tool-rank-place" aria-hidden="true">${place}</span>
      <div class="tool-rank-main">
        <h2 class="tool-rank-name"><a href="/made-with/${escapeAttribute(tool.id)}" data-link>${escapeHtml(name)}</a></h2>
        <div class="tool-rank-bar" aria-hidden="true"><span data-share="${most ? Math.max(2, Math.round((tool.plays / most) * 100)) : 0}"></span></div>
        <p class="tool-rank-counts"><strong>${escapeHtml(count(tool.plays, 'plays'))}</strong> · ${escapeHtml(i18n.t('pages.games_count', { count: tool.games }))}${tool.likes ? ` · ${escapeHtml(count(tool.likes, 'likes'))}` : ''}</p>
      </div>
      <a class="tool-rank-top" href="/g/${encodeURIComponent(top.id)}" data-link>
        ${top.cover
          ? `<img src="${escapeAttribute(top.cover)}" alt="" width="96" height="60" loading="lazy" decoding="async">`
          : `<span class="ugc-cover tool-rank-cover" data-hue="${hue}" data-pattern="${pattern}" aria-hidden="true"></span>`}
        <span><span class="tool-rank-hint">${escapeHtml(kt('top'))}</span><bdi class="tool-rank-game">${escapeHtml(top.title)}</bdi></span>
      </a>
    </li>`;
}

export class ToolRankingView {
  async render() {
    return `
      <div class="page-container creator-page">
        <header class="creator-page-head">
          <h1>${escapeHtml(kt('title'))}</h1>
          <p>${escapeHtml(kt('intro'))}</p>
          <div class="jam-actions">
            <a class="btn-cyber" href="/create" data-link>${escapeHtml(i18n.t('creator.add_your_game'))}</a>
            <button type="button" class="btn-cyber-outline" id="ranking-share">${escapeHtml(i18n.t('cplay.share'))}</button>
          </div>
        </header>
        <div id="ranking-list" aria-live="polite">
          <div class="tool-rank tool-rank--loading" aria-hidden="true"></div>
        </div>
      </div>`;
  }

  async init() {
    updatePageSEO(`${kt('title')} | NexoraPlay`, kt('intro'));
    document.getElementById('ranking-share')?.addEventListener('click', async () => {
      const link = `${window.location.origin}${RANKING_PATH}`;
      if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
        await navigator.share({ title: kt('title'), url: link }).catch(() => {});
        return;
      }
      showToast(await copyText(link) ? i18n.t('cplay.link_copied') : link);
    });
    const res = await listTools();
    const target = document.getElementById('ranking-list');
    if (!target) return;
    if (!res.ok) {
      target.innerHTML = failedPanel(i18n.t('creator.gallery_failed'), res.error);
      return;
    }
    if (!res.tools.length) {
      target.innerHTML = `
        <div class="glass-panel empty-state-panel">
          <h2 class="player-section-subhead">${escapeHtml(kt('empty'))}</h2>
          <p class="player-sheet-body">${escapeHtml(kt('empty_body'))}</p>
        </div>
        ${renderStarters({ panel: true })}`;
      return;
    }
    const most = res.tools[0].plays;
    const all = res.tools.reduce((n, t) => n + t.plays, 0);
    target.innerHTML = `
      ${all < EARLY ? `<p class="tool-ranking-early">${escapeHtml(kt('early', { count: all, n: formatCount(all) }))}</p>` : ''}
      <ol class="tool-ranking">${res.tools.map((t) => row(t, 1 + res.tools.filter((o) => o.plays > t.plays).length, most)).join('')}</ol>
      ${res.tools.length < 5 ? renderStarters({ panel: true }) : ''}`;
    target.querySelectorAll('[data-share]').forEach((bar) => bar.style.setProperty('--share', `${bar.dataset.share}%`));
  }

  unmount() {}
}
