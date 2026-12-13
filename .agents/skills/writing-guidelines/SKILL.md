---
name: writing-guidelines
description: Review landing page copy against the repo's writing standard and report findings in terse file:line format. Use when writing or reviewing any copy on the page, in the README, or in the privacy page. The standard covers voice and tone, banned words, concision, AI-generated tells, punctuation, structure, emphasis, and placeholders.
metadata:
  license: Adapted from Vercel's public writing guidelines; see Source below.
---

# Writing Guidelines

Review the given files against the rules below. Output concise but comprehensive findings: sacrifice grammar for brevity. High signal to noise.

## What this skill is

The landing page's copy standard, adapted from Vercel's public writing guidelines into this repo's own wording. It is the skill that most directly enforces the brief's rule: no em dashes, no fruity metaphoric AI language, no consultant jargon. Check copy against it before calling any page done.

Source: https://github.com/vercel-labs/agent-skills/blob/main/skills/writing-guidelines/SKILL.md and the rules at https://raw.githubusercontent.com/vercel-labs/writing-guidelines/main/command.md

## Voice and tone

- Active voice. Mental test: append "by monkeys". If the sentence parses, rewrite it.
- Direct address: `you`, never `the user` or `one can`.
- Imperative for steps: "Click **Download**", not "You will need to click **Download**".
- Sentences under 20 words target.
- Contractions encouraged (`you'll`, `it's`) for warmth.
- Present tense unless describing future behavior.
- Limit `we`: only for a deliberate statement about the project, never as a stand-in for "you".
- No rhetorical questions (sounds like marketing).
- Second-read test: read each sentence once at speech pace; if you re-read to parse it, name the subject, the action, and the consequence. Kill metaphor verbs and pronouns reaching back several sentences.

State the target behaviour positively. A ban only works as a hard guardrail paired with the positive target: say what good copy is, not only what it is not.

## Banned words

- `easy`, `simple`, `quick`: puts pressure on the reader and reads as marketing. Replace with a concrete description ("one command", "default settings").
- `very`, `just`, `really`, `simply`: filler. Cut or rewrite.

Banned filler phrases: "revolutionize", "supercharge", "cutting edge", "effortless", "transform your workflow", "take it to the next level", "harness the power", "world class". Say what the product does in plain terms instead.

## Concision

- Earn every detail: cut a number, name, or implementation detail if a more general phrasing would not change the reader's understanding or action.
- Weasel words: replace vague qualifiers (`significantly`, `many`, `often`, `typically`, `generally`) with a specific number or claim.
- Vague quantifiers: no `near-zero`, `sub-second`, `most requests`. Give the figure and cite it.
- Filler and metaphor verbs: name the action instead of reaching for cadence (`moves through`, `lands`, `carries`, `hits` become the literal step).

## AI-generated tells (flag these)

- Summary-style transitions: never open a paragraph by recapping the last one (`With this setup complete…`, `Now that we've explored…`). Pivot straight to the next point (`In practice…`, `The catch is…`).
- Stop-start sentences: do not split one dependent idea into choppy fragments (`Previously this was manual. Now it's automatic. This saves time.` becomes one sentence). Short sentences for emphasis are fine.
- Spec-sheet voice: rewrite sentences that read like a system reading a datasheet (`provides`, `is configurable`, `is explicitly labeled`).
- Cold-open paragraphs: a body paragraph whose first sentence works as a standalone heading has no antecedent. Carry the prior subject forward (`Because…`, `Once…`).
- Personified artifacts: machines do not perform human-physical actions (`hand the browser a URL` becomes `the browser fetches the URL`; `the token holds…` becomes `the token is stored…`).
- Reused framing: the angle must come from this page, not a template (`The question most teams face is whether…`).

## Headings

- Sentence case for page headings: "Configure environment variables", not "Configure Environment Variables".
- Subheadings descriptive, not cute: "Caveats when self-hosting on Cloudflare", not "Caveats".
- A reader should be able to guess section content from the heading alone.

## Structure

- Every page opens with a one-paragraph TL;DR of what the page covers.
- Every major section opens with a summary sentence.
- Acronyms spelled out on first use: "Content Security Policy (CSP) blocks inline scripts".
- Define every term the first time you use it.
- Keep paragraphs to 2 to 4 sentences. Split anything longer or covering two ideas.
- Every page does one job.

## Lists

- Three or more list-shaped items in a paragraph: convert to a list.
- Bulleted for unordered; numbered for ordered (lifecycles, sequential steps).
- Always introduce a list with a colon.
- No periods at the end of list items unless they are full sentences.
- Bold/description format: `- **Term**: description here` (colon after bold term).

