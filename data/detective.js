// Effect Detective: the case files.
// scene: which exhibit is shown (card, glyph, glass, blend, move). culprit: the class that was added in AFTER.
// decoys: the three other suspects. base (move scenes only): the transition classes both exhibits already have.
// why: one line said after the verdict.

export const CASES = [
    // ---- tier 1: nothing alike
    { tier: 1, scene: 'card', group: 'Transforms', culprit: 'rotate-6', decoys: ['scale-125', 'translate-x-4', 'skew-x-12'], why: 'rotate-* turns the element around its center. Positive numbers go clockwise.' },
    { tier: 1, scene: 'card', group: 'Transforms', culprit: 'scale-125', decoys: ['rotate-12', 'translate-y-4', 'brightness-150'], why: 'scale-125 draws it at 125% without moving its neighbours: the layout still sees the old size.' },
    { tier: 1, scene: 'card', group: 'Filters', culprit: 'grayscale', decoys: ['blur-sm', 'invert', 'opacity-50'], why: 'grayscale drains all color. grayscale-0 switches it back off, handy on hover.' },
    { tier: 1, scene: 'card', group: 'Filters', culprit: 'blur-sm', decoys: ['grayscale', 'opacity-50', 'brightness-50'], why: 'blur-* smears the element itself. In v4 blur-sm is 8px.' },
    { tier: 1, scene: 'card', group: 'Filters', culprit: 'invert', decoys: ['grayscale', 'sepia', 'hue-rotate-90'], why: 'invert flips every color to its opposite: light turns dark, pink turns green.' },
    { tier: 1, scene: 'card', group: 'Opacity', culprit: 'opacity-50', decoys: ['brightness-50', 'blur-sm', 'grayscale'], why: 'opacity lets the background show through. brightness would only darken the element.' },
    { tier: 1, scene: 'card', group: 'Animation', culprit: 'animate-spin', decoys: ['animate-ping', 'animate-pulse', 'animate-bounce'], why: 'animate-spin: one full turn per second, forever. Made for loading icons.' },
    { tier: 1, scene: 'card', group: 'Animation', culprit: 'animate-bounce', decoys: ['animate-spin', 'animate-pulse', 'animate-ping'], why: 'animate-bounce hops up and down. Good for a "scroll down" arrow.' },

    // ---- tier 2: same family
    { tier: 2, scene: 'card', group: 'Transforms', culprit: '-rotate-12', decoys: ['rotate-12', 'skew-x-12', '-skew-x-12'], why: 'A leading minus flips the direction: -rotate-12 turns counter-clockwise.' },
    { tier: 2, scene: 'card', group: 'Transforms', culprit: 'scale-x-50', decoys: ['scale-50', 'scale-y-50', 'skew-x-12'], why: 'scale-x-* squeezes only the width. scale-y-* does the height.' },
    { tier: 2, scene: 'card', group: 'Transforms', culprit: 'translate-x-4', decoys: ['-translate-x-4', 'translate-y-4', 'rotate-3'], why: 'translate-x-4 slides it 1rem to the right. Nothing around it moves.' },
    { tier: 2, scene: 'card', group: 'Transforms', culprit: 'skew-x-12', decoys: ['rotate-12', '-skew-x-12', 'skew-y-12'], why: 'skew-x leans the box sideways: top and bottom stay level, the sides tilt.' },
    { tier: 2, scene: 'card', group: 'Filters', culprit: 'sepia', decoys: ['grayscale', 'saturate-50', 'hue-rotate-30'], why: 'sepia is the old-photo brown tint.' },
    { tier: 2, scene: 'card', group: 'Filters', culprit: 'brightness-50', decoys: ['opacity-50', 'contrast-50', 'grayscale'], why: 'brightness-50 halves the light. The checkers behind do not show through, so it is not opacity.' },
    { tier: 2, scene: 'card', group: 'Filters', culprit: 'brightness-150', decoys: ['saturate-200', 'contrast-200', 'invert'], why: 'brightness above 100 pushes every color toward white.' },
    { tier: 2, scene: 'card', group: 'Animation', culprit: 'animate-ping', decoys: ['animate-pulse', 'animate-bounce', 'animate-spin'], why: 'animate-ping grows and fades like radar. Put it on a copy behind a notification dot.' },
    { tier: 2, scene: 'card', group: 'Animation', culprit: 'animate-pulse', decoys: ['animate-ping', 'opacity-50', 'animate-bounce'], why: 'animate-pulse fades gently in and out: the skeleton-loader look.' },
    { tier: 2, scene: 'glass', group: 'Backdrop', culprit: 'backdrop-blur-md', decoys: ['blur-md', 'backdrop-grayscale', 'backdrop-brightness-50'], why: 'backdrop-* filters what is BEHIND the element. blur-md would blur the panel itself.' },
    { tier: 2, scene: 'blend', group: 'Blend modes', culprit: 'mix-blend-multiply', decoys: ['mix-blend-screen', 'opacity-50', 'mix-blend-difference'], why: 'multiply only ever darkens, like ink printed over the stripes.' },
    { tier: 2, scene: 'glyph', group: 'Filters', culprit: 'drop-shadow-lg', decoys: ['shadow-lg', 'blur-xs', 'opacity-75'], why: 'drop-shadow follows the shape of the star. shadow-lg would shade its invisible square box.' },
    { tier: 2, scene: 'move', group: 'Transitions', base: 'transition duration-300', culprit: 'duration-1000', decoys: ['duration-75', 'delay-500', 'ease-linear'], why: 'duration-1000: the change takes a full second instead of 300ms.' },
    { tier: 2, scene: 'move', group: 'Transitions', base: 'transition duration-500', culprit: 'duration-75', decoys: ['duration-1000', 'delay-300', 'ease-in'], why: 'duration-75 is nearly instant. Good for hovers that should feel snappy.' },

    // ---- tier 3: close calls
    { tier: 3, scene: 'card', group: 'Transforms', culprit: 'origin-top-left rotate-12', decoys: ['rotate-12', 'origin-bottom-right rotate-12', 'origin-top-right rotate-12'], why: 'origin-* moves the pin the element turns around. Here the top-left corner stays put.' },
    { tier: 3, scene: 'card', group: 'Filters', culprit: 'contrast-200', decoys: ['saturate-200', 'brightness-150', 'contrast-125'], why: 'contrast-200 pushes lights lighter and darks darker. saturate only makes colors more vivid.' },
    { tier: 3, scene: 'card', group: 'Filters', culprit: 'saturate-200', decoys: ['contrast-200', 'brightness-125', 'hue-rotate-15'], why: 'saturate-200 doubles how vivid the colors are. Black, white and gray stay as they were.' },
    { tier: 3, scene: 'card', group: 'Filters', culprit: 'blur-lg', decoys: ['blur-sm', 'blur-md', 'blur-xl'], why: 'The blur scale in v4: xs 4px, sm 8px, md 12px, lg 16px, xl 24px.' },
    { tier: 3, scene: 'card', group: 'Filters', culprit: 'hue-rotate-90', decoys: ['hue-rotate-180', '-hue-rotate-90', 'hue-rotate-30'], why: 'hue-rotate spins every color around the color wheel by that many degrees.' },
    { tier: 3, scene: 'card', group: 'Opacity', culprit: 'opacity-25', decoys: ['opacity-50', 'opacity-75', 'brightness-50'], why: 'opacity-25 leaves a quarter of the element: the checkers win.' },
    { tier: 3, scene: 'blend', group: 'Blend modes', culprit: 'mix-blend-screen', decoys: ['mix-blend-multiply', 'mix-blend-overlay', 'brightness-150'], why: 'screen only ever lightens, like two projectors on one wall.' },
    { tier: 3, scene: 'glass', group: 'Backdrop', culprit: 'backdrop-grayscale', decoys: ['grayscale', 'backdrop-blur-sm', 'backdrop-invert'], why: 'backdrop-grayscale drains the color from whatever shows through the panel.' },
    { tier: 3, scene: 'move', group: 'Transitions', base: 'transition duration-300', culprit: 'delay-500', decoys: ['duration-700', 'duration-1000', 'ease-in'], why: 'delay-500 waits half a second, then moves at the usual speed.' },
    { tier: 3, scene: 'move', group: 'Transitions', base: 'transition duration-1000', culprit: 'ease-linear', decoys: ['ease-in', 'ease-out', 'ease-in-out'], why: 'ease-linear keeps one steady speed. The default curve starts quick and settles softly.' }
];

