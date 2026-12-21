# Project Log

## 2026-11-27 — Put the project on GitHub
- Initialized git (branch `main`) and committed the static landing page (`index.html`, `style.css`, `script.js`).
- Created the public repo https://github.com/Abdullah-source78/LandingPage and pushed `main` to it (`origin`).
- Checked the files for secrets before pushing; found none.
- Next: optionally turn on GitHub Pages (Settings → Pages → deploy from `main`) to host the page.

## 2026-12-21 — Smaller hero and headings
- The intern's redesign (commits up to 2026-12-11) had a very large hero headline that pushed the intro text and buttons below the fold.
- Reduced the hero h1 (max 128px → 88px), the section h2s (68px → 56px) and the contact headline (88px → 70px), and tightened the hero spacing, so the hero now fits on one screen at 1456×818.
- Reworded the Work subtitle ("as described in its studio portfolio" → first-person copy). Bumped the CSS/JS cache version to `?v=6`.
- Resolved: WhatsApp number +92 339 6331313 is correct (confirmed by owner). The 4-step form has no backend: it opens `wa.me/923396331313` with the answers pre-filled, so a lead arrives only if the visitor presses Send in WhatsApp.

## 2026-12-22 — Hosting moved from Cloudflare Pages to our own server
- Owner's decision: the site no longer runs on Cloudflare Pages. `pixolabsolutions.com` and `www` are now served from our own server, from a copy of this repo.
- Deploying is unchanged for whoever edits the site: push to `main`, and the server picks it up within 2 minutes. A force-push or rewritten history stops the updates until someone fixes the copy on the server.
- Both custom domains were removed from the Cloudflare Pages project. The Pages project itself still exists until the owner confirms deleting it; until then every push also builds there, on its `pages.dev` address only.
- Kept the same: http redirects to https, mail records for the domain, and `tools.pixolabsolutions.com` (a separate project).
- Server details are in the maintainer's private server notes, not in this public repo.
