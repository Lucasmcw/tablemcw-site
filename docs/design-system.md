# TableMCW design system (as built)

Everything below exists in `public/css/site.css`. Reuse these before writing new CSS. Keep new CSS in that one file.

## Colors
Palette chosen Dec 13, 2026 (replaced the old dark green #1E3A2F / gold #F2B33D). Five brand colors: #0B3D2E · #2F6B3F · #F2C94C · #8C7A3B · #F7F3E8. Usage follows Lucas's reference (an eco-brand landing page): cream page, deep-green type and dark buttons, yellow primary buttons and bands, thin deep-green rules between sections.

| Token | Hex | Use |
|---|---|---|
| `--green` | #0B3D2E | Deep green: logo, nav, headings, dark buttons (Learn More, Sign up), footer, dark sections (`.form-dark`, game-page header, About intro), the 2px rule under the header |
| `--mid` (alias `--sage`) | #2F6B3F | Green: link hover, Learn More hover, Playtesting stage, second About circle |
| `--gold` | #F2C94C | Yellow: primary buttons (Buy Games, Request a demo), signup band, Prototype Academy underline, labels on deep green |
| `--bronze` | #8C7A3B | Pitching stage; small accents only (too dark-gold for body text on green) |
| `--cream` | #F7F3E8 | Page background, header/hero background, text on deep green |
| `--ink` | #1B1F1C | Body text only (no longer a background) |
| `--muted` | #4A544E | Secondary text, table labels |
| `--deep` | #062A1F | Hover shade of deep green |
| `--sand` | #ECE5D2 | Light bands, board lanes, image placeholders |
| Stage colors | Prototype #5E6660 · Playtesting #2F6B3F · Pitching #8C7A3B · Published #0B3D2E | Board columns and the stage bar (set in `js/config.js`) |

The header (`.bar`) is cream with deep-green text and a 2px deep-green bottom rule; the nav logo is `assets/brand/logo-tag-green.svg` (deep green). The footer uses the cream `logo-tag.svg`. Don't put yellow text on cream (too faint); use deep green.

## Type
- **One font only: Archivo**, at normal width, in two weights: 400 (regular) and 700 (bold). No condensed/expanded widths (`font-stretch`), no other families, Acres included.
- Scale: hero h1 72px (52px on phones) · section h2 `.big` 48px (38px phones) · form/section h2 36–40px · body 17px/1.55 · small 14–15px · status labels 12px uppercase.
- Line length: `max-width: 34–38em` on paragraphs.

## Layout
- `.wrap` — 1240px max container with 24px side padding. Put it on the inner element of full-bleed sections.
- Sections: 56–88px vertical padding. Flex rows with `flex-wrap: wrap` and `flex: 1 1 <min>px; min-width: 0` children, so they stack on phones without media queries.
- Breakpoints used: 1100px (board → 2 columns), 760px (hero/featured stack), 700px (stage bar), 640px (board → 1 column), 560px (form fields → 1 column).

## Components
| Class | What |
|---|---|
| `.bar` | Green band (header, featured). Add `.hero` for the home logo animation |
| `.nav`, `.nav-logo`, `.nav-links`, `.pa` | Top navigation (copy from any page) |
| `.btn` + `.btn-gold` / `.btn-line` (outline on dark) / `.btn-ink` | Buttons, min 48px tall, square corners |
| `.wood-btn` | Acres-only wooden board button (Dylan's art) |
| `.status` | Home card status line: 12px uppercase text in the stage's color. Only when it adds something the column doesn't say |
| `.facts-line` | Players · time · ages as one line of text (home cards only; game pages use the Overview table) |
| `.shelf-board` > `.shelf-col` > `.stage` + `.lane` > `.gcard` | The game board and its cards (built by `js/home.js`) |
| `.season-tabs` / `.season-tab` | Vertical tab list (Acres seasons), uses `aria-selected` |
| `.form-row`, `.form-intro`, `.fields`, `.field`, `.checks`, `.form-status`, `.hp` | Forms. Field inputs inherit text color, so they work on dark and light |
| `.signup`, `.signup-row`, `.signup-input` | Gold "stay up to date" band |
| `.about`, `.about-photo`, `.about-text` | Photo + text row |
| `.g-hero`, `.g-steps` / `.g-step.is-here`, `.g-detail`, `.how`, `.glance`, `.gallery` | Game page parts |
| `.footer`, `.footer-row`, `.footer-brand`, `.footer-col`, `.footer-small` | Footer (copy from any page) |
| `.acad-*` | Prototype Academy page: `.acad-hero` (question headline), `.acad-proof` (number row), `.acad-story`/`.acad-path`, `.acad-steps` (ruled numbered list), `.acad-table` |
| `.v-*` | Videos page: `.v-stage` (green band with `.v-player`), `.v-grid`/`.v-card` featured videos, `.v-tt-*` TikTok section (TikTok's own profile widget), `.v-follow` platform rows |
| `.ab-*` | About page: `.ab-profile` (ink band) with `.ab-portrait` (`.ab-disc` circles, `.ab-dot`s, `.ab-cut` arc-trimmed photo), `.ab-facts` (label/value list), `.ab-credits`/`.ab-credit-list` (ruled title list), `.ab-close` (green closing line) |
| `.notfound` | Simple centered message block (404, empty states) |
| `[hidden]` | Always hides, even on flex elements |

## Motion
Only the home logo drop-in (`.pc`, `.p-*`, `.hero-logo`, `.hero-cta`), card hover lift, and smooth scrolling. All are switched off under `prefers-reduced-motion`. Don't add scroll fade-ins.

## Brand assets
`public/assets/brand/logo-tag.svg` (TABLE box + MCW, cream), `public/favicon.svg` (tabletop + MCW on green). The animated logo paths are inline in `index.html`. Full brand kit: claude.ai artifact `b4991bfc-7947-45f6-a869-5ea25e932edb`.
