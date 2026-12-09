// The course: chapters in order, each with a short interactive lesson and its games.
// Lesson demos: the element marked data-demo wears its own classes plus one pick from each group.
const box = (classes, inner = 'Hello') => `<div data-demo class="${classes}">${inner}</div>`;
const kids = (n, classes = 'grid size-12 place-items-center rounded-lg bg-neon-pink font-bold text-void-950') => Array.from({ length: n }, (_, i) => `<div class="${classes}">${i + 1}</div>`).join('');

export const CHAPTERS = [
    {
        id: 'basics', title: 'Utility Classes 101', biome: 'meadow', color: '#7dffb0',
        blurb: 'One class, one job. Colors, text and the idea behind Tailwind.',
        lesson: [
            { title: 'One class, one job', text: 'Tailwind gives you small classes that each set one thing. <code>bg-sky-500</code> sets the background color, <code>text-white</code> the text color. You build a look by combining them right in your HTML.', demo: { html: box('rounded-xl p-6 text-2xl font-bold', 'Utility first'), groups: [['', 'bg-sky-500', 'bg-rose-500', 'bg-emerald-500'], ['', 'text-white', 'text-slate-900']] } },
            { title: 'Colors have shades', text: 'Every color comes in shades from 50 (almost white) to 950 (almost black). <code>bg-violet-100</code> is pale, <code>bg-violet-900</code> is deep. A slash sets opacity: <code>bg-violet-500/50</code> is half see-through.', demo: { html: box('rounded-xl p-6 text-xl font-bold text-slate-900', 'Shade it'), groups: [['bg-violet-100', 'bg-violet-300', 'bg-violet-500', 'bg-violet-700', 'bg-violet-900', 'bg-violet-500/50']] } },
            { title: 'Text basics', text: 'Text classes cover size (<code>text-sm</code>, <code>text-2xl</code>), weight (<code>font-bold</code>), style (<code>italic</code>, <code>underline</code>, <code>uppercase</code>) and alignment (<code>text-center</code>).', demo: { html: box('rounded-xl bg-white/5 p-6', 'The quick brown fox'), groups: [['text-sm', 'text-xl', 'text-4xl'], ['font-light', 'font-bold', 'font-black'], ['', 'italic', 'underline', 'uppercase']] } },
            { title: 'Same result, different class', text: 'The games judge what a class <em>does</em>, not how it is spelled. If an enemy asks for <code>margin-top: 0.5rem</code>, both <code>mt-2</code> and <code>my-2</code> hit it.', demo: { html: box('inline-block rounded-xl border-2 border-dashed border-neon-cyan/50 bg-neon-cyan/10 p-4', 'Look at the CSS below'), groups: [['mt-2', 'my-2', 'm-2']] } }
        ],
        games: [
            { id: 'inv-basics', type: 'invaders', title: 'Class Invaders: First Contact', pack: 'basics' },
            { id: 'mock-first', type: 'mockup', title: 'Mockup Rush: First Paint', levels: ['fp-button', 'fp-title', 'fp-tags'] }
        ]
    },
    {
        id: 'spacing', title: 'The Spacing Scale', biome: 'desert', color: '#ffd24a',
        blurb: 'Padding, margin and gap, all counted in steps of 0.25rem.',
        lesson: [
            { title: 'One step is 0.25rem', text: 'Spacing numbers are steps of <b>0.25rem</b> (4px). So <code>p-4</code> is 4 steps: 1rem, 16px. <code>p-8</code> is 2rem. Halves exist too: <code>p-0.5</code> is 2px.', demo: { html: box('inline-block rounded-xl bg-neon-lime/20 outline-2 outline-neon-lime/50', '<div class="size-12 rounded-lg bg-neon-lime"></div>'), groups: [['p-0', 'p-1', 'p-2', 'p-4', 'p-8', 'p-12']] } },
            { title: 'Padding is inside, margin is outside', text: '<code>p-*</code> adds space inside the border, <code>m-*</code> pushes from the outside. Sides: <code>t</code> top, <code>r</code> right, <code>b</code> bottom, <code>l</code> left, <code>x</code> left and right, <code>y</code> top and bottom.', demo: { html: '<div class="inline-block rounded-xl border border-dashed border-white/30">' + box('rounded-lg bg-neon-cyan/20 text-sm', 'Box') + '</div>', groups: [['p-0', 'p-4', 'px-8', 'py-6', 'pt-10'], ['m-0', 'm-4', 'ml-12', 'mt-8']] } },
            { title: 'Negative margins and auto', text: 'A minus pulls: <code>-mt-4</code> moves an element up 1rem. <code>mx-auto</code> centers a block that has a width.', demo: { html: '<div class="rounded-xl bg-white/5 p-4"><div class="h-8 rounded bg-white/10"></div>' + box('w-40 rounded-lg bg-neon-pink p-2 text-center text-sm font-bold text-void-950', 'Me') + '</div>', groups: [['', '-mt-4', 'mt-4'], ['', 'mx-auto', 'ml-auto']] } },
            { title: 'Gap between children', text: 'In a flex or grid container, <code>gap-*</code> puts space between the children, never on the outside. <code>gap-x-*</code> and <code>gap-y-*</code> set one direction.', demo: { html: box('flex flex-wrap rounded-xl bg-white/5 p-3', kids(5)), groups: [['gap-0', 'gap-2', 'gap-4', 'gap-8', 'gap-x-8 gap-y-1']] } }
        ],
        games: [
            { id: 'stop-spacing', type: 'stopper', title: 'Scale Stopper: Spacing', kinds: ['width', 'padding', 'gap', 'margin'], stars: [1400, 2100, 2800] },
            { id: 'inv-spacing', type: 'invaders', title: 'Class Invaders: Spacing Swarm', pack: 'spacing' }
        ]
    },
    {
        id: 'sizing', title: 'Width & Height', biome: 'canyon', color: '#ff9b5e',
        blurb: 'Sizes on the same scale, fractions, and limits with min and max.',
        lesson: [
            { title: 'Same scale, new job', text: '<code>w-*</code> and <code>h-*</code> use the spacing scale: <code>w-16</code> is 4rem. <code>size-*</code> sets both at once.', demo: { html: box('rounded-xl bg-linear-to-br from-neon-cyan to-neon-violet', ''), groups: [['w-8', 'w-16', 'w-32', 'w-64'], ['h-8', 'h-16', 'h-24'], ['', 'size-20']] } },
            { title: 'Fractions and full', text: '<code>w-1/2</code> is 50% of the parent, <code>w-full</code> is 100%, <code>w-screen</code> is the whole window. Percentages need a parent with a size.', demo: { html: '<div class="rounded-xl bg-white/5 p-2">' + box('h-10 rounded-lg bg-neon-gold') + '</div>', groups: [['w-1/4', 'w-1/3', 'w-1/2', 'w-2/3', 'w-full']] } },
            { title: 'Limits', text: '<code>max-w-md</code> caps the width at 28rem however wide the parent gets. <code>min-h-*</code> sets a floor. Great for readable text: <code>max-w-prose</code>.', demo: { html: box('rounded-xl bg-white/5 p-4 text-sm leading-relaxed', 'Long lines are hard to read. A maximum width keeps a paragraph comfortable however wide the screen is, which is why articles cap their width.'), groups: [['max-w-none', 'max-w-xs', 'max-w-md', 'max-w-prose']] } }
        ],
        games: [
            { id: 'stop-sizing', type: 'stopper', title: 'Scale Stopper: Sizes', kinds: ['width', 'height'], stars: [1400, 2100, 2800] },
            { id: 'inv-sizing', type: 'invaders', title: 'Class Invaders: Size Matters', pack: 'sizing' }
        ]
    },
    {
        id: 'type', title: 'Typography', biome: 'library', color: '#a48bff',
        blurb: 'Font size, weight, letter spacing, line height and more.',
        lesson: [
            { title: 'The size scale', text: 'From <code>text-xs</code> (0.75rem) through <code>text-base</code> (1rem) up to <code>text-9xl</code> (8rem). Each size also sets a matching line height.', demo: { html: box('text-white', 'Aa Bb'), groups: [['text-xs', 'text-base', 'text-xl', 'text-3xl', 'text-6xl']] } },
            { title: 'Weight and spacing', text: 'Weights go from <code>font-thin</code> (100) to <code>font-black</code> (900). <code>tracking-*</code> spreads letters; it is measured in <b>em</b>, so it grows with the text.', demo: { html: box('text-3xl text-white uppercase', 'Arcade'), groups: [['font-thin', 'font-normal', 'font-semibold', 'font-black'], ['tracking-tighter', 'tracking-normal', 'tracking-widest']] } },
            { title: 'Line height', text: '<code>leading-*</code> sets the space a line takes. <code>leading-none</code> is tight, <code>leading-loose</code> airy. Body text reads best around <code>leading-relaxed</code>.', demo: { html: box('max-w-sm text-base text-slate-200', 'Line height decides how far apart the lines of a paragraph sit, which changes how easy it is to read.'), groups: [['leading-none', 'leading-snug', 'leading-relaxed', 'leading-loose']] } },
            { title: 'Long text', text: '<code>truncate</code> cuts one line with an ellipsis. <code>text-balance</code> evens out the lines of a heading. <code>whitespace-nowrap</code> stops wrapping.', demo: { html: box('w-64 rounded-xl bg-white/5 p-3 text-lg', 'A heading that is a little too long to fit'), groups: [['', 'truncate', 'text-balance', 'whitespace-nowrap']] } }
        ],
        games: [
            { id: 'stop-type', type: 'stopper', title: 'Scale Stopper: Type', kinds: ['text', 'weight', 'tracking', 'leading'], stars: [1400, 2100, 2800] },
            { id: 'inv-type', type: 'invaders', title: 'Class Invaders: Type Attack', pack: 'type' }
        ]
    },
    {
        id: 'boxes', title: 'Borders, Radius & Shadow', biome: 'crystal', color: '#5ef2ff',
        blurb: 'Give boxes edges, corners and depth.',
        lesson: [
            { title: 'Borders', text: '<code>border</code> is 1px, <code>border-2</code>, <code>border-4</code> thicker. One side: <code>border-b-4</code>. Color with <code>border-sky-500</code>, style with <code>border-dashed</code>.', demo: { html: box('rounded-xl bg-white/5 p-6', 'Edges'), groups: [['border', 'border-4', 'border-b-4', 'border-l-8'], ['border-neon-cyan', 'border-neon-pink'], ['', 'border-dashed']] } },
            { title: 'Corners', text: 'From <code>rounded-xs</code> to <code>rounded-4xl</code>, plus <code>rounded-full</code> for circles and pills. One corner: <code>rounded-tl-xl</code>.', demo: { html: box('size-32 bg-linear-to-br from-neon-pink to-neon-violet', ''), groups: [['rounded-none', 'rounded-md', 'rounded-2xl', 'rounded-full', 'rounded-tl-3xl']] } },
            { title: 'Shadows and rings', text: '<code>shadow-sm</code> to <code>shadow-2xl</code> lift a box off the page. A ring is a crisp outline drawn with a shadow: <code>ring-2 ring-sky-400</code>.', demo: { html: '<div class="rounded-2xl bg-slate-200 p-8">' + box('rounded-xl bg-white p-6 text-slate-800', 'Depth') + '</div>', groups: [['shadow-none', 'shadow-md', 'shadow-xl', 'shadow-2xl'], ['', 'ring-2 ring-sky-400', 'ring-4 ring-rose-400']] } }
        ],
        games: [
            { id: 'inv-boxes', type: 'invaders', title: 'Class Invaders: Border Patrol', pack: 'boxes' },
            { id: 'stop-boxes', type: 'stopper', title: 'Scale Stopper: Corners & Fades', kinds: ['radius', 'opacity'], stars: [1400, 2100, 2800] },
            { id: 'mock-cards', type: 'mockup', title: 'Mockup Rush: Card Shop', levels: ['card-profile', 'card-alert', 'card-ticket'] }
        ]
    },
    {
        id: 'flex', title: 'Flexbox', biome: 'jungle', color: '#b6ff4a',
        blurb: 'Line things up in a row or a column, and share out the space.',
        lesson: [
            { title: 'A row of children', text: '<code>flex</code> on a parent lines its children up in a row. <code>flex-col</code> stacks them instead. That direction is the <b>main axis</b>.', demo: { html: box('h-40 rounded-xl border-2 border-dashed border-white/20 p-2', kids(3)), groups: [['block', 'flex'], ['flex-row', 'flex-col', 'flex-row-reverse']] } },
            { title: 'justify: along the main axis', text: '<code>justify-*</code> places children along the main axis: start, center, end, or spread out with between, around and evenly.', demo: { html: box('flex h-24 rounded-xl border-2 border-dashed border-white/20 p-2', kids(3)), groups: [['justify-start', 'justify-center', 'justify-end', 'justify-between', 'justify-around', 'justify-evenly']] } },
            { title: 'items: across it', text: '<code>items-*</code> aligns children on the other axis. In a row that is up and down. Switch to a column and the two swap roles.', demo: { html: box('flex h-40 rounded-xl border-2 border-dashed border-white/20 p-2', kids(3)), groups: [['items-start', 'items-center', 'items-end'], ['flex-row', 'flex-col'], ['justify-start', 'justify-center']] } },
            { title: 'Grow and shrink', text: '<code>grow</code> lets a child take the leftover space; <code>shrink-0</code> stops one from being squeezed; <code>flex-1</code> makes children share equally.', demo: { html: '<div class="flex gap-2 rounded-xl border-2 border-dashed border-white/20 p-2"><div class="rounded-lg bg-neon-cyan p-3 font-bold text-void-950">A</div>' + box('rounded-lg bg-neon-pink p-3 font-bold text-void-950', 'B') + '<div class="rounded-lg bg-neon-gold p-3 font-bold text-void-950">C</div></div>', groups: [['', 'grow', 'flex-1', 'w-1/2']] } }
        ],
        games: [
            { id: 'dash-row', type: 'flexdash', title: 'Flex Dash: Main Street', groups: { justify: [0, 1, 2, 3, 4, 5] }, base: 'items-center', stars: [6, 12, 20], startTime: 7.5 },
            { id: 'dash-full', type: 'flexdash', title: 'Flex Dash: Both Axes', groups: { justify: [0, 1, 2, 3], items: [0, 1, 2], direction: [0, 1, 2, 3] }, stars: [6, 12, 20], startTime: 8 }
        ]
    },
    {
        id: 'grid', title: 'Grid', biome: 'city', color: '#ff4fd8',
        blurb: 'Rows and columns, and placing things on the lines between them.',
        lesson: [
            { title: 'Columns', text: '<code>grid grid-cols-3</code> makes three equal columns; children fill them left to right, then wrap to the next row.', demo: { html: box('grid gap-2 rounded-xl border-2 border-dashed border-white/20 p-2', kids(6)), groups: [['grid-cols-2', 'grid-cols-3', 'grid-cols-6']] } },
            { title: 'Spanning', text: '<code>col-span-2</code> makes one child two columns wide. <code>row-span-2</code> two rows tall.', demo: { html: '<div class="grid grid-cols-4 gap-2 rounded-xl border-2 border-dashed border-white/20 p-2">' + box('grid place-items-center rounded-lg bg-neon-cyan p-3 font-bold text-void-950', 'Me') + kids(5) + '</div>', groups: [['col-span-1', 'col-span-2', 'col-span-3'], ['row-span-1', 'row-span-2']] } },
            { title: 'Lines, not cells', text: 'Grid placement counts <b>lines</b>: the edges between columns, starting at 1. <code>col-start-2</code> starts at line 2; <code>col-end-4</code> stops at line 4.', demo: { html: '<div class="grid grid-cols-5 gap-2 rounded-xl border-2 border-dashed border-white/20 p-2"><div class="col-span-5 h-6 rounded bg-white/5"></div>' + box('grid h-12 place-items-center rounded-lg bg-neon-pink font-bold text-void-950', 'Me') + '</div>', groups: [['col-start-1', 'col-start-2', 'col-start-4'], ['col-span-1', 'col-span-2', 'col-end-6']] } }
        ],
        games: [
            { id: 'sniper-6', type: 'gridsniper', title: 'Grid Sniper: Six Columns', cols: 6, rows: 4, mode: 'ghost', time: 75, maxSpan: 4, stars: [5, 9, 13] },
            { id: 'sniper-12', type: 'gridsniper', title: 'Grid Sniper: Read the CSS', cols: 8, rows: 5, mode: 'mixed', time: 90, stars: [5, 9, 13] }
        ]
    },
    {
        id: 'position', title: 'Position & Layers', biome: 'ruins', color: '#ff8a4a',
        blurb: 'Pin things to corners, overlay them, and stack them in layers.',
        lesson: [
            { title: 'relative and absolute', text: '<code>absolute</code> takes an element out of the flow and pins it to the nearest parent that is <code>relative</code>. Then <code>top-*</code>, <code>right-*</code>, <code>bottom-*</code>, <code>left-*</code> place it.', demo: { html: '<div class="relative h-40 rounded-xl border-2 border-dashed border-white/20">' + box('size-10 rounded-full bg-neon-gold', '') + '</div>', groups: [['static', 'absolute'], ['top-0 left-0', 'top-0 right-0', 'right-0 bottom-0', '-top-3 -right-3']] } },
            { title: 'inset', text: '<code>inset-0</code> sets all four sides to 0: the element covers its parent. <code>inset-x-0 bottom-0</code> makes a bar along the bottom.', demo: { html: '<div class="relative h-40 rounded-xl bg-linear-to-br from-teal-400 to-sky-600">' + box('absolute rounded-lg bg-black/60 p-2 text-sm', 'Overlay') + '</div>', groups: [['inset-0', 'inset-x-0 bottom-0', 'inset-y-0 left-0 w-24']] } },
            { title: 'Layers with z-index', text: 'Overlapping elements stack in page order; <code>z-10</code>, <code>z-20</code> and so on lift one above the others. <code>fixed</code> pins to the window instead of a parent.', demo: { html: '<div class="relative h-40">' + '<div class="absolute top-4 left-4 z-10 size-24 rounded-xl bg-neon-cyan"></div>' + box('absolute top-10 left-12 size-24 rounded-xl bg-neon-pink', '') + '</div>', groups: [['z-0', 'z-20']] } }
        ],
        games: [
            { id: 'mock-position', type: 'mockup', title: 'Mockup Rush: Pin It', levels: ['pos-dot', 'pos-caption', 'pos-modal'] }
        ]
    },
    {
        id: 'states', title: 'States & Variants', biome: 'temple', color: '#9b7bff',
        blurb: 'hover:, focus:, disabled:, and prefixes that react to the page.',
        lesson: [
            { title: 'A prefix is a condition', text: '<code>hover:bg-white</code> means: background white, but only while hovered. Every class can take a prefix, and prefixes stack: <code>md:hover:underline</code>.', demo: { html: box('rounded-xl bg-neon-violet px-6 py-3 font-bold text-void-950 transition', 'Hover me'), groups: [['', 'hover:bg-white', 'hover:scale-110', 'hover:-rotate-3']] } },
            { title: 'Focus, active, disabled', text: '<code>focus:</code> while a field has focus; <code>focus-visible:</code> only for keyboard users; <code>active:</code> while pressed; <code>disabled:</code> for disabled controls.', demo: { html: '<input data-demo placeholder="Click in here" class="rounded-lg border-2 border-white/20 bg-black/30 px-3 py-2 outline-none">', groups: [['', 'focus:border-neon-cyan', 'focus:bg-neon-cyan/10']] } },
            { title: 'Other elements', text: '<code>group-hover:</code> reacts to a parent marked <code>group</code>; <code>peer-checked:</code> to a sibling before it marked <code>peer</code>. <code>first:</code>, <code>odd:</code> and <code>aria-*:</code> react to the HTML itself.', demo: { html: '<label class="group flex items-center gap-3 rounded-xl bg-white/5 p-4"><input type="checkbox" class="peer size-5">' + box('transition', 'Check me, or hover the row') + '</label>', groups: [['', 'peer-checked:text-neon-lime peer-checked:line-through', 'group-hover:text-neon-pink']] } }
        ],
        games: [
            { id: 'inv-variants', type: 'invaders', title: 'Class Invaders: Shape Shifters', pack: 'variants' },
            { id: 'mock-states', type: 'mockup', title: 'Mockup Rush: State Machine', levels: ['st-tabs', 'st-rows', 'st-todo', 'st-form'] }
        ]
    },
    {
        id: 'responsive', title: 'Responsive Design', biome: 'coast', color: '#4ad8ff',
        blurb: 'Mobile first, then sm:, md:, lg: switch things on as the screen grows.',
        lesson: [
            { title: 'Mobile first', text: 'Classes without a prefix apply at every width. <code>md:flex-row</code> applies from 768px up. So write the phone layout first, then add what changes on bigger screens. Breakpoints: <code>sm</code> 640px, <code>md</code> 768px, <code>lg</code> 1024px, <code>xl</code> 1280px.', demo: { html: '<div class="@container">' + box('flex flex-col gap-2 rounded-xl border-2 border-dashed border-white/20 p-2', kids(3, 'grid h-12 flex-1 place-items-center rounded-lg bg-neon-cyan font-bold text-void-950')) + '</div>', groups: [['', '@md:flex-row', '@lg:flex-row @lg:gap-8']], resizable: true } },
            { title: 'Show and hide', text: '<code>hidden md:block</code> hides on phones and shows from md up. <code>md:hidden</code> does the opposite. This demo uses container queries (<code>@md:</code>), which watch the box\'s width instead of the window\'s, so you can drag it.', demo: { html: '<div class="@container"><div class="flex items-center justify-between rounded-xl bg-white/5 p-3"><b>Logo</b>' + box('gap-3 text-sm', '<span>Learn</span><span>Play</span>') + '</div></div>', groups: [['flex', 'hidden @md:flex', '@md:hidden flex']], resizable: true } },
            { title: 'Flex is not responsive by itself', text: 'Flex and grid lay things out; the prefixes choose which layout applies at which size. Together: <code>grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4</code>.', demo: { html: '<div class="@container">' + box('grid gap-2 rounded-xl border-2 border-dashed border-white/20 p-2', kids(4, 'grid h-12 place-items-center rounded-lg bg-neon-pink font-bold text-void-950')) + '</div>', groups: [['grid-cols-1', 'grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-4']], resizable: true } }
        ],
        games: [
            { id: 'mock-responsive', type: 'mockup', title: 'Mockup Rush: Shapeshifter', levels: ['rs-stack', 'rs-nav', 'rs-grid', 'rs-hero'] }
        ]
    },
    {
        id: 'effects', title: 'Effects & Motion', biome: 'volcano', color: '#ff5e7a',
        blurb: 'Opacity, blur, transforms, transitions and animation.',
        lesson: [
            { title: 'Transforms', text: '<code>rotate-*</code>, <code>scale-*</code> and <code>translate-*</code> move an element visually without touching the layout around it.', demo: { html: box('grid size-24 place-items-center rounded-2xl bg-neon-gold font-black text-void-950', 'TW'), groups: [['rotate-0', 'rotate-12', 'rotate-45', '-rotate-90'], ['scale-75', 'scale-100', 'scale-125'], ['', 'translate-x-8']] } },
            { title: 'Filters', text: '<code>blur-sm</code>, <code>grayscale</code>, <code>brightness-150</code> and friends change how an element is drawn. <code>backdrop-blur-*</code> blurs what is behind it: frosted glass.', demo: { html: box('grid size-28 place-items-center rounded-full bg-linear-to-br from-neon-pink to-neon-gold text-4xl', '&#9733;'), groups: [['', 'blur-sm', 'grayscale', 'brightness-150', 'opacity-40']] } },
            { title: 'Transitions and animation', text: '<code>transition</code> animates changes, with <code>duration-*</code> and <code>ease-*</code>. Built-in animations: <code>animate-spin</code>, <code>animate-pulse</code>, <code>animate-bounce</code>.', demo: { html: box('grid size-20 place-items-center rounded-2xl bg-neon-lime text-3xl text-void-950', '&#9881;'), groups: [['', 'animate-spin', 'animate-pulse', 'animate-bounce']] } }
        ],
        games: [
            { id: 'inv-effects', type: 'invaders', title: 'Class Invaders: Special Effects', pack: 'effects' },
            { id: 'stop-effects', type: 'stopper', title: 'Scale Stopper: Effects', kinds: ['blur', 'rotate', 'scale', 'opacity'], stars: [1400, 2100, 2800] }
        ]
    },
    {
        id: 'custom', title: 'Make It Yours', biome: 'forge', color: '#ffb84a',
        blurb: 'Arbitrary values, @theme, @apply, @utility and @custom-variant.',
        lesson: [
            { title: 'Any value in brackets', text: 'When the scale does not have it: <code>w-[37px]</code>, <code>bg-[#bada55]</code>, <code>grid-cols-[200px_1fr]</code> (underscores stand for spaces). A CSS variable: <code>w-(--sidebar)</code>.', demo: { html: box('h-12 rounded-lg', ''), groups: [['w-[37px]', 'w-[12.5rem]', 'w-[60%]'], ['bg-[#bada55]', 'bg-[rgb(255_79_216)]']] } },
            { title: '@theme: your own tokens', text: 'In your CSS, <code>@theme { --color-brand-500: #f97316; }</code> creates <code>bg-brand-500</code>, <code>text-brand-500</code> and every other color class for it. <code>--spacing</code> changes the whole spacing scale.', demo: { html: box('rounded-xl p-5 font-bold', 'These colors came from an @theme'), groups: [['bg-neon-violet text-void-950', 'bg-neon-cyan text-void-950', 'bg-void-700 text-neon-gold']] } },
            { title: '@apply, @utility, @custom-variant', text: '<code>@apply</code> copies utilities into your own class. <code>@utility</code> creates a new utility that prefixes work with. <code>@custom-variant</code> creates a new prefix. The Forge games let you write all three.', demo: { html: box('rounded-xl bg-white/5 p-4 font-mono text-sm leading-relaxed', '.btn { @apply rounded-lg px-4 py-2; }<br>@utility glow { box-shadow: 0 0 12px gold; }<br>@custom-variant tall (@media (aspect-ratio &lt;= 4/3));'), groups: [['', 'text-neon-gold']] } }
        ],
        games: [
            { id: 'inv-arbitrary', type: 'invaders', title: 'Class Invaders: Bracket Raiders', pack: 'arbitrary' },
            { id: 'mock-forge', type: 'mockup', title: 'Mockup Rush: The Forge', levels: ['fg-theme', 'fg-apply', 'fg-utility', 'fg-variant'] }
        ]
    },
    {
        id: 'capstone', title: 'The Capstone', biome: 'summit', color: '#ffffff',
        blurb: 'Real components, start to finish.',
        lesson: [
            { title: 'Putting it together', text: 'A real component is just the chapters combined: layout (flex, grid), spacing, sizing, type, a look (borders, radius, shadow), states and breakpoints. Read a design from the outside in: container first, then its children.', demo: { html: box('w-72 rounded-3xl bg-white p-6 text-slate-900', '<p class="text-sm font-semibold tracking-wide text-violet-600 uppercase">Pro</p><p class="text-4xl font-black">$12</p><button class="mt-4 w-full rounded-xl bg-violet-600 py-2 font-semibold text-white">Go pro</button>'), groups: [['shadow-none', 'shadow-xl'], ['', 'ring-1 ring-slate-200']] } }
        ],
        games: [
            { id: 'mock-capstone', type: 'mockup', title: 'Mockup Rush: Final Builds', levels: ['cap-pricing', 'cap-login', 'cap-hero'] }
        ]
    }
];
