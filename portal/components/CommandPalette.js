import { GAMES_DATABASE } from '../metadata/games-db.js';
import { fuzzyScore, highlightFuzzy } from '../utils/fuzzySearch.js';

export class CommandPalette {
    constructor() {
        this.element = document.createElement('div');
        this.element.id = 'command-palette-modal';
        this.element.className = 'command-palette-overlay hidden';
        this.games = GAMES_DATABASE || [];
        this.filteredGames = [];
        this.selectedIndex = 0;
        this.activeCategory = 'All';

        this.init();
    }

    init() {
        this.render();
        document.body.appendChild(this.element);
        this.bindEvents();
        this.filterGames();
    }

    render() {
        this.element.innerHTML = `
            <div class="command-palette" role="dialog" aria-modal="true" aria-labelledby="cp-modal-title">
                <h2 id="cp-modal-title" style="position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0,0,0,0); border: 0;">Search Games and Commands</h2>
                <div class="cp-header">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="var(--accent-cyan)" style="margin-right: 8px; flex-shrink: 0;"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
                    <input type="text" id="cp-search" placeholder="Search 50+ games, tags, creators..." autocomplete="off">
                    <button id="cp-close" class="cp-close-btn" aria-label="Close command palette">&times;</button>
                </div>
                <div class="cp-categories">
                    <button class="cp-cat-btn active" data-cat="All">All Games</button>
                    <button class="cp-cat-btn" data-cat="action">Action</button>
                    <button class="cp-cat-btn" data-cat="racing">Racing</button>
                    <button class="cp-cat-btn" data-cat="puzzle">Puzzle</button>
                    <button class="cp-cat-btn" data-cat="arcade">Arcade</button>
                    <button class="cp-cat-btn" data-cat="2-player">2-Player</button>
                </div>
                <div class="cp-results" id="cp-results"></div>
                <div class="cp-footer">
                    <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
                    <span><kbd>Enter</kbd> launch</span>
                    <span><kbd>Esc</kbd> close</span>
                </div>
            </div>
        `;
    }

