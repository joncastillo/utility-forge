// Neon Noir: the adventure. One episode per chapter it lives in, all one story. The Blackout swept the old
// district and stripped every style away; you are the stylesmith who brings it back, one class at a time.
// Hotspots sit on the episode's plate (x and y in % of the 16:9 picture).
// A puzzle goal is met when the live element agrees with the answer class on the listed properties (so any class
// with the same effect counts), or when its test(element) says the layout is right.

const kids = (n, cls) => Array.from({ length: n }, (_, i) => `<div class="${cls}" data-kid="${i}"></div>`).join('');
const rects = el => [...el.querySelectorAll('[data-kid]')].map(kid => kid.getBoundingClientRect());
const near = (a, b, tolerance = 2) => Math.abs(a - b) <= tolerance;

export const CAST = {
    narrator: { name: 'Narrator', voice: 'guide' },
    tilly: { name: 'Tilly', role: 'Sign painter', portrait: 'npc-tilly', voice: 'tilly', color: '#ffd24a' },
    kaito: { name: 'Kaito', role: 'Night courier', portrait: 'npc-kaito', voice: 'kaito', color: '#5ef2ff' },
    mori: { name: 'Mori', role: 'Ramen chef', portrait: 'npc-mori', voice: 'mori', color: '#ff9b5e' }
};

