// Neon Match: every pair is a typography class and a sign whose text is set WITH that class.
// text: what the sign says (kept short: a card is about 5rem wide on a phone); css: the one line shown on a match.
export const SIGNS = {
    'font-black': { text: 'Open late', css: 'font-weight: 900' },
    italic: { text: 'Noodles', css: 'font-style: italic' },
    uppercase: { text: 'hot ramen', css: 'text-transform: uppercase' },
    underline: { text: 'Arcade', css: 'text-decoration-line: underline' },
    'line-through': { text: 'Sold out', css: 'text-decoration-line: line-through' },
    'text-3xl': { text: 'Aa', css: 'font-size: 1.875rem (30px)' },

    'font-mono': { text: 'ticket 42', css: 'font-family: ui-monospace, monospace' },
    'tracking-widest': { text: 'spaced out', css: 'letter-spacing: 0.1em' },
    'text-center': { text: 'Bar open till late', css: 'text-align: center' },
    'leading-loose': { text: 'Two lines of rain', css: 'line-height: 2' },
    'text-xs': { text: 'small print', css: 'font-size: 0.75rem (12px)' },
    'font-thin': { text: 'Night bus', css: 'font-weight: 100' },
    overline: { text: 'Skyline', css: 'text-decoration-line: overline' },
    capitalize: { text: 'last train home', css: 'text-transform: capitalize (first letter of each word)' },

    truncate: { text: 'Open all night long', css: 'one line, cut off with an ellipsis (…)' },
    'line-clamp-2': { text: 'Rain falls on the neon city all night long', css: 'at most 2 lines, then an ellipsis (…)' },
    'text-right': { text: 'Exit this way', css: 'text-align: right' },
    'leading-none': { text: 'Lines packed tight', css: 'line-height: 1' },
    'tracking-tighter': { text: 'squeezed in', css: 'letter-spacing: -0.05em' },
    'font-serif': { text: 'Grand Hotel', css: 'font-family: ui-serif, Georgia, serif' },
    lowercase: { text: 'TOKYO BAR', css: 'text-transform: lowercase' }
};

// Three boards, four columns each. take: how many pairs come from each list (picked at random).
// seconds: the clock for that board. It only runs while signs can be flipped; when it runs out, the run is over.
export const BOARDS = [
    { pairs: 6, seconds: 55, from: [[6, ['font-black', 'italic', 'uppercase', 'underline', 'line-through', 'text-3xl']]] },
    { pairs: 8, seconds: 80, from: [[8, ['font-mono', 'tracking-widest', 'text-center', 'leading-loose', 'text-xs', 'font-thin', 'overline', 'capitalize']]] },
    {
        pairs: 10, seconds: 105, from: [
            [7, ['truncate', 'line-clamp-2', 'text-right', 'leading-none', 'tracking-tighter', 'font-serif', 'lowercase']],
            [3, ['font-black', 'italic', 'text-3xl', 'font-mono', 'text-center', 'leading-loose', 'overline']]
        ]
    }
];

// Stars: clearing all three boards is one; fewer moves earn the rest. A move is two flips, and a perfect memory
// needs about 39 of them for the 24 pairs.
export const STARS = { three: { moves: 46 }, two: { moves: 60 } };
// When the clock runs out, this many pairs found still counts as a pass (one star).
export const QUOTA = 16;
