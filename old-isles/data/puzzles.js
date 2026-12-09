// The islands and their altars. Each altar is a small HTML scene. The player edits the classes of
// the elements marked data-t, and every goal is checked against what the browser really computed,
// so any class that gives the same result counts.
window.UF = window.UF || {};

const repeat = (html, count) => Array.from({ length: count }, (_, index) => html.replaceAll('#', index + 1)).join('');

const LANDSCAPE = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#312e81"/><stop offset=".55" stop-color="#db2777"/><stop offset="1" stop-color="#fb923c"/></linearGradient></defs>
<rect width="600" height="400" fill="url(#s)"/><circle cx="420" cy="170" r="70" fill="#fde68a"/>
<path d="M0 300 L120 170 L210 260 L330 120 L470 290 L600 200 L600 400 L0 400Z" fill="#4c1d95"/>
<path d="M0 340 L160 250 L300 330 L430 240 L600 330 L600 400 L0 400Z" fill="#1e1b4b"/>
<text x="24" y="380" font-family="sans-serif" font-size="28" fill="#fde68a">L</text><text x="560" y="40" font-family="sans-serif" font-size="28" fill="#fde68a">R</text></svg>`);

UF.ISLANDS = [
    { name: 'Shore of Showing', topic: 'Display', biome: 'sand', x: 0, y: 0, w: 7, h: 6, depth: 46,
        altars: [{ p: 'lantern', x: 4, y: 2 }], start: { x: 1, y: 3 }, exit: { x: 7, y: 2, w: 3, h: 1 },
        intro: [
            'Welcome, stylesmith! I am Tilly. The Preflight Fog rolled over the isles last night and reset every style.',
            'Without styles nothing even knows how to show. The display property decides that: hidden, block, contents, grid, flex.',
            'See the glowing altar? Walk up to it and press E. Then pick runes from your pouch: hover one to preview it, click to cast it. You can also type them.'
        ] },
    { name: 'Flexwood Grove', topic: 'Flexbox', biome: 'grove', x: 10, y: 0, w: 7, h: 6, depth: 58,
        altars: [{ p: 'stones', x: 2, y: 1 }, { p: 'totem', x: 4, y: 1 }, { p: 'roots', x: 2, y: 4 }, { p: 'lattice', x: 4, y: 4 }],
        exit: { x: 13, y: 6, w: 1, h: 3 },
        intro: [
            'Flexwood! Give a parent flex and its children line up in a row.',
            'Then align them. items-* works across the row, justify-* along it. grow, shrink and basis share out the space.'
        ] },
    { name: 'Spacing Steppes', topic: 'Spacing', biome: 'steppe', x: 10, y: 9, w: 7, h: 6, depth: 40,
        altars: [{ p: 'cairn', x: 2, y: 1 }, { p: 'thrones', x: 4, y: 1 }, { p: 'terraces', x: 2, y: 4 }, { p: 'stairs', x: 4, y: 4 }],
        exit: { x: 7, y: 11, w: 3, h: 1 },
        intro: [
            'Every step on these plains is a multiple of 0.25rem. That step is called --spacing, so mb-4 is 4 steps: 1rem, which is 16px.',
            'm is margin, outside the border. p is padding, inside it. t, b, x and y pick the sides.'
        ] },
    { name: 'Sizing Spires', topic: 'Position & size', biome: 'spire', x: 0, y: 9, w: 7, h: 6, depth: 72,
        altars: [{ p: 'lookout', x: 2, y: 1 }, { p: 'wall', x: 4, y: 1 }, { p: 'hourglass', x: 2, y: 4 }, { p: 'ratios', x: 4, y: 4 }],
        exit: { x: 3, y: 15, w: 1, h: 3 },
        intro: [
            'The Spires care about size and place. relative makes an anchor, absolute pins something to it.',
            'Widths, caps, minimum heights, and the brackets for any value at all.'
        ] },
    { name: 'Glasswork Lagoon', topic: 'Box look', biome: 'lagoon', x: 0, y: 18, w: 7, h: 6, depth: 36,
        altars: [{ p: 'glass', x: 1, y: 1 }, { p: 'pools', x: 4, y: 1 }, { p: 'fills', x: 2, y: 4 }],
        exit: { x: 7, y: 20, w: 3, h: 1 },
        intro: [
            'Glass needs corners, a thin border, a soft shadow and a frosted blur.',
            'A slash after a color sets its opacity: bg-white/85 is white at 85%.'
        ] },
    { name: 'Typeset Cliffs', topic: 'Text', biome: 'cliff', x: 10, y: 18, w: 7, h: 6, depth: 64,
        altars: [{ p: 'banner', x: 2, y: 1 }, { p: 'scroll', x: 4, y: 1 }, { p: 'echo', x: 3, y: 4 }],
        exit: { x: 17, y: 20, w: 3, h: 1 },
        intro: [
            'Letters! Size, weight, spacing between letters, space between lines, and color.',
            'And deep in the echo cave you will learn the difference between em and rem.'
        ] },
    { name: 'Picture Peak', topic: 'Images & interaction', biome: 'peak', x: 20, y: 18, w: 7, h: 6, depth: 80,
        altars: [{ p: 'gallery', x: 2, y: 4 }, { p: 'lever', x: 4, y: 4 }],
        exit: { x: 23, y: 15, w: 1, h: 3 },
        intro: [
            'Pictures can fit whole or fill and crop. Mist can let clicks pass through.',
            'How a thing behaves under the pointer is styling too.'
        ] },
    { name: 'State Sanctum', topic: 'States', biome: 'sanctum', x: 20, y: 9, w: 7, h: 6, depth: 54,
        altars: [{ p: 'guardian', x: 1, y: 2 }, { p: 'watch', x: 5, y: 2 }],
        exit: { x: 23, y: 6, w: 1, h: 3 },
        intro: [
            'Prefixes like hover: and focus: apply a utility only in that state.',
            'You will have to touch things to test them here: hover, click, press Tab.'
        ] },
    { name: 'Tidal Breakpoints', topic: 'Responsive', biome: 'tide', x: 20, y: 0, w: 7, h: 6, depth: 42,
        altars: [{ p: 'lamps', x: 2, y: 1 }, { p: 'gate', x: 4, y: 4 }],
        exit: { x: 27, y: 2, w: 3, h: 1 },
        intro: [
            'The tide here is the width of the window. sm:, md:, lg:, xl: and 2xl: switch on from their width up.',
            'Drag the tide slider under the scene and watch what changes.'
        ] },
    { name: 'The Forge', topic: 'The Forge', biome: 'forge', x: 30, y: 0, w: 8, h: 7, depth: 90,
        altars: [{ p: 'apply', x: 2, y: 1 }, { p: 'theme', x: 5, y: 1 }, { p: 'layer', x: 2, y: 5 }, { p: 'variant', x: 5, y: 5 }],
        landmark: { x: 4, y: 3 },
        intro: [
            'The Forge, at last. Here you write the stylesheet itself.',
            '@apply forges your own classes, @theme makes new tokens, @layer decides who wins, @custom-variant makes new prefixes.'
        ] }
];

UF.ENDING = [
    'You did it. The Forge burns again, and every isle has its colors back.',
    'Remember: a class is just a short name for some CSS. Open the codex any time to see what each rune compiles to.',
    'Keep exploring. Every altar still works, so you can try other ways to solve them.'
];

const P = [];

// ----- Shore of Showing -----
P.push({
    id: 'lantern', island: 0, title: 'The Sleeping Lantern', glyph: 'show',
    story: 'Four things on this shore forgot how to show. Rewrite their display.',
    scene: `
<div class="flex h-full flex-col items-center justify-center gap-8 bg-linear-to-b from-sky-200 via-amber-50 to-amber-100 p-6">
  <div class="flex h-40 items-end gap-6">
    <div data-t="wall" class="h-36 w-28 rounded-t-2xl border-4 border-stone-500 bg-stone-400 pt-14 text-center text-xs font-bold tracking-widest text-stone-100">WALL</div>
    <div data-t="lantern" class="h-28 w-16 rounded-3xl border-4 border-amber-700 bg-linear-to-b from-amber-200 to-orange-500 shadow-[0_0_48px_12px_rgba(251,191,36,.55)]"></div>
    <div data-t="frame" class="rounded-md border-8 border-amber-900 bg-amber-950/30 p-4">
      <div class="size-14 rotate-45 rounded-lg border-2 border-cyan-100 bg-linear-to-br from-cyan-300 to-blue-600 shadow-lg"></div>
    </div>
  </div>
  <div data-t="tray" class="w-72 grid-cols-4 gap-2 rounded-xl bg-amber-900/15 p-3">
    ${repeat('<div class="h-5 rounded-full bg-lime-600/80"></div>', 8)}
  </div>
</div>`,
    targets: {
        lantern: { label: 'Lantern', value: 'hidden' },
        wall: { label: 'Stone wall', value: 'block' },
        frame: { label: 'Rusty frame', value: '' },
        tray: { label: 'Seed tray', value: '' }
    },
    goals: [
        { text: 'Wake the lantern: it should display as a <b>block</b>.', test: c => c.css('lantern', 'display') === 'block' },
        { text: 'Clear the stone wall away: no box, and no space taken.', test: c => c.css('wall', 'display') === 'none' },
        { text: 'Melt the rusty frame but keep the gem: the frame\'s own box must vanish.', test: c => c.css('frame', 'display') === 'contents' },
        { text: 'Sort the seeds into four neat columns (the tray already says grid-cols-4).', test: c => c.css('tray', 'display') === 'grid' }
    ],
    runes: ['hidden', 'block', 'contents', 'grid'],
    hints: [
        'Each of the four needs a different value of display. One shows, one hides, one dissolves only its own box, one makes rows and columns.',
        'Runes: block on the lantern, hidden on the wall, contents on the frame, grid on the tray.'
    ],
    solution: { lantern: 'block', wall: 'hidden', frame: 'contents', tray: 'grid' }
});

// ----- Flexwood Grove -----
P.push({
    id: 'stones', island: 1, title: 'Stepping Stones', glyph: 'flex',
    story: 'The river stones are piled up in a heap. Line them up so travellers can cross.',
    scene: `
