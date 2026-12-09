# The Unstyled Isles

A small 3D adventure for learning Tailwind CSS v4. The Preflight Fog has reset every style on a floating archipelago. You walk Pip from isle to isle and restore the rune altars by typing real Tailwind classes. Each restored isle raises a bridge to the next one. At the end you relight the Forge.

## Run it

```
npm install
npm start
```

Then open http://localhost:4848.

The page has to come from the server (not `file://`): each altar runs the real Tailwind compiler (`@tailwindcss/browser`) in an iframe, and the server hands it out from `node_modules`.

## Playing

- `W A S D` or the arrow keys walk. Clicking a tile walks there; clicking an altar walks up to it.
- `E` (or Enter, Space) inspects the altar next to you. `C` opens the codex, `M` mutes, `Esc` closes things.
- At an altar, type classes into the rune slots. Goals tick as soon as the browser's computed styles agree, so any class with the same result counts.
- "What Tailwind wrote" shows the CSS each class compiles to. "X-ray box model" pulls the selected element apart into margin, border, padding and content.
- The responsive altars have a tide slider (the window width) or wide/tall window buttons. Their goals are checked at several sizes in a hidden frame.
- The Forge altars take CSS instead of classes: `@apply`, `@theme`, `@layer` and `@custom-variant`.
- Every class you use is added to the codex of runes, with the CSS it compiled to.

Progress is saved in the browser's localStorage. The menu can erase it.

## Files

| File | What it holds |
| --- | --- |
| `data/codex.js` | Every rune: name, group, and a short description |
| `data/puzzles.js` | The isles and the 29 altars: scene, rune slots, goals, hints, a reference solution |
| `src/world.js` | The 3D world built from CSS planes: isles, bridges, sprites, walking, the camera |
| `src/sandbox.js` | The altar iframes and the toolbox the goal checks use |
| `src/panel.js` | The altar panel |
| `src/ui.js` | Tilly's dialog, toasts, sparks, the HUD and the codex |
| `src/audio.js` | Small synthesized sounds (Web Audio, no files) |
| `src/main.js` | Game state, saving, keyboard, the story beats |
| `css/game.css` | All the game's own styles; the islands and sprites are drawn in CSS |

## Checks

- `http://localhost:4848/?autotest` solves every altar with its reference solution. It also checks that no altar starts out solved, that every altar can be reached, and that every codex rune is taught at some altar. The report appears on the page and in the tab title. Add `=lamps,gate` to run only those altars.
- `?view=world&solved=3`, `?view=codex` and `?view=altar:<id>&solve&xray` open a screen directly, for screenshots. Add `&say` to show Tilly's dialog for the current isle.
