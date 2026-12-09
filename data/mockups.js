// Mockup Rush levels. The target is the scene wearing the solution; the player rebuilds it.
// targets: the slots the player fills (data-t in the scene). widths: responsive levels are matched at each.
// palette: for CSS levels, the lines in the pouch; the rest of the pouch is built from the solution.
const page = (inner, bg = 'bg-slate-100') => `<div class="grid min-h-dvh place-items-center ${bg} p-6">${inner}</div>`;

export const LEVELS = {
    // ----- Utility Classes 101 -----
    'fp-button': {
        title: 'Paint the Button', brief: 'A sky-500 background, white bold text, rounded corners (0.5rem).',
        scene: page('<button data-t="btn" class="px-5 py-2.5">Join the arcade</button>'),
        targets: { btn: 'Button' }, solution: { btn: 'rounded-lg bg-sky-500 font-bold text-white' }, par: 60
    },
    'fp-title': {
        title: 'Headline News', brief: 'A big (1.875rem) bold slate-900 headline, and a slate-500 italic tagline.',
        scene: page('<div class="text-center"><h1 data-t="title">Pixels Gone Wild</h1><p data-t="tagline" class="mt-2">Every style, restored by you.</p></div>', 'bg-white'),
        targets: { title: 'Headline', tagline: 'Tagline' }, solution: { title: 'text-3xl font-bold text-slate-900', tagline: 'italic text-slate-500' }, par: 75
    },
    'fp-tags': {
        title: 'Tag, You Are It', brief: 'Pill-shaped tags: fully round, emerald-100 background, emerald-700 text.',
        scene: page('<div class="flex gap-2"><span data-t="tag" class="px-3 py-1 text-sm">css</span><span data-t="tag" class="px-3 py-1 text-sm">utility</span><span data-t="tag" class="px-3 py-1 text-sm">fun</span></div>'),
        targets: { tag: 'Every tag' }, solution: { tag: 'rounded-full bg-emerald-100 text-emerald-700' }, par: 60
    },

    // ----- Borders, Radius & Shadow -----
    'card-profile': {
        title: 'Profile Card', brief: 'A white card with 1rem corners, 1.5rem padding and a large shadow. The avatar is a circle with a 4px sky-200 ring.',
        scene: page('<div data-t="card" class="w-72 text-center"><div data-t="avatar" class="mx-auto mb-3 size-20 bg-linear-to-br from-sky-400 to-indigo-500"></div><p class="font-bold">Ada Pixel</p><p class="text-sm text-slate-500">Layout wizard</p></div>'),
        targets: { card: 'Card', avatar: 'Avatar' }, solution: { card: 'rounded-2xl bg-white p-6 shadow-lg', avatar: 'rounded-full ring-4 ring-sky-200' }, par: 90
    },
    'card-alert': {
        title: 'Heads Up', brief: 'An amber-50 alert with 0.75rem corners, 1rem padding and a thick (4px) amber-500 left border. A semibold amber-800 title.',
        scene: page('<div data-t="box" class="w-80"><p data-t="title">Low on pixels</p><p class="mt-1 text-sm text-amber-700">Restore a few styles before the fog returns.</p></div>', 'bg-white'),
        targets: { box: 'Alert', title: 'Title' }, solution: { box: 'rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4', title: 'font-semibold text-amber-800' }, par: 90
    },
    'card-ticket': {
        title: 'Golden Ticket', brief: 'A violet-50 ticket with 1.5rem corners and a 2px dashed violet-300 border, 1.5rem padding. A huge (2.25rem) black-weight violet-700 price.',
        scene: page('<div data-t="ticket" class="w-72 text-center"><p class="text-sm text-violet-500">Admit one</p><p data-t="price">$0.00</p></div>'),
        targets: { ticket: 'Ticket', price: 'Price' }, solution: { ticket: 'rounded-3xl border-2 border-dashed border-violet-300 bg-violet-50 p-6', price: 'text-4xl font-black text-violet-700' }, par: 100
    },

    // ----- Position & Layers -----
    'pos-dot': {
        title: 'Online Now', brief: 'Pin the green dot to the avatar\'s top-right corner, poking out 0.25rem.',
        scene: page('<div data-t="avatar" class="size-20 rounded-full bg-linear-to-br from-pink-400 to-orange-300"><span data-t="dot" class="block size-5 rounded-full bg-emerald-500 ring-4 ring-white"></span></div>', 'bg-white'),
        targets: { avatar: 'Avatar', dot: 'Dot' }, solution: { avatar: 'relative', dot: 'absolute -top-1 -right-1' }, par: 90
    },
    'pos-caption': {
        title: 'Say Cheese', brief: 'The caption sits across the bottom of the photo, edge to edge.',
        scene: page('<div data-t="photo" class="h-48 w-80 overflow-hidden rounded-2xl bg-linear-to-br from-teal-400 to-sky-600"><p data-t="caption" class="bg-black/60 px-4 py-3 text-sm font-medium text-white">Sunrise over the grid</p></div>', 'bg-white'),
        targets: { photo: 'Photo', caption: 'Caption' }, solution: { photo: 'relative', caption: 'absolute inset-x-0 bottom-0' }, par: 90
    },
    'pos-modal': {
        title: 'Modal Behavior', brief: 'A dark backdrop covers the whole window. The dialog floats in its exact center.',
        scene: '<div class="min-h-dvh bg-white p-6"><p class="text-slate-400">Page content under the modal...</p><div data-t="backdrop" class="bg-slate-950/60"></div><div data-t="dialog" class="w-64 rounded-2xl bg-white p-6 shadow-2xl"><p class="font-bold">Save changes?</p><p class="mt-1 text-sm text-slate-500">Your styles will be kept.</p></div></div>',
        targets: { backdrop: 'Backdrop', dialog: 'Dialog' }, solution: { backdrop: 'fixed inset-0', dialog: 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2' }, par: 120
    },

    // ----- States & Variants -----
    'st-tabs': {
        title: 'Tab Switcher', brief: 'Only the selected tab (aria-selected="true") gets a white background, slate-900 text and a shadow.',
        scene: page('<div class="flex gap-1 rounded-xl bg-slate-200 p-1"><button data-t="tab" aria-selected="false" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-500">Day</button><button data-t="tab" aria-selected="true" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-500">Week</button><button data-t="tab" aria-selected="false" class="rounded-lg px-4 py-2 text-sm font-medium text-slate-500">Month</button></div>'),
        targets: { tab: 'Every tab' }, solution: { tab: 'aria-selected:bg-white aria-selected:text-slate-900 aria-selected:shadow' }, par: 100
    },
    'st-rows': {
        title: 'Zebra Crossing', brief: 'Every even row gets a slate-100 background. The first row is semibold.',
        scene: page(`<ul class="w-72 overflow-hidden rounded-xl border border-slate-200 bg-white">${['Ada', 'Grace', 'Linus', 'Margaret', 'Tim'].map(name => `<li data-t="row" class="px-4 py-2">${name}</li>`).join('')}</ul>`),
        targets: { row: 'Every row' }, solution: { row: 'even:bg-slate-100 first:font-semibold' }, par: 90
    },
    'st-todo': {
        title: 'Done and Dusted', brief: 'When the checkbox before it is checked, the label turns slate-400 and gets crossed out.',
        scene: page('<div class="flex flex-col gap-3 rounded-2xl bg-white p-6 shadow"><label class="flex items-center gap-3"><input type="checkbox" checked class="peer size-5"><span data-t="label">Learn flexbox</span></label><label class="flex items-center gap-3"><input type="checkbox" class="peer size-5"><span data-t="label">Learn grid</span></label><label class="flex items-center gap-3"><input type="checkbox" checked class="peer size-5"><span data-t="label">Learn colors</span></label></div>'),
        targets: { label: 'Every label' }, solution: { label: 'peer-checked:text-slate-400 peer-checked:line-through' }, par: 100
    },
    'st-form': {
        title: 'Form Police', brief: 'An invalid email gets a rose-500 border and rose-600 text. A disabled button is half transparent with a not-allowed cursor.',
        scene: page('<form class="flex w-72 flex-col gap-3 rounded-2xl bg-white p-6 shadow"><input data-t="email" type="email" value="not-an-email" class="rounded-lg border border-slate-300 px-3 py-2"><button data-t="send" disabled class="rounded-lg bg-sky-600 px-4 py-2 font-semibold text-white">Send</button></form>'),
        targets: { email: 'Email field', send: 'Button' }, solution: { email: 'invalid:border-rose-500 invalid:text-rose-600', send: 'disabled:cursor-not-allowed disabled:opacity-50' }, par: 110
    },

    // ----- Responsive Design -----
    'rs-stack': {
        title: 'Stack Attack', brief: 'Stacked on a phone. From md (768px) up, side by side.',
        widths: [{ w: 375, h: 460 }, { w: 900, h: 460 }],
        scene: '<div class="min-h-dvh bg-slate-100 p-6"><div data-t="wrap" class="gap-4"><div class="flex-1 rounded-xl bg-white p-5 shadow"><p class="font-bold">Learn</p><p class="text-sm text-slate-500">Read a chapter.</p></div><div class="flex-1 rounded-xl bg-white p-5 shadow"><p class="font-bold">Play</p><p class="text-sm text-slate-500">Beat the games.</p></div><div class="flex-1 rounded-xl bg-white p-5 shadow"><p class="font-bold">Master</p><p class="text-sm text-slate-500">Collect the stars.</p></div></div></div>',
        targets: { wrap: 'Container' }, solution: { wrap: 'flex flex-col md:flex-row' }, par: 90
    },
    'rs-nav': {
        title: 'Burger Time', brief: 'On a phone only the menu button shows. From md up, the links show instead.',
        widths: [{ w: 375, h: 300 }, { w: 900, h: 300 }],
        scene: '<div class="min-h-dvh bg-slate-50"><nav class="flex items-center justify-between bg-white px-6 py-4 shadow"><p class="text-lg font-black">Forge</p><div data-t="links" class="gap-6 text-sm font-medium text-slate-600"><a href="#">Learn</a><a href="#">Play</a><a href="#">Stars</a></div><button data-t="burger" class="rounded-lg border border-slate-300 px-3 py-1">Menu</button></nav></div>',
        targets: { links: 'Links', burger: 'Menu button' }, solution: { links: 'hidden md:flex', burger: 'md:hidden' }, par: 100
    },
    'rs-grid': {
        title: 'Gallery Grid', brief: 'One column on a phone, two from sm (640px), four from lg (1024px).',
        widths: [{ w: 375, h: 640 }, { w: 700, h: 640 }, { w: 1100, h: 640 }],
        scene: `<div class="min-h-dvh bg-slate-100 p-6"><div data-t="grid" class="gap-3">${['from-pink-400 to-rose-500', 'from-sky-400 to-blue-500', 'from-amber-300 to-orange-500', 'from-emerald-300 to-teal-500'].map(colors => `<div class="h-28 rounded-xl bg-linear-to-br ${colors}"></div>`).join('')}</div></div>`,
        targets: { grid: 'Grid' }, solution: { grid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' }, par: 100
    },
    'rs-hero': {
        title: 'Big Screen Energy', brief: 'The heading is 1.5rem on a phone and 3rem from md up. The section has 1rem padding, 3rem from md up.',
        widths: [{ w: 375, h: 380 }, { w: 900, h: 380 }],
        scene: '<section data-t="section" class="min-h-dvh bg-linear-to-br from-indigo-600 to-violet-700 text-white"><h1 data-t="title" class="font-black">Build it once. Fit every screen.</h1><p class="mt-3 text-indigo-100">Mobile first, then add the breakpoints.</p></section>',
        targets: { section: 'Section', title: 'Heading' }, solution: { section: 'p-4 md:p-12', title: 'text-2xl md:text-5xl' }, par: 110
    },

    // ----- Make It Yours -----
    'fg-theme': {
        title: 'Brand New', brief: 'The scene uses brand colors that do not exist yet. Create them in @theme: brand-50, brand-500 and brand-700, in orange.',
        scene: page('<div class="text-center"><button data-t="btn" class="rounded-xl bg-brand-500 px-5 py-3 font-bold text-brand-50">Brand new</button><p data-t="note" class="mt-3 text-sm text-brand-700">Defined once, used everywhere.</p></div>', 'bg-white'),
        targets: {}, css: '@theme {\n  \n}\n',
        solution: { css: '@theme {\n  --color-brand-50: #fff7ed;\n  --color-brand-500: #f97316;\n  --color-brand-700: #c2410c;\n}\n' },
        palette: ['--color-brand-500: #f97316;', '--brand-500: #f97316;', '--color-brand-50: #fff7ed;', '--color-brand-500: #0ea5e9;', '--color-brand-700: #c2410c;', '--color-brand: #c2410c;'],
        compare: ['btn', 'note'], par: 120
    },
    'fg-apply': {
        title: 'One Class to Rule', brief: 'Both buttons wear class="btn". Give .btn its look with @apply: emerald-600, white semibold text, 0.5rem corners, padding 0.5rem by 1rem.',
        scene: page('<div class="flex gap-3"><button data-t="b" class="btn">Save</button><button data-t="b" class="btn">Publish</button></div>', 'bg-white'),
        targets: {}, css: '.btn {\n  \n}\n',
        solution: { css: '.btn {\n  @apply rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white;\n}\n' },
        palette: ['@apply', 'rounded-lg', 'rounded-full', 'bg-emerald-600', 'bg-emerald-300', 'px-4', 'px-2', 'py-2', 'py-4', 'font-semibold', 'font-light', 'text-white', 'text-emerald-600'],
        compare: ['b'], par: 120
    },
    'fg-utility': {
        title: 'Custom Utility', brief: 'The selected tile wears aria-selected:glow-ring. Create glow-ring with @utility, so prefixes work on it: box-shadow: 0 0 0 3px #fff, 0 0 0 6px #a855f7.',
        scene: page('<div class="flex gap-4"><div data-t="tile" aria-selected="false" class="size-20 rounded-2xl bg-violet-200 aria-selected:glow-ring"></div><div data-t="tile" aria-selected="true" class="size-20 rounded-2xl bg-violet-200 aria-selected:glow-ring"></div><div data-t="tile" aria-selected="false" class="size-20 rounded-2xl bg-violet-200 aria-selected:glow-ring"></div></div>', 'bg-violet-50'),
        targets: {}, css: '',
        solution: { css: '@utility glow-ring {\n  box-shadow: 0 0 0 3px #fff, 0 0 0 6px #a855f7;\n}\n' },
        palette: [
            { text: '@utility glow-ring { ... }', insert: '@utility glow-ring {\n  |\n}\n' },
            { text: '.glow-ring { ... }', insert: '.glow-ring {\n  |\n}\n' },
            'box-shadow: 0 0 0 3px #fff, 0 0 0 6px #a855f7;', 'box-shadow: 0 0 0 6px #a855f7;'
        ],
        compare: ['tile'], par: 120
    },
    'fg-variant': {
        title: 'Theme Switch', brief: 'The card wears ocean:bg-sky-700 ocean:text-white, inside a section with data-theme="ocean". Teach Tailwind the ocean variant.',
        scene: '<section data-theme="ocean" class="grid min-h-dvh place-items-center bg-slate-100 p-6"><div data-t="card" class="rounded-2xl bg-slate-200 p-6 text-slate-700 ocean:bg-sky-700 ocean:text-white"><p class="font-bold">Deep blue</p><p class="text-sm">Styled by a variant you wrote.</p></div></section>',
        targets: {}, css: '',
        solution: { css: '@custom-variant ocean (&:where([data-theme=ocean] *));\n' },
        palette: [
            { text: '@custom-variant ocean (&:where([data-theme=ocean] *));', insert: '@custom-variant ocean (&:where([data-theme=ocean] *));\n' },
            { text: '@custom-variant ocean (&:where(.ocean *));', insert: '@custom-variant ocean (&:where(.ocean *));\n' },
            { text: '@custom-variant ocean (@media (prefers-color-scheme: dark));', insert: '@custom-variant ocean (@media (prefers-color-scheme: dark));\n' },
            { text: '@custom-variant sea (&:where([data-theme=ocean] *));', insert: '@custom-variant sea (&:where([data-theme=ocean] *));\n' }
        ],
        compare: ['card'], par: 90
    },

    // ----- Capstone -----
    'cap-pricing': {
        title: 'Pricing Card', brief: 'Rebuild the pro plan: a white rounded card with a big shadow and a thin ring, a violet uppercase label, a giant price, a feature list with gaps, and a full-width violet button.',
        scene: page('<div data-t="card" class="w-80"><p data-t="plan">Pro</p><p data-t="price">$12<span class="text-base font-medium text-slate-400">/mo</span></p><ul data-t="list" class="mt-6 text-slate-600"><li>Every chapter</li><li>Every game</li><li>Bragging rights</li></ul><button data-t="cta" class="mt-8">Go pro</button></div>'),
        targets: { card: 'Card', plan: 'Plan label', price: 'Price', list: 'Feature list', cta: 'Button' },
        solution: { card: 'rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200', plan: 'text-sm font-semibold tracking-wide text-violet-600 uppercase', price: 'text-5xl font-black', list: 'flex flex-col gap-2', cta: 'w-full rounded-xl bg-violet-600 py-3 font-semibold text-white' },
        par: 240
    },
    'cap-login': {
        title: 'Sign-in Screen', brief: 'A white card with 1rem corners, 2rem padding and a shadow. A bold 1.5rem heading. Full-width inputs with slate-300 borders. A full-width slate-900 button.',
        scene: page('<form data-t="card" class="w-80"><h1 data-t="heading" class="mb-6">Welcome back</h1><input data-t="field" class="mb-3" placeholder="Email"><input data-t="field" class="mb-5" type="password" placeholder="Password"><button data-t="cta">Sign in</button></form>'),
        targets: { card: 'Card', heading: 'Heading', field: 'Both inputs', cta: 'Button' },
        solution: { card: 'rounded-2xl bg-white p-8 shadow-lg', heading: 'text-2xl font-bold', field: 'w-full rounded-lg border border-slate-300 px-3 py-2', cta: 'w-full rounded-lg bg-slate-900 py-2.5 font-semibold text-white' },
        par: 210
    },
    'cap-hero': {
        title: 'Landing Hero', brief: 'On a phone: a centered column. From md up: a row with 3rem padding, a 3rem heading and the picture taking half the width.',
        widths: [{ w: 375, h: 560 }, { w: 1000, h: 560 }],
        scene: '<section data-t="hero" class="min-h-dvh bg-slate-950 text-white"><div class="flex-1"><h1 data-t="title" class="font-black">Style anything in minutes</h1><p class="mt-3 text-slate-400">Utility classes, straight in your HTML.</p></div><div data-t="art" class="rounded-3xl bg-linear-to-br from-fuchsia-500 to-cyan-400"></div></section>',
        targets: { hero: 'Section', title: 'Heading', art: 'Picture' },
        solution: { hero: 'flex flex-col items-center gap-8 p-6 md:flex-row md:p-12', title: 'text-3xl md:text-5xl', art: 'h-40 w-full md:h-64 md:w-1/2' },
        par: 240
    }
};
