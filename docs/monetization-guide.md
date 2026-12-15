# NexoraPlay Banner-Only Monetization Guide

NexoraPlay runs on Cloudflare Pages Free Tier (`$0.00/mo`) with **zero third-party programmatic ad networks** today (no A-ADS, no Monetag/Adsterra pop-unders, no video ads ever).

---

## 1. Active Revenue Channels

Rule one: **banners only, never video**, no pop-ups, no ad network scripts and no trackers. Every
paid spot is a plain link that says "Sponsored" and opens in a new tab with `rel="sponsored"`.

1. **Sponsor banners (`shared/sponsor-campaigns.js`), the main earner**
   - Two spots: below every game (`game-below`, 728x90 / 320x50, zero-CLS) and one tile in the
     gallery after the sixth game (`gallery-tile`, only once the gallery has 7+ games).
   - The picker shows a booked paid sponsor first, then an affiliate, then the house banner that
     links to `/advertise` and sells the spot itself. So the spot is never empty and never shady.
   - Counting: the browser sends 1 in 10 views (half on screen for a second) and every click to
     `/api/sponsor/event`, stored per day in D1 table `sponsor_stats` (migration 0007). No cookie,
     no visitor id. Public 30-day totals: `/api/sponsor/stats` (shown on `/advertise`). Per-campaign
     report for a sponsor: `GET /api/admin/sponsors?campaign=<id>` with `Authorization: Bearer <ADMIN_TOKEN>`.
   - To book a sponsor: add an entry to `SPONSOR_CAMPAIGNS` (id, kind `sponsor`, words, https link,
     placements, start/end dates, optional picture under `public/assets/sponsors/`) and deploy.
   - Who to approach first: AI coding tools and game tools whose users make games here (the
     `/made-with/<tool>` pages show which tools bring the most games), indie games, and gaming
     gear. Not gambling, crypto or adult brands.
2. **Affiliates**
   - Opera GX: the entry `opera-gx` is ready and stays hidden until the tracking link from the
     Opera GX affiliate program is pasted into its `url`. It fills the game spot whenever no
     paid sponsor is booked.
   - Creator toolkit links (`MONETIZATION_CONFIG.creatorToolkit`).
3. **Sponsored AI game jams**: a brand names a themed jam; its name and link go on the jam page and
   entries. Sold through `/advertise`.
4. **Later, once there is a custom domain and steady traffic**: Google AdSense **display banners
   only** in the same two spots (never video, auto ads off). Not before: AdSense approval needs a
   custom domain and real traffic, and a calm site is the selling point for sponsors.
5. **Offline Ed25519 Gold Supporter Keys (`NXGOLD-...`)**: checkout is paused. Minted offline with
   `node scripts/supporter-keygen.mjs`; set `MONETIZATION_CONFIG.supporter.checkoutUrl` to turn on.
6. **Web Game Syndication (`scripts/export-syndicate.js`)** for NexoraPlay's own games.
7. `partnerSlot` in `monetization.config.js` still works as a single site-wide override for the
   game spot, but new sponsors belong in `shared/sponsor-campaigns.js`, which also counts them.

---

## 2. `ads.txt`

`/ads.txt` (`public/ads.txt`) explicitly documents that NexoraPlay runs zero programmatic ad sellers.
