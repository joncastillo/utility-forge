# Overnight refinement log

Loop: pick the top open backlog item, change the code, run `node tools/judge.mjs`, review the screenshots against
`tools/RUBRIC.md`, then keep (commit, push to main, `npm run deploy`) or revert. One entry per iteration below.
Stop at 07:30 AEDT, 2026-12-10.

## Backlog (top = next)
1. [ ] Favicon / any 404 the judge reports (every screen logs one).
2. [ ] Phone hub: map card, header and buttons fit 390px; hide `kbd` hints on touch screens (touch hint text instead).
3. [ ] Touch controls: Scale Stopper needs a big STOP button; Flex Dash on-screen option buttons; Mockup Rush ghost (G) button;
       pause/results buttons at least 40px. The on-screen keyboard must not cover the input in Invaders / Grid Sniper.
4. [ ] Adventure game (user request): a new game type, a walk-and-explore quest where you fix the world with classes
       (bridges, doors, lights, layout puzzles), built on the ideas of old-isles/ (The Unstyled Isles). Tap-to-walk plus
       keys, a bot hook for the autotest, one adventure in several chapters, from chapter 1.
5. [ ] More game variations (user request) + "don't repeat games": NEW mechanics, not more copies. No chapter may hold
       two games of one type. New types planned: Swipe Verdict (real v4 class or not?), Neon Match (pair a class with
       what it does), Shade Hunter (find the step on a scale by eye), plus the Adventure. Re-spread the chapters' games.
5b. [ ] Accounts (user request after the crash): username + password, progress saved on the server so anyone can resume
       on any device. Cloudflare Worker API + D1, PBKDF2 password hashes, session tokens.
6. [ ] Lessons, comprehensive (user request, repeated: "must cover all tailwind topics"): cover all of Tailwind v4 that a working dev uses. Missing today: backgrounds &
       gradients, display/visibility/overflow, object-fit & aspect, lists & tables, transforms/transitions/animation detail,
       dark mode, group/peer/has/data/aria variants, container queries, columns, scroll snap, accessibility (sr-only,
       focus-visible, motion-reduce), forms, @layer/@apply/@utility/@custom-variant/@source. More cards per chapter plus
       new chapters, each with a game.
7. [ ] Graphics, "realistic" (user request: like a Blender render of a rainy Osaka alley): rebuild the 3D map's art
       direction as a rain-soaked neon city at night: wet asphalt with reflections, rain streaks and splashes, fog,
       emissive kanji/neon signs with bloom, PBR materials, HDR lighting, quality tiers so phones stay smooth. Carry the
       look into the title screen and game backdrops.
8. [ ] Visual polish from the rubric: results screen, lesson cards on phone, game headers on phone (stats overflow).
9. [ ] Teaching review: check every lesson card and invaders pack for Tailwind v4 accuracy.

Note: someone else added a "Code explainer demo" link to joncastillo-dev/home/public/index.html. Left untouched.

## Iterations

### 1. Checkpoint: rainy city look, phone layout, accounts (kept, commit 00e82e5, deployed)
- Judge (quick): 37 -> 74.5, errors 20 -> 0. The first full baseline run was lost to a PC crash.
- Changed: photoreal district plates + WebGL rain (src/core/rain.js, src/city.js) replace the 3D island map and title;
  bottom-sheet chapter card, compact game header, lesson and Mockup Rush layouts for 390px; favicon, icons, manifest;
  accounts (worker/index.js + D1, src/core/account.js), tested locally and with a throwaway user on the live site;
  course restructured to one unique game per chapter (data/games.js); 92 voiced lines; 47 plates.
- Rubric: visual polish 4 -> 8, mobile playability 2 -> 6, teaching unchanged (6).
- Open: new game types, adventure engine and comprehensive lessons are being built in parallel; games not ready are
  hidden by the READY list in data/games.js. Backlog items 1, 2, 5b, 7 (map and title) done.
