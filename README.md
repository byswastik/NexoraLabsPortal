# NexoraPlay

NexoraPlay is a desktop and mobile browser arcade. Players can browse games and save progress locally. Creators can import HTML cartridges. Sharing and online scores depend on edge services.

## Development

Use Node.js and npm from the repository root.

| Command | Purpose |
| --- | --- |
| npm ci | Install locked dependencies in a fresh checkout |
| npm run dev | Generate SEO files and start Vite |
| npm run build | Bundle the portal and generate static routes |
| npm run preview | Preview the built site locally |
| npm run test:fast | Run selected integration and contract checks |
| npm test | Run the broader scripted suite |
| npm run test:browser | Run Playwright with installed browsers |

Review generated changes after builds. A static preview cannot validate deployed edge bindings. Follow [engineering guardrails](GEMINI.md) for visual checks and release criteria.

## Implementation map

- The [catalog](portal/metadata/games-db.js) describes 16 bundled games in games/active/. The [router](portal/router/router.js) selects views. [GamePlayer](portal/pages/GamePlayer.js) manages frame lifecycle, input, mute and score messages through the [shared SDK](games/shared/).
- [Validation](portal/cartridge/cartridgeValidator.js), local storage and [playback](portal/pages/CartridgePlay.js) form a separate path for user cartridges. Keep untrusted content out of the bundled game frame.
- The [service worker](sw.js) manages caching. Test offline behavior with the intended assets cached. [Pages Functions](functions/) and [D1 migrations](migrations/) support sharing, moderation, deletion requests and leaderboards.
- [Site configuration](site.config.js) feeds both the browser and [static page generator](scripts/generate-seo.js). Set VITE_PUBLIC_CONTACT_EMAIL in the build process environment to a monitored public mailbox for support, privacy and takedowns. This value is public in HTML and JavaScript. Verify delivery before publishing. Unconfigured builds display an unavailable notice.

## Working agreements

Read the [architecture](docs/architecture.md), [SDK protocol](docs/sdk-protocol.md) and [repository rules](docs/safety-and-repository-rules.md). Treat earlier audits, roadmaps, agent handoffs and archives as historical context. Previous catalog sizes, benchmark results and provider proposals do not establish current behavior or permission to publish.
