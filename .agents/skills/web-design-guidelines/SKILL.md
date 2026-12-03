---
name: web-design-guidelines
description: Review UI code for Web Interface Guidelines compliance. Use when asked to "review my UI", "check accessibility", "audit design", "review UX", or "check my site against best practices". Run this audit before any visual change is called done.
metadata:
  author: vercel
  version: "1.1.0"
  argument-hint: <file-or-pattern>
---

# Web Interface Guidelines

Review files for compliance with the Web Interface Guidelines. Audit against a pinned, versioned checklist, not against taste in the moment. Report findings as `file:line` with no preamble.

## How it works

1. Read the bundled guidelines at [references/command.md](references/command.md)
2. Read the specified files (or ask the user for files or a pattern)
3. Check against all rules in the guidelines
4. Output findings in the terse `file:line` format

## Guidelines source

The rules are bundled with this skill in the [references/command.md](references/command.md) file. Read that file before each review. Do not fetch rules from the network at review time.

The snapshot is pinned to a specific upstream commit:

Source: https://github.com/vercel-labs/web-interface-guidelines/blob/434b7f91364665f2f733b310ec54809bf8f37937/command.md

SHA-256: `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`

The file contains all the rules and output format instructions. Where it says `$ARGUMENTS`, use the files or pattern the user asked to review.

## Repo adaptations

Two snapshot rules are overridden by this repo's own standards, because the brief wins over the skill:

- **Sentence case, not title case.** The snapshot's Content and Copy section says title case for headings and buttons. This repo uses sentence case for headings and buttons (see `writing-guidelines` and `landing-page-design`). Sentence case wins.
- **Vanilla HTML, no framework.** The snapshot is written for React and Tailwind (`<Link>`, `onKeyDown`, `focus-visible:ring-*`, `useState`, hydration rules). Translate each rule to its vanilla equivalent: `<a>` for navigation, `addEventListener('keydown')` for keyboard handlers, a plain CSS `:focus-visible` ring, URL query params for stateful UI. The Hydration Safety section does not apply to a static site with no framework; skip it.

## Updating the guidelines

To update the snapshot to a newer upstream version:

1. Get the latest commit SHA: `gh api repos/vercel-labs/web-interface-guidelines/commits/main --jq .sha`
2. Download it: `curl -fsSL https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/<SHA>/command.md -o references/command.md`
3. Review the changes, then update the Source URL and SHA-256 above (`sha256sum references/command.md`)

## Usage

When a user provides a file or pattern argument:
1. Read [references/command.md](references/command.md)
2. Read the specified files
3. Apply all rules from the guidelines, with the repo adaptations above
4. Output findings using the format specified in the guidelines

If no files specified, ask the user which files to review.

## Source

Adapted from Vercel's `web-design-guidelines` skill (no licence declared on the source repo; the guideline text is Vercel's public guidelines, adapted into this repo's own wording rather than copied verbatim): https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md
