# Project agent setup

Root `AGENTS.md` is the canonical always-on guide. Its fixed order is identity, quick commands, repo map, invariants/do-not, working agreements, skills index, deeper-doc paths. Edit it only for explicit instruction work; keep dates, task status, machine paths and generated inventories out. Skill bodies load on demand.

## Layout and tools

- **Codex CLI / IDE:** discovers root AGENTS.md and canonical `.agents/skills/*/SKILL.md` natively. Start at the repository root. Use `/skills` to inspect discovery or `$name` to select a skill. Home instructions and skills can also affect the session.
- **Claude Code:** root CLAUDE.md contains the literal `@AGENTS.md` import. `.claude/skills/<name>` links to `../../.agents/skills/<name>`. Restart after bootstrapping, inspect `/context`, and invoke `/name`. Personal skills can override project names; plugins are namespaced. Do not add another `.claude/CLAUDE.md` or copy skill bodies.
- **OpenCode:** reads AGENTS.md and `.agents/skills/` natively. `opencode.json` contains settings/permissions only; do not load Cursor rules through `instructions`. Run `opencode debug skill` to inspect discovery; no model call is needed.
- **Cursor:** reads AGENTS.md and `.agents/skills/` natively. `.cursor/rules/*.mdc` contains only glob-scoped contract/skill pointers. Inspect Customize → Skills after reopening the workspace. No `.cursor/skills/` or `.opencode/skills/` mirrors are needed.

Skills in this repo are real copies under `.agents/skills/`, not symlinks. There is no link script and no setup validator yet; if one is added later, record it here and in `AGENTS.md`. `skills-lock.json` records upstream provenance for every adapted skill; `localModified` is a human warning, not proof that an updater will protect edits. Review upstream changes in, reapply local changes, then rerun setup and validation. Do not run a bulk skills installer that replaces the adapted copies with upstream files.

The explicit-only helpers (`grill-me`, `grill-with-docs`, `handoff`, `to-spec`, `writing-shape`, `writing-beats`, `writing-fragments`) use `disable-model-invocation` and Codex `agents/openai.yaml` policy where present. Keep explicit triggers in descriptions and the index too; tool support varies. These controls are workflow guidance, not an access-control boundary.

Use portable name/description/metadata frontmatter. Descriptions are unquoted scalars without colon-space or angle brackets. License and handoff hint metadata remain available; LICENSE.txt files are unchanged. Existing licenses and repo adaptations must survive updates.

Tool-specific subagent definitions, if needed later, belong separately in `.claude/agents/` and `.opencode/agents/`; their frontmatter is incompatible. Do not symlink those definitions. No such directories are needed now.

## Privacy before sharing or publishing

Treat credentials, personal email addresses, usernames, hostnames, absolute machine paths, local settings and user data as private. Do not put them in repository content, shared logs, commit messages, PRs or other public artifacts. Use fictional examples and portable paths; redact tool output before sharing. This also applies to screenshots, attachments and generated files.

Before an authorized commit, inspect staged filenames and content, including generated or binary files, and verify that both author and committer identities use a user-approved public address. Before an authorized push, verify the destination and inspect every outgoing commit, including its diff, filenames, message and author/committer metadata. A later deletion does not remove data from earlier commits. Never assume an existing identity or remote is approved. Stop and ask the user privately if the destination, identity or data is uncertain.

If exposure is suspected, stop publication and alert the user without repeating the private data. Do not rewrite shared history or rotate credentials without authorization. Instructions and ignore patterns are safeguards, not guarantees; ignored files can be forced into Git and previously tracked files remain tracked.

## Build and context discipline

- Read root instructions once. Search filenames/symbols first, then relevant ranges. Keep global constraints and applicable contracts in scope.
- This is a static site: vanilla HTML, CSS and JS, no build step, no framework, no package.json, no CI yet. Do not add a build step, a bundler, or a package manager to validate Markdown or run checks.
- Run focused checks during edits. One lead owns the integrated full suite and each installer; authorized workers run only their scoped checks. Reuse results until the tested inputs change.
- For this repo the checks are the link, asset, meta and responsive tests plus the CI workflow once it exists, not an app test suite. Verify in a real browser at 360, 768, 1024, 1440 and 1920px; a screenshot is evidence, a claim that a page "looks fine" is not.
- Capture verbose output in ignored `logs/`, retain the exit code, and inspect a summary plus relevant failure context. Never treat the success of `tail` as the build result. Use a distinct log per run.
- Keep prepared-resource integrity checks. Do not add routine cache deletion or overlapping builds.
- For instruction-only changes, run the setup checks below if they exist. Do not build anything to validate Markdown.
- Stage, commit, push and publish only with user authorization; editing permission is not enough.
- Never claim a check or a rendered result was verified unless it was.

## Verification and maintenance

Restart tool sessions after changing instructions; existing sessions may retain earlier metadata. After changing a skill, re-check its `skills-lock.json` entry: the hash must match the stored SKILL.md, and `localModified` must stay true for adapted skills.
