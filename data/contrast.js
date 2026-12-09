// Contrast Duel: the pairs.
// Measured duels (kind body, large, focus) list two signs; the game measures the real rendered colors and works out
// which one passes, so nothing here says which is right. By design the first of each pair fails and the second
// passes (ratios in the comments were measured with Tailwind v4's default OKLCH palette), and the game shuffles sides.
//   body:  normal text, needs 4.5:1      large: 24px+ (or 18.66px bold), needs 3:1
//   focus: a focus outline against the surface it sits on, needs 3:1 (WCAG 1.4.11 non-text contrast)
// Knowledge duels (kind know) carry their own answer: ok marks the right option, says is shown at the reveal.

const sign = (bg, fg) => ({ bg, fg });

export const MEASURED = [
    // ---- tier 1: far apart
    { tier: 1, kind: 'body', pair: [sign('bg-slate-100', 'text-slate-400'), sign('bg-slate-100', 'text-slate-700')] }, // 2.40 / 9.45
    { tier: 1, kind: 'body', pair: [sign('bg-slate-900', 'text-slate-600'), sign('bg-slate-900', 'text-slate-200')] }, // 2.35 / 14.46
    { tier: 1, kind: 'body', pair: [sign('bg-white', 'text-yellow-400'), sign('bg-white', 'text-yellow-800')] }, // 1.57 / 6.84
    { tier: 1, kind: 'body', pair: [sign('bg-sky-400', 'text-white'), sign('bg-blue-700', 'text-white')] }, // 2.18 / 6.83
    { tier: 1, kind: 'body', pair: [sign('bg-black', 'text-slate-700'), sign('bg-black', 'text-slate-300')] }, // 2.03 / 14.13

    // ---- tier 2: a couple of shades apart, large text, focus rings
    { tier: 2, kind: 'body', pair: [sign('bg-white', 'text-gray-400'), sign('bg-white', 'text-gray-600')], note: 'gray-400 on white is the classic "placeholder gray" that nobody can read.' }, // 2.60 / 7.56
    { tier: 2, kind: 'body', pair: [sign('bg-emerald-500', 'text-white'), sign('bg-emerald-700', 'text-white')], note: 'White on a 500 green almost never passes. Go to 700.' }, // 2.47 / 5.36
    { tier: 2, kind: 'body', pair: [sign('bg-slate-900', 'text-blue-600'), sign('bg-slate-900', 'text-blue-400')], note: 'On dark surfaces links need a LIGHTER shade: 400, not 600.' }, // 3.40 / 6.75
    { tier: 2, kind: 'body', pair: [sign('bg-black', 'text-red-700'), sign('bg-black', 'text-red-500')] }, // 3.27 / 5.52
    { tier: 2, kind: 'large', pair: [sign('bg-white', 'text-slate-400'), sign('bg-white', 'text-red-500')], note: 'red-500 on white fails for body text (3.8) but is fine for big headings.' }, // 2.63 / 3.81
    { tier: 2, kind: 'large', pair: [sign('bg-orange-500', 'text-white'), sign('bg-orange-600', 'text-white')] }, // 2.89 / 3.58
    { tier: 2, kind: 'focus', pair: [sign('bg-white', 'outline-sky-200'), sign('bg-white', 'outline-sky-700')] }, // 1.33 / 5.86
    { tier: 2, kind: 'focus', pair: [sign('bg-slate-900', 'outline-slate-700'), sign('bg-slate-900', 'outline-amber-400')] }, // 1.72 / 10.35

    // ---- tier 3: one shade apart, right at the line
    { tier: 3, kind: 'body', pair: [sign('bg-white', 'text-red-500'), sign('bg-white', 'text-red-600')], note: 'For error text on white, red-600 is the first shade that passes.' }, // 3.81 / 4.77
    { tier: 3, kind: 'body', pair: [sign('bg-white', 'text-blue-500'), sign('bg-white', 'text-blue-600')], note: 'Links on white: blue-600, not blue-500.' }, // 3.76 / 5.25
    { tier: 3, kind: 'body', pair: [sign('bg-slate-100', 'text-slate-500'), sign('bg-slate-100', 'text-slate-600')], note: 'slate-500 passes on white (4.76) but not on slate-100. The background counts too.' }, // 4.35 / 6.92
    { tier: 3, kind: 'body', pair: [sign('bg-white', 'text-pink-500'), sign('bg-white', 'text-pink-600')] }, // 3.58 / 4.54
    { tier: 3, kind: 'body', pair: [sign('bg-slate-900', 'text-slate-500'), sign('bg-slate-900', 'text-slate-400')], note: 'Muted text on slate-900: slate-400 is as dim as you can go.' }, // 3.74 / 6.78
    { tier: 3, kind: 'body', pair: [sign('bg-white', 'text-green-600'), sign('bg-white', 'text-green-700')], note: 'Success text on white needs green-700.' }, // 3.22 / 4.95
    { tier: 3, kind: 'body', pair: [sign('bg-white', 'text-violet-500'), sign('bg-white', 'text-indigo-500')], note: 'Same shade number, different hue, different result. Only measuring tells.' }, // 4.40 / 4.58
    { tier: 3, kind: 'body', pair: [sign('bg-red-500', 'text-white'), sign('bg-red-600', 'text-white')], note: 'A red button with white text: bg-red-600.' }, // 3.81 / 4.77
    { tier: 3, kind: 'body', pair: [sign('bg-teal-600', 'text-white'), sign('bg-teal-700', 'text-white')] }, // 3.67 / 5.36
    { tier: 3, kind: 'large', pair: [sign('bg-white', 'text-amber-500'), sign('bg-white', 'text-amber-600')], note: 'Yellows and ambers are bright: even large text needs the 600.' }, // 2.13 / 3.20
    { tier: 3, kind: 'focus', pair: [sign('bg-white', 'outline-sky-500'), sign('bg-white', 'outline-sky-600')] } // 2.71 / 4.02
];

