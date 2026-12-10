// The workshop: across the sixteen chapters the learner styles one real web page, the site of Chef Maneki's
// ramen shop. Each chapter has a few steps; each step puts classes on one part of the page (a target) and
// what was typed stays on the page for good. By the capstone the whole page is theirs, and can be copied out.
//
// PAGE: the markup. The page is dark from the first step, so white text can be asked for in chapter 1.
// c('name', 'given') marks a target: `given` classes are there from the start, the learner's
// are added after them. The same name on several elements styles them all at once (cards, links).
// BUILDS: { chapterId: { title, steps: [[target, answer, say, decoys]] } }
//   answer: one set of classes that does it. Any classes that compute to the same result pass, except classes
//   with a state variant (hover:, focus-visible:, odd: ...), which have to be there as written.
//   decoys: extra chips that look plausible and are wrong.
const CAT = '/art/cameo-cat.webp';
const DUCK = '/art/cameo-duck.webp';
const DARUMA = '/art/cameo-daruma.webp';

const DISHES = [
    ['&#127836; Tonkotsu Classic', '&yen;980', 'Twelve-hour pork broth. The cat supervises every single hour and has opinions about all of them.'],
    ['&#127798;&#65039; Spicy Miso', '&yen;1,050', 'Warm, then hot, then a life lesson. Comes with a glass of milk and no judgement.'],
    ['&#129375; Gyoza', '&yen;450', 'Six dumplings. Five if Daruma-san is watching, because he rolls into the plate.'],
    ['&#129414; Duck Ramen', '&yen;1,200', 'Boss Duck has asked us, in writing, to stop serving this. We have framed the letter.'],
    ['&#127833; Onigiri', '&yen;300', 'A rice ball. It is a triangle. Nobody knows why and it is too late to ask.'],
    ['&#127846; Matcha Soft Serve', '&yen;400', 'Green, cold and calm. The only item on the menu that has never been on fire.']
];

export function page(c, origin = '') {
    const card = ([name, price, text], index) => `<li ${index === 0 ? c('featured') : ''}><article ${c('card', 'h-full')}>${index === 0 ? `<span ${c('badge', 'rounded-full bg-rose-600 px-2.5 py-1 text-xs font-black text-white')}>NEW</span>` : ''}<div ${c('cardtop')}><h3 class="font-bold">${name}</h3><span ${c('price')}>${price}</span></div><p ${c('desc', 'mt-1 text-sm text-slate-400')}>${text}</p></article></li>`;
    return `<div ${c('page', 'min-h-screen bg-slate-950 text-slate-100')}>
  <header ${c('nav')}>
    <a href="#" ${c('logo')}>Maneki Ramen</a>
    <nav ${c('links')}><a href="#menu" ${c('link')}>Menu</a> <a href="#reviews" ${c('link')}>Reviews</a> <a href="#visit" ${c('link')}>Visit</a></nav>
  </header>
  <section ${c('hero')}>
    <img src="${origin}${CAT}" alt="Chef Maneki, a lucky cat" ${c('heroimg', 'bg-slate-900 object-contain')}>
    <h1 ${c('title', 'mt-6')}>Ramen so good the cat stopped waving</h1>
    <p ${c('lead')}>Slow broth, fast noodles, zero inline styles. Open late, in a rain-soaked alley near you.</p>
    <div ${c('ctarow')}><a href="#visit" ${c('cta')}>Book a table</a></div>
  </section>
  <section id="menu" ${c('sec')}><div ${c('wrap')}>
    <h2 ${c('h2')}>The menu</h2>
    <ul ${c('menu')}>
      ${DISHES.map(card).join('\n      ')}
    </ul>
  </div></section>
  <section id="reviews" ${c('sec')}><div ${c('wrap')}>
    <h2 ${c('h2')}>Reviews</h2>
    <ul ${c('reviews')}>
      <li ${c('review')}><img src="${origin}${DUCK}" alt="" ${c('avatar', 'shrink-0 rounded-full bg-slate-800 object-contain')}><blockquote><p>&ldquo;Looks fine on my machine. Five stars.&rdquo;</p><cite class="text-sm text-slate-400 not-italic">Boss Duck, regular</cite></blockquote></li>
      <li ${c('review')}><img src="${origin}${DARUMA}" alt="" ${c('avatar', 'shrink-0 rounded-full bg-slate-800 object-contain')}><blockquote><p>&ldquo;I fell seven times on the way here. Worth it.&rdquo;</p><cite class="text-sm text-slate-400 not-italic">Daruma-san, food critic</cite></blockquote></li>
    </ul>
  </div></section>
  <section id="visit" ${c('sec')}><div ${c('wrap')}>
    <h2 ${c('h2')}>Visit</h2>
    <ul ${c('hours')}>
      <li ${c('row')}><span>Monday to Thursday</span><span>17:00 to 01:00</span></li>
      <li ${c('row')}><span>Friday and Saturday</span><span>17:00 to 03:00</span></li>
      <li ${c('row')}><span>Sunday</span><span>The cat rests</span></li>
    </ul>
    <a href="#" ${c('map', 'mt-4 inline-block text-2xl')}>&#128205;<span ${c('srlabel')}>Find us on the map</span></a>
  </div></section>
  <footer ${c('footer')}>&copy; Maneki Ramen. Built with Tailwind CSS, one class at a time.</footer>
</div>`;
}