## Release and comparison checks

- For previews, check signing warnings, setup download sizes and privacy scope against the version the download link serves.
- For comparisons, apply the same criteria to both tools. Cite each claim and name a use case where the other tool fits better.

## Placeholders

- Text placeholders: `snake_case`, descriptive: `your_access_token_here` (so a reader can double-click to select before pasting).
- Number placeholders: count up `1234567890123` (recognizable as fake, predictable).
- Never `<TOKEN>`, `xxx`, `your-token`, or generic ALL_CAPS.
- Never invent facts. A missing fact is a marked placeholder such as `{{price}}`, never an invention.

## Data sizes and units

- Space plus uppercase unit: `64 KB`, `5 KB`, `200 ms`.
- Exception: seconds is bare: `30s`.
- Consistent across the page so readers can develop scanning habits.

## Emphasis

- **Bold** means a UI element or a critical fact, never emphasis for its own sake.
- Reaching for bold for tone: the sentence is weak. Rewrite it.
- `Inline code` for paths, file extensions, identifiers, short snippets: `/api`, `.tsx`, `body`, `query`, `req`.
- Rule: if it would look weird without a monospace font, monospace it.

## Punctuation and typography

- Never em dashes or dashes as punctuation. Use colons, commas, periods, or rephrase.
- Curly quotes, not straight quotes.
- Ellipsis `…`, not three dots `...`.
- Loading states end with `…`: `Loading…`, `Saving…`.
- Non-breaking spaces in `10&nbsp;MB`, `⌘&nbsp;K`, brand names.
- `&` over "and" only where space-constrained (nav labels, buttons).

## Links

- Define every term the first time it appears.
- Anchor text names the destination. Never bare URLs or `here`/`link`.

## Anti-patterns (flag these)

- Em dashes or dashes used as punctuation
- `easy`, `simple`, `quick` describing reader actions
- Passive voice (apply "by monkeys" test)
- Title Case in page headings (only sentence case)
- Generic placeholders: `<TOKEN>`, `xxx`, `your-token`, `ABC123`
- Hard-wrapped prose paragraphs (multiple lines for one paragraph in source)
- Subheadings that are single generic words: `Overview`, `Caveats`, `Notes`
- Bold used for emphasis instead of UI element or critical fact
- Page or section without an opening summary
- Straight quotes instead of curly quotes
- Three dots (`...`) instead of ellipsis (`…`)
- Acronyms used before being spelled out
- Bare unit numbers (`64KB`, `5kb`, `200MS`) instead of `64 KB`, `5 KB`, `200 ms`
- "We" standing in for "you"
- Rhetorical questions
- Filler words: `very`, `just`, `really`, `simply`
- "Loading..." instead of "Loading…"
- Summary-style transitions recapping the previous paragraph (`With this setup complete…`)
- Stop-start fragments splitting one dependent idea into choppy sentences
- Spec-sheet voice reading like a datasheet (`provides`, `is configurable`, `is explicitly labeled`)
- Cold-open body paragraphs whose first sentence has no antecedent
- Personified artifacts performing human-physical actions (`hand the browser a URL`)
- Reused/template framing not specific to the page (`The question most teams face is whether…`)
- Weasel words instead of a specific claim (`significantly`, `many`, `often`, `typically`, `generally`)
- Vague quantifiers without a cited figure (`near-zero`, `sub-second`, `most requests`)
- Filler/metaphor verbs instead of the literal step (`moves through`, `lands`, `carries`, `hits`)
- Sentences that need a second read to parse
- Paragraphs over 4 sentences or covering two ideas
- Bare URLs or `here`/`link` as anchor text

## Output format

Group by file. Use `file:line` format. Terse findings.

```text
## index.html

index.html:12 - banned word "easy"
index.html:24 - passive voice ("the file is created...")
index.html:31 - em dash in prose, replace with colon/comma
index.html:47 - "..." becomes "…"
index.html:58 - H2 "Caveats" too generic; add specificity

## privacy.html

✓ pass
```

State issue plus location. Skip explanation unless the fix is non-obvious. No preamble.

## Source

Adapted from Vercel's public writing guidelines (no licence declared on the source repos; treated as reference text adapted into this repo's own wording, not copied verbatim): https://github.com/vercel-labs/agent-skills/blob/main/skills/writing-guidelines/SKILL.md and https://raw.githubusercontent.com/vercel-labs/writing-guidelines/main/command.md

Stripped in adaptation: Vercel docs-site specifics (`meta.contentType`, dashboard deep links, sidebar buckets, model strings, pricing-page rules, PR and review workflow).
