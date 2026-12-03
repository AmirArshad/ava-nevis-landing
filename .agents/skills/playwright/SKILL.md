---
name: playwright
description: "Use when the task requires automating a real browser from the terminal (navigation, snapshots, screenshots, data extraction, UI-flow debugging) via the Playwright CLI. Use for the responsive checks (layout at 360, 768, 1024, 1440 and 1920px), screenshots of the finished page, and verifying links and animation hooks render."
metadata:
  license: Complete terms in LICENSE.txt
---

# Playwright CLI Skill

Drive a real browser from the terminal using `playwright-cli` via npx, so the CLI works even when it is not globally installed. Treat this skill as CLI-first automation. Do not pivot to `@playwright/test` unless the user explicitly asks for test files.

## Prerequisite check (required)

Before proposing commands, check whether `npx` is available:

```bash
command -v npx >/dev/null 2>&1
```

If it is not available, pause and ask the user to install Node.js/npm (which provides `npx`). Provide these steps verbatim:

```bash
# Verify Node/npm are installed
node --version
npm --version

# If missing, install Node.js/npm, then:
npm install -g @playwright/cli@latest
playwright-cli --help
```

Once `npx` is present, run the CLI through npx (a global install of `playwright-cli` is optional):

```bash
npx --package @playwright/cli playwright-cli --help
```

## This repo's checks

Use this skill for the responsive checks in the build brief and for verifying the finished page in a real browser:

- Layout at **360, 768, 1024, 1440 and 1920px**. Check for horizontal overflow, buttons keeping their text inside, and the primary action visible in the first screen at 390px.
- Screenshots of the finished page at each width.
- Verify every link resolves and every animation hook renders.
- Pair with `verification-before-completion`: a screenshot is evidence, a claim that a page "looks fine" is not. Test in a real browser, not by reading the markup.

Serve the static site locally first (any static server), then point the browser at the local URL.

## Core workflow

1. Open the page.
2. Snapshot to get stable element refs.
3. Interact using refs from the latest snapshot.
4. Re-snapshot after navigation or significant DOM changes.
5. Capture artifacts (screenshot, pdf, traces) when useful.

Minimal loop:

```bash
npx --package @playwright/cli playwright-cli open http://localhost:8000
npx --package @playwright/cli playwright-cli snapshot
npx --package @playwright/cli playwright-cli click e3
npx --package @playwright/cli playwright-cli snapshot
```

## When to snapshot again

Snapshot again after:

- navigation
- clicking elements that change the UI substantially
- opening/closing modals or menus
- tab switches

Refs can go stale. When a command fails due to a missing ref, snapshot again.

## Recommended patterns

### Form fill and submit

```bash
npx --package @playwright/cli playwright-cli open https://example.com/form
npx --package @playwright/cli playwright-cli snapshot
npx --package @playwright/cli playwright-cli fill e1 "user@example.com"
npx --package @playwright/cli playwright-cli fill e2 "password123"
npx --package @playwright/cli playwright-cli click e3
npx --package @playwright/cli playwright-cli snapshot
```

### Debug a UI flow with traces

```bash
npx --package @playwright/cli playwright-cli open https://example.com --headed
npx --package @playwright/cli playwright-cli tracing-start
# ...interactions...
npx --package @playwright/cli playwright-cli tracing-stop
```

### Multi-tab work

```bash
npx --package @playwright/cli playwright-cli tab-new https://example.com
npx --package @playwright/cli playwright-cli tab-list
npx --package @playwright/cli playwright-cli tab-select 0
npx --package @playwright/cli playwright-cli snapshot
```

## Guardrails

- Always snapshot before referencing element ids like `e12`.
- Re-snapshot when refs seem stale.
- Prefer explicit commands over `eval` and `run-code` unless needed.
- When you do not have a fresh snapshot, use placeholder refs like `eX` and say why; do not bypass refs with `run-code`.
- Use `--headed` when a visual check will help.
- Capture screenshots and traces to a scratch folder outside the repo (for example `/tmp/playwright/`), not into the repo. Do not commit screenshots.
- Default to CLI commands and workflows, not Playwright test specs.

## Source

Adapted from OpenAI's `playwright` skill (Apache-2.0, LICENSE.txt beside this file): https://github.com/openai/skills/blob/main/skills/.curated/playwright/SKILL.md

Adaptations: the upstream wrapper script and reference files are not bundled here, so the CLI runs directly through npx; the repo-specific responsive widths and screenshot evidence rules are added.
