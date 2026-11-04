# Word Sync

Game URL: https://danieldanyang.github.io/word-sync/

The independent static app lives in `public/word-sync/`. The portfolio layout,
menus, and sitemap do not link to it. The game uses `noindex,nofollow` and the
site's robots.txt excludes this path. Anyone who receives a room invitation
can join the second seat; this is invitation-only discovery, not a login wall.

The independent API is hosted on Netlify:
`https://word-sync-danyang.netlify.app/api/game`.
Source checkout: `../word-sync-netlify`.
The Netlify project ID is `7edc1d6a-e9fb-4b3e-8233-1e0645a95731`.

The original ChatGPT Sites backend blocked a real phone before requests
reached the application. It has been replaced, including its room storage;
create a fresh room after this migration. Browser sessions use a separate
storage key so old identities do not attach to the replacement service.

## Behavior

- Two persistent player identities per room, stored on each player's browser.
- A 12-character random invitation code; invitations never include player tokens.
- Server checks player tokens for all state reads and game actions.
- State sync every 1.2 seconds while the page is visible. It resumes on return.
- Before both players submit, the API returns only each player's own choice.
- Both players must ready before the next round starts. Same word wins.
- DeepSeek supplies exactly 10 unique candidates for each round; all candidates
  from earlier rounds and the initial words are excluded after normalization.
- Maximum 12 rounds per game; room expires 24 hours after creation.
- A departing player's seat stays reserved. Use a new room for a different pair.

## Runtime and limits

Netlify Database (Postgres) stores rooms and request budgets. Compare-and-swap updates avoid losing
simultaneous choices. Monotonic revisions prevent delayed responses from
reverting the browser view.

`DEEPSEEK_API_KEY` is a server-only Netlify secret. `DEEPSEEK_MODEL` defaults to
`deepseek-flash`. Neither value is read from visitors' browsers. Update secrets
through Netlify and redeploy the app to apply changes. Never put a key in
this repository, a frontend bundle, a URL, or screenshots.

The service allows 120 AI generations per UTC day, with at most two upstream
attempts for malformed candidate output. Room creation is limited to 10 per
hashed IP per hour. Old quota and room rows are removed on subsequent room
creation. Limits contain casual abuse; they are not a substitute for provider
spend monitoring if the game becomes widely shared.

## Checks

Frontend: `node --check public/word-sync/app.js`, `pnpm astro check`, `pnpm build`.
Backend: `node --test tests/game.test.mjs`, `npm run build`, and Postgres-backed HTTP contract tests.
Cross-browser QA should exercise host creation, guest join, real candidate
output, secret selection, simultaneous reveal, next round, winning, and reload.
