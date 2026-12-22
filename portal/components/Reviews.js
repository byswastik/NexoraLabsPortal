import { showToast } from './Toast.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { icon } from '../utils/icons.js';

export class Reviews {
    constructor(gameId) {
        this.gameId = gameId;
        this.element = document.createElement('div');
        this.element.className = 'reviews-container';
        this.selectedRating = 5;
        this.reviews = [];
        this.isFormExpanded = false;
        this.init();
    }

    init() {
        this.loadReviews();
        this.render();
        this.bindEvents();
    }

    loadReviews() {
        // Storage can throw when a browser blocks it (cookies off, some private modes).
        let stored = null;
        try { stored = localStorage.getItem('nexora_reviews_' + this.gameId); } catch (e) { stored = null; }
        if (stored) {
            try {
                this.reviews = JSON.parse(stored);
                if (!Array.isArray(this.reviews)) this.reviews = [];
            } catch(e) {
                this.reviews = [];
            }
        } else {
            this.reviews = [];
        }
    }

    saveReview(rating, text, tags) {
        let userProfile = {};
        try {
            if (typeof localStorage !== 'undefined') {
                userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
            }
        } catch(e) {}
        const username = userProfile.username || 'Player';
        
        const newReview = {
            user: String(username).slice(0, 32),
            rating: Math.max(1, Math.min(5, Number(rating) || 5)),
            text: String(text || '').slice(0, 500),
            tags: Array.isArray(tags) ? tags.slice(0, 4) : [],
            date: new Date().toISOString()
        };

        this.reviews.unshift(newReview);
        
        // Hard-cap reviews per game to 20 items to prevent storage exhaustion
        if (this.reviews.length > 20) {
            this.reviews = this.reviews.slice(0, 20);
        }

        try {
            if (typeof localStorage !== 'undefined') {
                localStorage.setItem('nexora_reviews_' + this.gameId, JSON.stringify(this.reviews));
            }
        } catch (e) {
            console.warn('Nexora: Review storage quota reached, continuing with in-memory render', e);
        }

        this.render();
        showToast(i18n.t('reviews.saved'));
    }

