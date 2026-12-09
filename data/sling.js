// Neon Sling: the orders and the rooftops.
// An order shows one piece of text twice: the target and the player's current one. Hitting a crate applies its class.
// need:   [class, the CSS the brief asks for]  (every one must be hit)
// decoys: [class, one line on why it is not the answer, the needed class it stands in for (if it sets the same CSS)]
// text or list is the sample; base is what both renderings start with. One order of each tier is played, in order.
export const ORDERS = [
    [
        { title: 'Shop sign', text: 'Night Market', base: 'text-xl',
            need: [['font-black', 'font-weight: 900']],
            decoys: [['font-thin', 'font-thin is weight 100, the lightest. The brief asks for 900, the heaviest: font-black.', 'font-black'], ['font-medium', 'font-medium is weight 500, one step above normal. 900 is font-black.', 'font-black']] },
        { title: 'Platform board', text: 'last train 23:40', base: 'text-lg font-semibold',
            need: [['uppercase', 'text-transform: uppercase']],
            decoys: [['capitalize', 'capitalize only raises the first letter of each word. Every letter needs uppercase.', 'uppercase'], ['lowercase', 'lowercase makes every letter small. The brief asks for uppercase.', 'uppercase']] }
    ],
    [
        { title: 'Noodle bar', text: 'Ramen 24h', base: 'font-bold',
            need: [['text-2xl', 'font-size: 1.5rem'], ['text-center', 'text-align: center']],
            decoys: [['text-xl', 'text-xl is 1.25rem, one step short. 1.5rem is text-2xl.', 'text-2xl'], ['text-right', 'text-right pushes the line to the right edge. The brief asks for the middle: text-center.', 'text-center']] },
        { title: 'Ticket stub', text: 'Ticket 0427', base: 'text-xl',
            need: [['font-mono', 'font-family: monospace'], ['underline', 'text-decoration: underline']],
            decoys: [['font-serif', 'font-serif picks the serif stack. Equal-width letters come from font-mono.', 'font-mono'], ['line-through', 'line-through strikes the text through the middle. A line below it is underline.', 'underline']] }
    ],
    [
        { title: 'Arcade marquee', text: 'Arcade', base: 'text-xl font-bold uppercase',
            need: [['tracking-widest', 'letter-spacing: 0.1em'], ['italic', 'font-style: italic']],
            decoys: [['tracking-wider', 'tracking-wider is 0.05em, half of what the brief asks. 0.1em is tracking-widest.', 'tracking-widest'], ['tracking-wide', 'tracking-wide is 0.025em, the smallest step. 0.1em is tracking-widest.', 'tracking-widest'], ['tracking-tight', 'tracking-tight is -0.025em: it pulls letters together. The brief spreads them: tracking-widest.', 'tracking-widest']] },
        { title: 'Window note', text: 'Rain taps the glass while the signs hum.', base: 'text-sm',
            need: [['leading-loose', 'line-height: 2'], ['text-right', 'text-align: right']],
            decoys: [['leading-relaxed', 'leading-relaxed is 1.625 times the font size. The brief asks for 2: leading-loose.', 'leading-loose'], ['leading-6', 'leading-6 is a fixed 1.5rem (24px). Twice this 14px text is 28px: leading-loose.', 'leading-loose'], ['text-justify', 'text-justify stretches each line to both edges. The brief lines up the right edge only: text-right.', 'text-right']] }
    ],
    [
        { title: 'Price tag', text: 'Sold out', base: 'text-2xl font-bold',
            need: [['line-through', 'text-decoration: line-through'], ['decoration-wavy', 'decoration-style: wavy']],
            decoys: [['underline', 'underline draws the line below the text. Striking it out is line-through.', 'line-through'], ['overline', 'overline draws the line above the text. Striking it out is line-through.', 'line-through'], ['decoration-dotted', 'decoration-dotted makes the line dots. A wave is decoration-wavy.', 'decoration-wavy']] },
        { title: 'Lost and found', text: 'Umbrella stand, second floor, behind the noodle bar', base: 'text-base',
            need: [['truncate', 'one line, cut with …'], ['font-semibold', 'font-weight: 600']],
            decoys: [['text-nowrap', 'text-nowrap stops the wrapping but adds no ellipsis and hides nothing. truncate does all three.', 'truncate'], ['line-clamp-2', 'line-clamp-2 cuts after two lines. The brief asks for one line: truncate.', 'truncate'], ['font-bold', 'font-bold is weight 700. Weight 600 is font-semibold.', 'font-semibold']] }
    ],
    [
        { title: 'Order slip', list: ['Noodles', 'Green tea', 'Change'], base: 'pl-5 text-sm',
            need: [['list-disc', 'list-style-type: disc'], ['list-inside', 'list-style-position: inside'], ['marker:text-pink-500', 'pink markers only']],
            decoys: [['list-decimal', 'list-decimal numbers the items. Round bullets are list-disc.', 'list-disc'], ['text-pink-500', 'text-pink-500 colors all the text. The marker: variant colors only the bullets.', 'marker:text-pink-500'], ['indent-8', 'indent-8 pushes in the first line of text. Moving the bullet into the text box is list-inside.']] },
        { title: 'Poster blurb', text: 'A long story about a short street in the rain that never quite ends.', base: 'text-sm',
            need: [['line-clamp-2', 'two lines, then …'], ['italic', 'font-style: italic'], ['text-center', 'text-align: center']],
            decoys: [['line-clamp-3', 'line-clamp-3 keeps three lines. The brief asks for two: line-clamp-2.', 'line-clamp-2'], ['truncate', 'truncate keeps a single line. The brief asks for two lines: line-clamp-2.', 'line-clamp-2'], ['text-justify', 'text-justify stretches each line to both edges. The brief centers them: text-center.', 'text-center']] }
    ],
    [
        { title: 'District banner', text: 'Neon rain district', base: 'text-2xl font-black',
            need: [['tracking-tighter', 'letter-spacing: -0.05em'], ['leading-none', 'line-height: 1'], ['uppercase', 'text-transform: uppercase']],
            decoys: [['tracking-tight', 'tracking-tight is -0.025em, half of what the brief asks. -0.05em is tracking-tighter.', 'tracking-tighter'], ['leading-snug', 'leading-snug is 1.375 times the font size. A line height of 1 is leading-none.', 'leading-none'], ['capitalize', 'capitalize only raises the first letter of each word. Every letter needs uppercase.', 'uppercase']] },
        { title: 'Station notice', text: 'Doors close at midnight. Mind the gap and the puddles.', base: 'text-sm',
            need: [['leading-snug', 'line-height: 1.375'], ['font-serif', 'font-family: serif'], ['indent-8', 'text-indent: 2rem']],
            decoys: [['leading-6', 'leading-6 is a fixed 1.5rem (24px). 1.375 times this 14px text is about 19px: leading-snug.', 'leading-snug'], ['leading-tight', 'leading-tight is 1.25. The brief asks for 1.375: leading-snug.', 'leading-snug'], ['font-mono', 'font-mono picks equal-width letters. Letters with little feet are font-serif.', 'font-serif']] }
    ]
];

// One rooftop per order. Crates sit in two stacks: [stack, row] with stack 0 nearest the catapult and row 0 on the
// roof; ['g', row] sits on the crane platform. wall: a fixed steel fence at the front edge (height). plate: a loose
// steel plate standing there instead, which a hit can topple. gantry: a platform hanging over a stack, `up` above
// the roof. mover: a shield that patrols up and down in front of the roof (heights above the roof, seconds a lap).
export const LAYOUTS = [
    { crates: [[0, 0], [0, 1], [1, 0]] },
    { crates: [[0, 0], [0, 1], [1, 0], [1, 1]] },
    { wall: 56, gantry: { stack: 0, up: 132 }, crates: [[0, 0], [1, 0], [1, 1], ['g', 0], ['g', 1]] },
    { mover: { from: 26, to: 190, height: 62, lap: 3.4 }, crates: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1]] },
    { plate: 88, gantry: { stack: 1, up: 150 }, crates: [[0, 0], [0, 1], [1, 0], [1, 1], ['g', 0], ['g', 1]] },
    { wall: 40, mover: { from: 60, to: 215, height: 62, lap: 2.8 }, crates: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]] }
];
