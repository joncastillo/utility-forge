// Redline: the specs. A designer's mockup with its spacing measured in pixels; the player dials the classes.
// The three drums spell one class between them: kind + side + amount.
export const KINDS = ['p', 'm', '-m', 'gap', 'space'];
export const SIDES = ['', 'x', 'y', 't', 'r', 'b', 'l'];
export const AMOUNTS = ['0', 'px', '0.5', '1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '7', '8', '9', '10', '11', '12', '14', '16', '20', 'auto'];

// html: the component, drawn twice (the spec and the player's build). The element marked data-t gets the classes.
//       It carries no spacing of its own, so every redline on it comes from the answer.
// say:  the designer's note. The numbers are on the redlines, not here.
// answers: one is picked per run. Any classes that put every box in the same place count as right.
// time: seconds on the clock (a first play gets more).
const BOX = 'rounded-xl bg-neon-cyan/15 outline-2 outline-neon-cyan/60';
const TILE = 'size-10 shrink-0 rounded-lg';
const BAR = '<div class="h-5 rounded bg-white/25"></div>';
const tiles = (count, color) => Array.from({ length: count }, () => `<div class="${TILE} ${color}"></div>`).join('');

// A run plays one spec from each pool, in this order.
export const POOLS = [
    [
        { say: 'Same breathing room on all four sides.', time: 18,
            html: `<div data-t class="w-fit ${BOX}"><div class="h-10 w-28 rounded-lg bg-neon-cyan"></div></div>`,
            answers: [['p-4'], ['p-6'], ['p-3'], ['p-5']] }
    ],
    [
        { say: 'Space between the icons only. Nothing on the outside.', time: 18,
            html: `<div data-t class="flex w-fit">${tiles(3, 'bg-neon-pink')}</div>`,
            answers: [['gap-2'], ['gap-4'], ['gap-6'], ['gap-3']] }
    ],
    [
        { say: 'Push the card down, away from the header bar.', time: 18,
            html: `${BAR}<div data-t class="h-12 w-40 rounded-xl bg-neon-gold/80"></div>`,
            answers: [['mt-4'], ['mt-6'], ['mt-8'], ['mt-2']] },
        { say: 'Space under the green bar, before the next block.', time: 18,
            html: '<div data-t class="h-10 rounded-lg bg-neon-lime/80"></div><div class="h-10 rounded-lg bg-white/25"></div>',
            answers: [['mb-4'], ['mb-6'], ['mb-3']] },
        { say: 'Indent the reply under the comment.', time: 18,
            html: '<div class="h-9 rounded-lg bg-white/25"></div><div class="h-2"></div><div data-t class="h-9 rounded-lg bg-neon-violet/80"></div>',
            answers: [['ml-8'], ['ml-12'], ['ml-6']] }
    ],
    [
        { say: 'Wider, left and right only. The height is already right.', time: 18,
            html: '<button data-t class="rounded-full bg-neon-pink leading-[3rem] font-black text-void-950">Buy now</button>',
            answers: [['px-6'], ['px-8'], ['px-10'], ['px-5']] },
        { say: 'Leave room for the search icon. Left side only.', time: 18,
            html: '<div data-t class="w-56 rounded-xl bg-white/10 leading-[2.75rem] text-slate-200 outline-2 outline-white/25">Search the city</div>',
            answers: [['pl-10'], ['pl-12'], ['pl-8']] },
        { say: 'Extra room under the title. Only under it.', time: 18,
            html: `<div data-t class="w-48 ${BOX}"><div class="h-8 rounded-lg bg-neon-cyan"></div></div>`,
            answers: [['pb-8'], ['pb-6'], ['pb-10']] }
    ],
    [
        { say: 'A proper button: one number sideways, another up and down.', time: 26, slots: 2,
            html: '<button data-t class="rounded-xl bg-neon-cyan leading-none font-black text-void-950">Save changes</button>',
            answers: [['px-6', 'py-3'], ['px-5', 'py-2.5'], ['px-4', 'py-2'], ['px-8', 'py-4']] }
    ],
    [
        { say: 'Not on the 4px grid this time. Halves exist.', time: 20,
            html: `<div data-t class="flex w-fit">${tiles(4, 'bg-neon-lime')}</div>`,
            answers: [['gap-2.5'], ['gap-1.5'], ['gap-3.5']] },
        { say: 'Not on the 4px grid this time. Halves exist.', time: 20,
            html: `<div data-t class="w-fit ${BOX}"><div class="h-10 w-28 rounded-lg bg-neon-cyan"></div></div>`,
            answers: [['p-2.5'], ['p-3.5'], ['p-1.5']] }
    ],
    [
        { say: 'Wide gutters between the columns, tight between the rows.', time: 26, slots: 2,
            html: `<div data-t class="grid w-fit grid-cols-3">${tiles(6, 'bg-neon-gold')}</div>`,
            answers: [['gap-x-8', 'gap-y-2'], ['gap-x-6', 'gap-y-3'], ['gap-x-10', 'gap-y-4']] },
        { say: 'Tight between the columns, airy between the rows.', time: 26, slots: 2,
            html: `<div data-t class="grid w-fit grid-cols-3">${tiles(6, 'bg-neon-gold')}</div>`,
            answers: [['gap-x-2', 'gap-y-6'], ['gap-x-3', 'gap-y-8']] }
    ],
    [
        { say: 'Dead centre, whatever the screen width. No fixed number.', time: 20,
            html: `${BAR}<div class="h-2"></div><div data-t class="h-12 w-32 rounded-xl bg-neon-violet/80"></div>`,
            answers: [['mx-auto']] },
        { say: 'Hard against the right edge. No fixed number.', time: 20,
            html: `${BAR}<div class="h-2"></div><div data-t class="h-12 w-32 rounded-xl bg-neon-violet/80"></div>`,
            answers: [['ml-auto']] },
        { say: 'The button sticks to the bottom of the card, however tall the card gets.', time: 20,
            html: '<div class="flex h-24 w-40 flex-col rounded-xl bg-white/10 p-2 outline-2 outline-white/20"><div class="h-5 rounded bg-white/30"></div><button data-t class="h-9 rounded-lg bg-neon-lime font-bold text-void-950">Buy</button></div>',
            answers: [['mt-auto']] }
    ],
    [
        { say: 'The avatar overlaps the banner. Pull it up.', time: 22,
            html: '<div class="h-14 rounded-xl bg-linear-to-r from-neon-pink to-neon-violet"></div><div class="pl-4"><div data-t class="size-14 rounded-full bg-neon-gold outline-4 outline-void-950"></div></div>',
            answers: [['-mt-6'], ['-mt-4'], ['-mt-8']] },
        { say: 'Even space between the rows. Careful: this list is a plain block, not flex or grid.', time: 22,
            html: '<ul data-t class="w-44"><li class="h-6 rounded-md bg-neon-cyan/70"></li><li class="h-6 rounded-md bg-neon-cyan/70"></li><li class="h-6 rounded-md bg-neon-cyan/70"></li></ul>',
            answers: [['space-y-3'], ['space-y-2'], ['space-y-4']] },
        { say: 'A hairline of gradient around the card. One pixel, exactly.', time: 22,
            html: '<div data-t class="w-fit rounded-xl bg-linear-to-r from-neon-pink to-neon-cyan"><div class="rounded-[11px] bg-void-900 px-5 py-3 font-bold text-white">Gradient border</div></div>',
            answers: [['p-px']] }
    ],
    [
        { say: 'Centred, and pushed down from the bar.', time: 28, slots: 2,
            html: `${BAR}<div data-t class="h-12 w-32 rounded-xl bg-neon-pink/80"></div>`,
            answers: [['mx-auto', 'mt-8'], ['mx-auto', 'mt-6'], ['mx-auto', 'mt-4']] },
        { say: 'Centre the avatar on the banner, half over its edge.', time: 28, slots: 2,
            html: '<div class="h-14 rounded-xl bg-linear-to-r from-neon-cyan to-neon-violet"></div><div data-t class="size-14 rounded-full bg-neon-gold outline-4 outline-void-950"></div>',
            answers: [['mx-auto', '-mt-7'], ['mx-auto', '-mt-5']] },
        { say: 'Tall and narrow: lots of room top and bottom, a sliver at the sides.', time: 28, slots: 2,
            html: `<div data-t class="w-fit ${BOX}"><div class="h-8 w-24 rounded-lg bg-neon-cyan"></div></div>`,
            answers: [['px-1.5', 'py-8'], ['px-2.5', 'py-6'], ['px-0.5', 'py-7']] }
    ]
];

export const QUIPS = {
    exact: ['Pixel perfect. The designer nods.', 'Signed off without a single comment.', 'The designer zooms to 800% and finds nothing.', 'Approved. Nobody even opened the inspector.'],
    miss: ['The designer zooms to 800%. "Hmm."', '"It feels off." It is off.', 'A new comment appears on the mockup.', 'The designer sends a screenshot with a red circle.'],
    slow: ['Standup started. You shipped what you had.', 'Too slow: the designer shipped a comment instead.']
};
