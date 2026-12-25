# Launch plan (honest version)

## What NexoraPlay is

A home for games people make with AI tools (Claude, ChatGPT, Gemini, Cursor, Antigravity, v0 and
the rest). You drop in an HTML file, a pasted answer, a folder or a zipped project and get: a page that loads fast and plays offline, a share
link, a daily leaderboard and challenge links, and an optional spot in a public gallery. The 16
bundled games are the showroom, not the product.

## Why anyone would use it

People are making small games with AI every day and have nowhere good to put them. Today they
paste them into a chat artifact (breaks, can't be found later), a CodePen or a GitHub Pages repo
(too much setup), or itch.io (built for indie studios, heavy upload flow, no scores). NexoraPlay's
promise is "your AI made a game, give it a home in ten seconds."

## What is true today, and what is not

- True: upload, play offline, publish without an account, edit and delete later from the same
  browser, gallery, creator pages, likes, daily boards, challenge links, chess and
  any turn-based AI game played with a friend by link (no account, no server), roads and traps built by players and open to everybody (`/builds`), crews (up to 30 friends
  with their own table for the game of the day), eight of our games (and any made game that asks for it) played live against a friend on
  another device by link (the two browsers connect directly; the server only introduces them, and where a
  network forbids it the page says so), ghost laps sent by link, following makers, remixes, weekly themes, a
  ranking of the AI tools by real plays, news for makers since their last visit, common game libraries
  working without a network, game sandboxing, moderation with reports and blocking.
- Not there yet: accounts that move between devices (the creator key is per browser, with a
  download for backup), comments, a bot check on scores, analytics.
- Not a business yet. There is no revenue and no reason to add ads before people come back
  weekly. Do not promise anyone money, prizes or "millions of players".

## First 100 creators (weeks 1 to 4)

The only goal for the first month is 100 games published by people who are not you.

1. Publish 5 good games yourself first, so the gallery is not empty. Make them with different AI
   tools and say which tool in each description.
2. Post where people already share AI-made games, as yourself, with a real game link (not the home
   page), and the prompt you used:
   - Reddit: r/aigamedev, r/vibecoding, r/ClaudeAI, r/ChatGPTCoding, r/GeminiAI, r/WebGames
     (read each subreddit's self-promotion rule first; most want you to be a regular poster).
   - X/Twitter and Bluesky: reply to people posting "I made this game with AI" and offer them a
     home link. Use the #vibecoding tag.
   - Discord servers for Cursor, Claude, Antigravity and small game jams.
   - itch.io: run or join a small "made with AI in an hour" jam and point entries at NexoraPlay
     for the leaderboard.
3. Every new creator gets a personal thank-you and a challenge link to their own game.
4. Start a chess game by link with ten friends. Every move they send back is a link to the site, so
   the game itself brings people in.
   Start a crew too (home page, "Play with friends") and send its link to a group chat: friends come
   back daily to beat each other, which no advert can do.
5. Watch what breaks. Fix the top problem each week before adding anything new.

## Signals that it is working (check weekly)

- Games published by other people per week (target: 25 by week 4).
- Share of published games that get at least 10 plays from a link.
- Creators who publish a second game.

If after 6 weeks fewer than 30 outside creators have published, the idea needs to change
(for example: a "make a game" flow inside the site, or a focus on one AI tool's community),
not more features.

## Later, only if the signals are good

- Optional accounts so a creator's games follow them between devices.
- A featured winner for each weekly theme.
- Money, in this order: a paid "pro creator" tier (custom page, more storage, analytics), then
  sponsorship of weekly challenges. Ads last, and never inside creators' games.

## Before posting anywhere public

- The site is live and the checks in `docs/deployment-guide.md` step 5 pass.
- The contact email works (send yourself a test).
- `/admin` opens with your token, so you can remove anything abusive fast.
