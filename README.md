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
