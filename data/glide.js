// Gate Glider: the gates. One request, a wall of gaps, each gap painted by a real class.
// ask:  the request, large at the top.           tag: the same in a few words, written on the wall.
// kind: how a gap shows its class:
//       bg (a filled panel over a checkerboard), box (a small "Aa" tile: text, background and border colors),
//       grad (a gradient panel; base and an option's third item are added to it), svg (a circle),
//       current (a pink "Aa" tile with a 4px border), accent (a ticked checkbox).
// options: [class, one line about it, extra classes for the swatch]. The FIRST option is the right one.
// reverse: the swatch is shown at the top and the gaps carry only the class names.
// note: a small line under the request (classes every gap already has).
export const TIERS = [
    // Tier 1: two gaps, far apart.
    [
        { ask: 'Background: sky blue, shade 500', tag: 'bg · sky 500', kind: 'bg', options: [
            ['bg-sky-500', 'bg- paints the background; 500 is the middle shade of sky.'],
            ['bg-rose-500', 'rose is a pink-red family, not a blue.']] },
        { ask: 'Text color: lime, shade 400', tag: 'text · lime 400', kind: 'box', options: [
            ['text-lime-400', 'text- colors the letters.'],
            ['bg-lime-400', 'bg- paints the box behind the letters. Letters take their color from text-.']] },
        { ask: 'Background: the darkest violet', tag: 'bg · darkest violet', kind: 'bg', options: [
            ['bg-violet-950', 'Shades run from 50 (lightest) to 950 (darkest).'],
            ['bg-violet-50', '50 is the lightest shade. The darkest is 950.']] },
        { ask: 'Background: amber, shade 400', tag: 'bg · amber 400', kind: 'bg', options: [
            ['bg-amber-400', 'amber is the warm yellow-orange family.'],
            ['bg-emerald-400', 'emerald is a green family. The warm yellow-orange is amber.']] }
    ],
    // Tier 2: three gaps, shades and neighbouring families.
    [
        { ask: 'Background: emerald, shade 600', tag: 'bg · emerald 600', kind: 'bg', options: [
            ['bg-emerald-600', 'A higher number is a darker shade; 600 sits just past the middle.'],
            ['bg-emerald-400', '400 is lighter than the middle shade. 600 is the darker one.'],
            ['bg-emerald-800', '800 is two steps darker than 600.']] },
        { ask: 'Background: indigo, shade 500', tag: 'bg · indigo 500', kind: 'bg', options: [
            ['bg-indigo-500', 'indigo sits between blue and violet.'],
            ['bg-violet-500', 'violet is the next family along, more purple than indigo.'],
            ['bg-blue-500', 'blue is the family before indigo, with no purple in it.']] },
        { ask: 'Text color: a light rose, shade 300', tag: 'text · rose 300', kind: 'box', options: [
            ['text-rose-300', 'Low numbers are light: 300 is a pale rose.'],
            ['text-rose-500', '500 is the full middle shade, not a light one.'],
            ['text-rose-700', '700 is a dark rose. Light shades have low numbers.']] },
        { ask: 'Border color: cyan, shade 400', tag: 'border · cyan 400', kind: 'box', options: [
            ['border-cyan-400', 'border- colors the edge of the box.'],
            ['text-cyan-400', 'text- colors the letters, not the border.'],
            ['bg-cyan-400', 'bg- fills the box, not its border.']] },
        { ask: 'A gray with a blue tint, shade 500', tag: 'bluish gray 500', kind: 'bg', options: [
            ['bg-slate-500', 'slate is the gray with blue in it.'],
            ['bg-stone-500', 'stone is the warm, brownish gray. The bluish one is slate.'],
            ['bg-zinc-500', 'zinc is an almost neutral gray. The bluish one is slate.']] }
    ],
    // Tier 3: three gaps: opacity, gradients, arbitrary colors, SVG and forms, first reversed rounds.
    [
        { ask: 'Background: sky 500, half transparent', tag: 'sky 500 · 50%', kind: 'bg', options: [
            ['bg-sky-500/50', 'A slash after the color sets its opacity: /50 is 50%.'],
            ['bg-sky-500/5', '/5 is 5% opacity, almost invisible. Half is /50.'],
            ['bg-sky-50', 'bg-sky-50 is shade 50: a solid, nearly white blue. Opacity needs the slash.']] },
        { ask: 'A black overlay at 75% opacity', tag: 'black · 75%', kind: 'bg', options: [
            ['bg-black/75', 'black has no shade number; /75 makes it 75% opaque.'],
            ['bg-black/25', '/25 is 25% opaque: mostly see-through.'],
            ['bg-black', 'Without a slash the color is fully opaque.']] },
        { ask: 'Gradient running to the right', tag: 'gradient → right', kind: 'grad', base: 'from-pink-500 to-cyan-400', note: 'every gap has from-pink-500 to-cyan-400', options: [
            ['bg-linear-to-r', 'bg-linear-to-r runs from the left edge to the right.'],
            ['bg-linear-to-b', 'to-b runs downward, to the bottom.'],
            ['bg-linear-to-l', 'to-l runs to the left, so pink ends up on the right.']] },
        { ask: 'Gradient that starts pink', tag: 'starts pink', kind: 'grad', base: 'bg-linear-to-r', note: 'every gap has bg-linear-to-r', options: [
            ['from-pink-500', 'from- sets the first color of a gradient.', 'to-cyan-400'],
            ['to-pink-500', 'to- sets the last color: this one ends pink.', 'from-cyan-400'],
            ['via-pink-500', 'via- puts the color in the middle.', 'from-cyan-400 to-cyan-400']] },
        { ask: 'Background in the exact color #ff4fd8', tag: 'bg · #ff4fd8', kind: 'box', options: [
            ['bg-[#ff4fd8]', 'Square brackets take any value: bg-[#ff4fd8].'],
            ['text-[#ff4fd8]', 'text-[...] colors the letters. The background is bg-[...].'],
            ['bg-#ff4fd8', 'Without the square brackets Tailwind writes no CSS at all.']] },
        { ask: 'Which class paints this?', tag: 'name this color', kind: 'bg', reverse: true, options: [
            ['bg-teal-500', 'teal sits between green and cyan.'],
            ['bg-emerald-500', 'emerald is greener than this. The blue-green is teal.'],
            ['bg-cyan-500', 'cyan is bluer and brighter than this. The blue-green is teal.']] },
        { ask: 'SVG: color the inside of the shape', tag: 'SVG inside', kind: 'svg', options: [
            ['fill-cyan-400', 'fill- colors the inside of an SVG shape.'],
            ['stroke-cyan-400', 'stroke- colors the outline. The inside is fill-.'],
            ['text-cyan-400', 'A text color only reaches an SVG that uses fill-current.']] },
        { ask: 'A border that follows the text color', tag: 'border = text color', kind: 'current', options: [
            ['border-current', 'border-current reuses the text color (currentColor).'],
            ['border-transparent', 'border-transparent keeps the space but draws nothing.'],
            ['border-white', 'border-white is always white, whatever the text color.']] },
        { ask: 'Make the checkbox tick pink', tag: 'pink checkbox', kind: 'accent', options: [
            ['accent-pink-500', 'accent- colors checkboxes, radios and sliders.'],
            ['caret-pink-500', 'caret- colors the text cursor of an input.'],
            ['text-pink-500', 'A checkbox ignores the text color. Use accent-.']] }
    ],
    // Tier 4: four gaps, the closest decoys.
    [
        { ask: 'Background: fuchsia 500 at 20% opacity', tag: 'fuchsia 500 · 20%', kind: 'bg', options: [
            ['bg-fuchsia-500/20', 'Color, shade, then the slash: /20 is 20% opacity.'],
            ['bg-fuchsia-500/80', '/80 is 80% opacity: nearly solid.'],
            ['bg-fuchsia-200', 'bg-fuchsia-200 is a solid light shade. Opacity needs the slash.'],
            ['bg-fuchsia-500', 'Without a slash the color is fully opaque.']] },
        { ask: 'Which class paints this?', tag: 'name this color', kind: 'bg', reverse: true, options: [
            ['bg-rose-600/50', 'The checkerboard shows through: a half transparent rose 600.'],
            ['bg-rose-600/5', '/5 is 5%: the checkerboard would look almost untouched.'],
            ['bg-rose-300', 'A solid shade hides the checkerboard completely.'],
            ['bg-rose-50', 'Shade 50 is a solid near-white.']] },
        { ask: 'Gradient: pink, then violet, then amber', tag: 'violet in the middle', kind: 'grad', base: 'bg-linear-to-r', note: 'every gap has bg-linear-to-r', options: [
            ['via-violet-500', 'via- puts violet in the middle, between from- and to-.', 'from-pink-500 to-amber-300'],
            ['to-violet-500', 'to- makes violet the last color, with no amber after it.', 'from-pink-500'],
            ['from-violet-500', 'from- makes violet the first color.', 'to-amber-300'],
            ['via-amber-300', 'This puts amber in the middle and violet at the end.', 'from-pink-500 to-violet-500']] },
        { ask: 'Text color: white at 40% opacity', tag: 'white text · 40%', kind: 'box', options: [
            ['text-white/40', 'text-white/40 fades only the letters.'],
            ['text-white/80', '/80 is 80%: barely faded.'],
            ['bg-white/40', 'bg-white/40 fades a white background, not the text.'],
            ['text-slate-400', 'A solid gray is not a see-through white: on a photo it would not blend.']] },
        { ask: 'Cyan on top, violet at the bottom', tag: 'cyan ↓ violet', kind: 'grad', base: 'from-cyan-400 to-violet-500', note: 'every gap has from-cyan-400 to-violet-500', options: [
            ['bg-linear-to-b', 'to-b runs from the top to the bottom.'],
            ['bg-linear-to-t', 'to-t runs upward: cyan would be at the bottom.'],
            ['bg-linear-to-r', 'to-r runs sideways, left to right.'],
            ['bg-linear-to-br', 'to-br runs toward the bottom right corner, at a slant.']] },
        { ask: 'The darkest slate, not pure black', tag: 'darkest slate', kind: 'bg', options: [
            ['bg-slate-950', '950 is the darkest shade of every family.'],
            ['bg-black', 'black is a color of its own, darker than any slate.'],
            ['bg-slate-900', '900 is one step lighter than the darkest, 950.'],
            ['bg-slate-50', '50 is the lightest shade.']] }
    ]
];

// How many gates come from each tier, in order.
export const PLAN = [2, 3, 6, 3];
