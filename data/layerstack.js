// Layer Stack: each level is a set of sign cards in a 300 x 168 stage.
// card: id, label, tone, size (fixed look), base (classes the card always has, shown greyed out),
//       start (classes the player's card begins with), target (classes that make the target picture),
//       parent (id of the card it sits inside), locked (cannot be selected).
// palette: the class chips on offer. par: the fewest taps that solve it.
// atomic: static cards are painted as one piece each (isolation), so overlapping static cards look like stacked signs.
export const LEVELS = [
    {
        id: 'forward',
        title: 'Bring it forward',
        goal: 'RAMEN was hung first, so it sits at the back. Put it on top.',
        lesson: 'With no z-index, the element that comes later in the HTML paints on top. A higher z-index beats that order.',
        nochange: 'That did not change what you see. Which sign has to move to the front?',
        par: 1,
        palette: ['z-0', 'z-10', 'z-20', '-z-10'],
        cards: [
            { id: 'ramen', label: 'RAMEN', tone: 'pink', size: 'w-32 h-20', base: 'absolute left-4 top-3', target: 'z-10' },
            { id: 'bar', label: 'BAR', tone: 'cyan', size: 'w-32 h-20', base: 'absolute left-20 top-10', target: '' },
            { id: 'hotel', label: 'HOTEL', tone: 'gold', size: 'w-32 h-20', base: 'absolute left-36 top-16', target: '' }
        ]
    },
    {
        id: 'tie',
        title: 'A tie',
        goal: 'Only z-10 is in stock. Get HOTEL on top, RAMEN in the middle, BAR at the back.',
        lesson: 'When two elements have the same z-index, the one that comes later in the HTML wins the tie.',
        nochange: 'Same z-index on both: the later sibling still wins. Who else needs lifting?',
        par: 2,
        palette: ['z-0', 'z-10'],
        cards: [
            { id: 'ramen', label: 'RAMEN', tone: 'pink', size: 'w-32 h-20', base: 'absolute left-4 top-3', target: 'z-10' },
            { id: 'bar', label: 'BAR', tone: 'cyan', size: 'w-32 h-20', base: 'absolute left-14 top-9', target: '' },
            { id: 'hotel', label: 'HOTEL', tone: 'gold', size: 'w-32 h-20', base: 'absolute left-24 top-15', target: 'z-10' }
        ]
    },
    {
        id: 'static',
        title: 'The z-index trap',
        goal: 'These signs are not positioned: they overlap with negative margins. Put BAR on top.',
        lesson: 'z-index is ignored on a static element. Add relative (or absolute, fixed, sticky) and it starts to count.',
        nochange: 'Nothing moved: z-index is ignored while the sign is static. It needs a position class.',
        par: 2,
        atomic: true,
        palette: ['z-10', 'z-20', 'relative', 'absolute'],
        cards: [
            { id: 'ramen', label: 'RAMEN', tone: 'pink', size: 'w-32 h-20', base: 'ml-4 mt-3', target: '' },
            { id: 'bar', label: 'BAR', tone: 'cyan', size: 'w-32 h-20', base: 'ml-14 -mt-14', target: 'relative z-10' },
            { id: 'hotel', label: 'HOTEL', tone: 'gold', size: 'w-32 h-20', base: 'ml-24 -mt-14', target: '' }
        ]
    },
    {
        id: 'pin',
        title: 'Pin them',
        goal: 'Pin NEW to the top right corner and stretch OPEN 24H along the bottom edge.',
        lesson: 'absolute lifts an element out of the flow; top, right, bottom and left pin it to the nearest positioned parent. inset-x-0 is left-0 plus right-0.',
        nochange: 'No change: top, right, bottom and left only work once the sign is absolute (or relative).',
        par: 6,
        palette: ['relative', 'absolute', 'top-0', 'right-0', 'bottom-0', 'left-0', 'inset-0', 'inset-x-0', 'z-10'],
        cards: [
            { id: 'new', label: 'NEW', tone: 'gold', size: 'w-20 h-10', base: '', target: 'absolute top-0 right-0' },
            { id: 'open', label: 'OPEN 24H', tone: 'cyan', size: 'h-9', base: '', target: 'absolute inset-x-0 bottom-0' },
            { id: 'ramen', label: 'RAMEN', tone: 'pink', size: 'w-48 h-32', base: 'mx-auto mt-5', target: '' }
        ]
    },
    {
        id: 'cover',
        title: 'Rain on the glass',
        goal: 'Stretch RAIN GLASS over the whole window, above HOTEL but behind OPEN.',
        lesson: 'inset-0 pins all four edges, so an absolute element fills its parent. Then z-index decides what the sheet covers.',
        nochange: 'No visible change. The glass has to fill the window, and one sign has to sit above it.',
        par: 3,
        palette: ['inset-0', 'inset-x-0', 'top-0', 'bottom-0', 'z-10', 'z-20', 'z-30'],
        cards: [
            { id: 'glass', label: 'RAIN GLASS', tone: 'glass', size: 'px-3 py-2', labelClass: 'self-end justify-self-start text-xs', base: 'absolute', target: 'inset-0 z-10' },
            { id: 'hotel', label: 'HOTEL', tone: 'violet', size: 'w-36 h-24', base: 'absolute left-5 top-4', target: '' },
            { id: 'open', label: 'OPEN', tone: 'lime', size: 'w-28 h-16', base: 'absolute right-5 bottom-4', target: 'z-20' }
        ]
    },
    {
        id: 'isolate',
        title: 'No escape',
        goal: 'The 50% OFF tag has z-50 and is bolted to MENU. SOLD OUT must cover it anyway, and SOLD OUT cannot go higher than z-40.',
        lesson: 'isolate (or any z-index on a positioned parent) starts a new stacking context. A child can never climb out of its parent\'s context, whatever its z-index.',
        nochange: 'Still under the tag: z-50 beats anything SOLD OUT can get. Trap the tag inside its parent instead.',
        par: 1,
        palette: ['isolate', 'z-0', 'z-10', 'z-20', 'z-40'],
        cards: [
            { id: 'menu', label: 'MENU', tone: 'cyan', size: 'w-36 h-24', base: 'absolute left-4 top-6', target: 'isolate' },
            { id: 'tag', label: '50% OFF', tone: 'gold', size: 'w-24 h-10', base: 'absolute -right-10 top-10 z-50', target: '', parent: 'menu', locked: true },
            { id: 'sold', label: 'SOLD OUT', tone: 'pink', size: 'w-32 h-20', base: 'absolute left-36 top-12', start: 'z-10', target: 'z-10' }
        ]
    }
];
