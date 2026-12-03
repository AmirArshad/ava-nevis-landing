---
name: emil-design-eng
description: Motion and polish rules for the landing page's animation work. Use when building or reviewing the product-flow animations (Record, Transcribe, Search, Export), scroll reveals, hovers, or any transition. Covers the animation decision framework, easing and duration tables, press states, transform origins, and the Before/After/Why review format.
metadata:
  license: Complete terms in LICENSE.txt
---

# Design Engineering: Motion and Polish

Extracted from Emil Kowalski's design-engineering skill. Only the motion and polish rules are kept here; the full source is 684 lines and would dominate the context budget. This is the skill for the animation work on this page: its easing and duration tables are the timing standard those animations follow.

Source: https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md

## Core philosophy

- **Taste is trained, not innate.** Good motion is a skill built by studying and iterating, not a gift.
- **Unseen details compound.** Whether the user notices one detail individually does not matter. In the aggregate, unseen details become visible. They compound.
- **Beauty is leverage.** A polished interface earns trust and attention.

Turn design corrections into durable rules: when a review finds a recurring mistake, write it down as a rule in the repo's notes so the next pass does not repeat it.

## Review format (required)

When reviewing UI code, use a markdown table with Before/After columns. Do not use a list with "Before:" and "After:" on separate lines.

| Before | After | Why |
| --- | --- | --- |
| `transition: all 300ms` | `transition: transform 200ms var(--ease-out)` | Specify exact properties; avoid `all` |
| `transform: scale(0)` | `transform: scale(0.95); opacity: 0` | Nothing in the real world appears from nothing |
| `ease-in` on dropdown | `ease-out` with custom curve | `ease-in` feels sluggish; `ease-out` gives instant feedback |
| No `:active` state on button | `transform: scale(0.97)` on `:active` | Buttons must feel responsive to press |
| `transform-origin: center` on popover | `transform-origin: var(--transform-origin)` | Popovers should scale from their trigger (not modals, modals stay centered) |

One row per issue found. The "Why" column briefly explains the reasoning.

## The animation decision framework

Before writing any animation code, answer these questions in order.

### 1. Should this animate at all?

How often will users see this animation?

| Frequency | Decision |
| --- | --- |
| 100+ times/day (keyboard shortcuts, toggles) | No animation. Ever. |
| Tens of times/day (hover effects, list navigation) | Remove or drastically reduce |
| Occasional (modals, drawers, toasts) | Standard animation |
| Rare/first-time (onboarding, celebrations) | Can add delight |

**Never animate keyboard-initiated actions.** Animation makes repeated actions feel slow, delayed, and disconnected.

### 2. What is the purpose?

Every animation must have a clear answer to "why does this animate?" Valid purposes:

- **Spatial consistency**: a toast enters and exits from the same direction, making dismissal feel intuitive
- **State indication**: a morphing feedback button shows the state change
- **Explanation**: a marketing animation that shows how a feature works
- **Feedback**: a button scales down on press, confirming the interface heard the user
- **Preventing jarring changes**: elements appearing or disappearing without transition feel broken

If the purpose is just "it looks cool" and the user will see it often, don't animate.

### 3. What easing should it use?

Is the element entering or exiting?
- Yes → ease-out (starts fast, feels responsive)
- No → is it moving or morphing on screen?
  - Yes → ease-in-out (natural acceleration and deceleration)
  - Is it a hover or color change? → ease
  - Is it constant motion (marquee, progress bar)? → linear
  - Default → ease-out

**Use custom easing curves.** The built-in CSS easings are too weak. They lack the punch that makes animations feel intentional.

```css
/* Strong ease-out for UI interactions */
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);

/* Strong ease-in-out for on-screen movement */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
```

The app's own base curve is `cubic-bezier(0.22, 1, 0.36, 1)` (see `brand-avanevis`). Use it as the default for this page; use the stronger curves above when a moment needs more punch.

**Never use ease-in for UI animations.** It starts slow, which makes the interface feel sluggish. A dropdown with `ease-in` at 300ms _feels_ slower than `ease-out` at the same 300ms, because ease-in delays the initial movement, the exact moment the user is watching most closely.

### 4. How fast should it be?

| Element | Duration |
| --- | --- |
| Micro interactions (button press feedback) | 100–150ms |
| Standard UI (tooltips, small popovers, dropdowns, selects) | 150–250ms |
| Modals, drawers | 200–300ms |
| Marketing and explanatory animation | Can be longer |

**Rule: UI animations stay under 300ms.** Modals, drawers, sheets, and toasts are the documented exceptions. A 180ms dropdown feels more responsive than a 400ms one.

**Exit about 20% faster than enter.** Make exit faster than enter (for example enter 250ms, exit 200ms). Asymmetric enter/exit timing: slow where the user is deciding, fast where the system is responding.

## Component rules

### Buttons must feel responsive

