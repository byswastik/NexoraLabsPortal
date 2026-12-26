# AGENTS.md

Before starting, run git pull. When done, commit and push.

NexoraPlay: a home for games people make with AI. Vite-built vanilla JS portal: users drop in a single-file HTML game ("cartridge"), play it offline in a sandbox, and publish it (no accounts; a creator key lives in the browser) to get a share link `/g/:id`, a daily leaderboard and a gallery spot. 16 bundled HTML5 games are the showroom. Publishing, gallery, moderation and leaderboards run on Cloudflare Pages Functions + D1 (free plan). Going live: `docs/deployment-guide.md`; launch plan: `docs/launch-plan.md`.

Engineering guardrails (visual checks, release criteria) live in `GEMINI.md` and apply to every agent. Read it before changing anything.

## Shared by several agents

Claude Code, Codex and Antigravity all work on this project, and this file is their shared instructions (Claude Code loads it through CLAUDE.md). Before starting any task:

- Read `HANDOFF.md` if it exists. It records the cross-agent handoff state.
- Run `git status --short` and review uncommitted changes. They may be another agent's unfinished work, so preserve them.

When you stop, update `HANDOFF.md` with what was done and what is next. Add project rules to this file rather than a tool-specific one, so every agent sees them.

## Commands

```powershell
npm ci
npm run dev            # generates SEO files, then starts Vite
npm run build          # vite build + static route/SEO generation
npm run preview
npm run test:fast      # quick contract/integration checks; run after most changes
npm test               # full scripted suite (long)
npm run test:browser   # Playwright
npm run export:syndicate   # builds per-platform zips into dist-syndicate/ (gitignored)
npm run setup:cloudflare   # one-time D1 + secrets setup on the owner's Cloudflare account
```

## Layout

- `portal/creator/` publish sheet, creator key (`creatorIdentity.js`), API client (`gamesApi.js`), score tracker, home hero; styles in `portal/styles/layers/creator.css` (`@layer creator`).
- `shared/games-core.js` limits and helpers shared by the games/creators/admin Functions; `shared/cdn-libraries.js` swaps CDN links to Phaser, p5, Matter, Howler and three.js for `public/vendor/` copies.
- `portal/` the site: `router/router.js`, `pages/GamePlayer.js` (iframe lifecycle, input, mute, score messages), `pages/CartridgePlay.js`, `cartridge/cartridgeValidator.js`, `metadata/games-db.js` (catalog).
- `games/active/<game>/index.html` bundled single-file games; `games/shared/` the SDK they all use (`nexora-sdk.js`, audio, juice, touch, `protocol.js`); `games/templates/`.
- `public/starters/<id>.txt` the small games (`/mini/<id>`, listed on `/mini`), each one readable HTML file that players may remix; `<id>.webp` is its cover, `words-<locale>.json` its texts in nine languages.
- `functions/` Pages Functions (`api/`, `c/`); `migrations/` D1 SQL.
- `sw.js` service worker / offline caching; `site.config.js` shared by the browser and `scripts/generate-seo.js`.
- `scripts/` and `tests/` the test harness; `docs/` architecture, SDK protocol, repository rules.

## Rules

- Read `docs/architecture.md`, `docs/sdk-protocol.md` and `docs/safety-and-repository-rules.md` before structural changes.
- Untrusted cartridges must never run in the bundled-game frame or same privilege path.
- Old audits, roadmaps and masterplans now live in `_archive/plans/`; they, the rest of `_archive/` and `.agents/teamwork/` are historical and don't describe current behavior. Don't add new plan documents at the repo root.
- `.secrets/` holds a signing key and is gitignored. Never commit, print or move it.
- A new small game touches: `public/starters/` (game, cover under 15 KB, words in all nine files), `public/og/mini-<id>.jpg`, `portal/creator/starters.js` (`STARTERS`, `KNOWN`, `GROUPS`), `remix.kind_*` in the locales, `portal/metadata/small-games.js` and `small-words.js`, `shared/small-scores.js` (the most it can give), and the counts in `scripts/test-made-games.js` and `scripts/playthrough-audit.js`. A remix request must stay under 14,000 characters in every language, so the file stays under about 12,150. `node tests/test-small-games.js` plays all of them by itself.
- `VITE_PUBLIC_CONTACT_EMAIL` is set at build time and is public.
- A CDN library that a cartridge may load goes through `shared/cdn-libraries.js` and a pinned copy in `public/vendor/` with its license listed in `public/vendor/LICENSES.md`. Both the browser validator and `functions/api/cart` must call `normalizeCdnLibraries`.
- New creator UI styles go in `@layer creator` (`portal/styles/layers/creator.css`), with an `oled` variant for anything coloured.
- `scripts/visual-browser-audit.js` mocks `/api/**` with fixtures so the creator screens render in CI. On pull requests it prints small JPEG previews between `=====INLINE-JPEG name BEGIN=====` markers in the job log, because CI artifacts may be unreachable for agents; decode them to look at the screens.
- The GPU frame-rate CI job fails on GitHub's runners (no GPU). Judge a PR by the product checks job. Do not re-add any skip of FPS gates.
- The production Cloudflare account, database and secrets belong to the owner. Agents never create accounts or set secrets there; `npm run setup:cloudflare` is run by the owner.
