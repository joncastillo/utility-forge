// Every rune (Tailwind utility or idea) the game teaches. "k" is what the player types,
// "m" matches ideas that are not a single class, such as arbitrary values.
window.UF = window.UF || {};

UF.CODEX_GROUPS = [
    'Display', 'Flexbox', 'Spacing', 'Position & size', 'Box look', 'Text',
    'Images & interaction', 'States', 'Responsive', 'The Forge'
];

UF.CODEX = [
    // Display
    { k: 'hidden', g: 'Display', d: 'display: none. The element is taken out of the layout and takes no space at all.' },
    { k: 'block', g: 'Display', d: 'display: block. The element starts on its own line and fills the width it is given.' },
    { k: 'contents', g: 'Display', d: 'display: contents. The element\'s own box disappears (border, padding, background), and its children are laid out as if they belonged to its parent.' },
    { k: 'grid', g: 'Display', d: 'display: grid. Lays the children out in rows and columns, set with grid-cols-* and friends.' },
    { k: 'flex', g: 'Display', d: 'display: flex. The children line up in a row (or a column) and can grow, shrink and be aligned.' },

    // Flexbox
    { k: 'flex-col', g: 'Flexbox', d: 'flex-direction: column. Flex children stack from top to bottom instead of left to right.' },
    { k: 'flex-wrap', g: 'Flexbox', d: 'flex-wrap: wrap. Children that do not fit move onto a new line instead of overflowing.' },
    { k: 'items-center', g: 'Flexbox', d: 'align-items: center. Centers the children on the cross axis (vertically in a row, horizontally in a column).' },
    { k: 'items-end', g: 'Flexbox', d: 'align-items: flex-end. The children sit at the end of the cross axis: the bottom, in a row.' },
    { k: 'items-start', g: 'Flexbox', d: 'align-items: flex-start. The children sit at the start of the cross axis and keep their own height instead of stretching.' },
    { k: 'justify-center', g: 'Flexbox', d: 'justify-content: center. Packs the children together in the middle of the main axis.' },
    { k: 'justify-between', g: 'Flexbox', d: 'justify-content: space-between. The first child at the start, the last at the end, equal space between the rest.' },
    { k: 'self-stretch', g: 'Flexbox', d: 'align-self: stretch. This one child stretches across the cross axis, whatever its parent\'s items-* says.' },
    { k: 'order-last', g: 'Flexbox', d: 'order: 9999. Moves this child to the end of the row or column without touching the HTML.' },
    { k: 'grow', g: 'Flexbox', d: 'flex-grow: 1. The child takes a share of the space that is left over.' },
    { k: 'basis-0', g: 'Flexbox', d: 'flex-basis: 0. The child starts from zero before growing, so growing children end up the same size whatever their content.' },
    { k: 'shrink-0', g: 'Flexbox', d: 'flex-shrink: 0. The child is never squeezed smaller than its own size.' },
    { k: 'gap-3', g: 'Flexbox', d: 'gap: 0.75rem (12px) between flex or grid children.' },
    { k: 'gap-4', g: 'Flexbox', d: 'gap: 1rem (16px) between flex or grid children, across and down.' },
    { k: 'gap-6', g: 'Flexbox', d: 'gap: 1.5rem (24px) between flex or grid children.' },

    // Spacing
    { k: 'mb-2', g: 'Spacing', d: 'margin-bottom: 0.5rem (8px). Margin is the space outside the border.' },
    { k: 'mb-4', g: 'Spacing', d: 'margin-bottom: 1rem (16px). 4 steps of --spacing (0.25rem each).' },
    { k: 'mb-5', g: 'Spacing', d: 'margin-bottom: 1.25rem (20px).' },
    { k: 'mb-6', g: 'Spacing', d: 'margin-bottom: 1.5rem (24px).' },
    { k: 'mt-3', g: 'Spacing', d: 'margin-top: 0.75rem (12px).' },
    { k: 'mt-6', g: 'Spacing', d: 'margin-top: 1.5rem (24px).' },
    { k: 'mx-auto', g: 'Spacing', d: 'margin-left and margin-right: auto. Centers a block that has a set width inside its parent.' },
    { k: '-ml-1', g: 'Spacing', d: 'margin-left: -0.25rem. A minus sign makes the margin negative: the element is pulled 4px to the left.' },
    { k: 'p-0', g: 'Spacing', d: 'padding: 0 on all four sides. Padding is the space inside the border.' },
    { k: 'p-4', g: 'Spacing', d: 'padding: 1rem (16px) on all four sides.' },
    { k: 'p-5', g: 'Spacing', d: 'padding: 1.25rem (20px) on all four sides.' },
    { k: 'p-6', g: 'Spacing', d: 'padding: 1.5rem (24px) on all four sides.' },
    { k: 'px-1', g: 'Spacing', d: 'padding-left and padding-right: 0.25rem (4px). x means the horizontal sides.' },
    { k: 'px-2', g: 'Spacing', d: 'padding-left and padding-right: 0.5rem (8px).' },
    { k: 'px-3.5', g: 'Spacing', d: 'padding-left and padding-right: 0.875rem (14px). Half steps like 3.5 exist too.' },
    { k: 'px-4', g: 'Spacing', d: 'padding-left and padding-right: 1rem (16px).' },
    { k: 'py-1', g: 'Spacing', d: 'padding-top and padding-bottom: 0.25rem (4px). y means the vertical sides.' },
    { k: 'py-2.5', g: 'Spacing', d: 'padding-top and padding-bottom: 0.625rem (10px).' },
    { k: 'py-10', g: 'Spacing', d: 'padding-top and padding-bottom: 2.5rem (40px).' },
    { k: 'pt-5', g: 'Spacing', d: 'padding-top: 1.25rem (20px).' },
    { k: 'pb-0', g: 'Spacing', d: 'padding-bottom: 0. Overrides the bottom part of a py-* or p-*, because the more specific side wins.' },
    { k: 'pb-10', g: 'Spacing', d: 'padding-bottom: 2.5rem (40px).' },
    { k: 'space-y-2', g: 'Spacing', d: 'Puts 0.5rem (8px) of space between stacked children, by giving each child except the last a margin.' },
    { k: 'space-y-3', g: 'Spacing', d: 'Puts 0.75rem (12px) of space between stacked children.' },

    // Position & size
    { k: 'relative', g: 'Position & size', d: 'position: relative. The element stays in the flow, and becomes the anchor for absolute children inside it.' },
    { k: 'absolute', g: 'Position & size', d: 'position: absolute. Taken out of the flow and placed against the nearest positioned ancestor.' },
    { k: 'inset-0', g: 'Position & size', d: 'top, right, bottom and left: 0. Pins all four edges to the anchor, so the element covers it exactly.' },
    { k: 'size-full', g: 'Position & size', d: 'width: 100% and height: 100%.' },
    { k: 'size-5', g: 'Position & size', d: 'width and height: 1.25rem (20px). Handy for icons.' },
    { k: 'w-full', g: 'Position & size', d: 'width: 100% of the parent.' },
    { k: 'w-auto', g: 'Position & size', d: 'width: auto. As wide as the content or the layout decides.' },
    { k: 'max-w-md', g: 'Position & size', d: 'max-width: 28rem (448px). Can be narrower, never wider.' },
    { k: 'max-w-2xl', g: 'Position & size', d: 'max-width: 42rem (672px).' },
    { k: 'max-w-none', g: 'Position & size', d: 'max-width: none. Removes a cap that another class set.' },
    { k: 'h-0', g: 'Position & size', d: 'height: 0.' },
    { k: 'min-h-24', g: 'Position & size', d: 'min-height: 6rem (96px). Can grow taller, never shorter.' },
    { k: 'min-h-48', g: 'Position & size', d: 'min-height: 12rem (192px).' },
    { k: 'min-h-dvh', g: 'Position & size', d: 'min-height: 100dvh. At least as tall as the visible window (dynamic viewport height, which follows phone toolbars).' },
    { k: 'aspect-[w/h]', g: 'Position & size', d: 'aspect-ratio with any ratio, like aspect-[3840/2176]. The height follows the width.', m: (t, base) => /^aspect-\[/.test(base) },
    { k: 'w-(--var)', g: 'Position & size', d: 'Round brackets are shorthand for a CSS variable: w-(--stage-width) means width: var(--stage-width).', m: (t, base) => /-\(--/.test(base) },
    { k: '[arbitrary]', g: 'Position & size', d: 'Square brackets take any value Tailwind has no class for: mb-[13px], pl-[calc(var(--w)*0.5)].', m: (t, base) => base.includes('[') },

    // Box look
    { k: 'rounded-md', g: 'Box look', d: 'border-radius: 0.375rem (6px).' },
    { k: 'rounded-lg', g: 'Box look', d: 'border-radius: 0.5rem (8px).' },
    { k: 'rounded-2xl', g: 'Box look', d: 'border-radius: 1rem (16px).' },
    { k: 'rounded-3xl', g: 'Box look', d: 'border-radius: 1.5rem (24px).' },
    { k: 'border', g: 'Box look', d: 'border-width: 1px on all four sides.' },
    { k: 'border-t', g: 'Box look', d: 'border-top-width: 1px. A line on the top edge only.' },
    { k: 'border-dashed', g: 'Box look', d: 'border-style: dashed.' },
    { k: 'border-stone-200/80', g: 'Box look', d: 'Border color stone-200 at 80% opacity.' },
    { k: 'border-stone-300', g: 'Box look', d: 'Border color stone-300.' },
    { k: 'border-stone-400', g: 'Box look', d: 'Border color stone-400, a little darker.' },
    { k: 'bg-white', g: 'Box look', d: 'background-color: white.' },
    { k: 'bg-white/85', g: 'Box look', d: 'White background at 85% opacity, so what is behind shows through a little.' },
    { k: 'bg-stone-100', g: 'Box look', d: 'background-color: stone-100, a warm light grey.' },
    { k: 'bg-black/55', g: 'Box look', d: 'Black background at 55% opacity: dark glass that keeps white text readable.' },
    { k: 'shadow-sm', g: 'Box look', d: 'A small, subtle shadow.' },
    { k: 'shadow-xl', g: 'Box look', d: 'A large, soft shadow.' },
    { k: 'shadow-stone-900/5', g: 'Box look', d: 'Tints the shadow stone-900 at 5% opacity. Works together with a shadow size class.' },
    { k: 'backdrop-blur-md', g: 'Box look', d: 'backdrop-filter: blur(12px). Blurs whatever is behind the element: frosted glass.' },
    { k: 'opacity-60', g: 'Box look', d: 'opacity: 0.6. The whole element, content included, at 60%.' },
    { k: '/opacity', g: 'Box look', d: 'A slash after a color sets its opacity: bg-white/85 is white at 85%.', m: (t, base) => /^(bg|text|border|shadow|outline|ring|from|via|to)-.+\/\d+$/.test(base) },

    // Text
    { k: 'text-xs', g: 'Text', d: 'font-size: 0.75rem (12px), with a matching line height.' },
    { k: 'text-sm', g: 'Text', d: 'font-size: 0.875rem (14px), with a matching line height.' },
    { k: 'text-3xl', g: 'Text', d: 'font-size: 1.875rem (30px), with a matching line height.' },
    { k: 'text-center', g: 'Text', d: 'text-align: center.' },
    { k: 'font-sans', g: 'Text', d: 'font-family: the sans-serif font stack from the theme.' },
    { k: 'font-semibold', g: 'Text', d: 'font-weight: 600.' },
    { k: 'font-bold', g: 'Text', d: 'font-weight: 700.' },
    { k: 'tracking-tight', g: 'Text', d: 'letter-spacing: -0.025em. Letters slightly closer, good for big headings.' },
    { k: 'tracking-wide', g: 'Text', d: 'letter-spacing: 0.025em. Letters slightly apart. In em, so it grows with the text.' },
    { k: 'leading-tight', g: 'Text', d: 'line-height: 1.25. Lines close together.' },
    { k: 'leading-relaxed', g: 'Text', d: 'line-height: 1.625. Airy lines, easy to read.' },
    { k: 'text-white', g: 'Text', d: 'color: white.' },
    { k: 'text-stone-600', g: 'Text', d: 'color: stone-600, a muted grey for secondary text.' },
    { k: 'text-stone-900', g: 'Text', d: 'color: stone-900, nearly black.' },
    { k: 'text-accent-700', g: 'Text', d: 'color: accent-700, a color from your own @theme.' },
    { k: 'break-words', g: 'Text', d: 'overflow-wrap: break-word. Long words and links wrap instead of overflowing their box.' },
    { k: 'whitespace-pre-wrap', g: 'Text', d: 'white-space: pre-wrap. Keeps the line breaks and spaces that were typed, and still wraps long lines.' },
    { k: 'underline', g: 'Text', d: 'text-decoration-line: underline.' },
    { k: 'underline-offset-4', g: 'Text', d: 'text-underline-offset: 4px. Moves the underline a little below the letters.' },
    { k: 'em', g: 'Text', d: 'A unit equal to the current font size (the parent\'s, inside font-size). text-[1.5em] is 1.5 times the parent\'s text.', m: (t, base) => /(?<!r)em\]/.test(base) },
    { k: 'rem', g: 'Text', d: 'A unit equal to the root (html) font size, 16px by default. Tailwind sizes are in rem so they follow the reader\'s settings.', m: (t, base) => /rem\]/.test(base) },

    // Images & interaction
    { k: 'object-contain', g: 'Images & interaction', d: 'object-fit: contain. The whole picture fits inside its box; empty bands may show.' },
    { k: 'object-cover', g: 'Images & interaction', d: 'object-fit: cover. The picture fills the box and is cropped to fit.' },
    { k: 'object-bottom', g: 'Images & interaction', d: 'object-position: bottom. The picture sits against the bottom edge of its box.' },
    { k: 'object-left-bottom', g: 'Images & interaction', d: 'object-position: left bottom. The picture sits in the bottom-left corner of its box.' },
    { k: 'pointer-events-none', g: 'Images & interaction', d: 'pointer-events: none. Clicks and hovers pass straight through to whatever is underneath.' },
    { k: 'select-none', g: 'Images & interaction', d: 'user-select: none. The text cannot be highlighted.' },
    { k: 'cursor-pointer', g: 'Images & interaction', d: 'cursor: pointer. The hand cursor, which says: this can be clicked.' },
    { k: 'cursor-wait', g: 'Images & interaction', d: 'cursor: wait. The busy cursor.' },
    { k: 'transition-colors', g: 'Images & interaction', d: 'Animates color, background and border changes instead of switching at once.' },
    { k: 'resize-y', g: 'Images & interaction', d: 'resize: vertical. The reader can drag the box taller or shorter.' },

    // States
    { k: 'hover:', g: 'States', d: 'Applies the utility only while the pointer is over the element: hover:bg-primary-800.' },
    { k: 'focus:', g: 'States', d: 'Applies while the element has focus, for example an input that was clicked.' },
    { k: 'focus-visible:', g: 'States', d: 'Applies on focus the browser thinks should be visible: mostly keyboard (Tab), not mouse clicks on buttons.' },
    { k: 'disabled:', g: 'States', d: 'Applies while a button or input has the disabled attribute.' },
    { k: 'outline-2', g: 'States', d: 'outline-width: 2px, with a solid style. An outline does not take space, unlike a border.' },
    { k: 'outline-offset-3', g: 'States', d: 'outline-offset: 3px. A gap between the element and its outline.' },
    { k: '-outline-offset-1', g: 'States', d: 'outline-offset: -1px. The outline is drawn 1px inside the edge.' },
    { k: 'outline-accent-600', g: 'States', d: 'outline-color: accent-600.' },
    { k: 'border-accent-600', g: 'States', d: 'border-color: accent-600.' },
    { k: 'bg-primary-800', g: 'States', d: 'background-color: primary-800, from your theme.' },

    // Responsive
    { k: 'sm:', g: 'Responsive', d: 'Applies from 40rem (640px) wide and up.' },
    { k: 'md:', g: 'Responsive', d: 'Applies from 48rem (768px) wide and up.' },
    { k: 'lg:', g: 'Responsive', d: 'Applies from 64rem (1024px) wide and up.' },
    { k: 'xl:', g: 'Responsive', d: 'Applies from 80rem (1280px) wide and up.' },
    { k: '2xl:', g: 'Responsive', d: 'Applies from 96rem (1536px) wide and up.' },
    { k: 'flex-row', g: 'Responsive', d: 'flex-direction: row. The default direction: children side by side. Useful to switch back with a prefix, like sm:flex-row.' },
    { k: 'p-9', g: 'Responsive', d: 'padding: 2.25rem (36px). On the login panel it only applies from sm up: sm:p-9.' },
    { k: 'mobile-first', g: 'Responsive', d: 'Classes without a prefix apply at every width; prefixed classes take over from their width up. So write the phone version first.' },

    // The Forge
    { k: '@apply', g: 'The Forge', d: 'Copies the CSS of utilities into your own class: .brand { @apply text-sm font-bold; }' },
    { k: '@theme', g: 'The Forge', d: 'Defines design tokens. --color-ember-500 creates bg-ember-500, text-ember-500, border-ember-500 and the rest.' },
    { k: '--spacing', g: 'The Forge', d: 'The base step of every spacing and size class. p-4 is calc(var(--spacing) * 4). Default 0.25rem.' },
    { k: '@layer', g: 'The Forge', d: 'Puts rules in a cascade layer. Later layers win: theme, base, components, utilities. Unlayered CSS beats them all.' },
    { k: '@custom-variant', g: 'The Forge', d: 'Makes your own prefix: @custom-variant tall (@media (aspect-ratio <= 4/3)); and then tall:block works.' },
    { k: 'shades', g: 'The Forge', d: 'Color scales run from 50 (lightest) to 950 (darkest). A higher number is a darker color.' }
];

UF.CODEX_BY_KEY = Object.fromEntries(UF.CODEX.map(entry => [entry.k, entry]));

// Which codex entries a typed token belongs to.
UF.codexKeysForToken = function (token) {
    const parts = token.split(':');
    const base = parts.pop();
    const keys = new Set();
    if (UF.CODEX_BY_KEY[token] && !UF.CODEX_BY_KEY[token].m) keys.add(token);
    if (UF.CODEX_BY_KEY[base] && !UF.CODEX_BY_KEY[base].m) keys.add(base);
    for (const variant of parts) {
        if (UF.CODEX_BY_KEY[variant + ':']) keys.add(variant + ':');
    }
    for (const entry of UF.CODEX) {
        if (entry.m && entry.m(token, base)) keys.add(entry.k);
    }
    return [...keys];
};

UF.codexKeysForCss = function (cssText) {
    const keys = [];
    for (const directive of ['@apply', '@theme', '@layer', '@custom-variant']) {
        if (cssText.includes(directive)) keys.push(directive);
    }
    if (/--spacing\s*:/.test(cssText)) keys.push('--spacing');
    return keys;
};