<div class="flex h-full flex-col justify-end bg-linear-to-b from-emerald-200 to-emerald-400 p-6">
  <div data-t="river" class="h-48 w-full rounded-xl bg-linear-to-b from-sky-300 to-blue-600 shadow-inner">
    <div class="stone h-10 w-16 rounded-t-3xl border-b-4 border-stone-700 bg-stone-500"></div>
    <div class="stone h-16 w-20 rounded-t-3xl border-b-4 border-stone-700 bg-stone-400"></div>
    <div class="stone h-12 w-14 rounded-t-3xl border-b-4 border-stone-700 bg-stone-500"></div>
    <div class="stone h-20 w-16 rounded-t-3xl border-b-4 border-stone-700 bg-stone-400"></div>
  </div>
</div>`,
    targets: { river: { label: 'River', value: '' } },
    goals: [
        { text: 'Line the stones up in a row: make the river a <b>flex</b> container.', test: c => c.css('river', 'display') === 'flex' },
        { text: 'Rest every stone on the riverbed, the bottom edge.', test: c => c.css('river', 'display') === 'flex' && c.all('.stone').every(stone => c.near(c.r(stone).bottom, c.r('river').bottom, 1.5)) },
        { text: 'Spread them from bank to bank: the first stone on the left edge, the last on the right.', test: c => {
            const stones = c.all('.stone');
            return c.css('river', 'display') === 'flex' && c.near(c.r(stones[0]).left, c.r('river').left, 1.5) && c.near(c.r(stones[3]).right, c.r('river').right, 1.5);
        } }
    ],
    runes: ['flex', 'items-end', 'justify-between'],
    hints: [
        'First make the row. Then one class aligns across the row (to its end), and one spreads along it.',
        'Runes: flex, items-end, justify-between.'
    ],
    solution: { river: 'flex items-end justify-between' }
});

P.push({
    id: 'totem', island: 1, title: 'The Fallen Totem', glyph: 'col',
    story: 'The grove totem fell apart. Stack it up again, centered, with the crown at its base as the old carvers did.',
    scene: `
<div class="flex h-full justify-center bg-linear-to-b from-teal-900 to-emerald-950 p-6">
  <div data-t="totem" class="w-72 rounded-xl bg-emerald-900/50 py-4">
    <div data-t="crown" class="h-10 w-28 rounded-t-full border-b-4 border-amber-800 bg-linear-to-b from-amber-300 to-amber-600"></div>
    <div class="head flex h-14 w-20 items-center justify-center gap-3 rounded-2xl bg-orange-700"><i class="size-3 rounded-full bg-amber-100"></i><i class="size-3 rounded-full bg-amber-100"></i></div>
    <div class="head flex h-14 w-24 items-center justify-center gap-4 rounded-2xl bg-red-800"><i class="size-3 rounded-full bg-amber-100"></i><i class="size-3 rounded-full bg-amber-100"></i></div>
    <div class="head flex h-14 w-16 items-center justify-center gap-2 rounded-2xl bg-orange-800"><i class="size-3 rounded-full bg-amber-100"></i><i class="size-3 rounded-full bg-amber-100"></i></div>
  </div>
</div>`,
    targets: { totem: { label: 'Totem', value: '' }, crown: { label: 'Crown', value: '' } },
    goals: [
        { text: 'Stack the totem: a flex container running in a <b>column</b>.', test: c => c.css('totem', 'display') === 'flex' && c.css('totem', 'flex-direction') === 'column' },
        { text: 'Center every piece on the totem\'s axis.', test: c => {
            const center = c.r('totem').left + c.r('totem').width / 2;
            return c.kids('totem').every(kid => c.near(c.r(kid).left + c.r(kid).width / 2, center, 1));
        } },
        { text: 'Leave 1.5rem (24px) between the pieces.', test: c => c.gaps(c.kids('totem'), 'y').every(gap => c.near(gap, 24, 0.75)) },
        { text: 'The crown belongs at the base. Move it last without touching the HTML.', test: c => c.all('.head').every(head => c.r('crown').top >= c.r(head).bottom - 0.5) }
    ],
    runes: ['flex-col', 'items-center', 'gap-6', 'order-last'],
    hints: [
        'The totem needs flex plus a direction, an alignment across, and a gap. The crown needs a class that changes its order.',
        'Runes: flex flex-col items-center gap-6 on the totem, order-last on the crown.'
    ],
    solution: { totem: 'flex flex-col items-center gap-6', crown: 'order-last' }
});

P.push({
    id: 'roots', island: 1, title: 'The Root Bridge', glyph: 'grow',
    story: 'Roots hang from the bridge beam. Arrange them, share the space fairly, and keep the amber seed whole.',
    scene: `
<div class="flex h-full flex-col justify-center gap-6 bg-linear-to-b from-emerald-950 to-green-900 p-6">
  <div data-t="roots" class="h-44 rounded-xl bg-emerald-900/70 outline outline-emerald-600/40">
    <div data-t="post" class="h-20 w-10 rounded-md bg-amber-700"></div>
    <div data-t="vineA" class="rounded-md bg-emerald-400 p-2 text-xs font-semibold text-emerald-950">moss</div>
    <div data-t="vineB" class="rounded-md bg-lime-400 p-2 text-xs font-semibold text-lime-950">a much longer vine of tangled ivy</div>
    <div data-t="pillar" class="w-6 rounded bg-stone-300"></div>
  </div>
  <div class="flex h-12 items-center gap-3 rounded-xl bg-emerald-900/70">
    <div data-t="seed" class="h-10 w-10 rounded-full border-2 border-amber-700 bg-linear-to-br from-amber-200 to-amber-500"></div>
    <div class="h-10 w-[640px] rounded-md bg-emerald-700/70 px-3 text-xs leading-10 text-emerald-100">an ancient root, far too long for this row</div>
  </div>
</div>`,
    targets: {
        roots: { label: 'Root beam', value: '' },
        vineA: { label: 'Moss vine', value: '' },
        vineB: { label: 'Ivy vine', value: '' },
        pillar: { label: 'Stone pillar', value: '' },
        seed: { label: 'Amber seed', value: '' }
    },
    goals: [
        { text: 'Lay the roots side by side in a flex row.', test: c => c.css('roots', 'display') === 'flex' },
        { text: 'Hang them from the top: each keeps its own height instead of stretching.', test: c => c.css('roots', 'display') === 'flex' && c.near(c.r('vineA').top, c.r('roots').top, 1) && c.r('vineA').height < c.r('roots').height - 20 },
        { text: 'Leave 0.75rem (12px) between the roots.', test: c => c.css('roots', 'display') === 'flex' && c.near(c.r('vineA').left - c.r('post').right, 12, 0.75) && c.near(c.r('vineB').left - c.r('vineA').right, 12, 0.75) },
        { text: 'The two vines share the leftover space equally, however many words they hold.', test: c => c.near(c.r('vineA').width, c.r('vineB').width, 1.5) && c.r('vineA').width > 80 },
        { text: 'The stone pillar still reaches from top to bottom.', test: c => c.near(c.r('pillar').height, c.r('roots').height, 1) && c.near(c.r('vineA').top, c.r('roots').top, 1) },
        { text: 'The amber seed keeps its full 40px width, even though its row is crowded.', test: c => c.near(c.r('seed').width, 40, 0.5) }
    ],
    runes: ['items-start', 'gap-3', 'grow', 'basis-0', 'self-stretch', 'shrink-0'],
    hints: [
        'The beam needs flex, an alignment to the start, and a gap. Each vine needs to grow from a zero basis. The pillar overrides the alignment for itself. The seed must not shrink.',
        'Runes: flex items-start gap-3 on the beam, grow basis-0 on both vines, self-stretch on the pillar, shrink-0 on the seed.'
    ],
    solution: { roots: 'flex items-start gap-3', vineA: 'grow basis-0', vineB: 'grow basis-0', pillar: 'self-stretch', seed: 'shrink-0' }
});

P.push({
    id: 'lattice', island: 1, title: 'The Vine Lattice', glyph: 'wrap',
    story: 'The leaves spill out of the lattice. Let them wrap, space them out, and center each row.',
    scene: `
<div class="flex h-full items-center bg-linear-to-b from-lime-900 to-emerald-950 p-6">
  <div data-t="lattice" class="w-full overflow-hidden rounded-xl border-2 border-dashed border-lime-400/40">
    ${repeat('<div class="leaf flex h-12 w-28 shrink-0 items-center justify-center rounded-[999px_999px_999px_8px] bg-linear-to-br from-lime-300 to-green-600 text-xs font-bold text-green-950 shadow">leaf #</div>', 7)}
  </div>
</div>`,
    targets: { lattice: { label: 'Lattice', value: 'flex' } },
    goals: [
        { text: 'Let the leaves wrap onto new rows instead of spilling out.', test: c => c.css('lattice', 'flex-wrap') === 'wrap' && c.el('lattice').scrollWidth <= c.el('lattice').clientWidth + 1 },
        { text: 'Leave 1rem (16px) between leaves, across and down.', test: c => c.css('lattice', 'display') === 'flex' && c.css('lattice', 'row-gap') === '16px' && c.css('lattice', 'column-gap') === '16px' },
        { text: 'Center each row of leaves.', test: c => {
            const box = c.inner('lattice');
            return c.rows(c.all('.leaf')).every(row => c.near(c.r(row[0]).left - box.left, box.right - c.r(row[row.length - 1]).right, 1.5));
        } }
    ],
    runes: ['flex-wrap', 'gap-4', 'justify-center'],
    hints: [
        'One class allows wrapping, one sets the gap in both directions, one centers along the row.',
        'Runes: flex flex-wrap gap-4 justify-center.'
    ],
    solution: { lattice: 'flex flex-wrap gap-4 justify-center' }
});

// ----- Spacing Steppes -----
P.push({
    id: 'cairn', island: 2, title: 'The Balanced Cairn', glyph: 'mb',
    story: 'Each stone of the cairn wants its own breathing room. Margins are the space outside an element.',
    scene: `
<div class="flex h-full justify-center bg-linear-to-b from-amber-100 to-orange-200 p-6">
  <div class="flex w-64 flex-col items-center rounded-xl bg-orange-900/10 pt-2">
    <div data-t="s1" class="h-8 w-20 rounded-full bg-stone-400 text-center text-xs leading-8 font-bold text-stone-50">1</div>
    <div data-t="s2" class="h-8 w-28 rounded-full bg-stone-500 text-center text-xs leading-8 font-bold text-stone-50">2</div>
    <div data-t="s3" class="h-8 w-32 rounded-full bg-stone-400 text-center text-xs leading-8 font-bold text-stone-50">3</div>
    <div data-t="s4" class="h-8 w-40 rounded-full bg-stone-500 text-center text-xs leading-8 font-bold text-stone-50">4</div>
    <div data-t="s5" class="h-8 w-44 rounded-full bg-stone-400 text-center text-xs leading-8 font-bold text-stone-50">5</div>
    <div data-t="s6" class="h-8 w-52 rounded-full bg-stone-600 text-center text-xs leading-8 font-bold text-stone-50">6</div>
  </div>