const spinner = classes => `<div class="size-10 rounded-full border-4 border-white/25 border-t-neon-cyan ${classes}"></div>`;
const ball = classes => `<div class="mt-3 size-8 rounded-full bg-neon-pink ${classes}"></div>`;
const iconButton = classes => `<span class="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xl font-bold text-white">&#10005;<span class="${classes}">Close</span></span>`;

export const KNOWLEDGE = [
    {
        ask: 'Which spinner respects "reduce motion"?', needs: 'Some people get dizzy from movement and ask their system for less of it.',
        options: [
            { code: 'animate-spin', demo: spinner('animate-spin'), ok: false, says: 'Reduce motion on: keeps spinning' },
            { code: 'motion-safe:animate-spin', demo: spinner('motion-safe:animate-spin'), ok: true, says: 'Reduce motion on: holds still', freeze: true }
        ],
        why: 'motion-safe: only applies when the user has NOT asked for reduced motion.'
    },
    {
        ask: 'Which bounce stops for "reduce motion"?', needs: 'Both look the same until someone turns the setting on.',
        options: [
            { code: 'animate-bounce motion-reduce:animate-none', demo: ball('animate-bounce motion-reduce:animate-none'), ok: true, says: 'Reduce motion on: holds still', freeze: true },
            { code: 'animate-bounce hover:animate-none', demo: ball('animate-bounce hover:animate-none'), ok: false, says: 'Reduce motion on: keeps bouncing' }
        ],
        why: 'motion-reduce: switches a style on for people who asked for less movement.'
    },
    {
        ask: 'Which "Close" is still read by a screen reader?', needs: 'Both buttons show only the cross.',
        options: [
            { code: 'sr-only', demo: iconButton('sr-only'), ok: true, says: 'Screen reader: "Close, button"' },
            { code: 'hidden', demo: iconButton('hidden'), ok: false, says: 'Screen reader: "button" (no name)' }
        ],
        why: 'sr-only hides text from the eyes only. hidden is display: none, gone for everyone.'
    },
    {
        ask: 'Which label can a screen reader still find?', needs: 'Neither label can be seen.',
        options: [
            { code: 'invisible', demo: iconButton('invisible'), ok: false, says: 'Screen reader: skips it' },
            { code: 'sr-only', demo: iconButton('sr-only'), ok: true, says: 'Screen reader: "Close, button"' }
        ],
        why: 'invisible is visibility: hidden. It keeps its space but is hidden from screen readers too.'
    },
    {
        ask: 'Which "Skip to content" link appears when you Tab to it?', needs: 'A skip link hides until the keyboard reaches it.',
        options: [
            { code: 'sr-only focus:not-sr-only', demo: '<span class="rounded-lg border border-dashed border-white/40 px-3 py-2 text-sm font-semibold text-white/60">Skip to content</span>', ok: true, says: 'Tab: the link appears' },
            { code: 'hidden focus:block', demo: '<span class="rounded-lg border border-dashed border-white/40 px-3 py-2 text-sm font-semibold text-white/60">Skip to content</span>', ok: false, says: 'Tab: nothing, it cannot be focused' }
        ],
        why: 'A display: none element can never get focus. sr-only keeps it focusable, not-sr-only brings it back.'
    },
    {
        ask: 'Which button keeps a focus ring for keyboard users?', needs: 'Tab lands on each button. What do they see?',
        options: [
            { code: 'focus:outline-hidden', demo: '<span class="rounded-lg bg-white px-4 py-2 font-semibold text-slate-900">Order</span>', ok: false, says: 'Tab: no sign of where you are' },
            { code: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan', demo: '<span class="rounded-lg bg-white px-4 py-2 font-semibold text-slate-900 outline-2 outline-offset-2 outline-neon-cyan">Order</span>', ok: true, says: 'Tab: a clear ring' }
        ],
        why: 'Never remove an outline without a replacement. focus-visible: shows the ring for keyboards, not for mouse clicks.'
    },
    {
        ask: 'Which darkens the text only for people who asked for more contrast?', needs: 'Operating systems have an "increase contrast" setting.',
        options: [
            { code: 'contrast-200', demo: '<span class="text-lg font-semibold text-slate-400 contrast-200">Noodles until 3</span>', ok: false, says: 'A filter, for everyone, always' },
            { code: 'contrast-more:text-white', demo: '<span class="text-lg font-semibold text-slate-400">Noodles until 3</span>', ok: true, says: 'Only when the setting is on' }
        ],
        why: 'contrast-more: is a variant for the prefers-contrast setting. contrast-200 is just a filter.'
    },
    {
        ask: 'Which icon is skipped by screen readers but still seen?', needs: 'A decorative star next to a label that already says it all.',
        options: [
            { code: 'aria-hidden="true"', demo: '<span class="text-lg font-semibold text-white"><span class="text-neon-gold">&#9733;</span> Favourite</span>', ok: true, says: 'Screen reader: "Favourite"' },
            { code: 'class="sr-only"', demo: '<span class="text-lg font-semibold text-white"><span class="sr-only">&#9733;</span> Favourite</span>', ok: false, says: 'Unseen, but read: "black star, Favourite"' }
        ],
        why: 'aria-hidden hides from assistive tech only. sr-only is the opposite: hidden from eyes only.'
    }
];
