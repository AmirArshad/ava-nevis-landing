# AvaNevis landing page

The website for [AvaNevis](https://github.com/AmirArshad/ava-nevis), a local audio recorder and transcription app.

## Development

Run `npm install`, then `npm run serve` to preview the site at http://localhost:8080.

Run `npm test` for site checks. Run `npx playwright install chromium` once, then `npm run check:responsive` to check the page at multiple screen sizes.

## Shared parts and languages

`scripts/site.mjs` lists the pages and languages with the words of the header and footer. `npm run pages` writes them into every page, with the head links, the sitemap, the language suggestion and the order of the translated language table. Edit those parts there, not in the pages. The rest of each page is written by hand in each language, and `npm test` fails when a shared part is out of date.

## Publish a release

GitHub Pages serves `main`, so merging to `main` publishes the site. Prepare each app release on its own branch.

Installer sizes, SHA-256 values and the published date stay as `{{...}}` placeholders until the app release is public. `npm test` and `npm run check:responsive` fail while any remain. Then:

1. Run `npm run release:fill`. It reads the GitHub release for the version in `package.json` and writes nothing if the release, an installer or a digest is missing.
2. Run `npm test` and `npm run check:responsive`.
3. Commit, push and merge to `main`.

## Search engine notifications

The [Site checks and IndexNow workflow](https://github.com/AmirArshad/ava-nevis-landing/actions/workflows/seo.yml) runs `npm test` on pull requests and pushes to `main`. Pages deploys separately. After tests pass on `main`, the workflow checks the public verification file and waits for the live pages to match the commit before notifying [IndexNow](https://www.indexnow.org/documentation). No account credentials are needed.

The first run submits the whole sitemap. Later pushes submit changed HTML pages and URLs added to or removed from the sitemap. Removed URLs must return a redirect or 404. A change to a date alone sends nothing. Check the workflow log for HTTP 200 (received) or 202 (key verification pending). Neither guarantees indexing.

If Pages was slow, rerun the failed job after deployment. To notify IndexNow about all current pages, choose **Run workflow** on `main`. Google discovers these pages through [the sitemap](https://avanevis.com/sitemap.xml). Keep it current and use [Search Console](https://search.google.com/search-console/index?resource_id=sc-domain%3Aavanevis.com) for individual crawl requests.
