# NexoraPlay Zero-Ad Monetization & Syndication Guide

NexoraPlay runs on Cloudflare Pages Free Tier (`$0.00/mo`) with **zero third-party programmatic ad networks** (no Google AdSense, no A-ADS, no Monetag/Adsterra pop-unders).

---

## 1. Active Revenue Channels

1. **Offline Ed25519 Gold Supporter Keys (`NXGOLD-...`)**
   - Minted offline with `node scripts/supporter-keygen.mjs --init` and `--mint <count>`.
   - Verified 100% client-side in `portal/cartridge/supporterKey.js` via SubtleCrypto Ed25519.
   - Configure an external checkout link (e.g., Ko-fi / Gumroad / LemonSqueezy) in `MONETIZATION_CONFIG.supporter.checkoutUrl` whenever ready.
2. **Optional Direct Partner Sponsorships (`partnerSlot` & `sponsoredTile`)**
   - Disabled by default (`enabled: false`) so no unconfigured sponsor UI renders.
   - Zero-CLS containment (`728 / 90` desktop, `320 / 50` mobile, `contain: layout size`) is preserved in `#nexora-banner-slot`.
3. **Web Game Syndication (`scripts/export-syndicate.js`)**
   - Export any NexoraPlay original game cleanly with `--target=poki|crazygames|gamepix|itch|syndicate` via `SyndicateAdapter` in `games/shared/nexora-sdk.js`.

---

## 2. `ads.txt`

`/ads.txt` (`public/ads.txt`) explicitly documents that NexoraPlay runs zero programmatic ad sellers.