</div>`,
    targets: {
        s1: { label: 'Stone 1', value: '' }, s2: { label: 'Stone 2', value: '' }, s3: { label: 'Stone 3', value: '' },
        s4: { label: 'Stone 4', value: '' }, s5: { label: 'Stone 5', value: '' }, s6: { label: 'Stone 6', value: '' }
    },
    goals: [
        { text: 'Stone 1 wants 0.5rem (8px) of room <b>below</b> it.', test: c => c.px('s1', 'margin-bottom') === 8 },
        { text: 'Stone 2 wants 1rem (16px) below it.', test: c => c.px('s2', 'margin-bottom') === 16 },
        { text: 'Stone 3 wants 1.25rem (20px) below it.', test: c => c.px('s3', 'margin-bottom') === 20 },
        { text: 'Stone 4 wants 1.5rem (24px) below it.', test: c => c.px('s4', 'margin-bottom') === 24 },
        { text: 'Stone 5 wants 0.75rem (12px) <b>above</b> it.', test: c => c.px('s5', 'margin-top') === 12 },
        { text: 'Stone 6 wants 1.5rem (24px) above it.', test: c => c.px('s6', 'margin-top') === 24 }
    ],
    runes: ['mb-2', 'mb-4', 'mb-5', 'mb-6', 'mt-3', 'mt-6'],
    hints: [
        'mb is margin-bottom, mt is margin-top. The number counts steps of 0.25rem: 8px is 0.5rem, which is 2 steps.',
        'Runes: mb-2, mb-4, mb-5, mb-6, mt-3, mt-6.'
    ],
    solution: { s1: 'mb-2', s2: 'mb-4', s3: 'mb-5', s4: 'mb-6', s5: 'mt-3', s6: 'mt-6' }
});

P.push({
    id: 'thrones', island: 2, title: 'The Cushioned Thrones', glyph: 'p',
    story: 'Five thrones, five cushions. Padding is the space inside an element, between its border and its content.',
    scene: `
<div class="flex h-full flex-wrap content-center items-start justify-center gap-4 bg-linear-to-b from-violet-100 to-amber-100 p-6">
  <div data-t="t1" class="rounded-xl border-2 border-violet-400 bg-violet-200"><div class="size-8 rounded-full bg-violet-600"></div></div>
  <div data-t="t2" class="rounded-xl border-2 border-violet-400 bg-violet-200"><div class="size-8 rounded-full bg-violet-600"></div></div>
  <div data-t="t3" class="rounded-xl border-2 border-violet-400 bg-violet-200"><div class="size-8 rounded-full bg-violet-600"></div></div>
  <div data-t="t4" class="rounded-lg bg-stone-900 text-sm font-semibold text-white">Sign in</div>
  <div data-t="t5" class="rounded-lg border border-stone-400 bg-white text-sm text-stone-500">you@example.com</div>
</div>`,
    targets: {
        t1: { label: 'Throne 1', value: '' }, t2: { label: 'Throne 2', value: '' }, t3: { label: 'Throne 3', value: '' },
        t4: { label: 'Button throne', value: '' }, t5: { label: 'Input throne', value: '' }
    },
    goals: [
        { text: 'Throne 1: 1rem (16px) of padding on every side.', test: c => c.pad('t1').every(v => v === 16) },
        { text: 'Throne 2: 1.25rem (20px) on every side.', test: c => c.pad('t2').every(v => v === 20) },
        { text: 'Throne 3: 1.5rem (24px) on every side.', test: c => c.pad('t3').every(v => v === 24) },
        { text: 'Button throne, like the login button: 16px left and right, 10px top and bottom.', test: c => c.sides('t4', 10, 16) },
        { text: 'Input throne, like the login input: 14px left and right, 10px top and bottom.', test: c => c.sides('t5', 10, 14) }
    ],
    runes: ['p-4', 'p-5', 'p-6', 'px-4', 'py-2.5', 'px-3.5'],
    hints: [
        'p sets all sides, px the left and right, py the top and bottom. 10px is 2.5 steps and 14px is 3.5 steps.',
        'Runes: p-4, p-5, p-6, then px-4 py-2.5 and px-3.5 py-2.5.'
    ],
    solution: { t1: 'p-4', t2: 'p-5', t3: 'p-6', t4: 'px-4 py-2.5', t5: 'px-3.5 py-2.5' }
});

P.push({
    id: 'terraces', island: 2, title: 'The Terraced Path', glyph: 'pb',
    story: 'The terraces have the wrong cushions. Some sides need padding, some need none at all.',
    scene: `
<div data-t="terrace" class="h-full overflow-auto bg-linear-to-b from-amber-200 to-yellow-100">
  <div data-t="upper" class="border-b-2 border-yellow-600/40 bg-yellow-300/60 px-6 text-sm font-semibold text-yellow-950">Upper terrace</div>
  <div data-t="lower" class="bg-amber-300/60 px-6 text-sm font-semibold text-amber-950">Lower terrace</div>
  <div class="mt-3 flex items-center gap-3 px-6">
    <div data-t="step" class="rounded-lg bg-stone-200 px-3 text-xs">Step</div>
    <span data-t="tag" class="rounded bg-amber-700 text-[10px] font-bold uppercase text-amber-50">tag</span>
    <button data-t="btn" class="rounded-md bg-red-50 text-xs font-semibold text-red-700">Delete</button>
  </div>
</div>`,
    targets: {
        terrace: { label: 'Whole terrace', value: 'p-6' },
        upper: { label: 'Upper terrace', value: '' },
        lower: { label: 'Lower terrace', value: 'py-10' },
        step: { label: 'Step', value: '' },
        tag: { label: 'Tag', value: '' },
        btn: { label: 'Delete button', value: '' }
    },
    goals: [
        { text: 'The whole terrace touches the cliff: no padding on any side.', test: c => c.pad('terrace').every(v => v === 0) },
        { text: 'Upper terrace: 2.5rem (40px) of padding at the bottom only.', test: c => c.px('upper', 'padding-bottom') === 40 && c.px('upper', 'padding-top') === 0 },
        { text: 'Lower terrace: keep the 40px on top, but nothing at the bottom.', test: c => c.px('lower', 'padding-top') === 40 && c.px('lower', 'padding-bottom') === 0 },
        { text: 'Step: 1.25rem (20px) on top.', test: c => c.px('step', 'padding-top') === 20 },
        { text: 'Tag: 0.25rem (4px) left and right.', test: c => c.px('tag', 'padding-left') === 4 && c.px('tag', 'padding-right') === 4 },
        { text: 'Delete button, like on the notes page: 8px left and right, 4px top and bottom.', test: c => c.sides('btn', 4, 8) }
    ],
    runes: ['p-0', 'pb-10', 'py-10', 'pb-0', 'pt-5', 'px-1', 'px-2', 'py-1'],
    hints: [
        'pt, pb pick one side. When py-10 and pb-0 are both there, the more specific side (pb) wins for the bottom.',
        'Runes: p-0 on the terrace, pb-10 on the upper, py-10 pb-0 on the lower, pt-5, px-1, px-2 py-1.'
    ],
    solution: { terrace: 'p-0', upper: 'pb-10', lower: 'py-10 pb-0', step: 'pt-5', tag: 'px-1', btn: 'px-2 py-1' }
});

P.push({
    id: 'stairs', island: 2, title: 'Stairs of Siblings', glyph: 'space',
    story: 'Space the stairs without touching each step, center the keystone, and tuck the flag back over its pole.',
    scene: `
<div class="grid h-full grid-cols-2 gap-5 bg-linear-to-b from-stone-200 to-amber-100 p-6">
  <div data-t="stairA" class="rounded-xl bg-white/60 p-3">${repeat('<div class="h-5 rounded bg-amber-600"></div>', 4)}</div>
  <div data-t="stairB" class="rounded-xl bg-white/60 p-3">${repeat('<div class="h-5 rounded bg-stone-500"></div>', 4)}</div>
  <div class="col-span-2 rounded-xl bg-white/60 p-3">
    <div data-t="keystone" class="h-9 w-40 rounded-lg bg-stone-600 text-center text-xs leading-9 text-white">keystone</div>
    <div class="mt-3 flex items-start"><div class="h-14 w-1.5 rounded bg-stone-700"></div><div data-t="flag" class="h-7 w-16 rounded-r-md bg-rose-500"></div></div>
  </div>
</div>`,
    targets: {
        stairA: { label: 'Amber stair', value: '' }, stairB: { label: 'Grey stair', value: '' },
        keystone: { label: 'Keystone', value: '' }, flag: { label: 'Flag', value: '' }
    },
    goals: [
        { text: 'Amber stair: 0.75rem (12px) between each step, set once on the stair.', test: c => c.gaps(c.kids('stairA'), 'y').every(gap => c.near(gap, 12, 0.5)) },
        { text: 'Grey stair: 0.5rem (8px) between each step.', test: c => c.gaps(c.kids('stairB'), 'y').every(gap => c.near(gap, 8, 0.5)) },
        { text: 'Set the keystone in the middle of its ledge.', test: c => {
            const ledge = c.inner(c.el('keystone').parentElement);
            const stone = c.r('keystone');
            return c.near(stone.left - ledge.left, ledge.right - stone.right, 1) && stone.left - ledge.left > 10;
        } },
        { text: 'Pull the flag 0.25rem (4px) back over its pole.', test: c => c.px('flag', 'margin-left') === -4 }
    ],
    runes: ['space-y-3', 'space-y-2', 'mx-auto', '-ml-1'],
    hints: [
        'space-y-* on a parent spaces its children. Auto margins on both sides center a block. A minus sign makes a margin negative.',
        'Runes: space-y-3, space-y-2, mx-auto, -ml-1.'
    ],
    solution: { stairA: 'space-y-3', stairB: 'space-y-2', keystone: 'mx-auto', flag: '-ml-1' }
});

// ----- Sizing Spires -----
P.push({
    id: 'lookout', island: 3, title: 'The Lookout Tower', glyph: 'pos',
    story: 'A veil of mist must hang exactly over the tower, and the round window needs its glass.',
    scene: `
