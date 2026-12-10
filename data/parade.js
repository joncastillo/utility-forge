// Yamaboko Parade: the Gion festival procession. Six floats stand in the yard in the order they are written in the
// HTML; the street is a real flex container. The player calls the order they will march in.
// FLOATS: [name, lantern color classes]. Names are floats of the real Gion Matsuri.
export const FLOATS = [
    ['Naginata', 'bg-rose-600'], ['Kanko', 'bg-amber-500'], ['Tsuki', 'bg-sky-600'],
    ['Kikusui', 'bg-emerald-600'], ['Fune', 'bg-violet-600'], ['Iwato', 'bg-pink-600']
];

// street: classes on the flex container (flex is always there). count: how many floats take part.
// orders: { index of the float: its class }. read: how the street is read ('row' left to right, 'col' top to bottom,
// 'wrap' left to right then the next row down). why: shown after the call. time: seconds.
// A run plays one spec from each pool, in this order.
export const POOLS = [
    [
        { street: 'flex-row', count: 4, orders: {}, read: 'row', time: 14, why: 'flex-row with no order classes: the floats march in the order they are written.' },
        { street: 'flex-row-reverse', count: 4, orders: {}, read: 'row', time: 14, why: 'flex-row-reverse starts the row from the right, so the last float written stands on the left.' }
    ],
    [
        { street: 'flex-row', count: 4, orders: { 1: 'order-last' }, read: 'row', time: 16, why: 'order-last is order: 9999. That float goes to the end; the rest keep their written order.' },
        { street: 'flex-row', count: 4, orders: { 2: 'order-first' }, read: 'row', time: 16, why: 'order-first is order: -9999. That float jumps to the front; the rest keep their written order.' }
    ],
    [
        { street: 'flex-row', count: 5, orders: { 0: 'order-2' }, read: 'row', time: 18, why: 'Every float starts at order: 0. One float with order-2 is higher than all of them, so it marches last.' },
        { street: 'flex-row', count: 5, orders: { 1: 'order-1' }, read: 'row', time: 18, why: 'order-1 does not mean "first". The others are all order: 0, which is lower, so this float marches last.' }
    ],
    [
        { street: 'flex-row', count: 5, orders: { 3: '-order-1' }, read: 'row', time: 18, why: '-order-1 is order: -1, lower than the 0 everyone else has, so that float leads.' },
        { street: 'flex-row', count: 5, orders: { 4: '-order-1', 0: 'order-1' }, read: 'row', time: 20, why: 'Lowest order first: -1, then the three floats at 0 in written order, then 1.' }
    ],
    [
        { street: 'flex-col-reverse', count: 4, orders: {}, read: 'col', time: 16, why: 'flex-col-reverse stacks from the bottom up, so the last float written is at the top.' },
        { street: 'flex-col', count: 4, orders: { 0: 'order-last' }, read: 'col', time: 16, why: 'In a column the order runs top to bottom. order-last sends that float to the bottom.' }
    ],
    [
        { street: 'flex-row-reverse', count: 5, orders: { 2: 'order-first' }, read: 'row', time: 20, why: 'order-first puts the float at the start of the row, and flex-row-reverse starts the row on the right. So it stands rightmost.' },
        { street: 'flex-row-reverse', count: 5, orders: { 0: 'order-last' }, read: 'row', time: 20, why: 'order-last is the end of the row, and a reversed row ends on the left. So it stands leftmost.' }
    ],
    [
        { street: 'flex-row', count: 5, orders: { 0: 'order-3', 2: 'order-1', 4: 'order-2' }, read: 'row', time: 22, why: 'The two floats without a class are order: 0 and go first, in written order. Then 1, 2, 3.' },
        { street: 'flex-row', count: 5, orders: { 1: 'order-2', 3: 'order-2', 4: 'order-1' }, read: 'row', time: 22, why: 'The floats at 0 go first, then order-1, then the two with order-2 in the order they are written.' }
    ],
    [
        { street: 'flex-wrap w-48', count: 6, orders: { 5: 'order-first' }, read: 'wrap', time: 24, why: 'order moves the float before the wrapping happens: it leads row one and pushes everyone else along.' },
        { street: 'flex-wrap-reverse w-48', count: 6, orders: {}, read: 'wrap', time: 24, why: 'flex-wrap-reverse stacks the rows from the bottom: the first three floats are the bottom row. Inside a row the order is unchanged.' }
    ],
    [
        { street: 'flex-row-reverse flex-wrap-reverse w-48', count: 6, orders: { 0: 'order-last' }, read: 'wrap', time: 28, why: 'Both directions are reversed: rows fill from the right and stack from the bottom. The order-last float ends the last row, which is on top, at its left.' },
        { street: 'flex-row-reverse', count: 6, orders: { 1: 'order-first', 4: '-order-1', 2: 'order-last' }, read: 'row', time: 28, why: 'Sort by order (-9999, -1, 0, 0, 0, 9999), then read the reversed row from the right.' }
    ]
];

export const QUIPS = {
    right: ['The crowd roars.', 'Not a lantern out of place.', 'The festival committee bows.'],
    wrong: ['Two floats are stuck at the corner.', 'The crowd is confused. So is the committee.', 'A float is facing the wrong way down Shijo street.']
};
