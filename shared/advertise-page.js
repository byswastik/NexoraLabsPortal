/**
 * Words for /advertise, shared by the SPA view and the edge Function that prerenders it, so a
 * search engine and a visitor read the same page. No prices here: the owner quotes those by mail.
 */

export const ADVERTISE_PAGE = Object.freeze({
  title: 'Advertise on NexoraPlay: one calm banner, no video',
  heading: 'Advertise on NexoraPlay',
  description:
    'Reach people who play and make games with Claude, ChatGPT, Gemini and other AI tools. One labelled banner at a time, with no video, no pop-ups and no trackers.',
  intro:
    'NexoraPlay is where people play games made with Claude, ChatGPT, Gemini and other AI tools. We keep it calm on purpose: no video ads, no pop-ups and no ad networks following players around. That leaves room for one sponsor at a time, and that sponsor gets noticed.',
  sections: Object.freeze([
    {
      heading: 'Where your banner goes',
      points: [
        'Below every game: 728 by 90 pixels on computers and 320 by 50 on phones.',
        'One tile in the gallery of AI-made games, between the games themselves.',
        'Booked by the week or the month, one sponsor per spot.'
      ]
    },
    {
      heading: 'What we allow',
      points: [
        'Every banner is marked Sponsored and opens your site in a new tab.',
        'A still picture or plain words. No video, no sound and nothing that flashes.',
        'No scripts and no trackers: just your link, with tags so you can count the visits in your own analytics.',
        'Games, game tools, AI tools and things for players and makers fit best. No gambling, crypto or adult brands.'
      ]
    },
    {
      heading: 'Sponsor a weekly theme',
      points: [
        'Every week makers get one theme, like "one button" or "in the dark", with its own page that stays up afterwards.',
        'Your banner sits on the theme page for the week you book, marked Sponsored. Entries are ranked by real player likes, never by sponsors.'
      ]
    },
    {
      heading: 'What you get back',
      points: [
        'A report of how many people saw and clicked your banner, by day.',
        'If the numbers disappoint, tell us and we will work it out together.'
      ]
    }
  ])
});

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** Formats a count for people: 12,400 and so on. */
export function formatStat(n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  return v.toLocaleString('en-US');
}

/**
 * The page's body as HTML. `stats` is { bannerViews, bannerClicks, days } or null;
 * `contactHtml` is trusted markup for the contact line (already escaped by the caller).
 */
export function renderAdvertiseArticle({ stats = null, contactHtml = '', ctaHref = '/contact', ctaSpa = false } = {}) {
  const p = ADVERTISE_PAGE;
  const cta = `<a class="btn-cyber advertise-cta" href="${esc(ctaHref)}"${ctaSpa ? ' data-link' : ''}>Book a spot</a>`;
  const numbers = stats && Number(stats.bannerViews) > 0
    ? `<p class="advertise-stats" id="advertise-stats">In the last ${esc(stats.days || 30)} days, banners here were seen ${esc(formatStat(stats.bannerViews))} times and clicked ${esc(formatStat(stats.bannerClicks))} times.</p>`
    : '<p class="advertise-stats" id="advertise-stats" hidden></p>';
  return `
    <article class="advertise-page">
      <h1 class="advertise-title">${esc(p.heading)}</h1>
      <p class="advertise-intro">${esc(p.intro)}</p>
      ${cta}
      ${numbers}
      ${p.sections.map(s => `
      <section class="advertise-section">
        <h2 class="advertise-section-title">${esc(s.heading)}</h2>
        <ul class="advertise-points">${s.points.map(pt => `<li>${esc(pt)}</li>`).join('')}</ul>
      </section>`).join('')}
      <section class="advertise-section advertise-contact">
        <h2 class="advertise-section-title">Book a spot</h2>
        <p>${contactHtml || 'Write to us from the <a href="/contact">Contact page</a> with your brand, the spot you want and the dates. We answer within two days.'}</p>
        ${cta}
      </section>
    </article>`;
}