<div class="flex h-full items-center justify-center gap-10 bg-linear-to-b from-slate-300 to-slate-500 p-6">
  <div data-t="tower" class="h-64 w-48 rounded-t-[48px] rounded-b-lg border-4 border-slate-900 bg-linear-to-b from-slate-600 to-slate-800 p-4">
    <div class="text-center text-xs font-bold tracking-widest text-slate-200">TOWER</div>
    <div data-t="veil" class="rounded-t-[44px] rounded-b-md border-2 border-sky-100/80 bg-sky-300/40 pt-24 text-center text-xs font-bold text-sky-50">veil of mist</div>
  </div>
  <div data-t="frame" class="size-32 overflow-hidden rounded-full border-8 border-slate-800 bg-slate-900">
    <div data-t="glass" class="bg-linear-to-br from-sky-200 to-indigo-400"></div>
  </div>
</div>`,
    targets: { tower: { label: 'Tower', value: '' }, veil: { label: 'Veil', value: '' }, glass: { label: 'Window glass', value: '' } },
    goals: [
        { text: 'Make the tower the anchor for anything pinned inside it.', test: c => c.css('tower', 'position') === 'relative' },
        { text: 'Lift the veil out of the normal flow.', test: c => c.css('veil', 'position') === 'absolute' },
        { text: 'Stretch the veil over the whole inside of the tower, edge to edge.', test: c => {
            const tower = c.inner('tower', 'padding');
            const veil = c.r('veil');
            return c.near(veil.left, tower.left, 1) && c.near(veil.right, tower.right, 1) && c.near(veil.top, tower.top, 1) && c.near(veil.bottom, tower.bottom, 1);
        } },
        { text: 'Fill the round window with glass: full width and full height.', test: c => c.near(c.r('glass').width, 112, 1) && c.near(c.r('glass').height, 112, 1) }
    ],
    runes: ['relative', 'absolute', 'inset-0', 'size-full'],
    hints: [
        'The anchor is position relative. The veil is absolute and pinned on all four sides. The glass needs 100% width and height.',
        'Runes: relative on the tower, absolute inset-0 on the veil, size-full on the glass.'
    ],
    solution: { tower: 'relative', veil: 'absolute inset-0', glass: 'size-full' }
});

P.push({
    id: 'wall', island: 3, title: 'The Banner Wall', glyph: 'w',
    story: 'This wall is wide. Some banners should span it, some should stop at a cap, one should only be as wide as its words.',
    frame: { w: 900, h: 420 },
    scene: `
<div class="flex h-full flex-col items-start gap-3 bg-linear-to-b from-slate-200 to-slate-400 p-6">
  <div data-t="banner" class="rounded-lg bg-accent-600 px-4 py-2 text-sm font-bold text-white">Banner of the Spires</div>
  <button data-t="btn" class="rounded-lg bg-primary-900 px-4 py-2.5 text-sm font-semibold text-white">Sign out</button>
  <div data-t="panelA" class="w-full rounded-lg bg-white/70 px-4 py-3 text-xs">Panel A</div>
  <div data-t="panelB" class="w-full rounded-lg bg-white/70 px-4 py-3 text-xs">Panel B</div>
  <div data-t="panelC" class="w-full rounded-lg bg-white/70 px-4 py-3 text-xs">Panel C</div>
</div>`,
    targets: {
        banner: { label: 'Banner', value: '' }, btn: { label: 'Sign out button', value: 'w-full' },
        panelA: { label: 'Panel A', value: '' }, panelB: { label: 'Panel B', value: '' }, panelC: { label: 'Panel C', value: 'max-w-md' }
    },
    goals: [
        { text: 'The banner spans the whole wall (100% of its parent).', test: c => c.near(c.r('banner').width, c.inner(c.el('banner').parentElement).width, 1) },
        { text: 'The sign out button is only as wide as its words.', test: c => c.r('btn').width < 200 },
        { text: 'Panel A stops at 28rem (448px).', test: c => c.near(c.r('panelA').width, 448, 1) },
        { text: 'Panel B stops at 42rem (672px).', test: c => c.near(c.r('panelB').width, 672, 1) },
        { text: 'Panel C has no cap at all.', test: c => c.near(c.r('panelC').width, c.inner(c.el('panelC').parentElement).width, 1) }
    ],
    runes: ['w-full', 'w-auto', 'max-w-md', 'max-w-2xl', 'max-w-none'],
    hints: [
        'w-* sets a width, max-w-* sets a cap. The named caps go md (28rem), lg, xl, 2xl (42rem). none removes a cap.',
        'Runes: w-full, w-auto, max-w-md, max-w-2xl, max-w-none.'
    ],
    solution: { banner: 'w-full', btn: 'w-auto', panelA: 'max-w-md', panelB: 'max-w-2xl', panelC: 'max-w-none' }
});

P.push({
    id: 'hourglass', island: 3, title: 'The Hourglass Hall', glyph: 'h',
    story: 'Empty the hourglass, give the chambers their minimum heights, make the great hall as tall as the window, and size the sigil.',
    scene: `
<div class="flex h-full items-start justify-center gap-5 overflow-auto bg-linear-to-b from-indigo-200 to-slate-300 p-6">
  <div class="flex w-28 flex-col items-center gap-2">
    <div class="w-24 rounded-t-3xl border-4 border-amber-900/70 bg-amber-50/60 p-1"><div data-t="sand" class="rounded-t-2xl bg-amber-400"></div></div>
    <div data-t="chamber" class="w-24 rounded-b-3xl border-4 border-amber-900/70 bg-amber-300/80 pt-2 text-center text-[10px]">chamber</div>
  </div>
  <div data-t="basin" class="w-32 rounded-2xl border-4 border-sky-700/50 bg-sky-400/60 pt-2 text-center text-[10px]">basin</div>
  <div data-t="hall" class="w-28 rounded-2xl bg-linear-to-b from-violet-400 to-indigo-600 pt-2 text-center text-[10px] text-white">great hall</div>
  <div class="flex items-center gap-2 rounded-lg bg-white/70 px-2 py-1"><div data-t="icon" class="rounded-full bg-amber-500"></div><span class="text-xs">sigil</span></div>
</div>`,
    targets: {
        sand: { label: 'Sand', value: 'h-16' }, chamber: { label: 'Chamber', value: '' }, basin: { label: 'Basin', value: '' },
        hall: { label: 'Great hall', value: '' }, icon: { label: 'Sigil', value: '' }
    },
    goals: [
        { text: 'Empty the sand: a height of zero.', test: c => c.r('sand').height === 0 },
        { text: 'The chamber is at least 6rem (96px) tall.', test: c => c.px('chamber', 'min-height') === 96 },
        { text: 'The basin is at least 12rem (192px) tall.', test: c => c.px('basin', 'min-height') === 192 },
        { text: 'The great hall is at least as tall as the whole window.', test: c => c.near(c.px('hall', 'min-height'), c.win.innerHeight, 1) },
        { text: 'The sigil is a 1.25rem (20px) square.', test: c => c.near(c.r('icon').width, 20, 0.5) && c.near(c.r('icon').height, 20, 0.5) }
    ],
    runes: ['h-0', 'min-h-24', 'min-h-48', 'min-h-dvh', 'size-5'],
    hints: [
        'h-* is height, min-h-* is a minimum height. dvh is a unit: 100dvh is the visible window height. size-* sets width and height together.',
        'Runes: h-0, min-h-24, min-h-48, min-h-dvh, size-5.'
    ],
    solution: { sand: 'h-0', chamber: 'min-h-24', basin: 'min-h-48', hall: 'min-h-dvh', icon: 'size-5' }
});

P.push({
    id: 'ratios', island: 3, title: 'The Stage of Ratios', glyph: '[ ]',
    story: 'Build the login stage: as wide as a CSS variable, shaped like the photo, with the form pushed 52% to the right.',
    scene: `
<div class="flex h-full flex-col items-center justify-center gap-3 bg-linear-to-b from-slate-700 to-slate-900 p-6" style="--stage-width: 360px">
  <div class="font-mono text-xs text-slate-300">this box sets --stage-width: 360px</div>
  <div data-t="stage" class="rounded-lg bg-linear-to-r from-rose-300/80 via-amber-200/80 to-sky-300/80 outline-2 outline-dashed outline-white/40">
    <div class="w-fit rounded-md bg-white/90 px-2 py-1 text-[10px] font-bold text-slate-800">form</div>
  </div>
</div>`,
    targets: { stage: { label: 'Stage', value: '' } },
    goals: [
        { text: 'The stage is exactly as wide as the variable --stage-width.', test: c => c.near(c.r('stage').width, 360, 0.5) },
        { text: 'Its shape follows the photo: 3840 wide for every 2176 high.', test: c => c.near(c.r('stage').height, 360 * 2176 / 3840, 0.75) },
        { text: 'The form starts 52% of the stage width from the left: padding-left of --stage-width times 0.52.', test: c => c.near(c.px('stage', 'padding-left'), 360 * 0.52, 0.5) }
    ],
    runes: ['w-(--var)', 'aspect-[w/h]', '[arbitrary]'],
    hints: [
        'Round brackets read a variable: w-(--name). Square brackets take any value, even a calc() with no spaces.',
        'Runes: w-(--stage-width) aspect-[3840/2176] pl-[calc(var(--stage-width)*0.52)]'
    ],
    solution: { stage: 'w-(--stage-width) aspect-[3840/2176] pl-[calc(var(--stage-width)*0.52)]' }
});

// ----- Glasswork Lagoon -----
P.push({
    id: 'glass', island: 4, title: 'The Glass Panel', glyph: 'glass',
    story: 'This is the panel from the login page, before its style. Rebuild the frosted glass.',
    scene: `
<div class="relative h-full overflow-hidden bg-linear-to-br from-orange-300 via-rose-400 to-violet-500 p-6">
  <div class="absolute -left-6 top-10 size-40 rounded-full bg-yellow-200"></div>
  <div class="absolute right-8 bottom-4 size-44 rounded-full bg-cyan-300"></div>
  <div class="absolute left-1/2 top-1/3 h-10 w-64 -rotate-12 rounded-full bg-fuchsia-700"></div>
  <div data-t="panel" class="relative mx-auto mt-6 w-80 p-6 text-stone-800">
    <p class="mb-2 text-sm font-bold text-accent-700">Kinetic Lyrics</p>
    <p class="text-2xl font-semibold">Welcome</p>
    <p class="mt-2 text-xs text-stone-600">A pane of glass, waiting for its style.</p>
  </div>
