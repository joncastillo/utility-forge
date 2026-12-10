// Spot the Diff: signs from the district. The DESIGN is drawn with each line's classes; the BUILD swaps a few of
// them for a near miss. The player finds the line, names the wrong class and picks the right one.

// Classes that set the same thing, in order. A fix is chosen among the neighbours of the right answer.
export const FAMILIES = [
    ['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl', 'text-4xl'],
    ['font-light', 'font-normal', 'font-semibold', 'font-bold', 'font-black'],
    ['tracking-tighter', 'tracking-tight', 'tracking-normal', 'tracking-wide', 'tracking-wider', 'tracking-widest'],
    ['leading-none', 'leading-tight', 'leading-snug', 'leading-normal', 'leading-relaxed', 'leading-loose'],
    ['text-left', 'text-center', 'text-right', 'text-justify'],
    ['normal-case', 'capitalize', 'uppercase', 'lowercase'],
    ['no-underline', 'underline', 'overline', 'line-through'],
    ['not-italic', 'italic'],
    ['font-sans', 'font-serif', 'font-mono'],
    ['decoration-solid', 'decoration-double', 'decoration-dotted', 'decoration-dashed', 'decoration-wavy'],
    ['truncate', 'line-clamp-2', 'line-clamp-3', 'text-nowrap'],
    ['list-none', 'list-disc', 'list-decimal'],
    ['normal-nums', 'tabular-nums']
];

// What each class does, shown when it is picked.
export const CSS = {
    'text-xs': '0.75rem (12px)', 'text-sm': '0.875rem (14px)', 'text-base': '1rem (16px)', 'text-lg': '1.125rem (18px)', 'text-xl': '1.25rem (20px)', 'text-2xl': '1.5rem (24px)', 'text-3xl': '1.875rem (30px)', 'text-4xl': '2.25rem (36px)',
    'font-light': 'weight 300', 'font-normal': 'weight 400', 'font-semibold': 'weight 600', 'font-bold': 'weight 700', 'font-black': 'weight 900',
    'tracking-tighter': 'letter-spacing -0.05em', 'tracking-tight': 'letter-spacing -0.025em', 'tracking-normal': 'letter-spacing 0', 'tracking-wide': 'letter-spacing 0.025em', 'tracking-wider': 'letter-spacing 0.05em', 'tracking-widest': 'letter-spacing 0.1em',
    'leading-none': 'line-height 1', 'leading-tight': 'line-height 1.25', 'leading-snug': 'line-height 1.375', 'leading-normal': 'line-height 1.5', 'leading-relaxed': 'line-height 1.625', 'leading-loose': 'line-height 2',
    'text-left': 'lines start at the left edge', 'text-center': 'lines are centred', 'text-right': 'lines end at the right edge', 'text-justify': 'lines stretch to both edges',
    'normal-case': 'letters as written', capitalize: 'first letter of each word raised', uppercase: 'every letter a capital', lowercase: 'every letter small',
    'no-underline': 'no line', underline: 'a line under the text', overline: 'a line above the text', 'line-through': 'a line through the middle',
    'not-italic': 'upright', italic: 'slanted',
    'font-sans': 'the sans-serif stack', 'font-serif': 'the serif stack: letters with little feet', 'font-mono': 'the monospace stack: every letter the same width',
    'decoration-solid': 'one solid line', 'decoration-double': 'two lines', 'decoration-dotted': 'a line of dots', 'decoration-dashed': 'a line of dashes', 'decoration-wavy': 'a wave',
    truncate: 'one line, cut with an ellipsis', 'line-clamp-2': 'two lines, then an ellipsis', 'line-clamp-3': 'three lines, then an ellipsis', 'text-nowrap': 'one line, never cut: it runs out of the box',
    'list-none': 'no markers', 'list-disc': 'round bullets', 'list-decimal': 'numbers',
    'normal-nums': 'digits as wide as they are drawn', 'tabular-nums': 'every digit the same width, so columns line up'
};

