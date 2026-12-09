// Tape Measure: ten rounds, each drawn from a small pool so a replay is not the same run.
// axis: x (drag the right edge), y (drag the bottom edge), xy (drag the corner of a square).
// cls is the class named in the prompt; base is what else the box has (shown in the hint); note explains the answer.
const scale = (prefix, numbers) => numbers.map(n => ({ cls: `${prefix}-${n}`, note: `${n} × 0.25rem = ${n / 4}rem` }));

export const ROUNDS = [
    { axis: 'x', title: 'Width', hint: 'Every step of the spacing scale is 0.25rem.', pool: scale('w', [16, 20, 24, 32]) },
    { axis: 'x', title: 'Width', hint: 'Divide the number by 4 to get rem.', pool: scale('w', [36, 40, 48]) },
    { axis: 'x', title: 'Width', hint: 'Bigger numbers, same rule: 0.25rem each.', pool: scale('w', [56, 64, 72]) },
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
        axis: 'x', title: 'Max width', hint: 'The box is w-full. This class caps how wide it gets.', pool: [
            { cls: 'max-w-xs', base: 'w-full', note: 'w-full, capped at 20rem' },
            { cls: 'max-w-2xs', base: 'w-full', note: 'w-full, capped at 18rem' },
            { cls: 'max-w-3xs', base: 'w-full', note: 'w-full, capped at 16rem' }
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
export const BANDS = { perfect: 0.04, good: 0.12, near: 0.25 };
export const POINTS = { perfect: 300, good: 150, near: 60 };
export const STARS = [800, 1500, 2200];