</div>`,
    targets: { panel: { label: 'Panel', value: '' } },
    goals: [
        { text: 'Round the corners by 1.5rem (24px).', test: c => c.css('panel', 'border-top-left-radius') === '24px' },
        { text: 'A 1px border on every side...', test: c => c.pad('panel', 'border').every(v => v === 1) },
        { text: '...in stone-200 at 80% opacity.', test: c => c.like('panel', 'border border-stone-200/80', ['border-top-color']) },
        { text: 'White glass at 85% opacity.', test: c => c.like('panel', 'bg-white/85', ['background-color']) },
        { text: 'A big soft shadow, tinted stone-900 at 5%.', test: c => c.like('panel', 'shadow-xl shadow-stone-900/5', ['box-shadow']) },
        { text: 'Frost it: blur whatever is behind it by 12px.', test: c => c.like('panel', 'backdrop-blur-md', ['backdrop-filter']) }
    ],
    runes: ['rounded-3xl', 'border', 'border-stone-200/80', 'bg-white/85', 'shadow-xl', 'shadow-stone-900/5', 'backdrop-blur-md', '/opacity'],
    hints: [
        'rounded-*, border plus a border color, bg-* with a slash for opacity, a shadow size plus a shadow color, and backdrop-blur-*.',
        'Runes: rounded-3xl border border-stone-200/80 bg-white/85 shadow-xl shadow-stone-900/5 backdrop-blur-md'
    ],
    solution: { panel: 'rounded-3xl border border-stone-200/80 bg-white/85 shadow-xl shadow-stone-900/5 backdrop-blur-md' }
});

P.push({
    id: 'pools', island: 4, title: 'The Tide Pools', glyph: 'round',
    story: 'Round the pools, line the ledge, dash the net, and color the shells.',
    scene: `
<div class="grid h-full grid-cols-3 content-center gap-4 bg-linear-to-b from-teal-200 to-cyan-500 p-6">
  <div data-t="pool1" class="flex h-20 items-center justify-center bg-cyan-700/60 text-xs font-bold text-white">pool</div>
  <div data-t="pool2" class="flex h-20 items-center justify-center bg-cyan-700/60 text-xs font-bold text-white">pool</div>
  <div data-t="pool3" class="flex h-20 items-center justify-center bg-cyan-700/60 text-xs font-bold text-white">pool</div>
  <div data-t="ledge" class="col-span-3 h-10 border-stone-700 bg-teal-100/60 pt-2 text-center text-xs">ledge</div>
  <div data-t="net" class="h-20 rounded-lg border-2 border-teal-900 bg-teal-100/40 pt-7 text-center text-xs">net</div>
  <div data-t="shellA" class="h-20 rounded-full border-4 bg-amber-50 pt-7 text-center text-xs">shell</div>
  <div data-t="shellB" class="h-20 rounded-full border-4 bg-amber-50 pt-7 text-center text-xs">shell</div>
</div>`,
    targets: {
        pool1: { label: 'Small pool', value: '' }, pool2: { label: 'Middle pool', value: '' }, pool3: { label: 'Big pool', value: '' },
        ledge: { label: 'Ledge', value: '' }, net: { label: 'Net', value: '' }, shellA: { label: 'Pale shell', value: '' }, shellB: { label: 'Darker shell', value: '' }
    },
    goals: [
        { text: 'Pool corners: 6px, 8px and 16px.', test: c => c.css('pool1', 'border-top-left-radius') === '6px' && c.css('pool2', 'border-top-left-radius') === '8px' && c.css('pool3', 'border-top-left-radius') === '16px' },
        { text: 'The ledge has a 1px line on top, and only on top.', test: c => {
            const [top, right, bottom, left] = c.pad('ledge', 'border');
            return top === 1 && right === 0 && bottom === 0 && left === 0;
        } },
        { text: 'The net\'s border is dashed.', test: c => c.css('net', 'border-top-style') === 'dashed' },
        { text: 'The pale shell is rimmed in stone-300.', test: c => c.like('shellA', 'border-4 border-stone-300', ['border-top-color']) },
        { text: 'The darker shell is rimmed in stone-400.', test: c => c.like('shellB', 'border-4 border-stone-400', ['border-top-color']) }
    ],
    runes: ['rounded-md', 'rounded-lg', 'rounded-2xl', 'border-t', 'border-dashed', 'border-stone-300', 'border-stone-400'],
    hints: [
        'Radius sizes go sm, md, lg, xl, 2xl, 3xl. border-t is one side. A border color is border-{color}-{shade}.',
        'Runes: rounded-md, rounded-lg, rounded-2xl, border-t, border-dashed, border-stone-300, border-stone-400.'
    ],
    solution: { pool1: 'rounded-md', pool2: 'rounded-lg', pool3: 'rounded-2xl', ledge: 'border-t', net: 'border-dashed', shellA: 'border-stone-300', shellB: 'border-stone-400' }
});

P.push({
    id: 'fills', island: 4, title: 'Fills and Fades', glyph: 'bg',
    story: 'Paint the pearl and the sand, darken the reading glass, lift the pebble, and fade the ghost.',
    scene: `
<div class="grid h-full grid-cols-5 items-center gap-4 bg-linear-to-b from-sky-400 via-teal-300 to-amber-200 p-6">
  <div data-t="pearl" class="mx-auto size-20 rounded-full border border-stone-300"></div>
  <div data-t="sand" class="h-20 rounded-xl border border-stone-300"></div>
  <div data-t="shade" class="h-28 rounded-xl p-2 text-xs leading-relaxed text-white">White words need dark glass behind them.</div>
  <div data-t="pebble" class="mx-auto size-16 rounded-full bg-stone-400"></div>
  <div data-t="ghost" class="h-24 rounded-t-full bg-white pt-8 text-center text-xs font-bold text-stone-500">boo</div>
</div>`,
    targets: {
        pearl: { label: 'Pearl', value: '' }, sand: { label: 'Sand dish', value: '' }, shade: { label: 'Reading glass', value: '' },
        pebble: { label: 'Pebble', value: '' }, ghost: { label: 'Ghost', value: '' }
    },
    goals: [
        { text: 'The pearl is pure white.', test: c => c.like('pearl', 'bg-white', ['background-color']) },
        { text: 'The sand dish is stone-100.', test: c => c.like('sand', 'bg-stone-100', ['background-color']) },
        { text: 'The reading glass is black at 55%.', test: c => c.like('shade', 'bg-black/55', ['background-color']) },
        { text: 'The pebble casts a small, subtle shadow.', test: c => c.like('pebble', 'shadow-sm', ['box-shadow']) },
        { text: 'The ghost, words and all, is only 60% there.', test: c => c.css('ghost', 'opacity') === '0.6' }
    ],
    runes: ['bg-white', 'bg-stone-100', 'bg-black/55', 'shadow-sm', 'opacity-60'],
    hints: [
        'bg-* paints, a slash sets the color\'s opacity, opacity-* fades the whole element including its text.',
        'Runes: bg-white, bg-stone-100, bg-black/55, shadow-sm, opacity-60.'
    ],
    solution: { pearl: 'bg-white', sand: 'bg-stone-100', shade: 'bg-black/55', pebble: 'shadow-sm', ghost: 'opacity-60' }
});

// ----- Typeset Cliffs -----
P.push({
    id: 'banner', island: 5, title: 'The Signal Plaque', glyph: 'Aa',
    story: 'The welcome plaque lost all its type. This is the brand, the title and the help text of the login page.',
    scene: `
<div class="flex h-full items-center justify-center bg-linear-to-b from-stone-100 to-amber-100 p-6">
  <div data-t="plaque" class="w-96 rounded-3xl border border-stone-200 bg-white p-8 shadow-xl">
    <p data-t="brand">Kinetic Lyrics</p>
    <h1 data-t="title">Welcome back, stylesmith</h1>
    <p data-t="body" class="mt-3">Every letter on these cliffs lost its weight, size and spacing. Give them back.</p>
  </div>
</div>`,
    targets: {
        plaque: { label: 'Plaque', value: '' }, brand: { label: 'Brand', value: '' },
        title: { label: 'Title', value: '' }, body: { label: 'Help text', value: '' }
    },
    goals: [
        { text: 'Brand: small (14px) and bold.', test: c => c.like('brand', 'text-sm font-bold', ['font-size', 'font-weight']) },
        { text: 'Brand: letters slightly apart, in the accent-700 color, with 1rem below.', test: c => c.like('brand', 'text-sm tracking-wide text-accent-700', ['letter-spacing', 'color']) && c.px('brand', 'margin-bottom') === 16 },
        { text: 'Title: big (30px) and semibold.', test: c => c.like('title', 'text-3xl font-semibold', ['font-size', 'font-weight']) },
        { text: 'Title: tight lines and tight letters.', test: c => c.like('title', 'text-3xl leading-tight tracking-tight', ['line-height', 'letter-spacing']) },
        { text: 'Help text: tiny (12px), airy lines, muted stone-600.', test: c => c.like('body', 'text-xs leading-relaxed text-stone-600', ['font-size', 'line-height', 'color']) },
        { text: 'Center all the text on the plaque, set once on the plaque.', test: c => ['brand', 'title', 'body'].every(t => c.css(t, 'text-align') === 'center') && c.css('plaque', 'text-align') === 'center' }
    ],
    runes: ['text-sm', 'font-bold', 'tracking-wide', 'text-accent-700', 'mb-4', 'text-3xl', 'font-semibold', 'leading-tight', 'tracking-tight', 'text-xs', 'leading-relaxed', 'text-stone-600', 'text-center'],
    hints: [
        'text-{size} sets the size, font-* the weight, tracking-* the letter spacing, leading-* the line height, text-{color} the color.',
        'Brand: text-sm font-bold tracking-wide text-accent-700 mb-4. Title: text-3xl leading-tight font-semibold tracking-tight. Help: text-xs leading-relaxed text-stone-600. Plaque: text-center.'
    ],
    solution: { plaque: 'text-center', brand: 'mb-4 text-sm font-bold tracking-wide text-accent-700', title: 'text-3xl leading-tight font-semibold tracking-tight', body: 'text-xs leading-relaxed text-stone-600' }
});

P.push({
    id: 'scroll', island: 5, title: 'The Scribe\'s Scroll', glyph: 'pre',
    story: 'The scribe\'s scroll is a mess: the poem lost its line breaks and the long link runs off the page.',
    scene: `
