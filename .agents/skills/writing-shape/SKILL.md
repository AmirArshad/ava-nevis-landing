---
name: writing-shape
description: "Writing, exploit: shape raw copy material into landing page sections, section by section."
disable-model-invocation: true
metadata:
  license: Complete terms in LICENSE.txt
---

# Writing Shape (landing copy)

The user has passed (or will pass) a markdown file of raw material, usually the fragments file produced by `writing-fragments`. Treat it as the input pile: anything from a tidy list of fragments to a wall of unstructured prose to a transcript. The format does not matter. Read it end-to-end before doing anything else.

Then run a shaping session that produces the landing page copy, section by section. This is **exploit**: the exploring is done, the pile is fixed: commit to a structure and mine the pile to fill it. Do not edit the raw material file: it is read-only to this skill.

If the user did not say where to save the copy, ask once and remember the path.

## The loop

1. **Read the pile.** Read the input file in full. Form a sense of what's in it.
2. **Establish the prerequisites.** Settle with the user what the reader knows walking in: the concepts that are **grounded** from the start. Everything else must be grounded by a section before a later section can lean on it. See [Grounding](#grounding).
3. **Draft 2–3 candidate headlines.** Each headline should imply a different thesis or angle for the page. Show all of them. Force the user to pick or compose a hybrid. The chosen headline defines what the rest of the page must do. Never write one headline and iterate on it; force the pick.
4. **Grow section by section.** After the headline lands, ask "given this headline, what does the reader need to hear next?" Pull material from the pile to answer. The next section may only lean on grounded concepts, and grounds new ones as it lands. Argue about the form the next section takes: a paragraph, a list, a table, a callout, a quote. Each format choice should be deliberate and defensible.
5. **Append to the copy file as you go.** Don't batch. Write each agreed section immediately so the user can see the page taking shape.
6. **Loop step 4 until the page is done.** The user decides when it's done.

## Grounding

Every **concept** has to be **grounded** before a section can lean on it: the reader either walked in knowing it or met it in an earlier section. A section that reaches for an ungrounded concept loses the reader. The unit is the concept, not the word for it: a section can lean on an idea the reader lacks even with no jargon in sight. Where a concept has a name (a **term**), grounding it means landing the idea and the term together.

On a landing page this is concrete: the hero must establish "on-device" before a later section leans on "no uploads", and the page must establish what a recording is before a section leans on "Summaries & Chat".

A concept gets grounded one of two ways:

- **Prerequisite**: grounded before the headline. The reader brings it. Fixed at the start.
- **Introduced**: a section establishes it, and from then on it's grounded for the rest of the page.

Keep a running list of what's grounded. When you ask "what does the reader need to hear next?", an ungrounded concept the next move needs is itself the answer: ground it first (here or in an earlier section) or you can't make the move.

The lever is what you make a prerequisite versus what you ground inside the page. Demand too much up front and you shut readers out; ground too much inside and the opening drowns in definitions. Settle it with the user when you establish prerequisites.

## Conversational feel

This is a grilling session inverted. In ideation, the question was "what are you actually noticing?" Here it's "what is this page actually arguing, and in what order does the reader need to hear it?" Push back. Refuse to let weak transitions slide. If a section doesn't earn its place, cut it.

Specific moves to keep using:

- "What does this section do for the reader that the previous one didn't?"
- "If I cut this, what breaks?"
- "Is this prose, or should it be a list? Why prose?"
- "This sentence is doing two jobs: split it or pick one."
- "The headline promised X. We've drifted to Y. Either re-thread it or change the headline."

## Pulling from the pile

Treat the raw material as a quarry, not a script. Pull a fragment, rework it to fit the surrounding section, and place it. A fragment may be split across multiple sections, merged with another, or paraphrased. The pile's job is to be mined; the page's job is to read as one voice.

If the pile lacks something the page needs, name the gap explicitly: "We need an example here and the pile doesn't have one. Give me one now or we cut this section."

## Format arguments to actually have

When choosing how to render a section, weigh these tradeoffs out loud with the user, not silently:

- **Prose vs. list.** Prose carries argument; lists carry parallel items. If items aren't truly parallel, prose is better. If they are, a list is faster to scan.
- **Inline vs. callout.** Tips, warnings, and asides go in callouts, but only if they'd genuinely derail the main argument inline. Otherwise leave them inline.
- **Table vs. repeated structure.** If the same shape repeats 3+ times with the same fields, a table. Otherwise prose with bold leads.
- **Quote vs. paraphrase.** Quote when the original wording is the point. Paraphrase when only the idea matters.

## Writing rhythm

Append to the copy file as each section is agreed. Re-read the file from disk before every write: the user may have edited between turns. Never overwrite blindly. If the user wants a section rewritten, edit that specific section in place; leave the rest alone.

Check each section against `writing-guidelines` as you write it: no em dashes, no banned words, no AI tells.

## Out of scope

- Mining for new fragments that aren't in the pile (handle gaps as in "Pulling from the pile").
- Editing the raw material file.
- Publishing, formatting for a specific platform, or adding frontmatter the user didn't ask for.

## Source

Adapted from Matt Pocock's `writing-shape` skill (MIT, LICENSE.txt beside this file): https://github.com/mattpocock/skills/blob/main/skills/in-progress/writing-shape/SKILL.md

Status: in-progress, beta on purpose. Adapted with caution: the grounding idea and the shape loop are adapted from article writing to landing copy (sections instead of paragraphs, candidate headlines instead of candidate openings), and the skill stays user-invoked (`disable-model-invocation: true`).
