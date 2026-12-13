# AGENTS.md

Landing page for AvaNevis. Static site: HTML, CSS and JavaScript, no build step, no third-party scripts or fonts.

## Authorisation

Stage, commit, push or publish only with user authorisation for that change. Commit as Amir Arshad (5699413+AmirArshad@users.noreply.github.com). The GitHub account blocks pushes that expose a personal email address, so use the noreply address. Do not add any attribution, co-author line, or branding to commits, messages or files. Never put personal or private information in a commit.

Do not deploy or host anything without explicit authorisation. Do not add any reference to this repo in the AvaNevis app repo.

## Copy

Site copy is plain and direct. Rules:

- Sentence-case headings.
- No em dashes. Use a period, a comma or a colon.
- No banned words: easy, simple, quick, very, just, really, simply, supercharge, elevate, seamless, unlock, revolutionize, revolutionise, next-gen, all-in-one, effortless.
- No metaphors, no consultant jargon, no rhetorical questions, no stock phrases.
- Use `recording` and `audio` in plain copy. Use `Summaries & Chat` for the feature name. Keep internal names out of plain copy. Write `summaries and speaker labels` for `AI sidecars`.
- Every claim must match the app repo. The version, download links, sizes, SHA-256 values, model list and platform support come from the release page and the app docs. Never invent a link, size or SHA-256 value.

### Pre-release staging

Label preview features by version. While the site still links to the older installer, keep its signing and SmartScreen warnings, first-time model download sizes and privacy policy version scope. Once the new release is tagged and its assets are published, replace the download links, sizes and SHA-256 values together and revise the disclosures for that version.

## Design

- One background (`--bg`), one ink (`--ink`), one sharp accent (`--accent`). No gradients, no shadows except the focus ring, no blur, no pill radii.
- No pill badge above the hero heading, no repeated eyebrow labels above section headings, no identical card grids. Sections are separated by space and hairlines, not by background changes or boxes.
- Display face is Fraunces, body face is Instrument Sans, data face is IBM Plex Mono. All three are self-hosted woff2 files in `assets/fonts/`; the page makes no third-party requests.
- Every class `main.js` toggles must have a matching selector in `styles.css`. The test suite checks this.

Skills: `.agents/skills/brand-avanevis/` holds the brand tokens and house copy rules. `.agents/skills/frontend-design/` and `.agents/skills/landing-page-design/` hold the design rules. `.agents/skills/writing-guidelines/` holds the writing rules. `.agents/skills/verification-before-completion/` is the check before claiming work is done. Provenance for every skill is in `skills-lock.json`.

## Structure

- `index.html`: keep section ids stable.
- `compare/`: link the comparison hub from the footer and each tool page from the hub. Keep comparisons out of the top navigation.
- `privacy.html`: privacy policy, adapted from the app's privacy statements.
- `styles.css`: design tokens at the top, mobile first, breakpoints at 768, 1024 and 1440px.
- `main.js`: progressive enhancement only. The page is complete without it.
- `assets/`: logo, icons and screenshots copied from the app repo. Do not edit the app repo to get assets; copy them read-only.
- `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`: crawler files at the site root. See SEO below.
- `tests/`: `node --test` checks.
- `scripts/`: local server and the Playwright responsive check.

## SEO

The site is built to be found by search engines and AI answer engines. Keep these files in sync:

- Titles under 60 characters, descriptions 120 to 160 characters, one self-referential canonical per page, absolute Open Graph image (1200x630 `assets/og-image.png`).
- Structured data lives in the pages: `SoftwareApplication`, `WebSite` and `Organization` plus `FAQPage` on `index.html`, `WebPage` on `privacy.html`. The FAQPage questions and answers must match the visible FAQ word for word. The test suite checks this.
- Use `WebPage` and `BreadcrumbList` JSON-LD on the comparison hub and each tool page. Keep both in sync with `sitemap.xml`, `llms.txt` and `llms-full.txt`.
- On each tool page, explain architectural trade-offs in practical terms, link to primary sources for both tools and include a section on where the other tool fits better.
- `sitemap.xml` lists every canonical page with absolute URLs and a real `lastmod`. `robots.txt` declares the sitemap and allows the search and AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, PerplexityBot, Google-Extended, CCBot and others). That allowlist is deliberate: it is what lets AI chats cite the site, and it also allows training use. The user can reverse it.
- `llms.txt` is the curated index for AI crawlers (H1, blockquote summary, H2 sections, absolute links). `llms-full.txt` is the full page content in Markdown, including download sizes and SHA-256 values.
- When the FAQ changes, update the FAQPage JSON-LD and `llms-full.txt`. When a page is added, update `sitemap.xml`, `llms.txt` and the `lastmod` dates. When the version changes, update the JSON-LD version and the download facts in `llms.txt` and `llms-full.txt`.
- No file in this repo may reference the assistant or the company behind it, and no file may carry private or personal information. The test suite enforces this with a repo-wide audit. The sample transcript uses the name Alex, not a real person. The privacy policy names the maintainer as Amir Arshad, the public GitHub identity.

## Animation slots

The page has seven animation slots, marked with `data-anim`: hero, flow, record, transcribe, speakers, summaries and find. They hold static content today. App animations showing the product flow will plug into these slots later. Do not ship a fake interactive demo in a slot.

## Tests and CI

- `npm test`: site checks. Must pass before a push.
- `npm run check:responsive`: headless Chromium at 360, 768, 1024, 1440 and 1920px. Needs Playwright and a browser (`npx playwright install chromium`). CI runs both.
- Fix overflow, console errors and failed requests before pushing.

## Deploy

GitHub Pages or Vercel. Both are documented in `README.md`. Deploy only when the user says so. The domain avanevis.com is bought but does not point at this site yet.