<div class="flex h-full items-center justify-center gap-6 bg-linear-to-b from-amber-100 to-orange-200 p-6">
  <div class="w-72 rounded-xl bg-[#f3e6c8] p-5 font-serif text-amber-950 shadow-lg">
    <h2 data-t="heading" class="mb-2 text-lg font-bold">The Scribe's Scroll</h2>
    <p data-t="note" class="mb-3 text-sm">The fog came in at night,
  it took the color and the light.
A smith will set it right.</p>
    <p data-t="url" class="mb-3 rounded bg-white/50 p-2 text-xs">https://unstyled-isles.example/scrolls/ancient-utility-reference-of-forgotten-stylesmiths</p>
    <a data-t="link" href="#codex" class="text-sm text-accent-700">Read the codex</a>
  </div>
  <div class="w-44 space-y-3">
    <div data-t="night" class="rounded-lg bg-stone-900 p-3 text-sm">Night plaque</div>
    <div data-t="day" class="rounded-lg bg-amber-50 p-3 text-sm">Day plaque</div>
  </div>
</div>`,
    targets: {
        heading: { label: 'Heading', value: '' }, note: { label: 'Poem', value: '' }, url: { label: 'Long link text', value: '' },
        link: { label: 'Link', value: '' }, night: { label: 'Night plaque', value: '' }, day: { label: 'Day plaque', value: '' }
    },
    goals: [
        { text: 'The heading switches to the sans-serif font of the theme.', test: c => c.like('heading', 'font-sans', ['font-family']) },
        { text: 'The poem keeps the line breaks and spaces it was written with.', test: c => c.css('note', 'white-space').includes('pre-wrap') || c.css('note', 'white-space-collapse') === 'preserve' && c.css('note', 'text-wrap-mode') === 'wrap' },
        { text: 'The long link text wraps inside its box instead of running off.', test: c => c.css('url', 'overflow-wrap') === 'break-word' && c.el('url').scrollWidth <= c.el('url').clientWidth + 1 },
        { text: 'The link is underlined, with the line 4px below the letters.', test: c => c.css('link', 'text-decoration-line').includes('underline') && c.css('link', 'text-underline-offset') === '4px' },
        { text: 'The night plaque gets white words.', test: c => c.like('night', 'text-white', ['color']) },
        { text: 'The day plaque gets nearly black stone-900 words.', test: c => c.like('day', 'text-stone-900', ['color']) }
    ],
    runes: ['font-sans', 'whitespace-pre-wrap', 'break-words', 'underline', 'underline-offset-4', 'text-white', 'text-stone-900'],
    hints: [
        'font-sans picks the font. whitespace-* keeps typed spacing, break-words wraps long words. underline plus an offset. text-{color} for color.',
        'Runes: font-sans, whitespace-pre-wrap, break-words, underline underline-offset-4, text-white, text-stone-900.'
    ],
    solution: { heading: 'font-sans', note: 'whitespace-pre-wrap', url: 'break-words', link: 'underline underline-offset-4', night: 'text-white', day: 'text-stone-900' }
});

P.push({
    id: 'echo', island: 5, title: 'The Echo Cave', glyph: 'em',
    story: 'Two caves, two voices. Echoes copy the cave they are in. Anchors listen only to the root of the page.',
    scene: `
<div class="grid h-full grid-cols-2 gap-4 bg-linear-to-b from-indigo-950 to-slate-900 p-6 text-indigo-100">
  <div class="cave overflow-hidden rounded-xl bg-white/5 p-4 text-3xl">
    <div class="font-mono text-[11px] text-indigo-300">loud cave: text-3xl</div>
    <p data-t="echo">echo</p>
    <p data-t="anchor" class="text-amber-300">anchor</p>
  </div>
  <div class="cave overflow-hidden rounded-xl bg-white/5 p-4 text-base">
    <div class="font-mono text-[11px] text-indigo-300">quiet cave: text-base</div>
    <p data-t="echo">echo</p>
    <p data-t="anchor" class="text-amber-300">anchor</p>
  </div>
</div>`,
    targets: {
        html: { label: 'The root (the html element)', value: '' },
        echo: { label: 'Both echoes', value: '' },
        anchor: { label: 'Both anchors', value: '' }
    },
    goals: [
        { text: 'Raise the root voice to 20px. Every rem follows it.', test: c => c.px('html', 'font-size') === 20 },
        { text: 'Each echo is 1.5 times the size of its own cave.', test: c => c.els('echo').every(echo => c.near(c.fs(echo), 1.5 * c.fs(echo.parentElement), 0.5)) },
        { text: 'Each anchor is 1.5 times the root size, whichever cave it is in.', test: c => c.els('anchor').every(anchor => c.near(c.fs(anchor), 1.5 * c.fs(c.doc.documentElement), 0.5)) }
    ],
    runes: ['em', 'rem'],
    onSolve: ['em', 'rem'],
    hints: [
        'em is the parent\'s font size, rem is the root\'s. Square brackets take any size: text-[2em].',
        'Runes: text-xl on the root, text-[1.5em] on the echoes, text-[1.5rem] on the anchors.'
    ],
    solution: { html: 'text-xl', echo: 'text-[1.5em]', anchor: 'text-[1.5rem]' }
});

// ----- Picture Peak -----
P.push({
    id: 'gallery', island: 6, title: 'The Gallery of Frames', glyph: 'img',
    story: 'One painting, four frames. Some show it whole, one fills and crops it, and two pin it to a corner.',
    scene: `
<div class="grid h-full grid-cols-3 content-center gap-3 bg-linear-to-b from-violet-200 to-fuchsia-300 p-6 text-center text-[10px] font-semibold text-violet-950">
  <figure class="space-y-1"><img data-t="f1" alt="" src="${LANDSCAPE}" class="h-40 w-full rounded-lg bg-violet-950/25"><figcaption>the whole picture</figcaption></figure>
  <figure class="space-y-1"><img data-t="f2" alt="" src="${LANDSCAPE}" class="h-40 w-full rounded-lg bg-violet-950/25"><figcaption>fill the frame</figcaption></figure>
  <figure class="space-y-1"><img data-t="f3" alt="" src="${LANDSCAPE}" class="h-40 w-full rounded-lg bg-violet-950/25"><figcaption>whole, resting low</figcaption></figure>
  <figure class="col-span-3 space-y-1"><img data-t="f4" alt="" src="${LANDSCAPE}" class="h-20 w-full rounded-lg bg-violet-950/25"><figcaption>whole, in the bottom left corner</figcaption></figure>
</div>`,
    targets: { f1: { label: 'Frame 1', value: '' }, f2: { label: 'Frame 2', value: '' }, f3: { label: 'Frame 3', value: '' }, f4: { label: 'Wide frame', value: '' } },
    goals: [
        { text: 'Frame 1 shows the whole picture, without stretching it.', test: c => c.css('f1', 'object-fit') === 'contain' },
        { text: 'Frame 2 is filled edge to edge, cropping what does not fit.', test: c => c.css('f2', 'object-fit') === 'cover' },
        { text: 'Frame 3 shows it whole, resting on the bottom edge.', test: c => c.css('f3', 'object-fit') === 'contain' && c.css('f3', 'object-position') === '50% 100%' },
        { text: 'The wide frame shows it whole, in the bottom left corner.', test: c => c.css('f4', 'object-fit') === 'contain' && c.css('f4', 'object-position') === '0% 100%' }
    ],
    runes: ['object-contain', 'object-cover', 'object-bottom', 'object-left-bottom'],
    hints: [
        'object-contain and object-cover decide how the picture fits; object-{position} decides where it sits.',
        'Runes: object-contain, object-cover, object-contain object-bottom, object-contain object-left-bottom.'
    ],
    solution: { f1: 'object-contain', f2: 'object-cover', f3: 'object-contain object-bottom', f4: 'object-contain object-left-bottom' }
});

P.push({
    id: 'lever', island: 6, title: 'The Ghost Lever', glyph: 'click',
    story: 'A lever hides under a mist that swallows every click. Make the peak behave, then pull the lever yourself.',
    scene: `
<div class="grid h-full grid-cols-2 gap-4 bg-linear-to-b from-violet-900 to-indigo-950 p-6 text-violet-100">
  <div class="relative flex items-center justify-center rounded-xl bg-white/5">
    <button data-t="lever" class="rounded-xl bg-violet-500 px-5 py-3 font-bold text-white hover:bg-violet-400">Pull the lever</button>
    <div data-t="mist" class="absolute inset-0 flex items-end justify-center rounded-xl bg-linear-to-br from-white/60 to-violet-200/40 pb-2 text-[10px] tracking-widest text-violet-950">MIST</div>
  </div>
  <div class="space-y-3">
    <p data-t="runes" class="rounded-lg bg-white/10 p-3 font-mono text-sm tracking-widest">runes: ᚠ ᚢ ᚦ ᚨ ᚱ</p>
    <button data-t="crank" class="rounded-lg bg-stone-600 px-4 py-2 text-sm">Rusty crank</button>
    <textarea data-t="note" class="block h-20 w-full rounded-lg bg-white/90 p-2 text-sm text-stone-800">Traveller's notes...</textarea>
  </div>
