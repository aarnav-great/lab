# Aarnav's Lab

Mini projects and experiments, live at **https://lab.aarnavk.co.in**.
Main site: https://aarnavk.co.in ([personal-website](https://github.com/aarnav-great/personal-website)).

## Add a new experiment
1. Copy the `_template` folder and rename it, e.g. `budget-game` (lowercase, dashes, no spaces).
   It will be live at `https://lab.aarnavk.co.in/budget-game/`.
2. Edit `budget-game/index.html`: replace the CAPITAL placeholders and build your project inside it.
3. In the root `index.html`, copy one `<a class="card exp">` block, point it to `/budget-game/` and change the emoji, title and text.
4. Add the address to `sitemap.xml` (and to `404.html`'s `pages` list for "Did you mean…?").
5. Commit. GitHub Pages publishes it within a minute.

You can do all of this in the browser on github.com: open a file, click the ✏️ pencil, then **Commit changes**.

## How it's set up
- Hosted on **GitHub Pages** from the `main` branch; `CNAME` holds `lab.aarnavk.co.in`.
- DNS is a `lab` CNAME to `aarnav-great.github.io` in Cloudflare (proxied, so HTTPS comes from Cloudflare).
- Colours, fonts, cards, buttons and dark mode come from the main site's stylesheet
  (`https://aarnavk.co.in/css/style.css`); `lab.css` adds the lab-only bits.
- `_template/` starts with an underscore, so it isn't linked from anywhere (but anyone with the address can open it).

## Sell at the Top (`/sell/`)
A silly 10-second stock game in one file (`sell/index.html`): a random-walk price, one SELL button, best score saved in the browser.

## Gift Tree (`/tree/`, unlisted)
Removed from the lab home page after Christmas 2026. The pages and Worker stay so owners can still open their gifts
through their private links until everything is deleted on 31 January.
Make a Christmas tree, share the link, friends leave wrapped gifts with notes, the owner unwraps them on 25 December
(00:00 in the owner's time zone). Notes are never sent to the browser before then, so they can't be peeked at.

- **Page:** `tree/index.html`, `tree/app.js` (screens), `tree/art.js` (the SVG tree and gifts), `tree/tree.css`.
- **API:** `worker/` is a Cloudflare Worker that keeps data in a SQLite Durable Object (no D1 needed), served at `lab.aarnavk.co.in/api/*`.
  Deploy with `cd worker && npm install && npx wrangler deploy` (needs a Cloudflare API token).
  Database tables are in `worker/migrations/`.
- **Emails:** gift alerts come from `no-reply@aarnavk.co.in` through a Google Apps Script mailer that runs on the
  owner's Gmail (`worker/mailer.gs`, about 100 emails a day). The Worker needs the secrets `MAILER_URL` and `MAILER_SECRET`.
  Owners must confirm their email first; alerts are sent at most once every 20 minutes per tree.
- **Limits:** 6 trees per visitor per day, 25 gifts per visitor per hour, 300 gifts per tree, 600-character notes.
- **Closed for 2026:** `"CLOSED": "true"` in `worker/wrangler.jsonc` stops new trees and gifts (owners can still open
  theirs). Set it to `"false"` and redeploy to reopen next Christmas.
- **Privacy (DPDP Act 2023):** `/privacy/` explains what's stored. Email alerts need a ticked consent box (with an
  under-18 parent line), every email has a "Turn off these emails" link (`?unsubscribe=` on the tree page, then
  `POST /api/unsubscribe`), and everything is deleted automatically on 31 January by a Durable Object alarm.

## PaisaPal "stay tuned" page (`paisapal-soon/`)
A small Cloudflare Worker serving `paisapal.aarnavk.co.in` (custom domain) until the Android app is ready.
Edit `paisapal-soon/src/index.html`, then `cd paisapal-soon && npx wrangler deploy`.