    bindEvents() {
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                this.toggle();
            }
        });

        this.element.addEventListener('click', (e) => {
            if (e.target === this.element) this.close();
        });

        this.element.querySelector('#cp-close').addEventListener('click', () => this.close());

        const input = this.element.querySelector('#cp-search');
        input.addEventListener('input', (e) => {
            this.filterGames(e.target.value);
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.selectedIndex = Math.min(this.selectedIndex + 1, this.filteredGames.length - 1);
                this.updateSelection();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                this.selectedIndex = Math.max(this.selectedIndex - 1, 0);
                this.updateSelection();
            } else if (e.key === 'Enter') {
                e.preventDefault();
                this.launchSelected();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.close();
            }
        });

        this.element.querySelectorAll('.cp-cat-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.element.querySelectorAll('.cp-cat-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.activeCategory = e.target.dataset.cat;
                this.filterGames(input.value);
                input.focus();
            });
        });
    }

    filterGames(query = '') {
        const q = query.trim();
        const scoredGames = [];

        for (const game of this.games) {
            const cat = this.activeCategory.toLowerCase();
            const matchesCat = this.activeCategory === 'All' || 
                game.category.toLowerCase() === cat ||
                (Array.isArray(game.tags) && game.tags.some(t => t.toLowerCase() === cat));
            
            if (!matchesCat) continue;

            if (!q) {
                scoredGames.push({
                    ...game,
                    highlightedTitle: game.title,
                    fuzzyScore: 0
                });
                continue;
            }

            const titleScore = fuzzyScore(q, game.title);
            const idScore = fuzzyScore(q, (game.id || '').replace(/-/g, ' '));

            let bestAliasScore = { match: false, score: 0 };
            if (Array.isArray(game.slugAliases)) {
                for (const alias of game.slugAliases) {
                    const as = fuzzyScore(q, (alias || '').replace(/-/g, ' '));
                    if (as.match && as.score > bestAliasScore.score) {
                        bestAliasScore = as;
                    }
                }
            }

            const catScore = fuzzyScore(q, game.category);
            const creatorScore = fuzzyScore(q, game.creator);
            const descScore = fuzzyScore(q, game.description || '');

            let tagScore = 0;
            if (Array.isArray(game.tags)) {
                for (const tag of game.tags) {
                    const ts = fuzzyScore(q, tag);
                    if (ts.match && ts.score > tagScore) tagScore = ts.score;
                }
            }

            const matched = titleScore.match || idScore.match || bestAliasScore.match || catScore.match || creatorScore.match || descScore.match || tagScore > 0;
            if (matched) {
                const totalScore = 
                    (titleScore.match ? titleScore.score * 3.0 : 0) +
                    (idScore.match ? idScore.score * 2.5 : 0) +
                    (bestAliasScore.match ? bestAliasScore.score * 2.2 : 0) +
                    (catScore.match ? catScore.score * 1.8 : 0) +
                    (descScore.match ? descScore.score * 1.2 : 0) +
                    (creatorScore.match ? creatorScore.score * 1.0 : 0) +
                    (tagScore > 0 ? tagScore * 2.0 : 0);

                const highlightedTitle = titleScore.match 
                    ? highlightFuzzy(game.title, titleScore.indices)
                    : game.title;

                scoredGames.push({
                    ...game,
                    highlightedTitle,
                    fuzzyScore: totalScore
                });
            }
        }

        if (q) {
            scoredGames.sort((a, b) => b.fuzzyScore - a.fuzzyScore);
        }

        this.filteredGames = scoredGames;
        this.selectedIndex = 0;
        this.renderResults();
    }

    renderResults() {
        const resultsEl = this.element.querySelector('#cp-results');
        if (this.filteredGames.length === 0) {
            resultsEl.innerHTML = '<div class="cp-no-results" style="padding: 24px; text-align: center; color: var(--text-dim);">No games found matching your search.</div>';
            return;
        }

        resultsEl.innerHTML = this.filteredGames.map((game, index) => `
            <div class="cp-item ${index === this.selectedIndex ? 'selected' : ''}" data-index="${index}">
                <img src="${game.thumbnail || '/assets/logos/og-image.png'}" alt="${game.title}" class="cp-item-thumb" onerror="this.src='/assets/logos/og-image.png'">
                <div class="cp-item-info">
                    <h4>${game.highlightedTitle || game.title}</h4>
                    <div class="cp-item-tags">
                        <span class="cp-tag">${game.category}</span>
                        ${(game.tags || []).slice(0, 2).map(t => `<span class="cp-tag outline">${t}</span>`).join('')}
                    </div>
                </div>
                <div class="cp-item-launch">Launch ➜</div>
            </div>
        `).join('');

        resultsEl.querySelectorAll('.cp-item').forEach(item => {
            item.addEventListener('mouseenter', (e) => {
                this.selectedIndex = parseInt(e.currentTarget.dataset.index);
                this.updateSelection();
            });
            item.addEventListener('click', () => {
                this.launchSelected();
            });
        });
    }

    updateSelection() {
        const items = this.element.querySelectorAll('.cp-item');
        items.forEach((item, idx) => {
            if (idx === this.selectedIndex) {
                item.classList.add('selected');
                item.scrollIntoView({ block: 'nearest' });
            } else {
                item.classList.remove('selected');
            }
        });
    }

    launchSelected() {
        const selectedGame = this.filteredGames[this.selectedIndex];
        if (selectedGame) {
            this.close();
            window.history.pushState({}, '', `/game/${selectedGame.id}`);
            window.dispatchEvent(new PopStateEvent('popstate'));
        }
    }

    isOpen() {
        return !this.element.classList.contains('hidden');
    }

    open() {
        this.previousActiveElement = document.activeElement;
        this.element.classList.remove('hidden');
        const input = this.element.querySelector('#cp-search');
        if (input) {
            input.value = '';
            this.filterGames('');
            input.focus();
        }

        // Trap focus inside modal
        this.trapFocusHandler = (e) => {
            if (!this.isOpen()) return;
            if (e.key === 'Tab') {
                const focusables = this.element.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex="0"]');
                if (focusables.length === 0) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];

                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                this.close();
            }
        };
        document.addEventListener('keydown', this.trapFocusHandler);
    }

    close() {
        if (this.trapFocusHandler) {
            document.removeEventListener('keydown', this.trapFocusHandler);
            this.trapFocusHandler = null;
        }
        this.element.classList.add('hidden');
        if (this.previousActiveElement && typeof this.previousActiveElement.focus === 'function') {
            try { this.previousActiveElement.focus(); } catch (_) {}
            this.previousActiveElement = null;
        }
    }

    toggle() {
        if (this.isOpen()) this.close();
        else this.open();
    }
}