Add `transform: scale(0.97)` on `:active`. The scale should be subtle (0.95–0.98).

```css
.button {
  transition: transform 160ms var(--ease-out);
}

.button:active {
  transform: scale(0.97);
}
```

This applies to any pressable element. Minimum hit area is 44px.

### Never animate from scale(0)

Nothing in the real world disappears and reappears completely. Elements animating from `scale(0)` look like they come out of nowhere. Start from `scale(0.9)` or higher, combined with opacity.

```css
/* Bad */
.entering { transform: scale(0); }

/* Good */
.entering { transform: scale(0.95); opacity: 0; }
```

### Make popovers origin-aware

Popovers should scale in from their trigger, not from center. The default `transform-origin: center` is wrong for almost every popover. **Exception: modals.** Modals keep `transform-origin: center` because they are not anchored to a specific trigger.

### Use CSS transitions over keyframes for interruptible UI

CSS transitions can be interrupted and retargeted mid-animation. Keyframes restart from zero. For any interaction that can be triggered rapidly (adding toasts, toggling states), transitions produce smoother results.

### Use blur to mask imperfect transitions

When a crossfade between two states feels off despite trying different easings and durations, add subtle `filter: blur(2px)` during the transition. Keep blur under 20px; heavy blur is expensive, especially in Safari.

### Animate enter states with @starting-style

The modern CSS way to animate element entry without JavaScript. Pair it with `transition` on `transform` and `opacity` so the entry can be interrupted and retargeted.

## Performance rules

- **Only animate transform and opacity.** These properties skip layout and paint, running on the GPU. Animating `padding`, `margin`, `height`, or `width` triggers all three rendering steps.
- **Never `transition: all`.** List properties explicitly.
- **Set the correct `transform-origin`.**
- **CSS animations beat JS under load.** CSS animations of `transform` and `opacity` run on the compositor, off the main thread. When the browser is busy, animations driven by `requestAnimationFrame` drop frames; CSS animations remain smooth. Use CSS for predetermined animations; JS for dynamic, interruptible ones.
- **Use the Web Animations API for programmatic CSS animations.** It gives JavaScript control with CSS performance. Hardware-accelerated, interruptible, no library needed. This repo has no animation library; WAAPI is the way to drive animations from JS.

## Stagger animations

When multiple elements enter together, stagger their appearance. Each element animates in with a small delay after the previous one. Keep stagger delays short (30–80ms between items, non-uniform). Long delays make the interface feel slow. Stagger is decorative: never block interaction while stagger animations are playing.

## Accessibility

### prefers-reduced-motion

Animations can cause motion sickness. Reduced motion means fewer and gentler animations, not zero. Keep opacity and color transitions that aid comprehension. Remove movement and position animations.

```css
@media (prefers-reduced-motion: reduce) {
  .element {
    animation: fade 0.2s ease; /* No transform-based motion */
  }
}
```

### Touch device hover states

Touch devices trigger hover on tap, causing false positives. Gate hover animations behind this media query:

```css
@media (hover: hover) and (pointer: fine) {
  .element:hover { transform: scale(1.05); }
}
```

## Debugging animations

- **Slow motion testing.** Play animations at reduced speed to spot issues invisible at full speed. Temporarily increase duration to 2–5x normal, or use the browser DevTools animation inspector to slow playback. Check: do colors transition smoothly, or do you see two distinct states overlapping? Does the easing feel right, or does it start or stop abruptly? Is the transform-origin correct? Are multiple animated properties in sync?
- **Frame-by-frame inspection.** Step through animations in Chrome DevTools (Animations panel).
- **Review your work the next day.** Review animations with fresh eyes. You notice imperfections the next day that you missed during development.

## Review checklist

| Issue | Fix |
| --- | --- |
| `transition: all` | Specify exact properties |
| `scale(0)` entry animation | Start from `scale(0.95)` with `opacity: 0` |
| `ease-in` on UI element | Switch to `ease-out` or a custom curve |
| `transform-origin: center` on popover | Set to trigger location (modals exempt, keep centered) |
| Animation on keyboard action | Remove animation entirely |
| Duration over 300ms on UI element (not a modal, drawer, sheet, or toast) | Reduce to 150–250ms |
| Hover animation without media query | Add `@media (hover: hover) and (pointer: fine)` |
| Keyframes on rapidly-triggered element | Use CSS transitions for interruptibility |
| Same enter/exit transition speed | Make exit faster than enter |
| Elements all appear at once | Add stagger delay (30–80ms between items) |

## Source

Extracted from Emil Kowalski's `emil-design-eng` skill (MIT, LICENSE.txt beside this file): https://github.com/emilkowalski/skills/blob/main/skills/emil-design-eng/SKILL.md

Only the motion and polish rules are kept. The full 684-line source (springs, gestures, clip-path patterns, component deep dives) was not copied; read it upstream if a specific pattern is needed.