    render() {
        const hasReviews = this.reviews.length > 0;
        const avgRating = hasReviews
            ? (this.reviews.reduce((a, b) => a + Number(b.rating || 5), 0) / this.reviews.length).toFixed(1)
            : '—';
        let localReaction = '';
        try {
            localReaction = localStorage.getItem(`nexora_rating_${this.gameId}`) || '';
        } catch (_) {}
        const showForm = hasReviews || this.isFormExpanded;

        this.element.innerHTML = `
            <div class="reviews-card">
                <div class="rev-header">
                    <h3>${escapeHtml(i18n.t('reviews.title'))}</h3>
                    <div class="rev-summary">
                        ${hasReviews ? `
                            <span class="rev-score">${avgRating}</span>
                            <div class="rev-stars-summary">${this.getStarsHtml(Math.round(parseFloat(avgRating)))}</div>
                            <span class="rev-count">(${escapeHtml(i18n.t('reviews.verified_count', { count: this.reviews.length }))})</span>
                        ` : `
                            <div class="rev-quick-reaction" role="group" aria-label="${escapeHtml(i18n.t('reviews.quick_prompt'))}">
                                <button type="button" class="rev-thumb-chip ${localReaction === 'like' ? 'active' : ''}" data-reaction="like" aria-pressed="${localReaction === 'like' ? 'true' : 'false'}">${icon('up', 15)}<span>${escapeHtml(i18n.t('reviews.thumbs_up'))}</span></button>
                                <button type="button" class="rev-thumb-chip ${localReaction === 'dislike' ? 'active' : ''}" data-reaction="dislike" aria-pressed="${localReaction === 'dislike' ? 'true' : 'false'}">${icon('down', 15)}<span>${escapeHtml(i18n.t('reviews.thumbs_down'))}</span></button>
                                <button type="button" id="btn-toggle-review-form" class="rev-write-toggle" aria-expanded="${showForm ? 'true' : 'false'}">${escapeHtml(i18n.t('reviews.write_btn'))}</button>
                            </div>
                        `}
                    </div>
                </div>

                <div class="rev-form ${showForm ? '' : 'hidden'}">
                    <h4 class="rev-form-title">${escapeHtml(i18n.t('reviews.write_btn'))}</h4>
                    <div class="rev-input-stars" id="rev-input-stars" role="radiogroup" aria-label="${escapeHtml(i18n.t('reviews.rating_aria'))}">
                        ${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === this.selectedRating ? 'true' : 'false'}" aria-label="${escapeHtml(i18n.t('reviews.star_aria', { count: i }))}" tabindex="${i === this.selectedRating ? '0' : '-1'}" data-val="${i}" class="rev-star-btn ${i <= this.selectedRating ? 'filled' : ''}">★</button>`).join('')}
                    </div>
                    <textarea id="rev-text" aria-label="${escapeHtml(i18n.t('reviews.write_btn'))}" maxlength="500" placeholder="${escapeHtml(i18n.t('reviews.placeholder'))}"></textarea>
                    <div class="rev-tags-select" role="group" aria-label="${escapeHtml(i18n.t('reviews.tags_aria'))}">
                        <button type="button" class="rev-tag-opt selected" aria-pressed="true">${escapeHtml(i18n.t('reviews.tag_smooth'))}</button>
                        <button type="button" class="rev-tag-opt" aria-pressed="false">${escapeHtml(i18n.t('reviews.tag_fun'))}</button>
                        <button type="button" class="rev-tag-opt" aria-pressed="false">${escapeHtml(i18n.t('reviews.tag_art'))}</button>
                        <button type="button" class="rev-tag-opt" aria-pressed="false">${escapeHtml(i18n.t('reviews.tag_hard'))}</button>
                    </div>
                    <button type="button" id="submit-review" class="btn-cyber">${escapeHtml(i18n.t('reviews.submit_btn'))}</button>
                    <p class="rev-local-note">${escapeHtml(i18n.t('reviews.local_note'))}</p>
                </div>

                ${hasReviews ? `
                <div class="rev-list">
                    ${this.reviews.map(r => `
                        <div class="rev-item">
                            <div class="rev-item-header">
                                <span class="rev-user">${escapeHtml(r.user || i18n.t('reviews.you'))}</span>
                                <span class="rev-date">${escapeHtml(this.formatDate(r.date))}</span>
                            </div>
                            <div class="rev-item-stars">${this.getStarsHtml(r.rating || 5)}</div>
                            <p class="rev-text">${escapeHtml(r.text || '')}</p>
                            <div class="rev-item-tags">
                                ${(r.tags || []).map(t => `<span class="rev-tag">${escapeHtml(t)}</span>`).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>` : ''}
            </div>
        `;
    }

    /** A saved ISO date in the player's language; older entries kept plain text, shown as is. */
    formatDate(value) {
        const d = value ? new Date(value) : null;
        if (!d || Number.isNaN(d.getTime())) return String(value || '');
        try {
            return new Intl.DateTimeFormat(i18n.currentLocale || undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
        } catch (_) {
            return d.toISOString().slice(0, 10);
        }
    }

    getStarsHtml(rating) {
        let html = '';
        for (let i = 1; i <= 5; i++) {
            html += `<span class="star ${i <= rating ? 'filled' : ''}">★</span>`;
        }
        return html;
    }

    updateStarsForm() {
        const stars = this.element.querySelectorAll('#rev-input-stars .rev-star-btn, #rev-input-stars span');
        stars.forEach(s => {
            const val = parseInt(s.dataset.val, 10);
            const isSelected = val === this.selectedRating;
            if (val <= this.selectedRating) s.classList.add('filled');
            else s.classList.remove('filled');
            if (s.getAttribute('role') === 'radio') {
                s.setAttribute('aria-checked', isSelected ? 'true' : 'false');
                s.setAttribute('tabindex', isSelected ? '0' : '-1');
            }
        });
    }

    bindEvents() {
        this.element.addEventListener('click', (e) => {
            const reactionBtn = e.target.closest('.rev-thumb-chip[data-reaction]');
            if (reactionBtn) {
                const reaction = reactionBtn.dataset.reaction === 'dislike' ? 'dislike' : 'like';
                try {
                    const key = `nexora_rating_${this.gameId}`;
                    const current = localStorage.getItem(key);
                    const nextVal = current === reaction ? '' : reaction;
                    if (nextVal) localStorage.setItem(key, nextVal);
                    else localStorage.removeItem(key);
                    window.dispatchEvent(new CustomEvent('nexora_rating_updated', { detail: { gameId: this.gameId, rating: nextVal } }));
                } catch (_) {}
                showToast(i18n.t('reviews.voted_thanks'));
                this.render();
                return;
            }

            if (e.target.id === 'btn-toggle-review-form') {
                this.isFormExpanded = !this.isFormExpanded;
                this.render();
                return;
            }

            const starBtn = e.target.closest('#rev-input-stars .rev-star-btn, #rev-input-stars span');
            if (starBtn) {
                this.selectedRating = parseInt(starBtn.dataset.val, 10);
                this.updateStarsForm();
                return;
            }
            
            if (e.target.classList.contains('rev-tag-opt')) {
                const isSelected = e.target.classList.toggle('selected');
                e.target.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
                return;
            }
            
            if (e.target.id === 'submit-review') {
                const textInput = this.element.querySelector('#rev-text');
                const text = textInput ? textInput.value : '';
                const tags = Array.from(this.element.querySelectorAll('.rev-tag-opt.selected')).map(el => (el.textContent || '').trim());
                if (!text || text.trim() === '') {
                    showToast(i18n.t('reviews.type_first'));
                    return;
                }
                const cleanText = text.trim().slice(0, 500);
                this.saveReview(this.selectedRating, cleanText, tags);
                if (textInput) textInput.value = '';
            }
        });

        this.element.addEventListener('keydown', (e) => {
            const starBtn = e.target.closest('#rev-input-stars .rev-star-btn');
            if (!starBtn) return;
            const stars = Array.from(this.element.querySelectorAll('#rev-input-stars .rev-star-btn'));
            if (stars.length === 0) return;

            let nextRating = null;
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                nextRating = this.selectedRating >= 5 ? 1 : this.selectedRating + 1;
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                nextRating = this.selectedRating <= 1 ? 5 : this.selectedRating - 1;
            } else if (e.key === 'Home') {
                nextRating = 1;
            } else if (e.key === 'End') {
                nextRating = 5;
            }

            if (nextRating !== null) {
                e.preventDefault();
                this.selectedRating = nextRating;
                this.updateStarsForm();
                stars[nextRating - 1]?.focus();
            }
        });
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
        this.reviews = [];
    }

    getElement() {
        return this.element;
    }
}