export const BUILDS = {
    basics: { title: 'The shop sign', steps: [
        ['logo', 'text-xl font-black text-amber-400', 'Chef Maneki wants the shop name to shout: amber, extra large, the heaviest weight there is.', ['text-sm', 'font-thin', 'text-amber-900']],
        ['title', 'text-4xl font-black text-white', 'The headline is the biggest thing on the page: 4xl, heaviest weight, pure white.', ['text-base', 'font-normal', 'text-black']],
        ['lead', 'text-lg text-slate-300', 'The line under it is quieter: a little large, in a soft light grey.', ['text-xs', 'text-slate-900', 'font-black']]
    ] },
    color: { title: 'Lights off, neon on', steps: [
        ['link', 'text-slate-300', 'The three nav links are as bright as the headline. Calm them down to a soft light grey.', ['text-slate-900', 'text-black', 'bg-slate-300']],
        ['hero', 'bg-linear-to-b from-rose-950 to-slate-950', 'Give the top section a glow: a gradient that runs top to bottom, from deep rose into the page colour.', ['bg-linear-to-r', 'from-slate-950', 'to-rose-950']],
        ['cta', 'bg-amber-400 font-bold text-slate-950', 'The booking button: amber background, bold, with dark text that can be read on amber.', ['text-white', 'bg-amber-950', 'text-amber-400']],
        ['card', 'bg-slate-900', 'Lift every menu card one shade off the page background.', ['bg-slate-950', 'bg-white', 'text-slate-900']]
    ] },
    spacing: { title: 'Room to breathe', steps: [
        ['nav', 'px-6 py-4', 'The top bar is glued to the edge of the screen. Give it 24px at the sides and 16px above and below.', ['p-24', 'mx-6', 'gap-4']],
        ['hero', 'px-6 py-16', 'The hero needs air: 24px at the sides, a generous 64px top and bottom.', ['py-64', 'my-16', 'p-6']],
        ['lead', 'mt-4', 'Push the grey line 16px down from the headline.', ['pt-16', 'mb-4', 'mt-16']],
        ['ctarow', 'mt-8', 'And the button row 32px below that.', ['mt-32', 'pt-2', 'mb-8']],
        ['cta', 'px-6 py-3', 'A button is its padding: 24px left and right, 12px top and bottom.', ['p-12', 'mx-6', 'py-12']],
        ['card', 'p-5', 'The text in each menu card touches the edge. 20px of padding all round.', ['m-5', 'p-20', 'gap-5']],
        ['sec', 'px-6 py-12', 'Every section below the hero: 24px at the sides, 48px top and bottom.', ['py-48', 'my-12', 'p-6']],
        ['h2', 'mb-6', 'Each section heading needs 24px under it.', ['mt-6', 'mb-24', 'pb-px']]
    ] },
    sizing: { title: 'The right size', steps: [
        ['heroimg', 'size-28', 'Chef Maneki is taking over the whole screen. Make his picture 112px square with one class.', ['w-full', 'size-112', 'size-px']],
        ['lead', 'mx-auto max-w-md', 'On a wide screen the grey line runs edge to edge. Cap it at 28rem and centre the block.', ['w-md', 'max-w-full', 'ml-auto']],
        ['wrap', 'mx-auto max-w-4xl', 'Same for the content of every section: no wider than 56rem, centred.', ['w-4xl', 'min-w-4xl', 'mr-auto']],
        ['avatar', 'size-14', 'The reviewers are enormous. 56px square each.', ['size-56', 'h-56', 'max-w-14']]
    ] },
    type: { title: 'Make it read well', steps: [
        ['hero', 'text-center', 'Centre all the text in the hero.', ['text-justify', 'items-center', 'justify-center']],
        ['title', 'leading-tight tracking-tight', 'Big headlines want tight lines and tight letters. Tighten both.', ['leading-loose', 'tracking-widest', 'leading-none']],
        ['h2', 'text-sm font-bold tracking-widest text-amber-400 uppercase', 'Section headings in the small label style: small, bold, amber, capitals, letters spread wide.', ['text-3xl', 'lowercase', 'tracking-tighter']],
        ['price', 'font-mono text-amber-300', 'Prices line up better in a monospace font. Make them amber too.', ['font-serif', 'italic', 'text-amber-950']]
    ] },
    boxes: { title: 'Edges and shadows', steps: [
        ['card', 'rounded-2xl border border-white/10', 'Menu cards: generously rounded corners and a thin border of white at 10%.', ['rounded-none', 'border-8', 'border-white']],
        ['cta', 'rounded-full shadow-lg shadow-amber-400/30', 'The button is a pill, with a large shadow tinted amber at 30%.', ['rounded-sm', 'shadow-none', 'shadow-black']],
        ['heroimg', 'rounded-full ring-4 ring-amber-400', 'Chef Maneki in a circle with a 4px amber ring.', ['rounded-lg', 'ring-0', 'border-amber-400']]
    ] },
    layout: { title: 'How things sit', steps: [
        ['cta', 'inline-block', 'A link is inline, so the button\'s top and bottom padding spills over its neighbours and its margin is ignored. Change how it is displayed.', ['inline', 'hidden', 'contents']],
        ['heroimg', 'mx-auto block', 'An image is inline too. Make it a block and centre it with automatic side margins.', ['inline', 'ml-auto', 'flex']],
        ['desc', 'line-clamp-2', 'The dish descriptions are long. Cut each to two lines with an ellipsis.', ['truncate', 'overflow-hidden', 'line-clamp-none']]
    ] },
    flex: { title: 'Rows that behave', steps: [
        ['nav', 'flex items-center justify-between', 'Top bar: shop name on the left, links on the right, both centred on the same line.', ['justify-center', 'items-start', 'flex-col']],
        ['links', 'flex gap-6', 'The three links in a row with 24px between them.', ['grid', 'gap-0', 'flex-col']],
        ['cardtop', 'flex items-baseline justify-between', 'In each card: dish name left, price right, sitting on the same text baseline.', ['items-stretch', 'justify-start', 'flex-wrap']],
        ['review', 'flex items-center gap-4', 'Each review: picture and quote side by side, centred vertically, 16px apart.', ['flex-col', 'items-end', 'gap-px']],
        ['row', 'flex justify-between px-4 py-2', 'Opening hours: day on the left, time on the right, with 16px and 8px of padding.', ['justify-around', 'flex-col', 'p-0']]
    ] },
    grid: { title: 'The menu grid', steps: [
        ['menu', 'grid grid-cols-2 gap-4', 'Lay the menu out in two columns with 16px gaps.', ['grid-cols-1', 'flex', 'gap-0']],
        ['featured', 'col-span-2', 'The Tonkotsu is the star. Let its cell run across both columns.', ['row-span-2', 'col-span-1', 'col-start-2']],
        ['reviews', 'grid gap-4', 'The two reviews: a one-column grid, 16px apart.', ['grid-cols-4', 'flex', 'gap-16']]
    ] },
    position: { title: 'Stick it on', steps: [
        ['featured', 'relative', 'The NEW badge is going on the corner of the Tonkotsu card. First make that cell the thing the badge is positioned against.', ['absolute', 'static', 'fixed']],
        ['badge', 'absolute -top-2 -right-2', 'Now take the badge out of the flow and hang it 8px beyond the top right corner.', ['top-2', 'right-2', 'relative']],
        ['nav', 'sticky top-0 z-10', 'Keep the top bar in view while the page scrolls, stuck to the top, above the content.', ['fixed', 'top-10', 'z-0']]
    ] },
    states: { title: 'It reacts', steps: [
        ['link', 'hover:text-amber-400', 'Nav links turn amber under the mouse.', ['text-amber-400', 'focus:text-amber-400', 'hover:bg-amber-400']],
        ['cta', 'hover:bg-amber-300 active:scale-95', 'The button gets lighter on hover and shrinks to 95% while it is pressed.', ['hover:scale-95', 'active:bg-amber-300', 'bg-amber-300']],
        ['row', 'odd:bg-white/5', 'Stripe the opening hours: every odd row gets white at 5%.', ['even:bg-white/5', 'first:bg-white/5', 'bg-white/5']]
    ] },
    responsive: { title: 'Phone, tablet, laptop', steps: [
        ['links', 'max-md:hidden', 'There is no room for the links on a phone. Hide them below the md breakpoint.', ['md:hidden', 'hidden', 'max-md:block']],
        ['menu', 'md:grid-cols-3', 'From md up there is room for three columns of dishes.', ['max-md:grid-cols-3', 'grid-cols-3', 'sm:grid-cols-3']],
        ['featured', 'md:col-span-3', 'So from md up the star dish should span all three.', ['col-span-3', 'md:col-span-1', 'lg:col-span-3']],
        ['title', 'md:text-6xl', 'A laptop can take a bigger headline: 6xl from md up.', ['text-6xl', 'max-md:text-6xl', 'md:text-xs']]
    ] },
    effects: { title: 'Glass and motion', steps: [
        ['nav', 'bg-slate-950/80 backdrop-blur', 'The sticky bar: page colour at 80%, blurring whatever scrolls behind it.', ['blur', 'bg-slate-950', 'opacity-80']],
        ['card', 'transition hover:-translate-y-1', 'Menu cards rise 4px under the mouse, and glide there.', ['hover:translate-y-1', 'animate-bounce', 'duration-0']],
        ['cta', 'transition', 'The button changes colour and size in a snap. Let those changes animate.', ['animate-spin', 'duration-0', 'ease-linear']],
        ['badge', 'rotate-6 shadow-lg', 'Tilt the badge 6 degrees and give it a large shadow, like a sticker.', ['-rotate-90', 'blur-sm', 'skew-x-12']]
    ] },
    a11y: { title: 'For everyone', steps: [
        ['cta', 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400', 'Keyboard users need to see where they are. When the button is focused from the keyboard: a 2px amber outline, 2px away from it.', ['outline-none', 'focus:outline-0', 'hover:outline-2']],
        ['srlabel', 'sr-only', 'The map link is only a pin emoji. Its text label should be read out by screen readers but not drawn.', ['hidden', 'invisible', 'opacity-0']],
        ['card', 'motion-reduce:transition-none', 'Some people ask their device for less motion. For them, the cards should not glide.', ['transition-none', 'motion-safe:transition-none', 'motion-reduce:hidden']],
        ['footer', 'text-slate-400', 'Small print still has to be readable. On this near-black page, pick the grey with enough contrast.', ['text-slate-800', 'text-slate-900', 'text-slate-950']]
    ] },
    custom: { title: 'Off the scale', steps: [
        ['logo', 'tracking-[0.2em]', 'The designer wants the shop name spaced at exactly 0.2em. That is not on the scale: use an arbitrary value.', ['tracking-widest', 'tracking-0.2em', 'tracking-(0.2em)']],
        ['heroimg', 'shadow-[0_0_60px_#ff4fd8]', 'Give Chef Maneki a neon glow: a shadow with no offset and a 60px blur, in the shop\'s one-off pink, #ff4fd8.', ['shadow-lg', 'shadow-#ff4fd8', 'shadow-[60px]']],
        ['hero', 'min-h-[70vh]', 'The hero should fill at least 70% of the screen height.', ['min-h-70', 'h-[70vh]', 'min-h-screen']],
        ['page', 'selection:bg-amber-400 selection:text-slate-950', 'When someone selects text anywhere on the page: amber highlight, dark text.', ['bg-amber-400', 'hover:bg-amber-400', 'marker:text-slate-950']]
    ] },
    capstone: { title: 'Finish the page', steps: [
        ['hours', 'mx-auto max-w-sm overflow-hidden rounded-2xl border border-white/10', 'No hints from here. The opening hours: a centred box no wider than 24rem, rounded like the cards with the same thin border, and nothing poking out of its corners.', ['overflow-visible', 'max-w-full', 'rounded-none']],
        ['review', 'rounded-2xl bg-slate-900 p-5', 'Each review is a card like the menu cards: same background, same corners, 20px of padding.', ['bg-white', 'p-0', 'rounded-full']],
        ['footer', 'border-t border-white/10 px-6 py-10 text-center text-sm', 'The footer: a thin line above it, 24px at the sides and 40px above and below, small centred text.', ['border-b', 'text-left', 'text-4xl']]
    ] }
};

// Every step in course order, with an id.
export const stepsUpTo = (chapters, chapterId) => {
    const list = [];
    for (const chapter of chapters) {
        const build = BUILDS[chapter.id];
        if (!build) continue;
        build.steps.forEach(([t, answer, say, decoys], index) => list.push({ id: `${chapter.id}-${index + 1}`, chapter: chapter.id, t, answer, say, decoys }));
    }
    return chapterId ? list.slice(0, list.findIndex(step => step.chapter === chapterId)) : list;
};
