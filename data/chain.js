// Chain Forge: orders in plain words, forged link by link.
// VARIANTS: what each variant link means. kind 'state' = a condition that can be switched on and off in the preview,
// kind 'struct' = decided by the element's place in the page (always applied in the preview).
export const VARIANTS = {
    'hover:': { when: 'hovered', css: '&:hover', kind: 'state' },
    'focus:': { when: 'focused', css: '&:focus', kind: 'state' },
    'active:': { when: 'pressed', css: '&:active', kind: 'state' },
    'disabled:': { when: 'disabled', css: '&:disabled', kind: 'state' },
    'dark:': { when: 'dark mode', css: '@media (prefers-color-scheme: dark)', kind: 'state' },
    'md:': { when: 'screen 768px or wider', css: '@media (width >= 48rem)', kind: 'state' },
    'lg:': { when: 'screen 1024px or wider', css: '@media (width >= 64rem)', kind: 'state' },
    'max-md:': { when: 'screen under 768px', css: '@media (width < 48rem)', kind: 'state' },
    'group-hover:': { when: 'parent group hovered', css: '&:is(:where(.group):hover *)', kind: 'state' },
    'peer-checked:': { when: 'peer checkbox checked', css: '&:is(:where(.peer):checked ~ *)', kind: 'state' },
    'has-[:checked]:': { when: 'contains a checked input', css: '&:has(:checked)', kind: 'state' },
    'data-[state=open]:': { when: 'data-state="open"', css: '&[data-state="open"]', kind: 'state' },
    'aria-expanded:': { when: 'aria-expanded="true"', css: '&[aria-expanded="true"]', kind: 'state' },
    'motion-reduce:': { when: 'reduced motion on', css: '@media (prefers-reduced-motion: reduce)', kind: 'state' },
    'first:': { when: 'first child', css: '&:first-child', kind: 'struct' },
    'odd:': { when: 'odd rows', css: '&:nth-child(odd)', kind: 'struct' },
    'not-first:': { when: 'every child but the first', css: '&:not(:first-child)', kind: 'struct' },
    'before:': { when: 'its ::before part', css: '&::before', kind: 'struct' }
};

