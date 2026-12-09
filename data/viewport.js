// Viewport Pilot: orders for the resizable window.
// code: the classes on the highlighted element, written the way you would for a real viewport (sm: md: lg: ...).
// goal: the one class from `code` that has to be the winner when the player taps Hold.
// scene: markup for the mini page; {code} is replaced by the classes (the game runs them as container queries,
// because the "browser window" is a div, not a real viewport).

export const MIN_WIDTH = 320;
export const MAX_WIDTH = 1360;

export const BREAKPOINTS = [
    { name: 'sm', rem: 40 },
    { name: 'md', rem: 48 },
    { name: 'lg', rem: 64 },
    { name: 'xl', rem: 80 }
];

const card = (n, color) => `<div class="grid h-52 place-items-center rounded-3xl ${color} text-8xl font-black text-white/90">${n}</div>`;
const COLORS = ['bg-sky-500', 'bg-pink-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-rose-500', 'bg-cyan-600', 'bg-indigo-500'];
const cards = count => Array.from({ length: count }, (_, index) => card(index + 1, COLORS[index % COLORS.length])).join('');
const bar = (width, tone = 'bg-slate-300') => `<div class="h-8 ${width} rounded-full ${tone}"></div>`;
const topbar = '<div class="flex items-center gap-5 bg-slate-900 px-10 py-6"><div class="size-14 rounded-2xl bg-pink-500"></div><div class="h-8 w-48 rounded-full bg-white/80"></div></div>';

const SCENES = {
    cards: `${topbar}<div class="p-10"><div class="grid gap-8 {code}">${cards(6)}</div></div>`,
    cols: `${topbar}<div class="p-10"><div class="grid gap-6 {code}">${cards(12)}</div></div>`,
    nav: `<nav class="flex gap-5 bg-slate-900 p-8 {code}"><div class="h-16 w-16 shrink-0 rounded-2xl bg-pink-500"></div>${['Menu', 'Hours', 'Find us'].map(text => `<div class="grid h-16 w-56 shrink-0 place-items-center rounded-2xl bg-white/15 text-4xl font-bold text-white">${text}</div>`).join('')}</nav><div class="space-y-6 p-10"><div class="h-64 rounded-3xl bg-sky-400"></div>${bar('w-3/4')}${bar('w-1/2')}</div>`,
    sidebar: `<div class="flex h-full"><aside class="w-80 shrink-0 space-y-6 bg-indigo-600 p-8 {code}"><div class="text-5xl font-black text-white">Sidebar</div>${bar('w-full', 'bg-white/40')}${bar('w-3/4', 'bg-white/40')}${bar('w-full', 'bg-white/40')}${bar('w-1/2', 'bg-white/40')}</aside><main class="min-w-0 flex-1 space-y-6 p-10"><div class="h-16 w-2/3 rounded-2xl bg-slate-800"></div><div class="h-72 rounded-3xl bg-amber-400"></div>${bar('w-full')}${bar('w-5/6')}${bar('w-2/3')}</main></div>`,
    title: `${topbar}<div class="space-y-8 p-10"><h1 class="leading-none font-black text-slate-900 {code}">Neon Noodles</h1>${bar('w-3/4')}${bar('w-1/2')}<div class="h-64 rounded-3xl bg-pink-400"></div></div>`,
    banner: `<div class="bg-pink-500 py-8 text-center text-5xl font-black text-white {code}">SALE &middot; 2 for 1</div>${topbar}<div class="space-y-6 p-10"><div class="h-64 rounded-3xl bg-sky-400"></div>${bar('w-3/4')}${bar('w-1/2')}${bar('w-2/3')}</div>`,
    media: `${topbar}<div class="flex gap-8 p-10 {code}"><div class="h-72 w-full max-w-md shrink-0 rounded-3xl bg-linear-to-br from-amber-300 to-pink-500"></div><div class="min-w-0 flex-1 space-y-6"><div class="h-14 w-4/5 rounded-2xl bg-slate-800"></div>${bar('w-full')}${bar('w-5/6')}${bar('w-2/3')}</div></div>`,
    panel: `${topbar}<div class="p-10"><div class="grid h-80 place-items-center rounded-3xl bg-emerald-500 text-6xl font-black text-white {code}">Panel</div><div class="mt-8 space-y-6">${bar('w-full')}${bar('w-2/3')}</div></div>`,
    badge: `${topbar}<div class="flex flex-col items-center gap-8 p-10"><div class="grid size-72 place-items-center rounded-full bg-slate-300 text-7xl font-black text-white {code}">NEW</div>${bar('w-2/3')}${bar('w-1/2')}</div>`,
    notice: `${topbar}<div class="space-y-6 p-10"><div class="rounded-3xl bg-amber-400 p-8 text-5xl font-black text-slate-900 {code}">Tablet deal!</div><div class="h-56 rounded-3xl bg-sky-400"></div>${bar('w-3/4')}${bar('w-1/2')}</div>`,
    center: `${topbar}<div class="space-y-8 p-10"><h1 class="text-7xl leading-none font-black text-slate-900 {code}">Open late</h1><div class="h-64 rounded-3xl bg-violet-400"></div>${bar('w-3/4')}${bar('w-1/2')}</div>`
};

