// Pin the Daruma: a WANTED poster of Boss Duck hangs on a wall. A sticker of Daruma-san is about to go on with
// position classes; four dashed outlines show where it might land. One is real, three are near misses, and all
// four are measured from real elements.
// cls: the sticker's classes (it is always absolute). rel: whether the poster has `relative` (default true).
// tape: the sticker has no fixed size (a strip of tape), so insets can stretch it.
// wrong: the near misses, each { cls, rel } (rel defaults to the round's). why: shown after the call.
export const ROUNDS = [
    { cls: 'top-0 left-0', wrong: [{ cls: 'top-0 right-0' }, { cls: 'bottom-0 left-0' }, { cls: 'bottom-0 right-0' }], time: 14,
        why: 'top-0 left-0: its top edge on the poster\'s top edge, its left edge on the left edge. Inside the corner.' },
    { cls: 'right-2 bottom-2', wrong: [{ cls: 'top-2 right-2' }, { cls: 'bottom-2 left-2' }, { cls: 'right-8 bottom-8' }], time: 14,
        why: 'right-2 bottom-2: 8px in from the right edge and 8px up from the bottom edge.' },
    { cls: '-top-4 -right-4', wrong: [{ cls: 'top-4 right-4' }, { cls: '-top-4 -left-4' }, { cls: 'top-0 right-0' }], time: 15,
        why: 'A negative inset pushes it OUT past the edge: 16px above the top and 16px beyond the right. The notification badge.' },
    { cls: 'top-1/2 left-1/2', wrong: [{ cls: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2' }, { cls: 'top-0 left-1/2' }, { cls: 'top-1/2 left-0' }], time: 16,
        why: 'top-1/2 left-1/2 puts its TOP LEFT CORNER at the centre, so the sticker hangs down and to the right. Not centred yet.' },
    { cls: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2', wrong: [{ cls: 'top-1/2 left-1/2' }, { cls: 'top-1/2 left-1/2 -translate-x-1/2' }, { cls: 'top-0 left-1/2 -translate-x-1/2' }], time: 16,
        why: 'The two translates pull it back by half of its own size. Now its centre is on the poster\'s centre.' },
    { cls: 'inset-x-0 bottom-0', tape: true, wrong: [{ cls: 'bottom-0 left-0' }, { cls: 'inset-y-0 right-0' }, { cls: 'inset-x-0 top-0' }], time: 16,
        why: 'inset-x-0 is left-0 AND right-0. With no width of its own, the tape stretches between them: a bar along the bottom.' },
    { cls: 'top-0 right-0', rel: false, wrong: [{ cls: 'top-0 right-0', rel: true }, { cls: 'top-0 left-0' }, { cls: 'right-0 bottom-0' }], time: 18,
        why: 'The poster has no relative, so absolute looks further up for a positioned parent and finds the WALL. The classic bug.' },
    { cls: 'inset-0 m-auto', wrong: [{ cls: 'inset-0' }, { cls: 'right-0 bottom-0' }, { cls: 'top-1/2 left-1/2' }], time: 16,
        why: 'inset-0 pins all four sides; the sticker has a fixed size, so m-auto shares out the spare room evenly. Dead centre.' },
    { cls: 'top-0 right-full', wrong: [{ cls: 'top-0 left-full' }, { cls: 'top-0 right-0' }, { cls: 'top-0 left-0' }], time: 16,
        why: 'right-full: its right edge is a full poster-width away from the poster\'s right edge. So it sits just outside, on the left.' },
    { cls: 'top-full left-1/2 mt-2 -translate-x-1/2', wrong: [{ cls: 'bottom-full left-1/2 mb-2 -translate-x-1/2' }, { cls: 'top-full left-0 mt-2' }, { cls: 'bottom-0 left-1/2 -translate-x-1/2' }], time: 18,
        why: 'top-full starts it just below the poster, mt-2 adds a gap, and left-1/2 with the translate centres it. A tooltip.' }
];

export const QUIPS = {
    right: ['Boss Duck has not noticed. Yet.', 'A clean slap.', 'Daruma-san sticks the landing.'],
    wrong: ['Daruma-san is now stuck to the wrong thing.', 'That sticker is on the wall. The duck is laughing.', 'Close. Stickers do not accept "close".']
};