const BLUR = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, '2xl': 40, '3xl': 64 };
const EASE = { linear: 'linear', in: 'cubic-bezier(0.4, 0, 1, 1)', out: 'cubic-bezier(0, 0, 0.2, 1)', 'in-out': 'cubic-bezier(0.4, 0, 0.2, 1)' };
const ANIMATE = { spin: 'spin 1s linear infinite', ping: 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite', pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite', bounce: 'bounce 1s infinite' };
const ORIGIN = { 'top-left': 'top left', 'top-right': 'top right', 'bottom-right': 'bottom right', 'bottom-left': 'bottom left', center: 'center' };

// The CSS one class stands for, written the short way a person would.
function cssOfOne(token) {
    const minus = token.startsWith('-') ? '-' : '';
    const name = minus ? token.slice(1) : token;
    let m;
    if ((m = name.match(/^rotate-(\d+)$/))) return `rotate: ${minus}${m[1]}deg;`;
    if ((m = name.match(/^scale-(\d+)$/))) return `scale: ${m[1]}%;`;
    if ((m = name.match(/^scale-x-(\d+)$/))) return `scale: ${m[1]}% 100%;`;
    if ((m = name.match(/^scale-y-(\d+)$/))) return `scale: 100% ${m[1]}%;`;
    if ((m = name.match(/^translate-x-(\d+)$/))) return `translate: ${minus}${m[1] / 4}rem 0;`;
    if ((m = name.match(/^translate-y-(\d+)$/))) return `translate: 0 ${minus}${m[1] / 4}rem;`;
    if ((m = name.match(/^skew-([xy])-(\d+)$/))) return `transform: skew${m[1].toUpperCase()}(${minus}${m[2]}deg);`;
    if ((m = name.match(/^origin-(.+)$/))) return `transform-origin: ${ORIGIN[m[1]] || m[1]};`;
    if ((m = name.match(/^(backdrop-)?blur-(\w+)$/))) return `${m[1] ? 'backdrop-filter' : 'filter'}: blur(${BLUR[m[2]]}px);`;
    if ((m = name.match(/^(backdrop-)?(brightness|contrast|saturate)-(\d+)$/))) return `${m[1] ? 'backdrop-filter' : 'filter'}: ${m[2]}(${m[3]}%);`;
    if ((m = name.match(/^(backdrop-)?hue-rotate-(\d+)$/))) return `${m[1] ? 'backdrop-filter' : 'filter'}: hue-rotate(${minus}${m[2]}deg);`;
    if ((m = name.match(/^(backdrop-)?(grayscale|sepia|invert)$/))) return `${m[1] ? 'backdrop-filter' : 'filter'}: ${m[2]}(100%);`;
    if (name === 'drop-shadow-lg') return 'filter: drop-shadow(0 4px 4px rgb(0 0 0 / 0.15));';
    if (name === 'shadow-lg') return 'box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);';
    if ((m = name.match(/^opacity-(\d+)$/))) return `opacity: ${m[1] / 100};`;
    if ((m = name.match(/^mix-blend-(.+)$/))) return `mix-blend-mode: ${m[1]};`;
    if ((m = name.match(/^animate-(.+)$/))) return `animation: ${ANIMATE[m[1]]};`;
    if ((m = name.match(/^duration-(\d+)$/))) return `transition-duration: ${m[1]}ms;`;
    if ((m = name.match(/^delay-(\d+)$/))) return `transition-delay: ${m[1]}ms;`;
    if ((m = name.match(/^ease-(.+)$/))) return `transition-timing-function: ${EASE[m[1]]};`;
    return '';
}

export const cssOf = classes => classes.split(' ').map(cssOfOne).filter(Boolean).join('\n');
