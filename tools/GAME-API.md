# Writing a game for Utility Forge

Utility Forge teaches Tailwind CSS v4 through games. Rule from the owner: **every game is a unique mechanic**; a game
type appears once in the whole course. Quality bar: a premium commercial mobile game (feel, feedback, polish), played
mostly on a phone by touch, also on desktop with keys.

No build step. Plain ES modules, served as files. Styling is Tailwind v4 compiled in the browser
(`@tailwindcss/browser`), so any class you write in markup just works, including arbitrary values. Theme colors:
`void-950/900/800/700` (backgrounds), `neon-cyan`, `neon-pink`, `neon-lime`, `neon-gold`, `neon-violet`;
`font-display`; animations `animate-pop`, `animate-rise`, `animate-shake`, `animate-glow`. 4-space indentation,
single quotes, semicolons, no dependencies beyond what is imported below.

## The module: `src/games/<type>.js`

```js
import { h, esc } from '../core/ui.js';       // h(html) -> element, esc(text)
import { fx } from '../core/fx.js';           // fx.burst(x, y, {count, colors}), fx.text(x, y, 'text', color), fx.center(el) -> {x, y}, fx.shake(el), fx.confetti()
import { sfx } from '../core/sfx.js';         // sfx.click() hit(combo) miss() hurt() lock() perfect() whoosh() laser() boom() step() key()
import { measure, compiled, precompile, tokensOf, sameEffect, ruleText, describe } from '../core/tw.js';
// measure('p-4 text-lg') -> Promise<{ values: { 'padding-top': '16px', ... }, missing: [] }>  (computed style on a probe)
// precompile(['w-4', 'w-8 h-2']) -> Promise<{ holder, missing }>: make Tailwind write CSS ahead of time; call holder.remove() on cleanup
// compiled(['w-4']) -> Promise<missingTokens>; ruleText('p-4') -> the CSS Tailwind wrote; describe('p-4') -> short text

export default async function myGame(shell, game, api) {
    // shell.body: the playfield element (position: relative, fills the screen under the header). Put your markup in it.
    // shell.stat(id, html) / shell.bump(id): header numbers, ids come from the registry's stats list.
    // shell.paused (bool, respect it in timers), shell.over, shell.onPauseChange = paused => {}, shell.onCleanup = () => {} (remove listeners, holders).
    // await shell.countdown(): the 3-2-1-GO overlay (optional, for timed games).
    // api.loop(dt => {}): per-frame callback in seconds; not called while paused; stops itself at the end.
    // api.stars(game.id): stars already earned (0 on a first play: be gentler, show more hints).
    // api.test(hooks): hand the self-test bot what it needs (see below).
    // game: this game's entry from data/course.js (id, type, title and whatever config your game defines).
    return new Promise(resolve => {
        // ... when the game ends:
        // resolve({ won: stars > 0, score, stars /* 0-3 */, lines: [['Label', 'value'], ...], review: [{ q: 'what was asked', a: 'the-class', note: 'why' }] });
    });
}

// Optional: the header stats (ids for shell.stat). Without it the registry's list is used.
export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

// The self-test bot: called repeatedly (about every 150 ms) until the game resolves. It must be able to WIN with
// at least one star, using only the hooks your game passed to api.test(). Keep it honest: it should act through the
// same functions the player's taps call.
export async function bot(hooks) { /* e.g. const q = hooks.current(); if (q) hooks.answer(q.correct); */ }
```

Game data (questions, levels) goes in `data/<type>.js` as plain exports. A game should take 60-120 seconds, ramp in
difficulty, teach while it plays (show the CSS, the value, or why an answer was right), and finish with a `review`
list of what the player missed.

## Must haves
- Touch first: every action is a tap, drag or swipe on targets at least 44px; keyboard shortcuts are extras. Hide key
  hints on touch with `<kbd>` (global CSS hides every `kbd` on touch screens) or the class `keys-only`; show
  touch-only hints with class `touch-only`.
- Fits a 390x844 phone in portrait with no sideways scrolling, and a 1440x900 desktop. Use `min-h-0`, `flex-1`,
  `overflow-hidden`; the playfield is `shell.body` (height is what is left under the header).
- No text under 12px. Body text at least 14px on phones.
- Correct for Tailwind v4 (e.g. `bg-linear-to-r` not `bg-gradient-to-r`, `shadow-xs`, `rounded-xs`, `outline-hidden`,
  `size-*`, `@theme`, `@utility`, `@custom-variant`, `shrink-0`, opacity as `bg-black/50`).
- Juice: every correct answer bursts (`fx.burst` at the tapped element's center), bumps a stat, plays `sfx.hit(combo)`;
  every miss shakes and shows the right answer briefly. Combos, streaks, a visible timer or lives.
- Look: dark glass panels (`rounded-2xl border border-white/10 bg-void-900/80 backdrop-blur`) over the game's
  backdrop. The registry sets a photographic backdrop behind `shell.body` (keep your root background transparent or
  very translucent so the rainy city shows through).
- Clean up everything in `shell.onCleanup` (document listeners, precompile holders, timers).

## Testing your game
`node tools/shot.mjs "/?view=game&id=<game id>" out.png 390 844 5000` screenshots it on a phone-sized screen (use
`MSYS_NO_PATHCONV=1` in Git Bash so the path is not rewritten; 1440 900 for desktop). `&bot` lets the bot play.
`node --check` does not understand browser modules here; rely on the screenshot run, which prints console errors.
The game id must exist in `data/course.js` and the type in `src/games/registry.js` (the integrator adds both; while
developing, add your own temporary entry and say so in your report).
