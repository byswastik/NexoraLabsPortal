# Going live on Cloudflare (free plan)

NexoraPlay runs on Cloudflare Pages (the website), Pages Functions (the small APIs for publishing,
the gallery and leaderboards) and D1 (the database). All three fit Cloudflare's free plan:
no card is needed. Only you can do steps 1 and 3, because they open an account and connect it to
your GitHub. Everything else is one command.

You need: your laptop with this repo checked out and Node.js 22, about 20 minutes, and an email
address you are happy to show publicly on the site for support, privacy and takedown requests.

## 1. Make a free Cloudflare account

1. Open https://dash.cloudflare.com/sign-up and sign up with your email.
2. Confirm the email Cloudflare sends you.
3. When it asks about a plan or a domain, skip it. You do not need a domain: the site will live at
   `nexoraplay.pages.dev`.

## 2. Create the database (one command)

In a terminal, in the repo folder:

```sh
git pull
npx wrangler login
npm run setup:cloudflare
```

- `wrangler login` opens your browser. Sign in to Cloudflare and press **Allow**.
- The setup command creates the free database, writes its id into `wrangler.toml`, fills in the
  tables, and asks **Commit and push wrangler.toml to main now?** Type `y`.
- It then says the Pages project does not exist yet. That is expected: do step 3, then come back.

## 3. Connect the site to GitHub (in the Cloudflare dashboard)

1. In the dashboard, open **Workers & Pages** in the left menu.
2. Press **Create application**, then the link at the bottom to continue to **Pages**, then
   **Import an existing Git repository**.
3. Choose **GitHub**, sign in if asked, and let Cloudflare see the `NexoraLabsPortal` repository
   (you can allow only that one repository).
4. Pick `byswastik/NexoraLabsPortal` and press **Begin setup**.
5. Fill in:

   | Setting | Value |
   | --- | --- |
   | Project name | `nexoraplay` |
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

6. Press **Save and Deploy** and wait for the first build to finish (a few minutes).

If `nexoraplay` is already taken by someone else, use another name, then change
`name` in `wrangler.toml`, `url` in `site.config.js` and the `nexoraplay.pages.dev` links in
`index.html` to match, and run `npm run setup:cloudflare` with that name set in `PROJECT` at the top
of `scripts/setup-cloudflare.js`. Or ask Claude to do the renaming for you.

## 4. Finish the setup (same command again)

```sh
npm run setup:cloudflare
```

It now finds the project, asks once for your public contact email, and sets four secrets:
two random keys that sign scores, a random admin password, and the contact email. Nothing is shown
on screen. Your admin password is saved in `.secrets/nexora-admin-token.txt` on your laptop; it is
never committed.

Then, in the dashboard: open the `nexoraplay` project, go to **Deployments**, and press
**Retry deployment** on the newest one, so the site is rebuilt with the secrets.

## 5. Check it works

Open https://nexoraplay.pages.dev and:

1. Drop any game HTML file (or paste one) on the home page. It should open and play.
2. Press **Publish and get a link**, give it a title, tick **Show it in the public gallery**, and
   press **Publish**. You get a link `/g/...`.
3. Open that link in a private window: the game page loads, plays, and shows a daily board.
4. Open `/explore`: your game is in the gallery.
5. Open `/admin`, paste the password from `.secrets/nexora-admin-token.txt`, and you can see,
   hide or remove games. The numbers on the tabs say how many wait for you. **New and changed** lists
   every gallery game you have not looked at as it is now, **Score boards** takes a made-up score or a
   rude name off a board, and **Look up** finds any game by its link, also one outside the gallery:
   remove it there (two presses, and the same file cannot come back) or block its maker.

If a step fails, the API answers "503": a secret is missing. Run `npm run setup:cloudflare` again
and retry the deployment.

## What happens after this

- Every push to `main` rebuilds and publishes the site by itself. Pushes to other branches and pull
  requests get their own preview link, which does not touch the live site.
- The free plan allows 500 builds a month, 100,000 API requests a day and 500 MB in one database.
  That covers thousands of players a day and roughly 5,000 published games. Past a daily limit the APIs
  stop answering until the next day; nothing is ever charged unless you add a card and upgrade yourself.
- In the Pages project open **Settings**, **Runtime**, **Fail open / closed** and leave it on **Fail
  open**. On a day with too many visitors every page then still opens, our own games play on, and the
  gallery says when it is back (midnight UTC, shown in the visitor's own time).
- The free database also stops at 5 million rows read and 100,000 rows written a day (Cloudflare
  sends you an email). A score sent writes about 13 rows, so that is roughly 7,000 new scores a day.
- New games stop at 450 MB, so scores and likes keep working. `/admin`, tab **Do makers come back?**,
  shows how much is used.
- Listings go public at once and are hidden automatically after 3 player reports. To review every
  listing yourself first, set `AUTO_APPROVE_LISTINGS = "false"` in `wrangler.toml` and push.
- Optional, once people play each other live: some company, school and mobile networks let two devices
  never meet, and the game then says so. A relay solves that. In the dashboard open **Realtime**,
  **TURN**, create a key, and add its two values to the Pages project as the secrets `TURN_KEY_ID` and
  `TURN_KEY_API_TOKEN`. The first 1,000 GB a month are free (an hour of play is about 50 MB) and after
  that a GB costs $0.05, so leave it out while you want no bill to be possible. Nothing else changes
  without it.
- Do not set `TURNSTILE_SECRET_KEY` yet: the site has no bot-check widget, so every score would be
  refused.

## For developers

| What | Where |
| --- | --- |
| Static headers, CSP and caching | `public/_headers` |
| SPA rewrites and old-slug redirects | `public/_redirects` |
| Paths that run Functions | `public/_routes.json` (`/api/*`, `/g/*`, `/u/*`, `/explore`, `/jam`, the feeds and their language versions) |
| D1 schema | every file in `migrations/` (apply with `npx wrangler d1 migrations apply nexoraplay-db --remote`) |
| Secrets the Functions read | `RUN_HMAC_SECRET`, `RATE_LIMIT_SALT`, `ADMIN_TOKEN` (24+ characters) |
| Optional secrets | `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` (a relay for live play between closed networks) |
| Build-time public value | `VITE_PUBLIC_CONTACT_EMAIL` |
| Plain setting | `AUTO_APPROVE_LISTINGS` in `wrangler.toml` `[vars]` |
| Local run with the APIs | `npm run build && npx wrangler d1 migrations apply nexoraplay-db --local && npx wrangler pages dev dist` |
