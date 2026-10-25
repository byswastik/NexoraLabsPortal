import { showToast } from './Toast.js';
import { escapeHtml } from '../utils/escapeHtml.js';

export class Reviews {
    constructor(gameId) {
        this.gameId = gameId;
        this.element = document.createElement('div');
        this.element.className = 'reviews-container';
        this.selectedRating = 5;
        this.reviews = [];
        this.init();
    }

    init() {
        this.loadReviews();
        this.render();
        this.bindEvents();
    }

    loadReviews() {
        const stored = localStorage.getItem('nexora_reviews_' + this.gameId);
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
            date: 'Just now'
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
        showToast('Review submitted successfully!');
    }

    render() {
        const hasReviews = this.reviews.length > 0;
        const avgRating = hasReviews
            ? (this.reviews.reduce((a, b) => a + Number(b.rating || 5), 0) / this.reviews.length).toFixed(1)
            : '—';

        this.element.innerHTML = `
            <div class="reviews-card">
                <div class="rev-header">
                    <h3>Player Reviews</h3>
                    <div class="rev-summary">
                        <span class="rev-score">${avgRating}</span>
                        <div class="rev-stars-summary">
                            ${hasReviews ? this.getStarsHtml(Math.round(parseFloat(avgRating))) : '<span style="color:var(--text-dim);font-size:0.75rem;">No ratings yet</span>'}
                        </div>
                        <span class="rev-count">(${hasReviews ? `${this.reviews.length} ${this.reviews.length === 1 ? 'review' : 'reviews'}` : 'Be the first to review!'})</span>
                    </div>
                </div>

                <div class="rev-form">
                    <h4 style="color: var(--text-high); font-size: 0.95rem; margin-bottom: 8px;">Leave a Review</h4>
                    <div class="rev-input-stars" id="rev-input-stars">
                        ${[1, 2, 3, 4, 5].map(i => `<span data-val="${i}" class="${i <= this.selectedRating ? 'filled' : ''}">★</span>`).join('')}
                    </div>
                    <textarea id="rev-text" maxlength="500" placeholder="Share your gameplay thoughts, tips, or favorite strategies..."></textarea>
                    <div class="rev-tags-select">
                        <span class="rev-tag-opt selected">Smooth 60FPS</span>
                        <span class="rev-tag-opt">Fun Gameplay</span>
                        <span class="rev-tag-opt">Great Art</span>
                        <span class="rev-tag-opt">Challenging</span>
                    </div>
                    <button id="submit-review" class="btn-cyber">Submit Review ➜</button>
                </div>

                <div class="rev-list">
                    ${this.reviews.length === 0 ? `
                        <div style="text-align: center; padding: 24px 12px; color: var(--text-medium); font-size: 0.9rem;">
                            No player reviews submitted yet. Be the first to share your review!
                        </div>
                    ` : this.reviews.map(r => `
                        <div class="rev-item">
                            <div class="rev-item-header">
                                <span class="rev-user">${escapeHtml(r.user || 'Player')}</span>
                                <span class="rev-date">${escapeHtml(r.date || 'Recently')}</span>
                            </div>
                            <div class="rev-item-stars">${this.getStarsHtml(r.rating || 5)}</div>
                            <p class="rev-text">${escapeHtml(r.text || '')}</p>
                            <div class="rev-item-tags">
                                ${(r.tags || []).map(t => `<span class="rev-tag">${escapeHtml(t)}</span>`).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    getStarsHtml(rating) {
        let html = '';
        for (let i = 1; i <= 5; i++) {
            html += `<span class="star ${i <= rating ? 'filled' : ''}">★</span>`;
        }
        return html;
    }

    updateStarsForm() {
        const stars = this.element.querySelectorAll('#rev-input-stars span');
        stars.forEach(s => {
            if (parseInt(s.dataset.val, 10) <= this.selectedRating) s.classList.add('filled');
            else s.classList.remove('filled');
        });
    }

    bindEvents() {
        this.element.addEventListener('click', (e) => {
            const starSpan = e.target.closest('#rev-input-stars span');
            if (starSpan) {
                this.selectedRating = parseInt(starSpan.dataset.val, 10);
                this.updateStarsForm();
                return;
            }
            
            if (e.target.classList.contains('rev-tag-opt')) {
                e.target.classList.toggle('selected');
                return;
            }
            
            if (e.target.id === 'submit-review') {
                const textInput = this.element.querySelector('#rev-text');
                const text = textInput ? textInput.value : '';
                const tags = Array.from(this.element.querySelectorAll('.rev-tag-opt.selected')).map(el => el.innerText.trim());
                if (!text || text.trim() === '') {
                    showToast('Please type a review message first.');
                    return;
                }
                const cleanText = text.trim().slice(0, 500);
                this.saveReview(this.selectedRating, cleanText, tags);
                if (textInput) textInput.value = '';
            }
        });
    }

    getElement() {
        return this.element;
    }
}
