// Shade Hunter: the palette and the order of rounds.
export const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

// In the order of the color wheel, so neighbours in this list are the hues that are easy to mix up.
export const HUES = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];

// mode: strip (all 11 shades of one hue), near (a few shades one step apart), hues (one shade, neighbouring hues),
// reverse (see the swatch, pick the class), opacity (the /N forms), gradient (from-* and to-* stops).
// time is in seconds; a first play gets a little more.
export const PLAN = [
    { mode: 'strip', prefix: 'bg', order: 'up', time: 9 },
    { mode: 'strip', prefix: 'text', order: 'up', time: 8.5 },
    { mode: 'strip', prefix: 'bg', order: 'down', time: 8 },
    { mode: 'near', prefix: 'bg', count: 4, time: 7.5 },
    { mode: 'near', prefix: 'text', count: 4, time: 7 },
    { mode: 'near', prefix: 'bg', count: 5, time: 7 },
    { mode: 'hues', prefix: 'bg', count: 6, time: 7 },
    { mode: 'hues', prefix: 'text', count: 6, time: 6.5 },
    { mode: 'reverse', near: 'shade', time: 7.5 },
    { mode: 'reverse', near: 'mixed', time: 7 },
    { mode: 'reverse', near: 'mixed', time: 6.5 },
    { mode: 'opacity', steps: [25, 50, 75, 100], time: 7 },
    { mode: 'opacity', steps: [10, 30, 50, 70, 90, 100], time: 6.5 },
    { mode: 'gradient', stop: 'from', time: 7.5 },
    { mode: 'gradient', stop: 'to', time: 7 }
];

export const MODE_TEXT = {
    strip: 'Tap the exact shade.',
    near: 'One step apart. Tap the exact shade.',
    hues: 'Same shade, neighbouring hues. Tap the right one.',
    reverse: 'Which class paints this swatch?',
    opacity: 'Tap the swatch with this opacity.',
    gradient: 'Tap the gradient with this stop.'
};

export const TIPS = {
    strip: '50 is the lightest, 950 the darkest; 500 sits in the middle.',
    near: 'Each step up the scale is a little darker and usually richer.',
    hues: 'The number is the shade; the name is the hue. Same number, similar lightness.',
    reverse: 'Read the hue first, then judge how light it is: 50 lightest, 950 darkest.',
    opacity: 'A slash sets the alpha: /50 lets half of what is behind show through.',
    gradient: 'from-* is where a gradient starts, to-* where it ends (via-* sits between).'
};
