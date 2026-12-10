// Neon Match: every board is one ladder of typography classes. The signs are lit: each shows the same words set
// with one class of the ladder. The player pairs every class with its sign, which means ranking the look-alikes.
// ladder: true when the classes run from least to most, so a wrong pair can be answered with "lighter" or "bigger".
// less / more: the words for that. css: the line shown when a pair is made.
export const BOARDS = [
    { title: 'Weight', seconds: 40, ladder: true, less: 'lighter', more: 'heavier', text: 'Open late', look: 'text-lg',
        signs: [['font-light', 'font-weight: 300'], ['font-normal', 'font-weight: 400'], ['font-semibold', 'font-weight: 600'], ['font-black', 'font-weight: 900']] },
    { title: 'Size', seconds: 45, ladder: true, less: 'smaller', more: 'bigger', text: 'Aa Bb', look: 'font-semibold',
        signs: [['text-xs', '0.75rem (12px)'], ['text-sm', '0.875rem (14px)'], ['text-base', '1rem (16px)'], ['text-lg', '1.125rem (18px)'], ['text-xl', '1.25rem (20px)'], ['text-2xl', '1.5rem (24px)']] },
    { title: 'Letter spacing', seconds: 50, ladder: true, less: 'tighter', more: 'wider', text: 'ARCADE', look: 'text-base font-bold',
        signs: [['tracking-tighter', '-0.05em'], ['tracking-tight', '-0.025em'], ['tracking-normal', '0'], ['tracking-wide', '0.025em'], ['tracking-wider', '0.05em'], ['tracking-widest', '0.1em']] },
    { title: 'Line height', seconds: 50, ladder: true, less: 'tighter', more: 'looser', text: 'Rain on<br>neon<br>signs', look: 'text-sm font-semibold',
        signs: [['leading-none', 'line-height: 1'], ['leading-tight', '1.25'], ['leading-snug', '1.375'], ['leading-normal', '1.5'], ['leading-relaxed', '1.625'], ['leading-loose', '2']] },
    { title: 'Look-alikes', seconds: 55, text: 'last train home to namba tonight', look: 'text-sm font-semibold',
        signs: [['capitalize', 'first letter of each word raised'], ['uppercase', 'every letter a capital'], ['underline', 'a line under the text'], ['overline', 'a line above the text'], ['line-through', 'a line through the middle'], ['truncate', 'one line, cut with an ellipsis'], ['line-clamp-2', 'two lines, then an ellipsis'], ['italic', 'slanted']] }
];
export const LIVES = 4;