export const EPISODES = {
    'dead-sign': {
        number: 1, title: 'The Dead Sign', art: 'adv-alley', place: 'Lantern Alley',
        intro: [
            ['narrator', 'They called it the Blackout. One night of rain, and every style in the old district washed away.'],
            ['narrator', 'Signs went grey. Doors forgot their frames. The whole alley turned into plain, unstyled HTML.'],
            ['tilly', 'You there, with the toolkit. You must be the stylesmith. I have painted signs on this alley for forty years, and I have never seen it this dark.'],
            ['tilly', 'Start with my sign, up on the wall. Tap it, and give it its light back.']
        ],
        hotspots: [
            { id: 'tilly', kind: 'talk', x: 70, y: 66, label: 'Tilly', who: 'tilly', lines: [
                ['tilly', 'Every class does one job. A color here, a size there. Put enough of them together and an alley comes alive.'],
                ['tilly', 'Shades run from 50, nearly white, to 950, nearly black. Neon lives around 300 and 400.']
            ] },
            { id: 'sign', kind: 'puzzle', x: 62, y: 20, label: 'The dead sign', puzzle: {
                title: 'Relight the sign',
                brief: 'The sign is grey and small. Give it a cyan glow at shade 300, make it big (3rem), and set it in the heaviest weight.',
                stage: 'bricks',
                html: '<div data-t class="rounded-xl border-2 border-white/10 px-6 py-2 text-slate-600">NEON</div>',
                goals: [
                    { say: 'Cyan text, shade 300', answer: 'text-cyan-300', props: ['color'] },
                    { say: 'Font size 3rem', answer: 'text-5xl', props: ['font-size'] },
                    { say: 'The heaviest weight', answer: 'font-black', props: ['font-weight'] }
                ],
                runes: ['text-cyan-300', 'text-5xl', 'font-black', 'bg-cyan-300', 'text-3xl', 'font-bold', 'text-pink-300', 'font-thin'],
                done: [['tilly', 'There she is! Forty years, and she still takes my breath away.']]
            } },
            { id: 'door', kind: 'puzzle', x: 64, y: 47, label: 'The door light', needs: 'sign', puzzle: {
                title: 'Frame the doorway',
                brief: 'The light tube above the door is dead. Make it amber at shade 400, with fully rounded ends, and let it shine through at 80% opacity.',
                stage: 'wall',
                html: '<div data-t class="h-4 w-56 bg-slate-700"></div>',
                goals: [
                    { say: 'Amber background, shade 400', answer: 'bg-amber-400', props: ['background-color'] },
                    { say: 'Fully rounded ends', answer: 'rounded-full', props: ['border-top-left-radius'] },
                    { say: 'Opacity 80%', answer: 'opacity-80', props: ['opacity'] }
                ],
                runes: ['bg-amber-400', 'rounded-full', 'opacity-80', 'text-amber-400', 'rounded-lg', 'opacity-50', 'bg-amber-900'],
                done: [['tilly', 'Warm light on a wet night. Now somebody might actually walk in.']]
            } },
            { id: 'vent', kind: 'look', x: 33, y: 74, label: 'Steam vent', lines: [['narrator', 'Steam from the ramen shops still drifts up from the grates. Some things the Blackout could not touch.']] },
            { id: 'exit', kind: 'exit', x: 47, y: 46, label: 'Deeper in', lines: [['tilly', 'Not yet. Light my sign and the door first, then go find Kaito by the canal.']] }
        ],
        outro: [
            ['tilly', 'The alley remembers its colors. Go on, the canal bridge is next. Kaito will be waiting.'],
            ['narrator', 'Behind you, the sign hums. One light back. A whole district to go.']
        ]
    },

    'missing-planks': {
        number: 2, title: 'The Missing Planks', art: 'adv-bridge', place: 'Canal Bridge',
        intro: [
            ['kaito', 'Hey! You are the one who fixed Tilly\'s sign? Then you can fix this. My bike cannot cross.'],
            ['kaito', 'The planks did not fall. They just piled up in a stack, one on top of the other. No layout at all.'],
            ['kaito', 'Tap the bridge. Line them up in a row, spread them end to end, and set them down on the beams.']
        ],
        hotspots: [
            { id: 'kaito', kind: 'talk', x: 84, y: 46, label: 'Kaito', who: 'kaito', lines: [
                ['kaito', 'flex puts the children in a row. justify moves them along the row. items moves them across it.'],
                ['kaito', 'justify-between pushes the first and last to the ends and shares the space between the rest.']
            ] },
            { id: 'bridge', kind: 'puzzle', x: 46, y: 58, label: 'The bridge', puzzle: {
                title: 'Lay the planks',
                brief: 'Make the deck a flex container, so the planks sit in one row. Spread them from end to end, and drop them to the bottom, onto the beams.',
                stage: 'water',
                html: `<div data-t class="h-32 w-full rounded-lg border-b-8 border-amber-950 bg-black/30 p-1">${kids(5, 'h-5 w-12 shrink-0 rounded-sm bg-amber-700 shadow-[inset_0_-3px_0_rgba(0,0,0,0.35)]')}</div>`,
                goals: [
                    { say: 'Planks in one row', test: el => new Set(rects(el).map(r => Math.round(r.top))).size === 1 },
                    { say: 'Spread end to end', test: el => {
                        const box = el.getBoundingClientRect();
                        const all = rects(el);
                        return all.length && near(all[0].left, box.left + 4 + 4, 6) && near(all.at(-1).right, box.right - 4 - 4, 6) && near(all[1].left - all[0].right, all[2].left - all[1].right, 2);
                    } },
                    { say: 'Resting on the beams (the bottom)', test: el => rects(el).every(r => near(r.bottom, el.getBoundingClientRect().bottom - 8 - 4, 3)) }
                ],
                runes: ['flex', 'justify-between', 'items-end', 'flex-col', 'justify-center', 'items-start', 'gap-2', 'grid'],
                done: [['kaito', 'Solid! Listen, the market by the station is worse. Mori will tell you.']]
            } },
            { id: 'lantern', kind: 'look', x: 24, y: 48, label: 'Stone lantern', lines: [['narrator', 'The stone lantern kept burning through the Blackout. Fire does not need a stylesheet.']] },
            { id: 'exit', kind: 'exit', x: 57, y: 30, label: 'To the market', lines: [['kaito', 'The bridge first. I am not swimming, and neither are you.']] }
        ],
        outro: [['kaito', 'I owe you a ride. Market\'s that way. Watch the puddles.']]
    },

    'market-grid': {
        number: 3, title: 'The Market Grid', art: 'adv-market', place: 'Station Market',
        intro: [
            ['mori', 'Ah. The stylesmith. Sit, sit. No, wait, there is nowhere to sit. Look at my market.'],
            ['mori', 'Six stalls, and they are all stacked in one line like customers at closing time.'],
            ['mori', 'A market is a grid. Three stalls across, rows that fill themselves, a little space between neighbours.']
        ],
        hotspots: [
            { id: 'mori', kind: 'talk', x: 80, y: 44, label: 'Mori', who: 'mori', lines: [
                ['mori', 'grid makes the container. grid-cols-3 cuts it into three equal columns. The children fill in, row by row.'],
                ['mori', 'gap sets the space between cells. Only between them, never on the outside. Like a good broth: no waste.']
            ] },
            { id: 'stalls', kind: 'puzzle', x: 22, y: 50, label: 'The stalls', puzzle: {
                title: 'Rebuild the market',
                brief: 'Turn the market into a grid with three equal columns, and leave 1rem (gap-4) between the stalls.',
                stage: 'market',
                html: `<div data-t class="w-full">${kids(6, 'h-12 rounded-md border-t-4 border-orange-400 bg-orange-950/80')}</div>`,
                goals: [
                    { say: 'Three columns', test: el => new Set(rects(el).map(r => Math.round(r.left))).size === 3 },
                    { say: 'Equal widths', test: el => {
                        const w = rects(el).map(r => r.width);
                        return w.every(x => near(x, w[0], 1)) && w[0] > 8 && w[0] < el.getBoundingClientRect().width * 0.6;
                    } },
                    { say: '1rem between stalls', test: el => {
                        const all = rects(el);
                        return all.length > 3 && near(all[1].left - all[0].right, 16, 1) && near(all[3].top - all[0].bottom, 16, 1);
                    } }
                ],
                runes: ['grid', 'grid-cols-3', 'gap-4', 'grid-cols-2', 'gap-2', 'flex', 'grid-rows-3', 'gap-8'],
                done: [['mori', 'Now that is a market. Come back when this is over, the first bowl is on me.']]
            } },
            { id: 'lanterns', kind: 'look', x: 24, y: 31, label: 'Lanterns', lines: [['narrator', 'Paper lanterns sway over the stalls, every one a slightly different size. Nobody set their width. They just grew that way.']] },
            { id: 'exit', kind: 'exit', x: 54, y: 41, label: 'Toward the tower', lines: [['mori', 'The stalls first, please. My customers are standing in a single file into the rain.']] }
        ],
        outro: [['mori', 'The tower at the end of the street controls the big sign. If it is dark, the whole district stays dark. Go.']]
    },

    'tower-keypad': {
        number: 4, title: 'The Tower Keypad', art: 'adv-tower', place: 'Signal Tower',
        intro: [
            ['narrator', 'The signal tower. Its great sign used to light the whole street. Now it hangs dark over a locked door.'],
            ['kaito', 'Made it! The keypad by the door is dead, and the panel fell off its frame. It is just lying on the ground.'],
            ['kaito', 'Pin it back: the frame is the anchor, the keypad sits in its top right corner, above everything else.']
        ],
        hotspots: [
            { id: 'kaito', kind: 'talk', x: 70, y: 70, label: 'Kaito', who: 'kaito', lines: [
                ['kaito', 'relative turns an element into an anchor. absolute pins a child to the nearest anchor.'],
                ['kaito', 'top-0 and right-0 push it into the corner. z-10 lifts it above its neighbours.']
            ] },
            { id: 'keypad', kind: 'puzzle', x: 49, y: 64, label: 'The keypad', puzzle: {
                title: 'Pin the keypad',
                brief: 'The frame is already an anchor (relative). Pin the keypad absolutely, into the frame\'s top right corner, and raise it above the cover plate with z-10.',
                stage: 'steel',
                html: '<div class="relative h-40 w-full rounded-lg border border-white/15 bg-slate-900/80"><div class="absolute inset-x-6 top-6 h-20 rounded bg-slate-700/90" style="z-index:5"></div><div data-t class="grid h-16 w-24 place-items-center rounded-md border border-neon-lime/60 bg-black font-mono text-sm text-neon-lime">0 4 0 7</div></div>',
                goals: [
                    { say: 'Pinned: position absolute', answer: 'absolute', props: ['position'] },
                    { say: 'Top right corner', test: el => {
                        const frame = el.parentElement.getBoundingClientRect();
                        const r = el.getBoundingClientRect();
                        return near(r.top, frame.top + 1, 2) && near(r.right, frame.right - 1, 2);
                    } },
                    { say: 'Above the cover plate (z-index 10)', answer: 'z-10', props: ['z-index'] }
                ],
                runes: ['absolute', 'top-0', 'right-0', 'z-10', 'relative', 'left-0', 'bottom-0', 'z-0'],
                // Four classes for three goals, so the intended answer is spelled out (otherwise: the first goals.length runes).
                solution: 'absolute top-0 right-0 z-10',
                done: [['narrator', 'The keypad clicks into its corner. Green digits. Somewhere above you, machinery wakes.']]
            } },
            { id: 'sign', kind: 'look', x: 40, y: 14, label: 'The great sign', lines: [['narrator', 'Each stroke of the giant sign is a glass tube taller than a person. Cold, for now.']] },
            { id: 'exit', kind: 'exit', x: 90, y: 54, label: 'Down the street', lines: [['kaito', 'The door will not open without the keypad. Pin it first.']] }
        ],
        outro: [
            ['kaito', 'It opened! There is a stairway going down, not up. And it is warm down there.'],
            ['narrator', 'Under the tower, something glows. The forge that made every sign in the district.']
        ]
    },

    'neon-forge': {
        number: 5, title: 'The Neon Forge', art: 'adv-forge', place: 'The Forge',
        intro: [
            ['tilly', 'So you found it. The old forge. Every sign I ever painted, the light came from here.'],
            ['tilly', 'The Blackout took the colors from the scale, so the usual classes will not do. We need exact values.'],
            ['tilly', 'Square brackets. Any value you like. Forge me one last tube: my own pink, tilted, glowing.']
        ],
        hotspots: [
            { id: 'tilly', kind: 'talk', x: 70, y: 60, label: 'Tilly', who: 'tilly', lines: [
                ['tilly', 'Brackets take any value: bg-[#ff4fd8] for a color, rotate-[-6deg] for an angle, w-[13.5rem] for a size.'],
                ['tilly', 'No spaces inside. If you need one, write an underscore: shadow-[0_0_24px_#ff4fd8].']
            ] },
            { id: 'tube', kind: 'puzzle', x: 41, y: 42, label: 'The last tube', puzzle: {
                title: 'Forge the last tube',
                brief: 'Make the tube exactly #ff4fd8 (Tilly\'s pink), tilt it by -6 degrees, and give it a glow: a box shadow of 0 0 24px in the same pink.',
                stage: 'forge',
                html: '<div data-t class="h-6 w-64 rounded-full bg-slate-600"></div>',
                goals: [
                    { say: 'Background exactly #ff4fd8', answer: 'bg-[#ff4fd8]', props: ['background-color'] },
                    { say: 'Tilted -6 degrees', answer: 'rotate-[-6deg]', props: ['rotate'] },
                    { say: 'Glow: 0 0 24px pink', answer: 'shadow-[0_0_24px_#ff4fd8]', props: ['box-shadow'] }
                ],
                runes: ['bg-[#ff4fd8]', 'rotate-[-6deg]', 'shadow-[0_0_24px_#ff4fd8]', 'bg-pink-400', '-rotate-6', 'shadow-lg', 'rotate-[6deg]'],
                done: [['tilly', 'That is my pink. Exactly. Forty years, and nobody ever got it right but me. Until now.']]
            } },
            { id: 'furnace', kind: 'look', x: 35, y: 58, label: 'The furnace', lines: [['narrator', 'The furnace burns in every color at once. It does not care about the scale. It never did.']] },
            { id: 'exit', kind: 'exit', x: 75, y: 25, label: 'Back to the street', lines: [['tilly', 'One more tube, stylesmith. Then we light the district.']] }
        ],
        outro: [
            ['narrator', 'The tube leaves the forge, and the tower above takes its light. Then the next sign, and the next.'],
            ['tilly', 'Look at that. The whole district, lit. You did not just restore it. You made it yours.'],
            ['narrator', 'The rain keeps falling. But now, it reflects something.']
        ]
    }
};

// Every spoken line, with a stable id, for the voice generator (tools/gen-voice.mjs) and the player.
export function adventureLines() {
    const lines = [];
    for (const [id, episode] of Object.entries(EPISODES)) {
        const add = (key, list) => list.forEach(([who, text], index) => lines.push({ id: `adv-${id}-${key}-${index + 1}`, voice: CAST[who].voice, text }));
        add('intro', episode.intro);
        add('outro', episode.outro);
        for (const spot of episode.hotspots) {
            if (spot.lines) add(spot.id, spot.lines);
            if (spot.puzzle?.done) add(`${spot.id}-done`, spot.puzzle.done);
        }
    }
    return lines;
}
