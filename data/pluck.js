// Class Barber: the customers. Each one brings a real element; every class on it is a hair on the creature's head.
// html: the markup shown beside the head (a 300px-wide stage); {c} is replaced by the hairs still on the element
//       marked data-t. shown: classes the element always has and that matter for the answer (printed greyed out).
// hairs: c the class, dead true when plucking it changes NOTHING you can see, why one line (shown after a pluck).
//        twin: another hair that does the very same thing; either may go, never both.
// The game never trusts `dead`: it measures every box in the stage with and without each class and compares
// (see measureRound in src/games/pluck.js), and logs console.error when this file disagrees with the browser.
// clock: seconds for the round (0 = no clock).
const LOOK = 'rounded-xl bg-neon-cyan/15 outline-2 outline-neon-cyan/70';
const BAR = 'h-8 rounded-md';
const WALL = '<div class="h-5 rounded bg-white/20"></div>';

export const ROUNDS = [
    {
        id: 'first', title: 'A light trim', clock: 0, shown: '', kids: 1,
        say: 'Just a trim. Dead ends ONLY.',
        html: `${WALL}<div data-t class="{c} ${LOOK}"><div class="${BAR} bg-neon-cyan"></div></div>${WALL}`,
        hairs: [
            { c: 'p-4', why: 'p-4 is 16px of padding between the edge of the box and the bar inside.' },
            { c: 'gap-4', dead: true, why: 'gap only works in a flex or grid container. This box is a plain block.' },
            { c: 'mt-3', why: 'mt-3 is the 12px of space above the box.' }
        ]
    },
    {
        id: 'override', title: 'Split ends', clock: 0, shown: '', kids: 1,
        say: 'Careful. I am attached to most of these.',
        html: `<div data-t class="{c} ${LOOK}"><div class="${BAR} bg-neon-gold"></div></div>`,
        hairs: [
            { c: 'px-6', why: 'px-6 is the 24px of padding on the left and right.' },
            { c: 'p-2', dead: true, why: 'px-6 and py-4 set all four sides between them, so p-2 never shows.' },
            { c: 'space-x-4', dead: true, why: 'space-x puts margin between children. One child has no "between".' },
            { c: 'py-4', why: 'py-4 is the 16px of padding on the top and bottom.' }
        ]
    },
    {
        id: 'center', title: 'Centre parting', clock: 30, shown: 'w-40', kids: 1,
        say: 'Touch my centre parting and we are done.',
        html: `${WALL}<div data-t class="{c} w-40 ${LOOK}"><div class="${BAR} bg-neon-pink"></div></div>`,
        hairs: [
            { c: 'm-0', dead: true, why: 'A div has no margin to begin with, and mx-auto and mt-2 set their own sides after it.' },
            { c: 'mx-auto', why: 'mx-auto shares the leftover width between left and right: that is what centres the box.' },
            { c: 'py-3', dead: true, why: 'p-3 already puts the same 12px on the top and bottom.' },
            { c: 'mt-2', why: 'mt-2 is the 8px of space above the box.' },
            { c: 'p-3', why: 'p-3 is the padding on all four sides. py-3 only repeats two of them.' }
        ]
    },
    {
        id: 'column', title: 'The stack', clock: 28, shown: 'flex flex-col', kids: 3,
        say: 'Faster. I have a meeting. With a pillow.',
        html: `${WALL}<div data-t class="{c} flex flex-col ${LOOK}"><div class="h-6 rounded-md bg-neon-lime"></div><div class="h-6 rounded-md bg-neon-lime"></div><div class="h-6 rounded-md bg-neon-lime"></div></div>`,
        hairs: [
            { c: 'gap-x-8', dead: true, why: 'gap-x is the space between columns. flex-col stacks everything in one column.' },
            { c: 'p-3', why: 'p-3 is the 12px of padding on all four sides.' },
            { c: '-mt-2', why: 'A minus pulls: -mt-2 moves the box up 8px, over its neighbour.' },
            { c: 'mx-auto', dead: true, why: 'With no width the box already fills the row. There is no leftover space for auto margins to share.' },
            { c: 'gap-3', why: 'gap-3 is the 12px between the stacked children.' },
            { c: 'pl-3', dead: true, why: 'p-3 already puts the same 12px on the left.' }
        ]
    },
    {
        id: 'row', title: 'The row', clock: 28, shown: 'flex', kids: 3,
        say: 'You call those fingers? I have seen gentler crabs.',
        html: `<div data-t class="{c} flex ${LOOK}"><div class="h-9 flex-1 rounded-md bg-neon-violet"></div><div class="h-9 flex-1 rounded-md bg-neon-violet"></div><div class="h-9 flex-1 rounded-md bg-neon-violet"></div></div>`,
        hairs: [
            { c: 'py-2', why: 'py-2 is the 8px of padding on the top and bottom. Without it p-1 would show there.' },
            { c: 'gap-y-8', dead: true, why: 'gap-y is the space between rows. Nothing wraps here: there is one row.' },
            { c: 'p-1', dead: true, why: 'px-4 and py-2 set all four sides between them, so p-1 never shows.' },
            { c: 'gap-4', why: 'gap-4 is the 16px between the children in the row.' },
            { c: 'ps-4', dead: true, why: 'ps-4 is the start side: the left, here. px-4 already puts 16px there.' },
            { c: 'scroll-mt-8', dead: true, why: 'scroll-mt only matters when the browser scrolls to this element. Nothing on screen moves.' },
            { c: 'px-4', why: 'px-4 is the 16px of padding on the left and right.' }
        ]
    },
    {
        id: 'twins', title: 'The twins', clock: 30, shown: 'w-44', kids: 2,
        say: 'Two of these are twins. Take one. ONE.',
        html: `${WALL}<div data-t class="{c} w-44 ${LOOK}"><div class="h-6 rounded-md bg-neon-gold"></div><div class="h-6 rounded-md bg-neon-gold"></div></div>`,
        hairs: [
            { c: 'p-4', dead: true, twin: 'p-[1rem]', why: 'p-4 and p-[1rem] are the same 16px. One of the twins is enough.' },
            { c: 'space-y-3', why: 'space-y-3 is the 12px of margin between the two stacked children.' },
            { c: 'me-0', dead: true, why: 'The margin at the end of the line is 0 already. me-0 resets nothing.' },
            { c: 'pb-8', why: 'pb-8 makes the bottom padding 32px, on top of what p-4 gives the other sides.' },
            { c: 'gap-2', dead: true, why: 'gap only works in a flex or grid container. This box is a plain block.' },
            { c: 'ms-auto', why: 'ms-auto takes all the leftover width as margin at the start: the box sits on the right.' },
            { c: 'p-[1rem]', dead: true, twin: 'p-4', why: 'p-[1rem] and p-4 are the same 16px. One of the twins is enough.' },
            { c: '-mt-2', why: 'A minus pulls: -mt-2 moves the box up 8px, over its neighbour.' }
        ]
    }
];

// What the creature says.
export const LINES = {
    good: ['Hmph. Did not need that one.', '...fine.', 'Lighter already.', 'Was that even mine?', 'Acceptable.', 'Do not get cocky.'],
    bad: ['OW! That one was LOAD-BEARING!', 'I NEEDED that!', 'My layout! My beautiful layout!', 'That is coming out of your tip.', 'Do you pluck with your EYES closed?'],
    weak: ['Is that all you have got?', 'Pull it like you mean it.', 'That tickled.'],
    done: ['Not bad. For an amateur.', 'I can feel the breeze.', 'Next customer. Same head.', 'Clean. I hate that I like it.'],
    late: ['Too slow! I am growing them back out of spite.', 'Time is up. So is my patience.']
};
