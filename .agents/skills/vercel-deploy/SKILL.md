---
name: vercel-deploy
description: Deploy the static site to Vercel. Use when the user requests deployment actions like "deploy my app", "deploy and give me the link", or "create a preview deployment", or when writing the deploy docs for later. The site must not be deployed now; this skill exists so the deploy docs are written correctly for later.
metadata:
  license: Complete terms in LICENSE.txt
---

# Vercel Deploy

Deploy this static site to Vercel. **Always deploy as preview (not production) unless the user explicitly asks for production.**

**Do not deploy now.** The site is not ready for deployment. This skill exists so the deploy docs in the README are written correctly for later, and so a deployment, when the user asks for one, follows the right steps.

This is a static site: vanilla HTML, CSS and JS, no build step, no framework, no package.json. There is nothing to build. `vercel deploy` serves the files as-is. The `--prebuilt` flow below is for projects with a build step; it does not apply here unless a build step is added later.

## Prerequisites

- Check whether the Vercel CLI is installed **without** escalated permissions (for example, `command -v vercel`).
- Only escalate the actual deploy command if sandboxing blocks the deployment network calls.
- The deployment might take a few minutes. Use appropriate timeout values (10 minutes for a deploy command).

## Quick start

1. Check whether the Vercel CLI is installed:

```bash
command -v vercel
```

2. If `vercel` is installed, run this (with a 10 minute timeout):

```bash
vercel deploy [path] -y
```

For a first deploy, `vercel` links the directory to a Vercel project interactively. Answer the prompts: project name, no framework preset (static site), no build command, output directory is the repo root.

## Deployment commands

### Preview deployment

```bash
# Deploy from project root (creates preview URL)
vercel

# Equivalent explicit form
vercel deploy
```

Preview deployments are created automatically for every push to a non-production branch when using Git integration. They provide a unique URL for testing.

### Production deployment

```bash
# Deploy directly to production
vercel --prod
vercel deploy --prod

# Force a new deployment (skip cache)
vercel --prod --force
```

### Promote and rollback

```bash
# Promote a preview deployment to production
vercel promote <deployment-url-or-id>

# Rollback to the previous production deployment
vercel rollback

# Rollback to a specific deployment
vercel rollback <deployment-url-or-id>
```

**Promote vs deploy --prod:** `promote` is instant, it re-points the production alias without rebuilding. Use it when a preview deployment has been validated and is ready for production.

### Inspect deployments

```bash
# View deployment details (build info, functions, metadata)
vercel inspect <deployment-url>

# List recent deployments
vercel ls

# View logs for a deployment
vercel logs <deployment-url>
vercel logs <deployment-url> --follow
```

## CI/CD integration

Every CI pipeline needs these three variables, set as secrets in the CI provider. Never commit them to source control.

```bash
VERCEL_TOKEN=<your-token>        # Personal or team token
VERCEL_ORG_ID=<org-id>           # From .vercel/project.json
VERCEL_PROJECT_ID=<project-id>   # From .vercel/project.json
```

### GitHub Actions (static site, no build step)

```yaml
name: Deploy to Vercel
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Install Vercel CLI
        run: npm install -g vercel

      - name: Deploy
        run: vercel deploy --prod --token=${{ secrets.VERCEL_TOKEN }} --yes
```

### Preview deployments on PRs

```yaml
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm install -g vercel
      - id: deploy
        run: echo "url=$(vercel deploy --token=${{ secrets.VERCEL_TOKEN }})" >> $GITHUB_OUTPUT
      - name: Comment PR
        uses: actions/github-script@v7
        with:
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `Preview: ${{ steps.deploy.outputs.url }}`
            })
```

### Promote after tests pass

Deploy a preview, run checks against it (for example the link, asset, meta and responsive tests), then promote only if the checks pass:

```yaml
jobs:
  deploy-preview:
    # ... deploy preview ...
    outputs:
      url: ${{ steps.deploy.outputs.url }}

  checks:
    needs: deploy-preview
    runs-on: ubuntu-latest
    steps:
      - run: echo "run checks against ${{ needs.deploy-preview.outputs.url }}"

  promote:
    needs: [deploy-preview, checks]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - run: npm install -g vercel
      - run: vercel promote ${{ needs.deploy-preview.outputs.url }} --token=${{ secrets.VERCEL_TOKEN }}
```

## Global CLI flags for CI

| Flag | Purpose |
|------|---------|
| `--token <token>` | Authenticate (required in CI) |
| `--yes` / `-y` | Skip confirmation prompts |
| `--scope <team>` | Execute as a specific team |
| `--cwd <dir>` | Set working directory |

## Best practices

1. **Prefer `promote` over re-deploy**: instant, no rebuild, same artifact.
2. **Use `vercel pull` before build**: ensures correct env vars and project settings (only when a build step exists).
3. **Pin the Vercel CLI version in CI**: `npm install -g vercel@latest` can break unexpectedly.
4. **Add `--yes` flag in CI**: prevents interactive prompts from hanging pipelines.

## Deploy summary format

Present a structured deploy result block:

```
## Deploy Result
- **URL**: <deployment-url>
- **Target**: production | preview
- **Status**: READY | ERROR | BUILDING | QUEUED
- **Commit**: <short-sha>
- **Framework**: static
```

If the deployment failed, append:

```
- **Error**: <summary of failure from logs>
```

## GitHub Pages alternative

The site can also deploy to GitHub Pages: push to the hosting branch and Pages serves the static files. No skill is needed for that route; the personal site's `AGENTS.md` documents the pattern (push to the hosting branch, no build step).

## Source

Adapted from the `vercel` plugin in `openai/plugins` (Apache-2.0, LICENSE.txt beside this file), `deployments-cicd` and `vercel-cli` skills: https://github.com/openai/plugins/tree/main/plugins/vercel/skills

The plugins repo version is preferred over the deprecated `openai/skills` copy of `vercel-deploy`. Adaptations: static site with no build step, so the `--prebuilt` flow and framework build errors do not apply; deploy is explicitly deferred until the user asks.
