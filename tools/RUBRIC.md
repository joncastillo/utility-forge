# Judge rubric: the parts a script can't score

`node tools/judge.mjs` scores errors, bot play-throughs and phone layout (0-100) and saves screenshots to
`tools/judge-out/latest/`. After each change, look at the phone and desktop screenshots it touched and score:

## Visual polish (1-10)
- Hierarchy: one obvious thing to look at or tap on each screen; the primary action stands out.
- Fit: nothing cramped, clipped or floating over the playfield on a 390px phone; desktop uses its width.
- Consistency: the same radius, border, spacing rhythm and neon palette across the hub, lessons, games and results.
- Legibility: body text at least 14px on phones, enough contrast on the void background, no text over busy 3D.
- Motion and feedback: hits, misses, stars and unlocks are visible without being noisy.

## Teaching quality (1-10)
- Correct for Tailwind v4: class names, values (spacing step 0.25rem), syntax such as `bg-linear-to-r`, `@theme`, `@utility`, `@custom-variant`.
- Each game practises what its chapter's lesson taught, and the lesson teaches everything the game asks.
- Difficulty ramps: early levels forgiving, later ones mixing ideas. Failure shows the answer (review list).
- Wording is short, plain and specific. No jargon that the lesson never defined.

## Mobile playability (1-10, from the phone screenshots and the judge's phone audit)
- Every game can be played start to finish with taps and the on-screen keyboard only.
- Keyboard hints (`kbd`) are hidden or replaced by touch hints on touch screens.
- Tap targets at least 40px, not overlapping; the on-screen keyboard does not cover the input or the action.

## Accepting a change
A change is kept only when:
1. the judge exits 0 (no new bot failures, no new errors, automated score not lower), and
2. no rubric score went down for the screens it touched, and at least one score or the content went up.
Otherwise revert it with `git checkout -- .` and note why in `tools/judge-log.md`.
