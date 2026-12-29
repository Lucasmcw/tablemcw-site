# TableMCW website — handbook

This is the whole tablemcw.com site: plain HTML, CSS and JavaScript files. There is no build step, nothing to install, and nothing on the site calls an AI service. Any web freelancer can open these files and edit them.

## What's where

Everything visitors see is in the `public` folder. `wrangler.jsonc` holds Cloudflare's settings.

| File or folder (inside `public/`) | What it is |
|---|---|
| `index.html` | Home page |
| `game.html` | The page for every game. `/games/dark-forest` shows Dark Forest, `/games/acres` shows Acres, and so on. |
| `404.html` | Shown for any address that doesn't exist |
| `js/config.js` | **Settings: the only code file you normally touch** (Sheet link, form service, contact email, board columns) |
| `data/games.csv` | Backup copy of the games list, used when the Google Sheet can't be reached |
| `assets/` | Pictures and fonts. Each game's pictures live in `assets/games/<game-id>/` |
| `css/site.css` | All styling |
| `_redirects`, `_headers` | Cloudflare settings for game page addresses and caching |

## The Games Sheet

The game board on the home page and every game page are built from the Games Sheet. The site reads it every time someone visits, so edits show up within a few minutes (Google caches published Sheets for up to about 5 minutes).

**Keep the Sheet in your personal Google account (or a TableMCW one), never in your Allplay account or an Allplay shared drive.** If you ever leave Allplay, the site must keep working.

### Columns (row 1 — never rename these)

| Column | What to type |
|---|---|
| `id` | Short name used in the web address, lowercase with dashes: `dark-forest` → tablemcw.com/games/dark-forest. Don't change it once a game is live. |
| `name` | The game's name |
| `stage` | Exactly one of: `Prototype`, `Playtesting`, `Pitching`, `Published` |
| `order` | 1, 2, 3… sets the order of cards within a stage |
| `show` | `yes` to show the game, `no` to hide it |
| `tagline` | One sentence about the game |
| `players`, `time`, `ages` | e.g. `2–4`, `20 min`, `10+` |
| `card_image` | Picture for the card, e.g. `/assets/games/dark-forest/card.jpg` (or a full https link) |
| `status_play` | Short status line on the home card for players, e.g. `Preorders open`. Anything that only repeats the card's column (`In the workshop`, `In playtesting`, `Pitching to publishers`) is skipped; that list is `HIDE_STATUS` in `js/config.js` |
| `status_publisher` | Status line shown on the game page for games in the Pitching stage, e.g. `Available to sign`, `Self-published` |
| `button_play` | Card button text for players, e.g. `Preorder Acres`. Empty = "View the game" |
| `buy_link` | Where to buy it (shows a buy button on the game page) |
| `pitch` | A paragraph about the game, shown on its page |
| `sell_sheet` | The sell sheet picture, e.g. `/assets/games/dark-forest/sell-sheet.jpg` |
| `how_to_play` | One step per line, written `Title | text`. A step titled `Win` gets a star. |
| `components`, `mechanisms`, `prototype` | Rows in the "Overview" table |
| `photos` | Photo gallery on the game page: one picture path per line, e.g. `/assets/games/acres/photo-1.jpg` |
| `rules_link` | Link to the rules (adds a "Read the rules" button) |
| `video_link` | Link to a how-to-play video (adds a "Watch how to play" button) |
| `bgg_link` | Link to the game's BoardGameGeek page (adds a "BoardGameGeek" button) |
| `page_image` | Picture for the top of the game page, in place of `card_image` (e.g. a cut-out box shot, shown without a frame). A sell sheet still takes priority. |

Empty cells are fine: that part of the page simply doesn't appear.

### Setting up the Sheet (once)

1. In your personal Google Drive: **New → Google Sheets**, name it "TableMCW Games".
2. **File → Import → Upload** `public/data/games.csv` → "Replace current sheet".
3. Rename the tab at the bottom to `Games`.
4. **File → Share → Publish to web** → choose the `Games` tab and **Comma-separated values (.csv)** → **Publish** → copy the link.
5. Paste that link into `public/js/config.js` as `SHEET_CSV_URL`, and save the change (see "Making a change" below).
6. Optional guardrails: select the `stage` column → **Data → Data validation → Dropdown** with the four stage names; do the same for `show` with `yes` / `no`. Then **Data → Protect sheets and ranges** → protect row 1.