// text: the order. variants + utility: the answer (variants in any order, utility last).
// decoys: extra chips in the tray. preview: scene 'box' (one element) or 'list' (four rows), its label and base classes.
export const ORDERS = [
    // tier 1: one everyday variant
    { tier: 1, text: 'On hover, make the background pink 500.', variants: ['hover:'], utility: 'bg-pink-500', decoys: ['focus:', 'active:', 'group-hover:', 'bg-pink-400', 'text-pink-500'], preview: { scene: 'box', label: 'Noodle Bar', base: 'bg-void-700 text-white' } },
    { tier: 1, text: 'When it is focused, show a 2px ring.', variants: ['focus:'], utility: 'ring-2', decoys: ['hover:', 'visited:', 'checked:', 'ring-0', 'border-2'], preview: { scene: 'box', label: 'Search', base: 'bg-void-700 text-white ring-neon-cyan' } },
    { tier: 1, text: 'In dark mode, give it a slate 900 background.', variants: ['dark:'], utility: 'bg-slate-900', decoys: ['md:', 'hover:', 'night:', 'bg-slate-100', 'text-slate-900'], preview: { scene: 'box', label: 'Card', base: 'bg-white text-slate-400' } },
    { tier: 1, text: 'When it is disabled, drop it to half opacity.', variants: ['disabled:'], utility: 'opacity-50', decoys: ['enabled:', 'checked:', 'hover:', 'opacity-5', 'opacity-25'], preview: { scene: 'box', label: 'Send', base: 'bg-neon-cyan text-void-950' } },
    { tier: 1, text: 'The first child only: no top border.', variants: ['first:'], utility: 'border-t-0', decoys: ['last:', 'odd:', 'only:', 'border-0', 'border-t'], preview: { scene: 'list', base: 'border-t-2 border-neon-cyan/70' } },
    { tier: 1, text: 'Odd rows get a faint stripe: white at 5%.', variants: ['odd:'], utility: 'bg-white/5', decoys: ['even:', 'first:', 'last:', 'bg-white', 'bg-white/50'], preview: { scene: 'list', base: '' } },
    // tier 2: one rarer variant
    { tier: 2, text: 'When the parent group is hovered, show it: opacity 100.', variants: ['group-hover:'], utility: 'opacity-100', decoys: ['hover:', 'peer-hover:', 'group-focus:', 'opacity-0', 'opacity-50'], preview: { scene: 'box', label: 'Secret menu', base: 'bg-neon-violet text-void-950 opacity-20' } },
    { tier: 2, text: 'When the checkbox before it (its peer) is checked, strike the text through.', variants: ['peer-checked:'], utility: 'line-through', decoys: ['checked:', 'peer-focus:', 'has-[:checked]:', 'underline', 'italic'], preview: { scene: 'box', label: 'Buy noodles', base: 'bg-void-700 text-white' } },
    { tier: 2, text: 'Give it a before pseudo-element whose content is a star.', variants: ['before:'], utility: 'content-[\'★\']', decoys: ['after:', 'first:', 'marker:', 'content-none', 'list-disc'], preview: { scene: 'box', label: ' Special', base: 'bg-void-700 text-neon-gold' } },
    { tier: 2, text: 'If it contains a checked input, give it a 2px ring.', variants: ['has-[:checked]:'], utility: 'ring-2', decoys: ['checked:', 'peer-checked:', 'focus:', 'ring-0', 'border-2'], preview: { scene: 'box', label: 'Option A', base: 'bg-void-700 text-white ring-neon-lime' } },
    { tier: 2, text: 'When its data-state is "open", flip the arrow: rotate 180.', variants: ['data-[state=open]:'], utility: 'rotate-180', decoys: ['open:', 'aria-expanded:', 'data-[state=closed]:', 'rotate-90', 'rotate-45'], preview: { scene: 'box', label: '▼', base: 'bg-void-700 text-2xl text-neon-cyan transition' } },
    { tier: 2, text: 'When aria-expanded is true, make the text bold.', variants: ['aria-expanded:'], utility: 'font-bold', decoys: ['aria-checked:', 'open:', 'data-[state=open]:', 'font-light', 'font-medium'], preview: { scene: 'box', label: 'Menu', base: 'bg-void-700 font-light text-white' } },
    { tier: 2, text: 'Every row except the first gets a top border.', variants: ['not-first:'], utility: 'border-t', decoys: ['first:', 'last:', 'not-last:', 'border-t-0', 'border-b'], preview: { scene: 'list', base: 'border-neon-cyan/70' } },
    { tier: 2, text: 'Below the medium breakpoint, remove it from the page (display: none).', variants: ['max-md:'], utility: 'hidden', decoys: ['md:', 'sm:', 'max-lg:', 'invisible', 'opacity-0'], preview: { scene: 'box', label: 'Sidebar', base: 'bg-void-700 text-white' } },
    { tier: 2, text: 'If the user asks for reduced motion, stop the animation.', variants: ['motion-reduce:'], utility: 'animate-none', decoys: ['motion-safe:', 'print:', 'hover:', 'animate-spin', 'transition-none'], preview: { scene: 'box', label: 'Bounce', base: 'animate-bounce bg-neon-pink text-void-950' } },
    // tier 3: two stacked
    { tier: 3, text: 'On medium screens and up, when focused: a 2px ring.', variants: ['md:', 'focus:'], utility: 'ring-2', decoys: ['max-md:', 'sm:', 'hover:', 'ring-4', 'border-2'], preview: { scene: 'box', label: 'Search', base: 'bg-void-700 text-white ring-neon-cyan' } },
    { tier: 3, text: 'In dark mode, on hover: turn the text cyan 300.', variants: ['dark:', 'hover:'], utility: 'text-cyan-300', decoys: ['focus:', 'md:', 'group-hover:', 'bg-cyan-300', 'text-cyan-500'], preview: { scene: 'box', label: 'Read more', base: 'bg-void-700 text-white' } },
    { tier: 3, text: 'On large screens, odd rows get white at 5%.', variants: ['lg:', 'odd:'], utility: 'bg-white/5', decoys: ['even:', 'md:', 'max-lg:', 'first:', 'bg-white'], preview: { scene: 'list', base: '' } },
    { tier: 3, text: 'Below medium, the first row loses its top border.', variants: ['max-md:', 'first:'], utility: 'border-t-0', decoys: ['md:', 'last:', 'not-first:', 'border-t', 'border-0'], preview: { scene: 'list', base: 'border-t-2 border-neon-cyan/70' } },
    // tier 4: three stacked
    { tier: 4, text: 'On medium screens and up, in dark mode, on hover: a pink 500 background.', variants: ['md:', 'dark:', 'hover:'], utility: 'bg-pink-500', decoys: ['max-md:', 'focus:', 'group-hover:', 'bg-pink-400', 'text-pink-500'], preview: { scene: 'box', label: 'Noodle Bar', base: 'bg-void-700 text-white' } },
    { tier: 4, text: 'On medium screens and up, in dark mode, when the peer checkbox is checked: strike the text through.', variants: ['md:', 'dark:', 'peer-checked:'], utility: 'line-through', decoys: ['lg:', 'checked:', 'has-[:checked]:', 'underline', 'peer-focus:'], preview: { scene: 'box', label: 'Buy noodles', base: 'bg-void-700 text-white' } },
    { tier: 4, text: 'Below medium, in dark mode, odd rows get white at 5%.', variants: ['max-md:', 'dark:', 'odd:'], utility: 'bg-white/5', decoys: ['md:', 'even:', 'first:', 'hover:', 'bg-white'], preview: { scene: 'list', base: '' } }
];

// How many orders of each tier one game takes, in order.
export const PLAN = [[1, 4], [2, 4], [3, 2], [4, 2]];

// What each answer utility writes, in a few words (shown after a forge).
export const UTILITIES = {
    'bg-pink-500': 'background-color: pink 500',
    'ring-2': 'box-shadow: a 2px ring',
    'bg-slate-900': 'background-color: slate 900',
    'opacity-50': 'opacity: 0.5',
    'border-t-0': 'border-top-width: 0',
    'bg-white/5': 'background-color: white at 5%',
    'opacity-100': 'opacity: 1',
    'line-through': 'text-decoration-line: line-through',
    'content-[\'★\']': 'content: \'★\'',
    'rotate-180': 'rotate: 180deg',
    'font-bold': 'font-weight: 700',
    'border-t': 'border-top-width: 1px',
    hidden: 'display: none',
    'animate-none': 'animation: none',
    'text-cyan-300': 'color: cyan 300'
};
