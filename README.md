# NexoraPlay

NexoraPlay is a home for the games people make with AI. Drop in what any AI tool hands out (an HTML file, a pasted answer, a folder or a zipped project) and it plays at once, offline. Publish it without an account to get a share link, a daily leaderboard and challenge links, and optionally a place in the public gallery, where others can remix it if its maker allows that. Sixteen bundled games show what a polished browser game feels like, and 40 small ones, from solitaire to a hill drive, are there to play at once and to remix.

- Going live: [deployment guide](docs/deployment-guide.md) (Cloudflare free plan; one setup command).
- What to do after launch: [launch plan](docs/launch-plan.md).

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
| npm run setup:cloudflare | One-time Cloudflare database and secrets setup (see the deployment guide) |

Review generated changes after builds. A static preview cannot validate deployed edge bindings. Follow [engineering guardrails](GEMINI.md) for visual checks and release criteria.

## Implementation map

- The [catalog](portal/metadata/games-db.js) describes 16 bundled games in games/active/. The [router](portal/router/router.js) selects views. [GamePlayer](portal/pages/GamePlayer.js) manages frame lifecycle, input, mute and score messages through the [shared SDK](games/shared/).
- [Validation](portal/cartridge/cartridgeValidator.js), local storage and [playback](portal/pages/CartridgePlay.js) form a separate path for user cartridges. Keep untrusted content out of the bundled game frame. [CDN library swaps](shared/cdn-libraries.js) replace links to Phaser, p5, Matter, Howler and three.js with the copies in [public/vendor](public/vendor/LICENSES.md), so imported games work offline inside the sandbox.
- [Creator features](portal/creator/) (publish sheet, browser-held creator key, score tracking, home hero) talk to the [games](functions/api/games/), [creators](functions/api/creators/) and [admin](functions/api/admin/) Functions, which share [games-core](shared/games-core.js). Pages: [Explore](portal/pages/Explore.js), [My games](portal/pages/MyGames.js), [creator profile](portal/pages/CreatorProfile.js), [Admin](portal/pages/Admin.js).
- The [service worker](sw.js) manages caching. Test offline behavior with the intended assets cached. [Pages Functions](functions/) and [D1 migrations](migrations/) support sharing, moderation, deletion requests and leaderboards.
- [Site configuration](site.config.js) feeds both the browser and [static page generator](scripts/generate-seo.js). Set VITE_PUBLIC_CONTACT_EMAIL in the build process environment to a monitored public mailbox for support, privacy and takedowns. This value is public in HTML and JavaScript. Verify delivery before publishing. Unconfigured builds display an unavailable notice.

## Working agreements

Read the [architecture](docs/architecture.md), [SDK protocol](docs/sdk-protocol.md) and [repository rules](docs/safety-and-repository-rules.md). Treat earlier audits, roadmaps, agent handoffs and archives (now in `_archive/plans/`) as historical context. Previous catalog sizes, benchmark results and provider proposals do not establish current behavior or permission to publish.