Every few months, download the Sheet as CSV and replace `public/data/games.csv` with it so the backup stays current.

## Your Drive (lucas@tablemcw.com)

`TableMCW Website/` in Drive holds everything about the games:

- **TableMCW Games** — the Sheet the site reads (all the words).
- **Games/<game-id>/** — one private folder per game for working files: card art, sell sheet, photos, rules, notes. Nothing in these folders is public.

**Pictures on the site** come from `public/assets/games/<game-id>/` in GitHub, not from Drive, so your Drive stays private. When you've added new pictures to a game's Drive folder, copy them into that game's folder on GitHub (github.com → the folder → **Add file → Upload files**) and type their paths into the Sheet, or ask Claude to "publish the new pictures for <game>".

## Everyday jobs

**Move a game to a new stage:** change its `stage` cell (and the status text if it should change).

**Add a game:** add a row in the Sheet. For pictures, put them in a new folder `public/assets/games/<id>/` and type the paths in `card_image` / `sell_sheet`.

**Hide a game:** set `show` to `no`.

**Swap the featured game:** the Acres section on the home page is designed by hand, so a new featured game means editing that section of `public/index.html` (or asking a freelancer to).

**Change the play time etc. for Acres in the featured section:** edit the numbers in `public/index.html` near "players / minutes / ages".

## Blog

The 36 posts from the old Wix blog keep their original text, publish dates and addresses. Each post is one file in `public/post/`; the list is `public/blog.html`.

### Write posts in Google Docs

In the lucas@tablemcw.com Drive, open **TableMCW Website → Blog**. It has two folders:

- **Drafts:** nothing in here is public.
- **Published:** every Google Doc in here is a post on the site.

Move a doc into Published to post it. Edit it there to update the post. Move it back to Drafts to take it off the site. Changes show up within about 15 minutes, once you've stopped typing for 3 minutes. Anything in Published is public, so do big rewrites in a copy.

| In the doc | On the site |
|---|---|
| The doc's name | The title. Renaming the doc changes the title but not the web address. |
| A date alone on the first line, like `March 3, 2027` | The post's date. Without one, it's the day the post was first published. |
| Heading 1 or 2, and Heading 3 | A heading, and a smaller heading |
| Bold, italics, strikethrough, links, lists, tables, dividers | The same |
| One picture on a line | A full-width picture, or smaller if you shrink it in the doc |
| An italic line right under a picture | The picture's caption |
| Two or more pictures on one line | A photo grid |
| A YouTube link alone on a line | A video player |

Font choices, text colors, comments, footnotes and drawings don't carry over. Crop pictures before you add them, because a crop made inside the doc is ignored. Use JPG or PNG pictures. Only Google Docs count, not Word files, and only the doc's first tab is used.

If a post can't be published, Google emails lucas@tablemcw.com with the reason. The posts moved from Wix are never touched.

### Set up Google Docs publishing (once)

1. **Make a GitHub key.** On github.com, signed in as Lucasmcw: profile picture → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**. Name it `TableMCW blog`. Pick the longest expiration offered. Under Repository access choose **Only select repositories** → `tablemcw-site`. Under Permissions add **Contents** and set it to **Read and write**. Generate it and copy it. Treat it like a password and never share it.
2. **Make the script.** Go to script.google.com signed in as **lucas@tablemcw.com** → **New project**. Name it `TableMCW blog`. Delete what's in the editor, paste in all of `tools/blog-from-google-docs.gs`, and save.
3. **Add the key.** In the script: gear icon (**Project Settings**) → **Script Properties → Add script property**. Property: `GITHUB_TOKEN`. Value: the key. Save.
4. **Turn it on.** Back in the editor, choose `setUp` in the menu next to Run, press **Run**, and approve the access it asks for.

When the key expires, posts stop updating and Google emails you. Make a new key and replace the `GITHUB_TOKEN` value. To pause publishing, run `turnOff`; to restart it, run `setUp`. To publish without waiting, run `syncNow`. After changing `docs/post-template.html`, run `rebuildAllPosts`.

### Add a post by hand

1. Copy `docs/post-template.html` to `public/post/<short-name>.html` and fill in the title, date and text. Its address will be tablemcw.com/post/short-name.
2. Put its pictures in `public/assets/blog/<short-name>/`.
3. In `public/blog.html`, copy the newest `<li>`, paste it at the top of its year, and change the link, date, title, text and thumbnail. Keep the `<li>` on one line.

**PDFs still on Wix:** three posts link to PDFs that are still stored on Wix. Don't cancel Wix until they are copied into `public/downloads/` and the links are changed. Cloudflare allows 25 MB per file, and `3.12Acres-Rules.pdf` is 228 MB. The post pictures are already copied, in `public/assets/blog/`.

## Forms

Every form on the site (publisher demo requests, game-page requests, "stay up to date", the Prototype Academy help request and the Toolkit download) is handled by the site itself, no outside service:

- **The code:** `src/worker.js`. It runs only for addresses starting with `/api/`. It checks the visitor is human (Cloudflare Turnstile, invisible), then saves the answers.
- **Where answers go:** Cloudflare → **Storage & databases → D1 → `tablemcw-forms`**, table `submissions` (one row per form sent: date, form, email, name, page, all answers, and `spam_check`: `passed`, or `failed` if Cloudflare thought it was a bot. Failed ones are kept rather than refused so no real person is lost; they don't trigger email copies). To read them: open the database → **Console** → run `SELECT * FROM submissions ORDER BY id DESC;`. To export the Toolkit list for an email tool later: `SELECT email, created_at FROM submissions WHERE form = 'toolkit' AND spam_check = 'passed';`.
- **Prototype Academy is hidden (Dec 21, 2026).** The page and the Toolkit PDF were moved to `archive/prototype-academy/`, outside `public/`, so they aren't on the site, and every link to them was removed. To bring it back, move both files back (`public/prototype-academy.html` and `public/downloads/prototype-academy-toolkit.pdf`) and re-add the nav and footer links.
- **Spam check:** Turnstile widget "tablemcw.com forms" (Cloudflare → Turnstile). Its public key is `TURNSTILE_SITE_KEY` in `js/config.js`; its secret is stored on the Worker as the secret `TURNSTILE_SECRET`. If you add a new domain, add it to the widget's hostnames.
- **Adding a form:** give it `data-form="name"` and add that name to the `FORMS` list at the top of `src/worker.js`.

### Turn on email copies (after tablemcw.com is on Cloudflare)

Each submission can also be emailed to you. This needs the domain on Cloudflare first.

1. Cloudflare → **Email → Email Sending** → onboard `tablemcw.com`. Add lucas@tablemcw.com (where copies go) as a verified destination (free plan only sends to verified addresses, which is all this needs).
2. In `wrangler.jsonc` add:
   ```
   "send_email": [{ "name": "EMAIL" }],
   "vars": { "NOTIFY_TO": "lucas@tablemcw.com", "NOTIFY_FROM": "forms@tablemcw.com" }
   ```
3. Push. Until then everything is still saved in D1; nothing is lost.

## Hosting (Cloudflare + GitHub)

The site lives in the GitHub repository `Lucasmcw/tablemcw-site`. Cloudflare (Workers & Pages → `tablemcw`) watches the `main` branch and republishes the site about a minute after every change. Cloudflare's deploy command is `npx wrangler deploy`, which reads `wrangler.jsonc`.

**Making a change:** on github.com, open the file, click the pencil icon, edit, then **Commit changes**.

**See it live before the domain moves:** https://tablemcw.lucasmcwhir.workers.dev

**Connect tablemcw.com:** Cloudflare → Workers & Pages → `tablemcw` → **Settings → Domains & Routes → Add → Custom domain** → `tablemcw.com`, then again for `www.tablemcw.com`. The domain has to use Cloudflare for its DNS first: **Add a domain** in the Cloudflare dashboard, then change the nameservers where the domain is registered (Wix, if it was bought there) to the two Cloudflare shows you.

**Undo a bad change:** Cloudflare → `tablemcw` → **Deployments** → pick an earlier version → **Rollback**. Or revert the commit on GitHub.

## Credits

Font: Archivo, under the SIL Open Font License (see `assets/fonts/`). Acres art by Dylan Chase. Everything else © TableMCW LLC.