</div>`,
    targets: {
        mist: { label: 'Mist', value: '' }, lever: { label: 'Lever', value: '' }, runes: { label: 'Rune stone', value: '' },
        crank: { label: 'Rusty crank', value: '' }, note: { label: 'Notes box', value: '' }
    },
    goals: [
        { text: 'Let clicks pass straight through the mist.', test: c => c.css('mist', 'pointer-events') === 'none' },
        { text: 'Now pull the lever: click it in the scene.', interactive: true, test: c => c.flags.lever === true },
        { text: 'The lever shows the hand cursor.', test: c => c.css('lever', 'cursor') === 'pointer' },
        { text: 'The lever\'s color changes glide instead of jumping.', test: c => c.css('lever', 'transition-property').includes('background-color') },
        { text: 'The rune stone\'s text cannot be highlighted.', test: c => (c.css('runes', 'user-select') || c.css('runes', '-webkit-user-select')) === 'none' },
        { text: 'The rusty crank shows the busy cursor.', test: c => c.css('crank', 'cursor') === 'wait' },
        { text: 'Travellers can drag the notes box taller, but not wider.', test: c => c.css('note', 'resize') === 'vertical' }
    ],
    runes: ['pointer-events-none', 'cursor-pointer', 'transition-colors', 'select-none', 'cursor-wait', 'resize-y'],
    hints: [
        'pointer-events decides whether clicks land. cursor-* sets the mouse cursor. transition-colors animates colors. select-none and resize-y do what they say.',
        'Runes: pointer-events-none on the mist, cursor-pointer transition-colors on the lever, select-none, cursor-wait, resize-y.'
    ],
    solution: { mist: 'pointer-events-none', lever: 'cursor-pointer transition-colors', runes: 'select-none', crank: 'cursor-wait', note: 'resize-y' }
});

// ----- State Sanctum -----
P.push({
    id: 'guardian', island: 7, title: 'The Guardian Button', glyph: 'hover:',
    story: 'The guardian wakes when you hover it. The sealed gate must look sealed, but only while it is disabled.',
    scene: `
<div class="flex h-full flex-col items-center justify-center gap-6 bg-linear-to-b from-rose-950 to-stone-950 p-6">
  <p class="text-xs uppercase tracking-widest text-rose-200/80">hover the guardian with your mouse</p>
  <button data-t="guard" class="rounded-lg bg-primary-900 px-6 py-3 font-semibold text-white shadow-lg ring-1 ring-rose-200/30">Guardian</button>
  <div class="flex gap-4">
    <button data-t="gates" disabled class="rounded-lg bg-accent-600 px-5 py-2.5 font-semibold text-white">Sealed gate (disabled)</button>
    <button data-t="gates" class="rounded-lg bg-accent-600 px-5 py-2.5 font-semibold text-white">Open gate</button>
  </div>
</div>`,
    targets: { guard: { label: 'Guardian', value: '' }, gates: { label: 'Both gates', value: '' } },
    goals: [
        { text: 'Hover the guardian: it deepens to primary-800, and goes back when you leave.', interactive: true, resetOn: ['guard'], test: c => {
            if (c.is('guard', ':hover')) {
                if (c.like('guard', 'bg-primary-800', ['background-color'])) c.mem.hover = true;
                return !!c.mem.hover;
            }
            return !!c.mem.hover && c.like('guard', 'bg-primary-900', ['background-color']);
        } },
        { text: 'The disabled gate fades to 60%; the open gate stays solid.', test: c => {
            const [sealed, open] = c.els('gates');
            return c.css(sealed, 'opacity') === '0.6' && c.css(open, 'opacity') === '1';
        } },
        { text: 'The disabled gate shows the busy cursor; the open gate does not.', test: c => {
            const [sealed, open] = c.els('gates');
            return c.css(sealed, 'cursor') === 'wait' && c.css(open, 'cursor') !== 'wait';
        } }
    ],
    runes: ['hover:', 'bg-primary-800', 'disabled:', 'opacity-60', 'cursor-wait'],
    hints: [
        'Put a state prefix in front of a utility: hover:something applies only on hover, disabled:something only while disabled.',
        'Runes: hover:bg-primary-800 on the guardian, disabled:opacity-60 disabled:cursor-wait on the gates.'
    ],
    solution: { guard: 'hover:bg-primary-800', gates: 'disabled:opacity-60 disabled:cursor-wait' }
});

P.push({
    id: 'watch', island: 7, title: 'The Watchful Field', glyph: 'focus:',
    story: 'Focus shows where your keyboard is. The field glows when clicked; the rune button shows a ring only for keyboard users.',
    scene: `
<div class="flex h-full flex-col justify-center gap-4 bg-linear-to-b from-stone-100 to-rose-100 p-8">
  <label for="field" class="text-sm font-semibold text-stone-700">Password of the sanctum</label>
  <input id="field" data-t="field" type="text" placeholder="click here" class="block w-full rounded-lg border border-stone-400 bg-white px-3.5 py-2.5">
  <div class="flex gap-3">
    <button class="rounded-lg bg-stone-200 px-4 py-2 text-sm">First</button>
    <button data-t="rune" class="rounded-lg bg-primary-900 px-4 py-2 text-sm font-semibold text-white">Rune button</button>
  </div>
  <p class="text-xs text-stone-500">Click the field. Then press Tab until the rune button has focus.</p>
</div>`,
    targets: { field: { label: 'Field', value: '' }, rune: { label: 'Rune button', value: '' } },
    goals: [
        { text: 'Click the field: its border turns accent-600 while it has focus, and stone-400 again after.', interactive: true, resetOn: ['field'], test: c => {
            if (c.is('field', ':focus')) {
                if (c.like('field', 'border border-accent-600', ['border-top-color'])) c.mem.border = true;
                return !!c.mem.border;
            }
            return !!c.mem.border && c.like('field', 'border border-stone-400', ['border-top-color']);
        } },
        { text: 'While focused, the field also gets a 2px accent-600 outline, drawn 1px inside its edge.', interactive: true, resetOn: ['field'], test: c => {
            if (c.is('field', ':focus')) {
                const ok = c.css('field', 'outline-width') === '2px' && c.css('field', 'outline-offset') === '-1px' && c.like('field', 'outline-accent-600', ['outline-color']);
                if (ok) c.mem.outline = true;
                return !!c.mem.outline;
            }
            return !!c.mem.outline;
        } },
        { text: 'Tab to the rune button: it shows a 2px accent-600 ring, 3px away. No ring when it has no focus.', interactive: true, resetOn: ['rune'], test: c => {
            if (c.is('rune', ':focus-visible')) {
                const ok = c.css('rune', 'outline-width') === '2px' && c.css('rune', 'outline-offset') === '3px' && c.like('rune', 'outline-accent-600', ['outline-color']);
                if (ok) c.mem.ring = true;
                return !!c.mem.ring;
            }
            return !!c.mem.ring && !c.is('rune', ':focus') && c.css('rune', 'outline-style') === 'none';
        } }
    ],
    runes: ['focus:', 'border-accent-600', 'outline-2', '-outline-offset-1', 'outline-accent-600', 'focus-visible:', 'outline-offset-3'],
    hints: [
        'focus: applies while focused, focus-visible: only when the focus should show (the keyboard). Each utility needs its own prefix.',
        'Field: focus:border-accent-600 focus:outline-2 focus:-outline-offset-1 focus:outline-accent-600. Rune: focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent-600.'
    ],
    solution: {
        field: 'focus:border-accent-600 focus:outline-2 focus:-outline-offset-1 focus:outline-accent-600',
        rune: 'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-accent-600'
    }
});

// ----- Tidal Breakpoints -----
const LAMPS = [['sm', 640], ['md', 768], ['lg', 1024], ['xl', 1280], ['2xl', 1536]];
P.push({
    id: 'lamps', island: 8, title: 'Lamps of the Tide', glyph: 'sm:',
    story: 'Five lamps, one for each breakpoint. Each must light when the tide (the window width) reaches its mark, and stay dark below.',
    view: 'width', frame: { w: 1100, h: 340 },
    scene: `
<div class="flex h-full flex-col items-center justify-center gap-5 bg-linear-to-b from-sky-900 to-blue-950 p-6 text-sky-100">
  <p class="text-xs uppercase tracking-widest text-sky-300">lamps of the tide</p>
  <div class="flex items-end gap-5">
    ${LAMPS.map(([name], index) => `<div class="flex w-16 flex-col items-center gap-2"><div class="h-16 w-10 rounded-t-full rounded-b-md border-2 border-sky-300/30 bg-sky-950"><div data-t="l${index + 1}" class="h-full w-full rounded-t-full rounded-b-md bg-linear-to-b from-amber-200 to-orange-500 shadow-[0_0_30px_8px_rgba(251,191,36,.5)]"></div></div><span class="font-mono text-[11px]">${name}</span></div>`).join('')}
  </div>
</div>`,
    targets: Object.fromEntries(LAMPS.map(([name], index) => [`l${index + 1}`, { label: `Lamp ${name}`, value: 'hidden' }])),
    goals: LAMPS.map(([name, width], index) => ({
        text: `Lamp ${index + 1} lights from <b>${name}</b> (${width}px) up, and stays dark below.`,
        at: [width - 24, width + 24],
        test: (c, size) => c.css(`l${index + 1}`, 'display') === (size.w < width ? 'none' : 'block')
    })),
    runes: ['sm:', 'md:', 'lg:', 'xl:', '2xl:'],
    hints: [
        'Keep hidden for small windows, then add a prefixed block that takes over from that width up.',
        'Runes: hidden sm:block, hidden md:block, hidden lg:block, hidden xl:block, hidden 2xl:block.'
    ],
    solution: { l1: 'hidden sm:block', l2: 'hidden md:block', l3: 'hidden lg:block', l4: 'hidden xl:block', l5: 'hidden 2xl:block' }
});

P.push({
    id: 'gate', island: 8, title: 'The Shifting Gate', glyph: 'mobile',
    story: 'On a phone the gate stones stack. On a wider window they stand in a row, and the panel gets more room. Mobile first!',
    view: 'width', frame: { w: 800, h: 380 },
    scene: `
<div class="flex h-full items-center justify-center bg-linear-to-b from-cyan-900 to-sky-950 p-4">
  <div data-t="panel" class="w-full max-w-3xl rounded-3xl border border-cyan-200/20 bg-white/10 text-cyan-50">
    <p class="mb-3 text-xs uppercase tracking-widest text-cyan-200">the shifting gate</p>
    <div data-t="gate" class="gap-3">
      <div class="h-12 min-w-24 grow rounded-xl bg-cyan-300/70"></div>
      <div class="h-12 min-w-24 grow rounded-xl bg-cyan-400/70"></div>
      <div class="h-12 min-w-24 grow rounded-xl bg-cyan-500/70"></div>
    </div>
  </div>
