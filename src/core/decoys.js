// Believable wrong answers for the rune pouch: a neighbor on the same scale, another shade or hue,
// or a sibling keyword from the same family.
const FAMILIES = [
    ['justify-start', 'justify-center', 'justify-end', 'justify-between', 'justify-around', 'justify-evenly'],
    ['items-start', 'items-center', 'items-end', 'items-stretch', 'items-baseline'],
    ['flex-row', 'flex-col', 'flex-row-reverse', 'flex-col-reverse'],
    ['text-left', 'text-center', 'text-right', 'text-justify'],
    ['font-light', 'font-normal', 'font-medium', 'font-semibold', 'font-bold', 'font-extrabold', 'font-black'],
    ['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl', 'text-4xl', 'text-5xl', 'text-6xl'],
    ['rounded-xs', 'rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-2xl', 'rounded-3xl', 'rounded-full', 'rounded-none'],
    ['shadow-xs', 'shadow-sm', 'shadow-md', 'shadow-lg', 'shadow-xl', 'shadow-2xl', 'shadow-none', 'shadow-inner'],
    ['relative', 'absolute', 'fixed', 'sticky', 'static'],
    ['block', 'flex', 'grid', 'hidden', 'inline-flex', 'inline-block', 'contents'],
    ['tracking-tighter', 'tracking-tight', 'tracking-normal', 'tracking-wide', 'tracking-wider', 'tracking-widest'],
    ['leading-none', 'leading-tight', 'leading-snug', 'leading-normal', 'leading-relaxed', 'leading-loose'],
    ['uppercase', 'lowercase', 'capitalize', 'normal-case'],
    ['border', 'border-2', 'border-4', 'border-8', 'border-0'],
    ['overflow-hidden', 'overflow-auto', 'overflow-visible', 'overflow-scroll'],
    ['object-cover', 'object-contain', 'object-fill', 'object-none'],
    ['shrink-0', 'grow', 'flex-1', 'flex-none', 'flex-auto'],
    ['mx-auto', 'ml-auto', 'mr-auto', 'my-auto'],
    ['truncate', 'whitespace-nowrap', 'break-words', 'text-wrap'],
    ['italic', 'not-italic'],
    ['underline', 'line-through', 'no-underline', 'overline'],
    ['inset-0', 'inset-x-0', 'inset-y-0'],
    ['w-full', 'w-auto', 'w-1/2', 'w-fit', 'w-screen', 'w-1/3', 'w-2/3'],
    ['h-full', 'h-auto', 'h-screen', 'h-fit'],
    ['backdrop-blur-xs', 'backdrop-blur-sm', 'backdrop-blur-md', 'backdrop-blur-lg', 'backdrop-blur-xl'],
    ['transition', 'transition-colors', 'transition-all', 'transition-opacity', 'transition-transform'],
    ['ring', 'ring-1', 'ring-2', 'ring-4', 'ring-8'],
    ['cursor-pointer', 'cursor-not-allowed', 'cursor-default', 'cursor-wait'],
    ['top-0', 'bottom-0', 'left-0', 'right-0'],
    ['left-1/2', 'top-1/2', 'right-1/2', 'bottom-1/2'],
    ['-translate-x-1/2', '-translate-y-1/2', 'translate-x-1/2', 'translate-y-1/2'],
    ['self-start', 'self-center', 'self-end', 'self-stretch'],
    ['content-center', 'content-start', 'content-between']
];
const SCALE = [0, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96];
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const HUES = ['slate', 'red', 'orange', 'amber', 'emerald', 'teal', 'sky', 'blue', 'indigo', 'violet', 'pink', 'rose'];
const pick = list => list[Math.floor(Math.random() * list.length)];

function variantsOf(token) {
    const parts = token.split(':');
    const base = parts.pop();
    return { prefix: parts.length ? `${parts.join(':')}:` : '', base };
}

export function decoyFor(token) {
    const { prefix, base } = variantsOf(token);
    const family = FAMILIES.find(list => list.includes(base));
    if (family) return prefix + pick(family.filter(other => other !== base));

    const color = base.match(/^(-?[a-z]+(?:-[a-z]+)?)-([a-z]+)-(\d{2,3})(\/\d+)?$/);
    if (color && SHADES.includes(Number(color[3])) && HUES.concat(['gray', 'zinc', 'neutral', 'stone', 'green', 'lime', 'yellow', 'cyan', 'purple', 'fuchsia']).includes(color[2])) {
        const [, kind, hue, shade, alpha = ''] = color;
        if (Math.random() < 0.5) {
            const index = SHADES.indexOf(Number(shade));
            const options = SHADES.filter((_, other) => Math.abs(other - index) >= 2 && Math.abs(other - index) <= 4);
            return `${prefix}${kind}-${hue}-${pick(options)}${alpha}`;
        }
        return `${prefix}${kind}-${pick(HUES.filter(other => other !== hue))}-${shade}${alpha}`;
    }

    const alpha = base.match(/^(.*)\/(\d+)$/);
    if (alpha) return `${prefix}${alpha[1]}/${pick([5, 10, 20, 30, 50, 70, 80, 90].filter(n => n !== Number(alpha[2])))}`;

    const numbered = base.match(/^(-?[a-z-]*?-)(\d+(?:\.\d+)?)$/);
    if (numbered) {
        const value = Number(numbered[2]);
        const index = SCALE.indexOf(value);
        if (index !== -1) {
            const options = [-2, -1, 1, 2].map(step => SCALE[index + step]).filter(n => n !== undefined);
            return `${prefix}${numbered[1]}${pick(options)}`;
        }
        if (Number.isInteger(value) && value < 13) return `${prefix}${numbered[1]}${value === 1 ? 2 : value - 1}`;
    }
    return null;
}

// Decoys for a set of answers: roughly one for every other answer, at least three, none repeated.
export function decoysFor(answers, avoid = []) {
    const taken = new Set([...answers, ...avoid]);
    const want = Math.min(8, Math.max(3, Math.ceil(answers.length * 0.6)));
    const out = [];
    for (let pass = 0; pass < 4 && out.length < want; pass++) {
        for (const token of answers) {
            if (out.length >= want) break;
            const decoy = decoyFor(token);
            if (decoy && !taken.has(decoy)) {
                taken.add(decoy);
                out.push(decoy);
            }
        }
    }
    return out;
}
