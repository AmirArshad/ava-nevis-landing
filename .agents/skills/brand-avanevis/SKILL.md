---
name: brand-avanevis
description: The AvaNevis brand source of truth for the landing page. Use whenever choosing colours, type, spacing, radii, motion, logo usage, or copy wording for the site, and whenever a generic design skill's palette or font rule conflicts with the app's own brand. The brief's palette wins over any generic skill's palette rules.
---

# Brand: AvaNevis

AvaNevis is a free, open-source local audio recorder and transcription app for Windows, macOS and Linux. The landing page must look like the app: a calm, local-first recording workspace. Dark only. The colour theme must match the app and its logo.

Canonical one-liner: "Local audio recorder and transcription app for microphone, desktop audio, and audio files."

The flow the page is structured around: Record (mic plus desktop audio) → Transcribe on-device → Search, Summaries & Chat → Export.

## Design tokens

Copy these exactly as CSS custom properties. Do not invent new values; resolve every colour, spacing, radius and shadow through these tokens.

One background, one ink, one sharp accent. The palette is deliberately small: a coal background, a single raised surface, three ink steps, one hairline pair, one accent, and the logo's gold and teal reserved for brand moments.

### Background and surfaces

```css
--bg: #101214;       /* the one background, from the app */
--surface: #171a1d;  /* the one raised surface */
--surface-2: #202428; /* second level, used sparingly */
```

### Hairlines (low-opacity separation, no heavy borders)

```css
--line: #343a40;
--line-soft: #292e32;
```

### Text

```css
--ink: #e7e9e6;    /* primary ink */
--ink-2: #b8bfbc;  /* secondary ink, readable on the background */
--ink-3: #9aa39f;  /* the contrast floor for small meta text, about 7:1 on the background */
```

Never put grey text below the ink-3 floor on the background. The old quaternary step (`#626966`, about 3:1) is banned.

### Accent: dusty lilac is the interactive accent

```css
--accent: #b8a8c9;
--accent-hover: #d0c2de;
--focus-ring: 0 0 0 3px rgba(184, 168, 201, 0.34);
```

The focus ring is the only box-shadow on the page. No other shadows, no glows, no soft fills, no gradients. The ambient radial washes from the app were removed in the art-direction pass of 3 December 2026: the page is one flat coal surface, separated by hairlines and whitespace.

### Geometry, type, motion

- Radii: 4px for controls (buttons, inputs), 2px for panels and frames. No pill radii anywhere.
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 px.
- Shadows: none, except the focus ring above.
- Display font: `"Fraunces", "Iowan Old Style", Palatino, Georgia, serif` (self-hosted variable woff2 in `assets/fonts/fraunces-var.woff2`).
- Body font: `"Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif` (self-hosted variable woff2 in `assets/fonts/instrument-sans-var.woff2`).
- Mono font: `"IBM Plex Mono", "Cascadia Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (self-hosted woff2 in `assets/fonts/plex-mono-400.woff2` and `plex-mono-500.woff2`).
- Body text is 16px / 1.65 line-height. Display headings are Fraunces 600, letter-spacing -0.03em, with optical sizing on. Headline scale is large against body scale: h1 up to 4.5rem, h2 up to 2.625rem.
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` out, `cubic-bezier(0.65, 0, 0.35, 1)` in-out
- Dark only: `color-scheme: dark`

## Logo layer

The **Hasht** brand mark is a crystalline faceted eight-point Persian star (Rub el Hizb) in lilac tones (`#ddd3ea` to `#87769e`) with a negative-space horizontal audio waveform cut through the center, set on a deep obsidian-slate to subtle plum dark background (`#0b0c0e` to `#1c1626`).

Application rules:

