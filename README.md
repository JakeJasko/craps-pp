# Craps. Live table

Mobile-friendly multiplayer craps for a few friends, running on Cloudflare Workers + Durable Objects. Play money only.

- `src/engine.js`: craps rules (bets, payouts, shooter rotation), pure and tested
- `src/worker.js`: Worker routes, `Table` Durable Object (one per table code, WebSockets), `Leaderboard` Durable Object (names, PINs, lifetime stats in SQLite)
- `public/`: the phone UI (bundled into the Worker as text)

```sh
npm install
npm test        # rule tests
npm run dev     # local server at http://localhost:8787
npm run deploy  # needs CLOUDFLARE_API_TOKEN (+ CLOUDFLARE_ACCOUNT_ID)
```
