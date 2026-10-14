import { showToast } from './Toast.js';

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
            } catch(e) {
                this.reviews = this.getDefaultReviews();
            }
        } else {
            this.reviews = this.getDefaultReviews();
        }
    }

    getDefaultReviews() {
        return [
            { user: 'NeonValkyrie', rating: 5, text: 'Absolutely breathtaking! The cyber aesthetic and 60fps performance are perfectly nailed.', tags: ['Vibrant Aesthetics', 'Ultra Smooth 60FPS'], date: '2 days ago' },
            { user: 'CipherZero', rating: 4, text: 'Great gameplay loop with instant responsive controls. Highly replayable!', tags: ['High Skill Ceiling', 'Addictive Gameplay'], date: '1 week ago' }
        ];
    }

    saveReview(rating, text, tags) {
        const userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
        const username = userProfile.username || localStorage.getItem('nexora_username') || 'You (Operative)';
        
        this.reviews.unshift({
            user: username,
            rating,
            text,
            tags,
            date: 'Just now'
        });
        localStorage.setItem('nexora_reviews_' + this.gameId, JSON.stringify(this.reviews));
        this.render();
        showToast('Review Transmission Broadcasted!');
    }

    render() {
        const avgRating = this.reviews.length > 0
            ? (this.reviews.reduce((a, b) => a + b.rating, 0) / this.reviews.length).toFixed(1)
            : '5.0';

        this.element.innerHTML = `
            <div class="reviews-card">
                <div class="rev-header">
                    <h3>Community Reviews & Transmissions</h3>
                    <div class="rev-summary">
                        <span class="rev-score">${avgRating}</span>
                        <div class="rev-stars-summary">
                            ${this.getStarsHtml(Math.round(parseFloat(avgRating)))}
                        </div>
                        <span class="rev-count">(${this.reviews.length} transmissions)</span>
                    </div>
                </div>

                <div class="rev-form">
                    <h4 style="color: var(--text-high); font-size: 0.95rem; margin-bottom: 8px;">Transmit Your Review</h4>
                    <div class="rev-input-stars" id="rev-input-stars">
                        ${[1, 2, 3, 4, 5].map(i => `<span data-val="${i}" class="${i <= this.selectedRating ? 'filled' : ''}">★</span>`).join('')}
                    </div>
                    <textarea id="rev-text" placeholder="Share your gameplay experience, tips, or tactics with other operatives..."></textarea>
                    <div class="rev-tags-select">
                        <span class="rev-tag-opt selected">Ultra Smooth 60FPS</span>
                        <span class="rev-tag-opt">Addictive Gameplay</span>
                        <span class="rev-tag-opt">Vibrant Aesthetics</span>
                        <span class="rev-tag-opt">High Skill Ceiling</span>
                    </div>
                    <button id="submit-review" class="btn-cyber">Transmit Review ➜</button>
                </div>

                <div class="rev-list">
                    ${this.reviews.map(r => `
                        <div class="rev-item">
                            <div class="rev-item-header">
                                <span class="rev-user">${r.user}</span>
                                <span class="rev-date">${r.date}</span>
                            </div>
                            <div class="rev-item-stars">${this.getStarsHtml(r.rating)}</div>
                            <p class="rev-text">${r.text}</p>
                            <div class="rev-item-tags">
                                ${(r.tags || []).map(t => `<span class="rev-tag">${t}</span>`).join('')}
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
            if (parseInt(s.dataset.val) <= this.selectedRating) s.classList.add('filled');
            else s.classList.remove('filled');
        });
    }

    bindEvents() {
        this.element.addEventListener('click', (e) => {
            const starSpan = e.target.closest('#rev-input-stars span');
            if (starSpan) {
                this.selectedRating = parseInt(starSpan.dataset.val);
                this.updateStarsForm();
                return;
            }
            
            if (e.target.classList.contains('rev-tag-opt')) {
                e.target.classList.toggle('selected');
                return;
            }
            
            if (e.target.id === 'submit-review') {
                const text = this.element.querySelector('#rev-text').value;
                const tags = Array.from(this.element.querySelectorAll('.rev-tag-opt.selected')).map(el => el.innerText.trim());
                if (!text || text.trim() === '') {
                    showToast('Please type a review message first.');
                    return;
                }
                this.saveReview(this.selectedRating, text.trim(), tags);
            }
        });
    }

    getElement() {
        return this.element;
    }
}
