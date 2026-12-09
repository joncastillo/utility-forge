// Swipe Verdict: claims about Tailwind CSS v4 (checked against 4.1). `backticks` are shown as code.
// truth: is the claim right? why: the one line shown after the verdict. fix: the class or rule to remember (review list).
// hard: a close call (a v3 habit, a renamed class, a default that changed). The second half of every deck is drawn from these.
// Claims that say a class exists (or does not) were checked with the real compiler in the browser.

export const CLAIMS = [
    // ---- arbitrary values
    { claim: '`bg-[#1da1f2]` is a valid class.', truth: true, why: 'Square brackets take any one-off value: a hex color, a length, a whole calc().', fix: 'bg-[#1da1f2]' },
    { claim: 'In an arbitrary value an underscore becomes a space: `grid-cols-[1fr_500px_2fr]`.', truth: true, why: 'A class name cannot hold a space, so you write _ and Tailwind turns it into one.', fix: 'grid-cols-[1fr_500px_2fr]' },
    { claim: '`text-[22px]` sets a font size that is not on the scale.', truth: true, why: 'Any utility takes a bracket value: text-[22px], w-[37%], top-[117px].', fix: 'text-[22px]' },
    { claim: '`[mask-type:luminance]` is a valid class: any CSS property, written in brackets.', truth: true, why: 'An arbitrary property: [property:value]. It even takes variants, like hover:[mask-type:alpha].', fix: '[mask-type:luminance]' },
    { claim: '`min-[900px]:flex` is a valid one-off breakpoint.', truth: true, why: 'min-[...] and max-[...] make a breakpoint on the spot.', fix: 'min-[900px]:flex' },
    { claim: '`bg-(--brand)` uses the CSS variable `--brand` as the background color.', truth: true, why: 'Round brackets are the v4 shorthand for var(): bg-(--brand) is background-color: var(--brand).', fix: 'bg-(--brand)' },
    { claim: 'In v4 you read a CSS variable with square brackets: `w-[--sidebar]`.', truth: false, hard: true, why: 'That was v3. In v4 it is round brackets: w-(--sidebar). Or spell it out: w-[var(--sidebar)].', fix: 'w-(--sidebar)' },
    { claim: '`[&>li]:p-2` is a valid class: a variant you write on the spot.', truth: true, why: 'An arbitrary variant: the & stands for the element, the rest is any selector.', fix: '[&>li]:p-2' },
    { claim: 'Tailwind finds class names you glue together in code, like `text-${color}-500`.', truth: false, why: 'Tailwind reads your files as plain text. It only sees complete names, so map to full class names instead.', fix: "{ red: 'text-red-500' }[color]" },
    { claim: '`w-17` works in v4 without any setup, though 17 was never on the old spacing scale.', truth: true, hard: true, why: 'Spacing utilities are computed: calc(var(--spacing) * 17). Any whole number works.', fix: 'w-17' },
    { claim: '`grid-cols-15` needs a bracket value or a config entry in v4.', truth: false, hard: true, why: 'grid-cols-* takes any number in v4. grid-cols-15 just works.', fix: 'grid-cols-15' },

    // ---- @theme
    { claim: 'In v4 you set up your theme in CSS, with `@theme`.', truth: true, why: 'CSS-first configuration: @theme { --color-brand: #e11d48; } in your stylesheet.', fix: '@theme { ... }' },
    { claim: 'Adding `--color-brand-500` to `@theme` creates `bg-brand-500`, `text-brand-500` and the rest.', truth: true, why: 'Theme variables in the --color-* namespace become every color utility.', fix: '--color-brand-500' },
    { claim: 'Adding `--breakpoint-3xl: 120rem` to `@theme` creates a `3xl:` variant.', truth: true, why: 'The --breakpoint-* namespace drives the responsive variants.', fix: '--breakpoint-3xl: 120rem' },
    { claim: 'Adding `--font-display` to `@theme` creates the class `text-display`.', truth: false, hard: true, why: 'The --font-* namespace makes font-family utilities: the class is font-display.', fix: 'font-display' },
    { claim: 'Theme variables can have any name: `--brand: red` in `@theme` creates `bg-brand`.', truth: false, hard: true, why: 'The namespace decides what you get. For color utilities it has to be --color-brand.', fix: '--color-brand: red' },
    { claim: 'Theme values are real CSS variables: you can write `var(--color-blue-500)` in your own CSS.', truth: true, why: 'Tailwind also writes your theme to :root as custom properties.', fix: 'var(--color-blue-500)' },
    { claim: 'In v4 the `theme()` function is preferred over CSS variables.', truth: false, hard: true, why: 'The other way round: theme() is deprecated, use var(--color-blue-500).', fix: 'var(--color-blue-500)' },
    { claim: '`--color-*: initial;` inside `@theme` removes all the default colors.', truth: true, hard: true, why: 'Setting a whole namespace to initial clears it, so only your own values remain.', fix: '--color-*: initial' },
    { claim: 'One variable, `--spacing`, drives `p-4`, `w-8`, `gap-2` and every other spacing class.', truth: true, why: 'p-4 is calc(var(--spacing) * 4). Change --spacing and the whole scale follows.', fix: '--spacing: 0.25rem' },
    { claim: 'v4 needs a `tailwind.config.js` file to work.', truth: false, why: 'No config file needed. One line of CSS starts it, and @theme customizes it.', fix: '@import "tailwindcss";' },
    { claim: 'The default colors in v4 are defined in OKLCH.', truth: true, hard: true, why: 'OKLCH reaches more vivid colors on modern screens than the old rgb values.', fix: 'oklch(...)' },
    { claim: '`--animate-wiggle` plus its `@keyframes` inside `@theme` creates `animate-wiggle`.', truth: true, why: 'The --animate-* namespace becomes animation utilities; keyframes can live right inside @theme.', fix: '--animate-wiggle' },

    // ---- directives
    { claim: 'v4 is loaded with `@tailwind base; @tailwind components; @tailwind utilities;`.', truth: false, why: 'Those are the v3 directives. In v4 it is one line: @import "tailwindcss";', fix: '@import "tailwindcss";' },
    { claim: 'A class made with `@utility` works with variants like `hover:` and `md:`.', truth: true, why: '@utility registers a real utility, so every variant applies to it.', fix: '@utility tab-4 { tab-size: 4; }' },
    { claim: 'In v4, a class written inside `@layer utilities { }` gets variants like `hover:` for free.', truth: false, hard: true, why: 'That was v3. In v4 use @utility; @layer is now just the plain CSS cascade layer.', fix: '@utility' },
    { claim: '`@custom-variant` creates a new variant prefix of your own.', truth: true, why: '@custom-variant theme-midnight (&:where([data-theme="midnight"] *)); then theme-midnight:bg-black.', fix: '@custom-variant' },
    { claim: '`@source` tells Tailwind about extra files to scan for class names.', truth: true, why: 'Detection is automatic, and @source adds paths it would skip, such as a library in node_modules.', fix: '@source "../node_modules/my-lib";' },
    { claim: '`@apply` was removed in v4.', truth: false, why: 'Still there: .btn { @apply rounded-lg px-4 py-2; } Use it sparingly: a component is usually better.', fix: '@apply' },
    { claim: 'To make `dark:` follow a `.dark` class instead of the system setting, you redefine it with `@custom-variant`.', truth: true, hard: true, why: '@custom-variant dark (&:where(.dark, .dark *));', fix: '@custom-variant dark (...)' },
    { claim: 'Out of the box, `dark:` needs a `.dark` class on the `<html>` element.', truth: false, hard: true, why: 'With no setup, dark: follows the system setting (prefers-color-scheme). A class is opt-in.', fix: 'dark:' },
    { claim: 'v4 needs a `content: [...]` list of your template files.', truth: false, why: 'v4 finds your files by itself and skips whatever .gitignore lists.', fix: '@source (only for extras)' },
    { claim: '`@variant dark { ... }` applies a Tailwind variant inside your own CSS.', truth: true, hard: true, why: '.card { @variant dark { background: black; } }', fix: '@variant' },
    { claim: 'Container queries (`@container`, `@md:`) need a plugin in v4.', truth: false, why: 'They are built in since v4.0.', fix: '@container  @md:flex' },
    { claim: 'JavaScript plugins no longer work in v4.', truth: false, hard: true, why: 'They load from CSS now: @plugin "@tailwindcss/typography";', fix: '@plugin' },
    { claim: 'v4 reads stacked variants from right to left, as v3 did.', truth: false, hard: true, why: 'v4 reads them left to right: *:first:pt-0 means "children, then the first of them".', fix: '*:first:pt-0' },

    // ---- what changed from v3
    { claim: '`bg-gradient-to-r` is the v4 name for a left-to-right gradient.', truth: false, why: 'It was renamed to bg-linear-to-r, next to the new bg-radial and bg-conic.', fix: 'bg-linear-to-r' },
    { claim: 'What v3 called `shadow-sm` is `shadow-xs` in v4.', truth: true, hard: true, why: 'The small end of the scale moved down a step: shadow became shadow-sm, shadow-sm became shadow-xs.', fix: 'shadow-xs' },
    { claim: 'What v3 called `rounded-sm` is `rounded-xs` in v4.', truth: true, hard: true, why: 'Same shift as the shadows: rounded became rounded-sm, rounded-sm became rounded-xs.', fix: 'rounded-xs' },
    { claim: 'In v4 the important mark goes at the END of the class: `flex!`.', truth: true, hard: true, why: 'flex! makes it !important. The old !flex at the front still works but is deprecated.', fix: 'flex!' },
    { claim: 'A bare `ring` is 3px wide in v4.', truth: false, hard: true, why: 'It is 1px in v4. Write ring-3 for the old look.', fix: 'ring-3' },
    { claim: '`outline-hidden` hides the outline but keeps it for forced-colors mode.', truth: true, hard: true, why: 'It is what v3 called outline-none. In v4 outline-none really sets outline-style: none.', fix: 'outline-hidden' },
    { claim: '`bg-opacity-50` is how v4 makes a background half transparent.', truth: false, why: 'The *-opacity-* classes are gone. Use the slash: bg-black/50.', fix: 'bg-black/50' },
    { claim: '`bg-red-500/50` is red at 50% opacity.', truth: true, why: 'The slash modifier works on every color utility: text-white/70, border-sky-500/30.', fix: 'bg-red-500/50' },
    { claim: 'In v4 a plain `border` is gray-200 unless you say otherwise.', truth: false, hard: true, why: 'v4 borders use currentColor by default, like plain CSS. Name the color: border border-gray-200.', fix: 'border border-gray-200' },
    { claim: 'In v4, `hover:` styles only apply on devices that can really hover.', truth: true, hard: true, why: 'hover: is wrapped in @media (hover: hover), so a tap on a phone does not leave things stuck.', fix: 'hover:' },
    { claim: 'v4 gives every `<button>` a pointer cursor by default.', truth: false, hard: true, why: 'Buttons use the default cursor in v4, like the browser does. Add cursor-pointer yourself.', fix: 'cursor-pointer' },
    { claim: '`size-10` sets both the width and the height.', truth: true, why: 'size-10 is w-10 and h-10 in one class.', fix: 'size-10' },
    { claim: '`space-x-4` and `gap-4` produce the same CSS.', truth: false, hard: true, why: 'gap is one property on the parent. space-x-4 adds margins to the children, and breaks when they wrap.', fix: 'gap-4' },
    { claim: 'The `container` class centers itself in v4.', truth: false, hard: true, why: 'It only sets max-widths. Add mx-auto, and px-4 for breathing room.', fix: 'container mx-auto px-4' },
    { claim: '3D transforms like `rotate-x-45` need a plugin in v4.', truth: false, why: 'rotate-x-*, rotate-y-*, translate-z-* and perspective-* are built in.', fix: 'rotate-x-45' },
    { claim: '`not-hover:opacity-75` is valid: `not-` flips a variant.', truth: true, why: 'not-* is new in v4: not-hover:, not-first:, not-data-active:.', fix: 'not-hover:opacity-75' },
    { claim: '`*:rounded-full` styles the direct children, and `**:` reaches every descendant.', truth: true, hard: true, why: '* is the child variant; ** (new in v4) goes all the way down.', fix: '*:rounded-full' },
    { claim: 'v4.1 added `text-shadow-*` utilities.', truth: true, hard: true, why: 'text-shadow-sm, text-shadow-lg and a color: text-shadow-sky-300.', fix: 'text-shadow-lg' }
];

export const CARDS_PER_RUN = 20;