// look: classes on the sign itself. lines: [text, classes]. A line that starts with "•" is a list: items split on "|".
// bugs: [line, the class in the design, what the build has instead]. `find` of them are planted per run.
// time: seconds on the clock.
export const POSTERS = [
    {
        name: 'Noodle bar', find: 1, time: 40, look: 'bg-rose-950 text-rose-50',
        lines: [
            ['Ramen 24h', 'text-3xl font-black uppercase tracking-normal'],
            ['Open all night, every night', 'text-sm font-normal italic'],
            ['Cash only', 'text-xs font-bold uppercase tracking-widest']
        ],
        bugs: [[0, 'uppercase', 'capitalize'], [1, 'italic', 'not-italic'], [0, 'font-black', 'font-light'], [2, 'uppercase', 'lowercase']]
    },
    {
        name: 'Platform board', find: 2, time: 45, look: 'bg-slate-900 text-amber-300',
        lines: [
            ['Last train', 'text-xl font-bold uppercase text-left'],
            ['23:40 to Namba', 'font-mono text-2xl font-normal'],
            ['Mind the gap', 'text-sm font-normal underline text-left'],
            ['Platform 4', 'text-base font-semibold text-right']
        ],
        bugs: [[1, 'font-mono', 'font-serif'], [2, 'underline', 'line-through'], [3, 'text-right', 'text-center'], [0, 'text-left', 'text-center'], [2, 'underline', 'overline'], [1, 'font-mono', 'font-sans']]
    },
    {
        name: 'Arcade marquee', find: 2, time: 45, look: 'bg-violet-950 text-fuchsia-200',
        lines: [
            ['Arcade', 'text-4xl font-black uppercase tracking-widest'],
            ['New high score', 'text-lg font-semibold tracking-tight'],
            ['Insert coin', 'text-base font-bold italic uppercase'],
            ['Tokens at the counter', 'text-sm font-normal tracking-wide']
        ],
        bugs: [[0, 'tracking-widest', 'tracking-wide'], [1, 'text-lg', 'text-xl'], [2, 'font-bold', 'font-normal'], [3, 'tracking-wide', 'tracking-tighter'], [1, 'tracking-tight', 'tracking-wider'], [0, 'text-4xl', 'text-3xl']]
    },
    {
        name: 'Price list', find: 3, time: 55, look: 'bg-emerald-950 text-emerald-50',
        lines: [
            ['Today', 'text-xl font-black uppercase tracking-wider'],
            ['•Gyoza  480|Karaage  620|Edamame  300', 'list-disc text-sm font-normal'],
            ['Sold out', 'text-lg font-bold line-through decoration-wavy'],
            ['Prices include tax', 'text-xs font-normal italic text-right']
        ],
        bugs: [[1, 'list-disc', 'list-decimal'], [2, 'decoration-wavy', 'decoration-dotted'], [3, 'text-right', 'text-left'], [0, 'tracking-wider', 'tracking-normal'], [2, 'line-through', 'underline'], [1, 'text-sm', 'text-base'], [2, 'decoration-wavy', 'decoration-double']]
    },
    {
        name: 'Station notice', find: 3, time: 55, look: 'bg-sky-950 text-sky-50',
        lines: [
            ['Notice', 'font-serif text-2xl font-bold'],
            ['Doors close at midnight. Mind the gap and the puddles on platform four.', 'text-sm leading-snug font-normal text-left'],
            ['The umbrella stand is on the second floor, behind the noodle bar and the lockers.', 'text-sm font-semibold truncate'],
            ['Thank you for travelling', 'text-xs font-normal uppercase tracking-wider']
        ],
        bugs: [[1, 'leading-snug', 'leading-loose'], [2, 'truncate', 'line-clamp-2'], [0, 'font-serif', 'font-sans'], [1, 'text-left', 'text-justify'], [3, 'tracking-wider', 'tracking-normal'], [1, 'leading-snug', 'leading-none'], [0, 'font-bold', 'font-light']]
    },
    {
        name: 'Hotel card', find: 3, time: 55, look: 'bg-stone-900 text-amber-100',
        lines: [
            ['Grand Hotel', 'font-serif text-3xl font-normal tracking-tight capitalize'],
            ['Rooms from 9,800 a night. Breakfast until eleven, checkout at noon, late bar.', 'text-sm leading-relaxed font-light line-clamp-2'],
            ['Reception  0120 44 1180', 'font-mono text-sm font-normal tabular-nums'],
            ['Est. 1964', 'text-xs font-semibold uppercase tracking-widest text-center']
        ],
        bugs: [[0, 'tracking-tight', 'tracking-normal'], [1, 'line-clamp-2', 'truncate'], [1, 'leading-relaxed', 'leading-tight'], [3, 'tracking-widest', 'tracking-wider'], [0, 'text-3xl', 'text-2xl'], [2, 'font-mono', 'font-sans'], [3, 'font-semibold', 'font-normal'], [0, 'font-serif', 'font-sans']]
    }
];

export const QUIPS = {
    clear: ['Matches the design. Ship it.', 'The client cannot tell them apart.', 'Signed off.'],
    alarm: ['That line is fine. The client is not amused.', 'Nothing wrong there. You just billed an hour for it.'],
    slow: ['The sign went to print as it was.']
};