</div>`,
    targets: { panel: { label: 'Panel', value: '' }, gate: { label: 'Gate', value: '' } },
    goals: [
        { text: 'On a phone (375px), the stones stack in a column.', at: [375], test: c => c.css('gate', 'display') === 'flex' && c.css('gate', 'flex-direction') === 'column' },
        { text: 'From sm (640px) up, they stand in a row.', at: [700, 1300], test: c => c.css('gate', 'display') === 'flex' && c.css('gate', 'flex-direction') === 'row' },
        { text: 'The panel has 1.5rem (24px) padding on a phone, 2.25rem (36px) from sm up.', at: [375, 700], test: (c, size) => c.pad('panel').every(v => v === (size.w < 640 ? 24 : 36)) }
    ],
    runes: ['flex-row', 'p-9', 'mobile-first'],
    onSolve: ['mobile-first'],
    hints: [
        'Write the phone version without a prefix. Then add sm: versions for what changes on wider windows.',
        'Runes: flex flex-col sm:flex-row on the gate, p-6 sm:p-9 on the panel.'
    ],
    solution: { panel: 'p-6 sm:p-9', gate: 'flex flex-col sm:flex-row' }
});

// ----- The Forge -----
P.push({
    id: 'apply', island: 9, title: 'Forge a Rune: @apply', glyph: '@apply',
    story: 'Forge the brand class of the login page. The element already wears it; the class just has no CSS yet.',
    scene: `
<div class="flex h-full items-center justify-center bg-linear-to-b from-stone-900 to-black p-6">
  <div class="w-96 rounded-3xl bg-white p-8 shadow-2xl">
    <p data-t="brand" class="ember-brand">Kinetic Lyrics</p>
    <h1 class="text-3xl font-semibold tracking-tight">Welcome</h1>
  </div>
</div>`,
    targets: {},
    css: '.ember-brand {\n  \n}\n',
    inspect: ['ember-brand'],
    palette: [
        { text: '@apply', insert: '@apply |;' },
        'text-lg', 'mb-4', 'font-light', 'text-sm', 'tracking-tight', 'font-bold', 'mt-4', 'tracking-wide', 'text-accent-300', 'text-accent-700'
    ],
    goals: [
        { text: 'The brand is small (14px) and bold.', test: c => c.like('brand', 'text-sm font-bold', ['font-size', 'font-weight']) },
        { text: 'Its letters are slightly apart, in accent-700.', test: c => c.like('brand', 'text-sm tracking-wide text-accent-700', ['letter-spacing', 'color']) },
        { text: 'It has 1rem of space below it.', test: c => c.px('brand', 'margin-bottom') === 16 },
        { text: 'Forge it from utilities with @apply, not plain CSS.', test: c => /@apply\b/.test(c.cssText()) }
    ],
    runes: ['@apply'],
    hints: [
        'Inside the class, @apply followed by the utilities copies their CSS in.',
        '.ember-brand { @apply mb-4 text-sm font-bold tracking-wide text-accent-700; }'
    ],
    solution: { css: '.ember-brand {\n  @apply mb-4 text-sm font-bold tracking-wide text-accent-700;\n}\n' }
});

P.push({
    id: 'theme', island: 9, title: 'Recolor the World: @theme', glyph: '@theme',
    story: 'This banner uses an ember color that does not exist yet. Create it, and double the spacing step of the whole scene.',
    scene: `
<div class="grid h-full grid-cols-3 gap-4 bg-stone-950 p-6">
  <div data-t="ember" class="col-span-2 rounded-2xl border-4 border-ember-300 bg-ember-500 p-4 text-ember-100">
    <p class="text-lg font-bold">Ember banner</p>
    <p class="font-mono text-xs">bg-ember-500, text-ember-100, border-ember-300</p>
  </div>
  <div class="rounded-2xl bg-stone-800 text-xs text-stone-300"><div data-t="step" class="rounded-2xl bg-stone-700 p-4">p-4</div></div>
</div>`,
    targets: {},
    css: '@theme {\n  \n}\n',
    inspect: ['bg-ember-500', 'text-ember-100', 'border-ember-300', 'p-4'],
    palette: [
        { text: '--color-ember-500: #ea580c;', insert: '--color-ember-500: #ea580c;\n  ' },
        { text: '--ember-100: #ffedd5;', insert: '--ember-100: #ffedd5;\n  ' },
        { text: '--color-ember-100: #ffedd5;', insert: '--color-ember-100: #ffedd5;\n  ' },
        { text: '--spacing: 0.125rem;', insert: '--spacing: 0.125rem;\n  ' },
        { text: '--color-ember-300: #fdba74;', insert: '--color-ember-300: #fdba74;\n  ' },
        { text: '--color-ember: #fdba74;', insert: '--color-ember: #fdba74;\n  ' },
        { text: '--spacing: 0.5rem;', insert: '--spacing: 0.5rem;\n  ' }
    ],
    goals: [
        { text: 'bg-ember-500 paints the banner (any warm color you like).', test: c => c.rule('bg-ember-500') },
        { text: 'text-ember-100 colors its words.', test: c => c.rule('text-ember-100') },
        { text: 'border-ember-300 rims it.', test: c => c.rule('border-ember-300') },
        { text: 'Double the spacing step: p-4 becomes 2rem (32px).', test: c => c.px('step', 'padding-top') === 32 },
        { text: 'Do it all inside @theme.', test: c => /@theme\b/.test(c.cssText()) }
    ],
    runes: ['@theme', '--spacing', 'shades'],
    onSolve: ['shades'],
    hints: [
        'In @theme, a variable named --color-NAME-SHADE creates every color class for it. --spacing is the step every p-*, m-* and w-* multiplies.',
        '@theme { --color-ember-100: #ffedd5; --color-ember-300: #fdba74; --color-ember-500: #ea580c; --spacing: 0.5rem; }'
    ],
    solution: { css: '@theme {\n  --color-ember-100: #ffedd5;\n  --color-ember-300: #fdba74;\n  --color-ember-500: #ea580c;\n  --spacing: 0.5rem;\n}\n' }
});

P.push({
    id: 'layer', island: 9, title: 'Layers of Law: @layer', glyph: '@layer',
    story: 'The button wears stone-btn w-auto. The forged class says w-full. Right now the forged class wins. Change that.',
    scene: `
<div class="flex h-full flex-col items-start justify-center gap-4 bg-linear-to-b from-stone-800 to-stone-950 p-8 text-stone-200">
  <p class="text-xs">The button below wears <code class="rounded bg-white/10 px-1">class="stone-btn w-auto"</code>.</p>
  <div class="w-full rounded-xl bg-white/5 p-4"><button data-t="btn" class="stone-btn w-auto">Sign out</button></div>
</div>`,
    targets: {},
    css: '.stone-btn {\n  @apply w-full rounded-lg bg-accent-600 px-4 py-2.5 font-semibold text-white;\n}\n',
    inspect: ['stone-btn', 'w-auto'],
    palette: [
        { text: '@layer utilities { ... }', wrap: ['@layer utilities {', '}'], d: 'Wraps everything in the editor in this layer.' },
        { text: '@layer components { ... }', wrap: ['@layer components {', '}'], d: 'Wraps everything in the editor in this layer.' }
    ],
    goals: [
        { text: 'The button keeps its forged look: the accent-600 background.', test: c => c.like('btn', 'bg-accent-600', ['background-color']) },
        { text: 'The w-auto written on the button wins: it is only as wide as its words.', test: c => c.r('btn').width < 200 },
        { text: 'Make it happen with a cascade layer, the way auth.css does.', test: c => /@layer\s+components\b/.test(c.cssText()) }
    ],
    runes: ['@layer'],
    hints: [
        'CSS outside any layer beats every layer, so the forged class beats the utility. Inside the components layer, the utilities layer (w-auto) comes later and wins.',
        '@layer components { .stone-btn { @apply w-full rounded-lg bg-accent-600 px-4 py-2.5 font-semibold text-white; } }'
    ],
    solution: { css: '@layer components {\n  .stone-btn {\n    @apply w-full rounded-lg bg-accent-600 px-4 py-2.5 font-semibold text-white;\n  }\n}\n' }
});

P.push({
    id: 'variant', island: 9, title: 'Bend the Rules: @custom-variant', glyph: 'tall:',
    story: 'The signs already use a prefix called tall:, but Tailwind has never heard of it. Teach it: tall means 4:3 or taller.',
    view: 'shape', frame: { w: 900, h: 450 },
    scene: `
<div class="flex h-full flex-col items-center justify-center gap-4 bg-linear-to-b from-orange-950 to-stone-950 p-6 text-orange-100">
  <div data-t="tallSign" class="hidden rounded-xl bg-orange-500 px-4 py-2 font-bold text-white tall:block">The photo goes below the form</div>
  <div data-t="wideSign" class="rounded-xl bg-stone-700 px-4 py-2 font-bold tall:hidden">The photo goes beside the form</div>
</div>`,
    targets: {},
    css: '/* Teach Tailwind a new prefix called tall */\n',
    inspect: ['tall:block', 'tall:hidden'],
    palette: [
        { text: '@custom-variant tall (@media (width <= 640px));', insert: '@custom-variant tall (@media (width <= 640px));\n' },
        { text: '@custom-variant tall (@media (aspect-ratio <= 4/3));', insert: '@custom-variant tall (@media (aspect-ratio <= 4/3));\n' },
        { text: '@custom-variant tall (@media (aspect-ratio >= 4/3));', insert: '@custom-variant tall (@media (aspect-ratio >= 4/3));\n' },
        { text: '@custom-variant wide (@media (aspect-ratio <= 4/3));', insert: '@custom-variant wide (@media (aspect-ratio <= 4/3));\n' }
    ],
    goals: [
        { text: 'In a tall window (420 by 700), only the "below" sign shows.', at: [{ w: 420, h: 700 }], test: c => c.css('tallSign', 'display') === 'block' && c.css('wideSign', 'display') === 'none' },
        { text: 'In a wide window (1000 by 500), only the "beside" sign shows.', at: [{ w: 1000, h: 500 }], test: c => c.css('tallSign', 'display') === 'none' && c.css('wideSign', 'display') === 'block' },
        { text: 'Teach it with @custom-variant.', test: c => /@custom-variant\s+tall\b/.test(c.cssText()) }
    ],
    runes: ['@custom-variant'],
    hints: [
        '@custom-variant takes a name and a media query in brackets. Use aspect-ratio, like the photo-below variant of auth.css.',
        '@custom-variant tall (@media (aspect-ratio <= 4/3));'
    ],
    solution: { css: '@custom-variant tall (@media (aspect-ratio <= 4/3));\n' }
});

UF.PUZZLES = P;
UF.PUZZLE_BY_ID = Object.fromEntries(P.map(puzzle => [puzzle.id, puzzle]));
