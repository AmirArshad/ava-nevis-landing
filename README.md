# AvaNevis landing page

The website for [AvaNevis](https://github.com/AmirArshad/ava-nevis), a local audio recorder and transcription app.

## Development

Run `npm install`, then `npm run serve` to preview the site at http://localhost:8080.

Run `npm test` for site checks. Run `npx playwright install chromium` once, then `npm run check:responsive` to check the page at multiple screen sizes.

## Publish a release

GitHub Pages serves `main`, so merging to `main` publishes the site. Prepare each app release on its own branch.

Installer sizes, SHA-256 values and the published date stay as `{{...}}` placeholders until the app release is public. `npm test` and `npm run check:responsive` fail while any remain. Then:

1. Run `npm run release:fill`. It reads the GitHub release for the version in `package.json` and writes nothing if the release, an installer or a digest is missing.
2. Run `npm test` and `npm run check:responsive`.
3. Commit, push and merge to `main`.
