# TableMCW website — read this first

Context for Claude (or any developer) picking up work on tablemcw.com. Owner: Lucas McWhirter. Read this file and `docs/design-system.md` before changing anything; open other files only when the task needs them.

## Rules that never change
1. **No AI-generated illustrations or significant iconography.** Only real art (Dylan Chase's Acres art, Carson Olesch's art when ready), real photos of prototypes, and typography. Simplify or drop an animation rather than fake art.
2. **Self-sustaining, no AI at runtime.** Plain HTML/CSS/JS (plus the one small Worker file for forms), no framework, no build step, no AI calls. Anyone must be able to edit it.
3. **Prototypes are never publicly playable.** Publishers see the sell sheet and request a demo (that's how Lucas collects publisher emails). Sell sheets are public, no contact info needed.
4. **Nothing depends on Allplay.** Lucas works at Allplay; no TableMCW file, account or repo may live in an Allplay account. Use lucas@tablemcw.com (Google) and GitHub `Lucasmcw`.
5. **Colors:** deep green #0B3D2E, green #2F6B3F, yellow #F2C94C, bronze #8C7A3B, cream #F7F3E8 (ink #1B1F1C for body text). Usage is in `docs/design-system.md`; don't add colors outside it.
6. Follow the project's anti-"AI aesthetic" design directive: no purple/blue gradients, glass cards, emoji, generic icon sets, centered-everything hero sections.
7. **No pill shapes around text** (rounded badges, tags, chips, counters). Lucas reads them as AI slop. If a label is needed, set it as text (weight, case, color); if it repeats something nearby, drop it.

## Where things live
| What | Where |
|---|---|
| Site code | GitHub `Lucasmcw/tablemcw-site`, branch `main`. Everything public is in `public/` |
| Hosting | Cloudflare Worker `tablemcw` (static assets), account lucasmcwhir@gmail.com. Every push to `main` deploys in ~1 min (`npx wrangler deploy`, config in `wrangler.jsonc`) |
| Live (temporary) | https://tablemcw.lucasmcwhir.workers.dev — tablemcw.com still points at Wix until the domain is moved |
| Game text | Google Sheet "TableMCW Games" (id `17zSuYSJf-rwBrDWGg5ukdhcAfzYOR7LEsPflgT1bUPo`, tab `Games`), Drive of lucas@tablemcw.com. Published CSV link is in `public/js/config.js` |
| Game working files | Drive folder "TableMCW Website/Games/<game-id>/" (private). Site pictures are copied into `public/assets/games/<game-id>/` |
| Settings | `public/js/config.js` (Sheet link, Turnstile site key, contact email, stage columns, `HIDE_STATUS`) |
| Form handler | `src/worker.js` (only `/api/*`), D1 database `tablemcw-forms` |
| Handbook for Lucas | `README.md` (plain English) |
| Design mockups | claude.ai artifacts: home page canvas `ba9d1feb-9dec-40bd-9bba-cf5ec8f2b730`, game page template `f094e8a5-3225-4cde-ad02-b81acb54ace9`, brand kit `b4991bfc-7947-45f6-a869-5ea25e932edb`, logo animation `f3b92bd4-198b-41d1-880d-b7a6dc51af06` |

## How the pages work
- `public/index.html` — home. Screen 1 is the hero (logo animation, Buy Games / Learn More; exactly one screen tall). Screen 2 is everything Acres in one screen (`#featured`, `.acres-screen`: logo, pitch, facts, wood buttons on the left; season-tab board photo with the box over its corner on the right). Hand-built sections; only the game board (`#board`) and the publisher form's game list come from the Sheet (`js/home.js`).
- `public/game.html` — one template for every game. `/games/<id>` is rewritten to it by `public/_redirects` (`/games/* /game 200`); `js/game.js` fills it from the Sheet row with that id. Empty cells hide their section.
- `game.js` sets `<body data-game="<id>">`, so one game can get its own look in `site.css` without touching the others. Acres uses it: log buttons (`assets/acres/log.webp`, 9-slice border-image), the ink truck parked above its stage, and three of Dylan's action icons under "About the game".
- `js/games.js` loads the Sheet CSV, falls back to `public/data/games.csv`, and has helpers (`gameHelpers.el`, `.chips` (players/time/ages list), `.safeUrl`, `.pageUrl`, `.stageColor`). Always build DOM with `textContent`, never `innerHTML` with Sheet data.
- `js/forms.js` handles every `<form data-form="…">`: runs an invisible Turnstile check and POSTs to `/api/form` (`src/worker.js`), which saves to D1. New form names must be added to `FORMS` in `src/worker.js`. Include the hidden `_gotcha` honeypot. `data-download` shows a download link after success.
- Fonts are self-hosted in `public/assets/fonts` (Archivo only, regular 400 and bold 700, normal width; no second font). Don't add Google Fonts links.
- **Copy style:** write full, plain sentences. No clipped fragments ("Free now, free later.", "The sell sheet. Click to open."), no taglines stacked as fragments. Labels and headings can be short ("Sell Sheet").
- `public/videos.html` — Videos. Static page; `js/videos.js` builds the player, featured cards and follow rows; the TikTok section is TikTok's profile widget (an iframe of tiktok.com/embed/@tablemcw) from its `SETTINGS` block (no Sheet).
- `public/about.html` — About. Static page, no JS beyond the signup form.
- `public/contact.html` — Contact (`/contact`, Dec 13). Linked from every footer only, not the nav, and marked `noindex`. Structured like bitewinggames.com/contact-2: "Contact us" + intro, then one ruled row per question (`.ct-row`: `.ct-q` question, `.ct-a` answer + `.ct-links`): damaged/missing/order → Allplay (allplay.com/replacement-parts, help@allplay.com); publisher → demo form; retailer → wholesale@allplay.com; content creator → Google Form "TableMCW Media Request", artist → Google Form "TableMCW Artist Submission" (both in lucas@tablemcw.com's Drive, answers in their own Sheets; built by `tools/create-contact-forms.gs`); game designer → a short "not taking pitches" note (Prototype Academy link removed Dec 21). Ends with a "Get in touch with us." form (`contact` in `FORMS`, name/email/message). Footer Contact column = "Contact us" + lucas@tablemcw.com; `CONTACT_EMAIL` in config.js is lucas@tablemcw.com.
- `public/404.html` is served for unknown paths (`not_found_handling: 404-page`).

## Common jobs
- **New page:** copy `docs/page-template.html` to `public/<name>.html` (served at `/<name>`), reuse classes from `docs/design-system.md`, add a nav/footer link in every page if it belongs there (nav and footer are repeated in each HTML file).
- **New Sheet column:** add the header in the Sheet's row 1 (lowercase_with_underscores), read it in `js/game.js` / `js/home.js`, document it in README.md's column table, and add the column to `public/data/games.csv`.
- **Publish pictures for a game:** download from the game's Drive folder, resize (max ~1600px, JPG q≈85 or WebP), commit to `public/assets/games/<id>/`, put the path in the Sheet (`card_image`, `sell_sheet`, or one per line in `photos`).
- **Check before pushing:** load the page at desktop (1440) and phone (390) widths; no horizontal scroll, no console errors.

## Open to-dos (Dec 2026)
- Forms: built in-house (Dec 13): `src/worker.js` → D1 `tablemcw-forms` (id cba70e0b-cb4f-46d8-a888-d56bcb223924), Turnstile (invisible, secret `TURNSTILE_SECRET` on the Worker). Email copies to Lucas wait on the domain move (README → Forms). No outside form service.
- Domain: move tablemcw.com DNS to Cloudflare, add custom domains `tablemcw.com` + `www` to the Worker.
- Content gaps in the Sheet: Vacancy how-to-play; Push Luck Sudoku and Wondrous details; Wondrous buy link.
- Dark Forest sell sheet needs a clean version (still says "Play online!", has a personal Gmail and typos).
- Acres how-to-play video (the button links to youtube.com/@TableMCW until it exists).
- Videos page (`public/videos.html` + `js/videos.js`, Dec 13): built, ported from the old Wix embed. The player shows the channel's newest uploads on its own; featured videos, (the TikTok section is TikTok's own profile widget and updates itself) and follow links are edited in `SETTINGS` at the top of `js/videos.js`. Every nav's Videos link points to `/videos`.
- About page (`public/about.html`, Dec 13): opens on one dark (deep green) profile screen, Lucas's chosen style after a "Hello, I am…" profile template: cut-out photo of Lucas and Katie (`assets/brand/lucas-katie.webp`, background removed from their photo) in a yellow and a green (#2F6B3F) circle, the green one's arc trims the bottom of the photo (`.ab-cut`); "Hello, we're Lucas & Katie.", bio, a fact list (`.ab-facts`), See my games + BoardGameGeek buttons. Then Film & TV credits as a text list linking to IMDb (no studio posters), closing faith line, signup band. Every nav's About link points to `/about`. The Bishop Arts store photo (HRG.jpg on the old Wix page) is not used.
- **Prototype Academy is hidden (Dec 21).** Lucas is stepping away from it for now. The page and Toolkit PDF live in `archive/prototype-academy/` (not deployed); nav, footer and Contact-page links were removed, so /prototype-academy now shows the 404 page. The `academy` and `toolkit` form names still exist in `src/worker.js` and its CSS is still in `site.css`. To restore: move the two files back into `public/` and re-add the nav link (`<a href="/prototype-academy" class="pa">Prototype Academy</a>`) and footer blurb on every page.
