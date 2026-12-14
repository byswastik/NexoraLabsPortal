# AGENTS.md

Before starting, run git pull. When done, commit and push.

NexoraPlay: a desktop + mobile browser arcade portal. Vite-built vanilla JS portal hosting bundled HTML5 games in sandboxed iframes, plus user-imported HTML "cartridges". Online sharing, moderation and leaderboards run on Cloudflare Pages Functions + D1.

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
```

## Layout

- `portal/` the site: `router/router.js`, `pages/GamePlayer.js` (iframe lifecycle, input, mute, score messages), `pages/CartridgePlay.js`, `cartridge/cartridgeValidator.js`, `metadata/games-db.js` (catalog).
- `games/active/<game>/index.html` bundled single-file games; `games/shared/` the SDK they all use (`nexora-sdk.js`, audio, juice, touch, `protocol.js`); `games/templates/`.
- `functions/` Pages Functions (`api/`, `c/`); `migrations/` D1 SQL.
- `sw.js` service worker / offline caching; `site.config.js` shared by the browser and `scripts/generate-seo.js`.
- `scripts/` and `tests/` the test harness; `docs/` architecture, SDK protocol, repository rules.

## Rules

- Read `docs/architecture.md`, `docs/sdk-protocol.md` and `docs/safety-and-repository-rules.md` before structural changes.
- Untrusted cartridges must never run in the bundled-game frame or same privilege path.
- Root-level audit/roadmap/masterplan docs, `_archive/` and `.agents/teamwork/` are historical; they don't describe current behavior.
- `.secrets/` holds a signing key and is gitignored. Never commit, print or move it.
- `VITE_PUBLIC_CONTACT_EMAIL` is set at build time and is public.