- **Never recolour the logo.** Use the supplied artwork as-is.
- Keep the lilac accent (`--accent`) for interactive UI across the site.
- Canonical logo assets in the repo:
  - `assets/logo-hasht.svg` (full faceted SVG master for `32px+`, navbar, closing mark, and Open Graph card)
  - `assets/logo-hasht-compact.svg` (simplified high-contrast 16–24px SVG master for small favicons)
  - `assets/logo-hasht-template.svg` (monochrome 18px template SVG)
  - `assets/favicon.ico`, `assets/icon-16.png` through `assets/icon-1024.png`, `assets/logo-256.png`, `assets/logo-1024.png`, and `manifest.webmanifest`.

## Landing page patterns

- Lead with what people can transcribe, summarise or ask on their own hardware. Use one concrete headline and two sentences that show control over recordings and how to check a cited answer. Link the MIT source on GitHub and name the local engines with their preview version. Explain bot-free capture in the compatibility strip and distinguish local processing from setup downloads and update checks.
- Place a one-line compatibility strip below the hero. Name supported call and browser audio sources, then list WAV, MP3 and Opus imports.
- Show one synthetic recording in a tabbed specimen. Use sentence-case headings `Transcript`, `Speakers`, `Local summary` and `Chat and citations`. Link citations to the matching transcript turns. Render all four panels in reading order before JavaScript adds tabs.

## Product facts for v0.5.1

- Guided setup opens on a new install. It covers Parakeet v3, the microphone and optional add-ons. Nothing downloads until someone selects a setup button.
- Choose **Record audio only** to record before Parakeet v3 is set up, then transcribe from History.
- NVIDIA GPU transcription installed with v0.5.0 needs **Repair** once. Summaries & Chat models keep working until **Repair** moves them to the new runtime.
- One card under AI Add-ons moves CUDA 12 installs to CUDA 13.
- Mute the microphone or desktop audio independently during recording. Both tracks stay in sync.
- The sole transcription engine detects 25 European languages automatically. Check the exact v3 engine identifier in `index.html#transcribe`.
- Speakrs identifies speakers locally without a token.
- Summaries & Chat offers 11 curated local models across Compact, Balanced and High-Capability. Check the High-Capability row in `index.html` and its download note for the two-part 35B model.
- Portable ZIP64 Export saves the recording library with a SHA-256 manifest.
- AvaNevis disables Electron spellcheck dictionary downloads in every session.

## Copy rules

- Product name is **AvaNevis**. macOS display name is "AvaNevis Audio Recorder & Transcriber".
- House copy rule from the app: use `recording` / `audio` / `Summaries & Chat` in plain copy. Keep `meetings.json`, `meeting_*` and `AI sidecars` internal. Use `summaries and speaker labels` for the last term.
- Privacy posture, stated plainly: recording, transcription, speaker identification, summaries, and Chat run locally. No telemetry, no background audio uploads, no account required. Transcription setup downloads the default model when you start it. Optional add-ons and their models are downloaded when you start setup. Update checks also use the network.
- Platforms: Windows 10/11 x64, macOS 15 or later on Apple Silicon, Linux x86_64 (Arch-based distributions primary and tested; other Linux distributions untested).
- Download links point at the GitHub release: https://github.com/AmirArshad/ava-nevis/releases/latest
- Never invent facts. Prices, guarantees, statistics, customer counts and testimonials come from a real source; a missing fact is a marked placeholder such as `{{price}}`, never an invention.

## When this skill conflicts with another skill

This skill wins on palette, type, logo usage and copy wording. Generic skills that flag "purple-to-blue gradients" or "Inter for everything" as AI tells are describing generic use; the app's own lilac accent and coal background are the brand, not the tell. Configure or waive a detector rule that flags the brand itself, and keep the rest of the detector.

The art-direction pass of 3 December 2026 removed two things this skill used to bless: the app's ambient radial washes and the system-sans faces. Both were removed at the user's direction after an anti-slop audit. Do not reintroduce them.

## Source

Built from the AvaNevis app (`src/renderer/styles.css`, `master-icon.png`, `src/renderer/logo.png`, `build/icons/*`). Full token list, logo files and feature facts live in the research notes for this repo. Do not re-derive the values from memory.