export const ORDERS = [
    // tier 1: one min-width breakpoint, mobile first
    { tier: 1, scene: SCENES.cards, order: 'Make the cards sit in two columns', code: ['grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3'], goal: 'md:grid-cols-2', why: 'md: starts at 48rem and wins until lg: takes over at 64rem.' },
    { tier: 1, scene: SCENES.nav, order: 'Stack the nav links', code: ['flex-col', 'sm:flex-row'], goal: 'flex-col', why: 'No prefix means every width. sm:flex-row replaces it from 40rem up.' },
    { tier: 1, scene: SCENES.sidebar, order: 'Hide the sidebar', code: ['hidden', 'lg:block'], goal: 'hidden', why: 'hidden is the phone default. lg:block brings the sidebar back at 64rem.' },
    { tier: 1, scene: SCENES.title, order: 'Make the title its biggest', code: ['text-5xl', 'md:text-7xl', 'xl:text-9xl'], goal: 'xl:text-9xl', why: 'xl: starts at 80rem (1280px). Below that, md:text-7xl still wins.' },
    // tier 2: more steps, or the first max- variant
    { tier: 2, scene: SCENES.cols, order: 'Three columns, exactly', code: ['grid-cols-2', 'sm:grid-cols-3', 'xl:grid-cols-6'], goal: 'sm:grid-cols-3', why: 'sm: holds from 40rem all the way to xl: at 80rem. md and lg have nothing to say here.' },
    { tier: 2, scene: SCENES.banner, order: 'Make the pink banner disappear', code: ['max-md:hidden'], goal: 'max-md:hidden', why: 'max-md: means below 48rem. From 48rem up the class does nothing.' },
    { tier: 2, scene: SCENES.media, order: 'Put the photo beside the text', code: ['flex-col', 'lg:flex-row'], goal: 'lg:flex-row', why: 'lg: is 64rem (1024px) and up.' },
    { tier: 2, scene: SCENES.panel, order: 'Make the panel half the window', code: ['w-full', 'md:w-1/2', 'xl:w-1/3'], goal: 'md:w-1/2', why: 'md:w-1/2 wins from 48rem until xl:w-1/3 at 80rem.' },
    // tier 3: ranges and one-off breakpoints
    { tier: 3, scene: SCENES.badge, order: 'Light the badge up pink', code: ['md:max-lg:bg-pink-500'], goal: 'md:max-lg:bg-pink-500', why: 'Stacking md: and max-lg: makes a range: 48rem up to, not including, 64rem.' },
    { tier: 3, scene: SCENES.notice, order: 'Show the tablet-only deal', code: ['hidden', 'sm:max-lg:block'], goal: 'sm:max-lg:block', why: 'sm:max-lg: is only true from 40rem to just under 64rem.' },
    { tier: 3, scene: SCENES.center, order: 'Center the heading', code: ['max-sm:text-center'], goal: 'max-sm:text-center', why: 'max-sm: is below 40rem (640px): phones only.' },
    { tier: 3, scene: SCENES.cols, order: 'Four columns', code: ['grid-cols-2', 'min-[900px]:grid-cols-4'], goal: 'min-[900px]:grid-cols-4', why: 'min-[900px]: is a one-off breakpoint: any width you write in the brackets.' }
];
