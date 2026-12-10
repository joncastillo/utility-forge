// Tape Measure: ten rounds, each drawn from a small pool so a replay is not the same run.
// axis: x (drag the right edge), y (drag the bottom edge), xy (drag the corner of a square).
// cls is the class named in the prompt; base is what else the box has (shown in the hint); note explains the answer.
const scale = (prefix, numbers) => numbers.map(n => ({ cls: `${prefix}-${n}`, note: `${n} × 0.25rem = ${n / 4}rem` }));

export const ROUNDS = [
    { axis: 'x', title: 'Width', hint: 'Every step of the spacing scale is 0.25rem.', pool: scale('w', [16, 20, 24, 32]) },
    { axis: 'x', title: 'Width', hint: 'Divide the number by 4 to get rem.', pool: scale('w', [36, 44, 52]) },
    {
        axis: 'x', title: 'Named size', hint: 'The container scale: 3xs is 16rem and each name up to xs adds 2rem.', pool: [
            { cls: 'w-3xs', note: '3xs on the container scale is 16rem' },
            { cls: 'w-2xs', note: '2xs on the container scale is 18rem' },
            { cls: 'w-xs', note: 'xs on the container scale is 20rem' }
        ]
    },
    {
        axis: 'x', title: 'Fraction', hint: 'A fraction is a share of the frame, not a fixed size.', pool: [
            { cls: 'w-1/2', note: '50% of the frame' },
            { cls: 'w-1/3', note: '33.33% of the frame' }
        ]
    },
    {
        axis: 'x', title: 'Fraction', hint: 'A share of the frame: it grows when the frame does.', pool: [
            { cls: 'w-2/3', note: '66.67% of the frame' },
            { cls: 'w-3/4', note: '75% of the frame' },
            { cls: 'w-1/4', note: '25% of the frame' },
            { cls: 'w-2/5', note: '40% of the frame' }
        ]
    },
    {
        axis: 'x', title: 'Max width', hint: 'Width and cap together: the smaller one wins.', pool: [
            { cls: 'max-w-xs', base: 'w-full', note: 'w-full, capped at 20rem' },
            { cls: 'max-w-2xs', base: 'w-full', note: 'w-full, capped at 18rem' },
            { cls: 'max-w-3xs', base: 'w-full', note: 'w-full, capped at 16rem' },
            { cls: 'max-w-40', base: 'w-64', note: 'w-64 wants 16rem, the cap is 40 × 0.25rem = 10rem: the smaller one wins' },
            { cls: 'max-w-56', base: 'w-72', note: 'w-72 wants 18rem, the cap is 56 × 0.25rem = 14rem: the smaller one wins' }
        ]
    },
    { axis: 'y', title: 'Height', hint: 'Heights use the same scale as widths.', pool: scale('h', [16, 20, 24, 32]) },
    {
        axis: 'y', title: 'Fraction', hint: 'A share of the height of the frame.', pool: [
            { cls: 'h-1/2', note: '50% of the frame' },
            { cls: 'h-1/3', note: '33.33% of the frame' },
            { cls: 'h-3/4', note: '75% of the frame' }
        ]
    },
    { axis: 'xy', title: 'Size', hint: 'size-* sets width and height at once.', pool: scale('size', [16, 20, 28, 32]) },
    {
        axis: 'y', title: 'Min height', hint: 'The box is only h-4. This class sets a floor under it.', pool: [
            { cls: 'min-h-24', base: 'h-4', note: 'h-4 wants 1rem, the floor is 24 × 0.25rem = 6rem' },
            { cls: 'min-h-32', base: 'h-4', note: 'h-4 wants 1rem, the floor is 32 × 0.25rem = 8rem' },
            { cls: 'min-h-40', base: 'h-4', note: 'h-4 wants 1rem, the floor is 40 × 0.25rem = 10rem' }
        ]
    }
];

// Closeness bands: share of the true size you may be off by.
// With the ruler on screen the bands are tight: a miss is a wrong sum, not a shaky hand.
export const BANDS = { perfect: 0.02, good: 0.06, near: 0.12 };
export const POINTS = { perfect: 300, good: 150, near: 60 };
export const STARS = [800, 1500, 2200];
