// The library: long-form articles about Tailwind CSS v4 (src/articles.js draws them). Each section has a
// spoken summary (`say`) that tools/gen-voice.mjs records as article-<id>-<n>. The articles go deeper than
// the lesson cards in data/course.js and avoid repeating them.
// Figures are HTML with real Tailwind classes; src/articles.js wires the interactive ones by attribute.

const esc = text => String(text ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// ---------------------------------------------------------------- building blocks

// A code block: highlighted, with a copy button, by src/articles.js. tight: smaller margins inside a figure.
const code = (lang, text, { title = '', tight = false } = {}) => `<div data-code data-lang="${lang}"${title ? ` data-title="${esc(title)}"` : ''}${tight ? ' data-tight' : ''}><pre>${esc(text.replace(/^\n/, '').replace(/\s+$/, ''))}</pre></div>`;
const fig = (inner, caption = '', { attrs = '', cls = '' } = {}) => `<figure ${attrs} class="${cls} my-8 -mx-2 rounded-2xl border border-white/10 bg-void-900/70 p-3 font-display text-base leading-normal text-slate-200 sm:mx-0 sm:p-5">${inner}${caption ? `<figcaption class="mt-4 text-sm leading-snug text-slate-400">${caption}</figcaption>` : ''}</figure>`;
const label = text => `<p class="mb-2 text-xs font-bold tracking-[0.2em] text-slate-400 uppercase">${text}</p>`;
const tip = html => `<aside class="my-7 rounded-2xl border border-neon-lime/25 bg-neon-lime/5 p-4 font-display text-base leading-relaxed text-slate-200 sm:p-5"><p class="mb-1.5 text-xs font-bold tracking-[0.2em] text-neon-lime uppercase">Tip</p>${html}</aside>`;
const mistake = html => `<aside class="my-7 rounded-2xl border border-neon-pink/30 bg-neon-pink/5 p-4 font-display text-base leading-relaxed text-slate-200 sm:p-5"><p class="mb-1.5 text-xs font-bold tracking-[0.2em] text-neon-pink uppercase">Common mistake</p>${html}</aside>`;
const quote = text => `<blockquote class="my-9 border-l-4 border-(--accent) py-1 pl-5 font-display text-2xl leading-snug font-bold text-balance text-white sm:text-3xl">${text}</blockquote>`;
// A row of chips for a switch figure. options: strings (the classes) or { set, label, attr, tattr, sets, caption, on }.
const option = o => {
    if (typeof o === 'string') return `<button data-set="${esc(o)}">${o ? esc(o) : '<span class="text-slate-500">none</span>'}</button>`;
    const attrs = [
        `data-set="${esc(o.set ?? '')}"`,
        o.attr ? `data-attr="${esc(o.attr)}"` : '',
        o.tattr !== undefined ? `data-tattr="${esc(o.tattr)}"` : '',
        o.sets ? `data-sets="${esc(JSON.stringify(o.sets))}"` : '',
        o.caption ? `data-caption="${esc(o.caption)}"` : '',
        o.on ? 'aria-pressed="true"' : ''
    ].filter(Boolean).join(' ');
    return `<button ${attrs}>${esc(o.label ?? (o.set || 'none'))}</button>`;
};
const chips = groups => `<div class="mt-4 flex flex-col gap-3">${groups.map(group => `<div data-group${group.for ? ` data-for="${group.for}"` : ''} role="group" aria-label="${esc(group.label)}">${label(esc(group.label))}<div class="flex flex-wrap gap-1.5">${group.options.map(option).join('')}</div></div>`).join('')}</div>`;
const readout = (name = '') => `<p data-classes${name ? `="${name}"` : ''} class="mt-3 font-mono text-sm text-slate-300 [overflow-wrap:anywhere]"></p>`;
const tabs = list => `<div class="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Compare">${list.map(([id, text], i) => `<button data-tab="${id}"${i === 0 ? ' aria-pressed="true"' : ''}>${text}</button>`).join('')}</div>`;
const panel = (id, html) => `<div data-panel="${id}">${html}</div>`;
const stage = (html, cls = '') => `<div class="lesson-stage rounded-xl bg-black/30 p-4 ${cls}">${html}</div>`;
const out = (expr, cls = 'font-mono text-(--accent)') => `<b data-out="${expr}" class="${cls}"></b>`;
const avatar = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4fd8"/><stop offset="1" stop-color="#a48bff"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><circle cx="48" cy="38" r="17" fill="#04040c" opacity=".55"/><path d="M14 96c4-22 18-32 34-32s30 10 34 32z" fill="#04040c" opacity=".55"/></svg>');

export const PARTS = [
    { id: 'foundations', title: 'Foundations', blurb: 'What Tailwind is, and how it thinks.' },
    { id: 'layout', title: 'Layout', blurb: 'Space, boxes, flex, grid and screens of every size.' },
    { id: 'look', title: 'Look and feel', blurb: 'Colour and type that hold up.' },
    { id: 'craft', title: 'Craft', blurb: 'States, accessibility and a theme of your own.' }
];

export const ARTICLES = [
    // ================================================================ 1
    {
        id: 'utility-first', part: 'foundations', color: '#b6ff4a',
        title: 'Why utility-first works',
        summary: 'Naming things is the hardest part of CSS. Utility classes skip it, and the trade is better than it looks.',
        sections: [
            {
                title: 'The naming tax',
                say: 'The naming tax. Write a card the traditional way and your first decision is a name, not a design: profile card, profile card avatar, profile card featured. Every name needs a selector, a home in a stylesheet, and a guess about how it will be reused. Those guesses age badly. A second card borrows the first one\'s class and overrides a few rules, and now the two are tied together. Nobody is sure which rules are still used, so nobody deletes any. Utility classes skip the naming step: each class does one job and is named after it.',
                html: `
<p>Build a profile card the traditional way and your first decision isn't about design at all. It's a name. <code>.profile-card</code>, then <code>.profile-card__avatar</code>, then <code>.profile-card--featured</code> for the variant someone will ask for next week. Each name needs a selector, a home in some stylesheet, and a guess about how it will be reused.</p>
<p>The guesses are where it goes wrong. Two months later a second card looks almost the same, so it borrows <code>.profile-card</code> and overrides three properties. Now the two are coupled: change one and the other moves. Nobody is sure which rules are still in use, so nobody deletes any, and the stylesheet only grows.</p>
<p>Utility classes remove the naming step. Each class does one job and is named after that job, so the markup says what the element looks like, directly:</p>
${fig(`<div class="grid gap-4 sm:grid-cols-2">
  <div class="min-w-0">${label('Component classes: two files')}${code('html', `
<div class="profile-card">
  <img class="profile-card__avatar" src="mika.png" alt="">
  <p class="profile-card__name">Mika</p>
</div>`, { tight: true })}${code('css', `
.profile-card {
  display: flex; align-items: center; gap: 1rem;
  padding: 1rem; border-radius: 1rem; background: white;
}
.profile-card__avatar { width: 3rem; height: 3rem; border-radius: 9999px; }
.profile-card__name { font-weight: 600; }`, { tight: true })}</div>
  <div class="min-w-0">${label('Utilities: one file')}${code('html', `
<div class="flex items-center gap-4 rounded-2xl bg-white p-4">
  <img class="size-12 rounded-full" src="mika.png" alt="">
  <p class="font-semibold">Mika</p>
</div>`, { tight: true })}
    ${label('Both render this')}
    <div class="rounded-xl bg-slate-300 p-4"><div class="flex items-center gap-4 rounded-2xl bg-white p-4 text-slate-900"><img src="${avatar}" alt="" class="size-12 rounded-full"><p class="font-semibold">Mika</p></div></div>
  </div>
</div>`, 'The same card and, in the end, the same CSS. With component classes you invent three names and keep two files in step; with utilities the class list is the whole story.')}`
            },
            {
                title: 'Constraints are the feature',
                say: 'Constraints are the feature. A utility class does not take any value; it takes a value from a scale. p 3, p 4 and p 6 exist, and a padding of fifteen pixels simply is not on the menu. The same goes for colours, font sizes, corner radii and shadows. Audit an older stylesheet and you will find paddings of fourteen, fifteen, sixteen and eighteen pixels, each picked by eye. With a scale, two developers who never talk still choose from the same few steps. When you truly need a one-off, brackets are there, and the exception stays visible in review.',
                html: `
<p>A utility class doesn't take <em>any</em> value; it takes a value from a scale. <code>p-3</code>, <code>p-4</code> and <code>p-6</code> exist, and a padding of 15px simply isn't on the menu. The same goes for the colour palette, font sizes, corner radii and shadows.</p>
<p>That sounds limiting until you audit an older stylesheet. A typical one has a dozen near-identical greys and paddings of 14, 15, 16 and 18 pixels, each chosen by someone eyeballing a single screen. Put those side by side and the page feels slightly off, without anyone being able to say why.</p>
${fig(`<div class="space-y-5">
  <div>${label('Ad hoc: paddings found in one old stylesheet (px)')}
    <div class="flex h-24 items-end gap-1">${[6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24].map(v => `<div class="flex min-w-0 flex-1 flex-col items-center gap-1"><div class="w-full rounded-t-sm bg-neon-pink/60" style="height:${v * 3}px"></div><span class="font-mono text-xs text-slate-400">${v}</span></div>`).join('')}</div>
  </div>
  <div>${label('On the scale: six steps doing the same work')}
    <div class="flex h-28 items-end gap-2">${[[1, 4], [2, 8], [3, 12], [4, 16], [6, 24], [8, 32]].map(([step, v]) => `<div class="flex min-w-0 flex-1 flex-col items-center gap-1"><div class="w-full rounded-t-sm bg-(--accent)" style="height:${v * 2.4}px"></div><span class="font-mono text-xs text-white">p-${step}</span><span class="font-mono text-xs text-slate-400">${v}px</span></div>`).join('')}</div>
  </div>
</div>`, 'Fifteen values chosen by eye against six chosen once. The six-step version is easier to keep consistent, and nobody has to remember whether cards use 14px or 15px.')}
<p>With a scale, two developers who never talk still pick from the same handful of steps, and the design stays coherent. In v4 every whole step works, so <code>p-13</code> exists, but each one is still a multiple of the same unit. When you really do need a one-off value, brackets are there: <code>p-[15px]</code>. The point is that it now <em>looks</em> like an exception, and a reviewer can ask about it.</p>`
            },
            {
                title: 'Your CSS stops growing',
                say: 'Your CSS stops growing. With hand-written CSS, every new feature brings new rules, so the stylesheet grows in step with the product. With utilities, a new page mostly reuses classes that already exist, like flex, gap 4 and text slate 400. Tailwind writes CSS only for the class names it finds, so the stylesheet grows with the number of different classes you use, and that number levels off quickly. It also makes deleting safe: when a component goes, its classes go with it, and any rule nothing uses is left out of the next build.',
                html: `
<p>With hand-written CSS, every new feature brings new rules, so the stylesheet grows in step with the product. With utilities, a new page mostly reuses classes that already exist: <code>flex</code>, <code>gap-4</code>, <code>text-slate-400</code>. Tailwind writes CSS only for the class names it finds in your files, so the stylesheet grows with the number of <em>different</em> classes you use, and that number levels off quickly.</p>
${fig(`<svg viewBox="0 0 320 200" class="w-full" role="img" aria-label="A chart: hand-written CSS grows in a straight line as features ship; utility CSS rises quickly and then flattens.">
  <line x1="44" y1="168" x2="310" y2="168" stroke="rgba(255,255,255,.3)" stroke-width="1.5"/>
  <line x1="44" y1="14" x2="44" y2="168" stroke="rgba(255,255,255,.3)" stroke-width="1.5"/>
  <path d="M44 160 L304 24" fill="none" stroke="#ff4fd8" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M44 160 C 90 84, 140 70, 304 64" fill="none" stroke="#b6ff4a" stroke-width="3.5" stroke-linecap="round"/>
  <text x="300" y="190" text-anchor="end" fill="#94a3b8" font-size="13">features shipped &#8594;</text>
  <text x="18" y="160" fill="#94a3b8" font-size="13" transform="rotate(-90 18 160)">size of the CSS &#8594;</text>
  <text x="200" y="44" fill="#ff4fd8" font-size="13" font-weight="700" text-anchor="end">hand-written</text>
  <text x="300" y="88" fill="#b6ff4a" font-size="13" font-weight="700" text-anchor="end">utilities</text>
</svg>`, 'Illustrative, not measured: the shape is the point. Utility CSS climbs while the vocabulary fills in, then flattens because new pages reuse it.')}
<p>The flattening also explains why deleting becomes safe. When a component goes, its classes go with it. If another element still uses <code>gap-4</code>, the rule stays; if nothing does, the next build leaves it out. You never have to go hunting for dead CSS again.</p>`
            },
            {
                title: 'Read the markup, see the design',
                say: 'Read the markup, see the design. Because every class is visible where it is used, you can read an element and know how it looks, without opening another file or wondering which of six rules wins. Step through the card in this section: each stage adds one idea, and at every stage the class list is the full story. This locality changes how editing feels. Removing shadow large affects exactly one element, the one you are looking at, so you can change a codebase you have never seen before without fear.',
                html: `
<p>Because every class is visible where it's used, you can read an element and know how it looks, without opening another file or wondering which of six rules wins. Step through the card below: each stage adds one idea, and at every stage the class list is the full story.</p>
${fig(`${stage(`<div class="rounded-xl bg-slate-200 p-4 text-slate-900"><div data-target="card"><img src="${avatar}" alt="" data-target="avatar"><div class="min-w-0"><p data-target="name">Mika Sato</p><p data-target="role">Night shift editor</p></div><span data-target="button">Follow</span></div></div>`, 'p-3')}
${chips([{ label: 'Step', options: [
        { label: '1 Plain HTML', sets: {}, caption: 'No classes: the browser defaults, after Preflight resets margins and makes images block-level.' },
        { label: '2 Layout', sets: { card: 'flex items-center gap-4', avatar: 'size-12 shrink-0 rounded-full', button: 'ml-auto' }, caption: 'A flex row, centred on the cross axis, with a gap. The avatar gets a size and a radius; <code>ml-auto</code> pushes the button to the end.' },
        { label: '3 Surface', sets: { card: 'flex items-center gap-4 rounded-2xl bg-white p-4', avatar: 'size-12 shrink-0 rounded-full', button: 'ml-auto' }, caption: 'Padding, a radius and a background turn the row into a card.' },
        { label: '4 Type', sets: { card: 'flex items-center gap-4 rounded-2xl bg-white p-4', avatar: 'size-12 shrink-0 rounded-full', name: 'font-semibold text-slate-900', role: 'text-sm text-slate-500', button: 'ml-auto' }, caption: 'Weight and colour make the hierarchy: the name first, the role second.' },
        { label: '5 Polish', sets: { card: 'flex items-center gap-4 rounded-2xl bg-white p-4 shadow-lg ring-1 ring-black/5', avatar: 'size-12 shrink-0 rounded-full', name: 'font-semibold text-slate-900', role: 'text-sm text-slate-500', button: 'ml-auto rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white' }, caption: 'Depth from a shadow and a hairline ring, and the button gets its own look.' }
    ] }])}
<p data-caption-out class="mt-3 text-sm leading-snug text-slate-300"></p>
<div class="mt-3 space-y-1 rounded-xl bg-black/40 p-3">${readout('card').replace('mt-3 ', '')}${readout('name').replace('mt-3 ', '')}${readout('button').replace('mt-3 ', '')}</div>`, 'Five steps, one element at a time. Nothing is hidden in another file.', { attrs: 'data-fig="switch"' })}
<p>This locality changes how editing feels. Removing <code>shadow-lg</code> affects exactly one element: the one you're looking at. There's no action at a distance, so you can change things in a codebase you've never seen before without fear of breaking a page you didn't open.</p>`
            },
            {
                title: '“But the HTML is ugly”',
                say: 'But the HTML is ugly. It is the first objection everyone has, and it is fair: twelve classes on one element look noisy. But the same information used to live in a stylesheet, spread across rules you had to find and cross-reference. Now it is in one place. The real worry is repetition: what if ten buttons need the same twelve classes? Solve it the way you solve repeated markup, with a component or a loop. The classes are then written once. For tiny things repeated everywhere, at apply can bundle utilities, but use it sparingly, because every one brings a name back.',
                html: `
<p>It's the first objection everybody has, and it's fair: twelve classes on one element look noisy. But look at what the noise replaced. The same information used to live in a stylesheet, spread over several rules you had to find and cross-reference. Now it's in one place, in roughly the order you think about it: layout, spacing, colour, type.</p>
<p>Repetition is the real worry. What if ten buttons need the same twelve classes? The answer is the one you already use for repeated markup: make a component or a loop. A partial in your template language, a function in JavaScript, a component in a framework. The classes are written once, in that one place:</p>
${code('js', `
const tag = label => \`
  <span class="rounded-full bg-neon-cyan/10 px-3 py-1 text-sm text-neon-cyan">
    \${label}
  </span>\`;

list.innerHTML = ['Layout', 'Colour', 'Type'].map(tag).join('');`, { title: 'tags.js' })}
${quote('Repeated classes are solved the same way as repeated markup: with a component, not with a stylesheet.')}
<p>For tiny things you repeat everywhere, such as one focus style, <code>@apply</code> can bundle utilities into a class of your own. Use it sparingly. Every <code>@apply</code> brings back a name to maintain, which is the cost you adopted utilities to avoid.</p>`
            },
            {
                title: 'When to step outside',
                say: 'When to step outside. Utilities are not the answer for everything. Content you do not write, like markdown from a content system, arrives as bare tags, so style it from a parent. Intricate drawings, such as a starfield made of ten gradients, read better as a named class in a CSS file; this game draws its rain and scenery that way. And third-party widgets render their own HTML. Even there, reuse the theme: theme variables and the spacing function work in any CSS file. Put that CSS inside the components layer, so a utility on the element can still win.',
                html: `
<p>Utilities aren't the answer for everything. Three places where plain CSS still earns its keep:</p>
<ul>
<li><strong>Content you don't write.</strong> Markdown from a content system arrives as bare <code>&lt;h2&gt;</code> and <code>&lt;p&gt;</code> tags. Style it from a parent, with a typography plugin or arbitrary variants such as <code>[&amp;_h2]:text-2xl</code>. This article does exactly that for its own paragraphs.</li>
<li><strong>Intricate drawings.</strong> A starfield made of ten radial gradients is clearer as a named class in a CSS file. This game draws its rain, ships and scenery that way.</li>
<li><strong>Third-party widgets</strong> that render their own HTML, where you can't add classes.</li>
</ul>
${fig(`<ul class="grid gap-2">${[
        ['Markup you write', 'Utilities, right on the element', 'bg-neon-lime'],
        ['The same markup, repeated', 'A component or a loop, with utilities inside', 'bg-neon-cyan'],
        ['HTML you don\'t control', 'Styles from a parent element, or a stylesheet', 'bg-neon-gold'],
        ['Intricate art and keyframes', 'Plain CSS that reads the theme variables', 'bg-neon-pink']
    ].map(([when, what, dot]) => `<li class="grid gap-1 rounded-xl bg-white/5 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:items-center sm:gap-4"><span class="flex items-center gap-2 font-semibold text-white"><span class="size-2.5 shrink-0 rounded-full ${dot}"></span>${when}</span><span class="text-slate-300">&rarr; ${what}</span></li>`).join('')}</ul>`, 'Where each tool fits. Most of a project lives in the first two rows.')}
<p>Even there, reuse the theme. <code>var(--color-neon-pink)</code> and <code>--spacing(4)</code> work in any CSS file Tailwind processes, so the custom parts stay on the same scale as everything else.</p>
${tip('<p>Put hand-written CSS inside <code class="font-mono text-neon-lime">@layer components { }</code>. A utility on the same element can then still override it. The next article explains why.</p>')}`
            }
        ]
    },

    // ================================================================ 2
    {
        id: 'engine', part: 'foundations', color: '#a48bff',
        title: 'How Tailwind turns classes into CSS',
        summary: 'A scanner, a theme and four cascade layers. Knowing the pipeline explains nearly every surprise.',
        sections: [
            {
                title: 'It reads your files as plain text',
                say: 'It reads your files as plain text. Tailwind never runs your code. It opens your templates and scripts as text and pulls out every token that could be a class name, including plenty of junk like const or return. Each candidate is checked against the utilities it knows; matches become CSS, everything else is ignored. Two things follow. A class must appear somewhere in full, so building a name from pieces never works. And because unknown tokens cost nothing, the scanner can be generous. For a class it cannot see, list it with at source inline.',
                html: `
<p>Tailwind never runs your code. It opens your templates, scripts and markdown as plain text and pulls out every token that <em>could</em> be a class name: <code>flex</code>, <code>bg-sky-500</code>, and plenty of junk like <code>const</code> or <code>return</code>. Each candidate is checked against the utilities Tailwind knows. The ones that match become CSS; everything else is quietly ignored.</p>
${fig(`<ol class="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-stretch">
  <li class="rounded-xl bg-black/30 p-3">${label('1 Your file')}<pre class="font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-300 [overflow-wrap:anywhere]">&lt;div class="flex md:p-8"&gt;
const tone = "bg-sky-500";</pre></li>
  <li aria-hidden="true" class="grid place-items-center text-xl text-(--accent)"><span class="sm:hidden">&darr;</span><span class="hidden sm:inline">&rarr;</span></li>
  <li class="rounded-xl bg-black/30 p-3">${label('2 Candidates')}<p class="flex flex-wrap gap-1 font-mono text-xs">${['div', 'class', 'flex', 'md:p-8', 'const', 'tone', 'bg-sky-500'].map(t => `<span class="rounded bg-white/10 px-1.5 py-0.5 text-slate-200">${t}</span>`).join('')}</p></li>
  <li aria-hidden="true" class="grid place-items-center text-xl text-(--accent)"><span class="sm:hidden">&darr;</span><span class="hidden sm:inline">&rarr;</span></li>
  <li class="rounded-xl bg-black/30 p-3">${label('3 Known utilities')}<p class="flex flex-wrap gap-1 font-mono text-xs">${['flex', 'md:p-8', 'bg-sky-500'].map(t => `<span class="rounded bg-neon-lime/20 px-1.5 py-0.5 text-neon-lime">${t}</span>`).join('')}${['div', 'class', 'const', 'tone'].map(t => `<span class="rounded bg-white/5 px-1.5 py-0.5 text-slate-500 line-through">${t}</span>`).join('')}</p></li>
  <li aria-hidden="true" class="grid place-items-center text-xl text-(--accent)"><span class="sm:hidden">&darr;</span><span class="hidden sm:inline">&rarr;</span></li>
  <li class="rounded-xl bg-black/30 p-3">${label('4 CSS')}<pre class="font-mono text-xs leading-relaxed whitespace-pre-wrap text-sky-300 [overflow-wrap:anywhere]">.flex { display: flex }
.bg-sky-500 { … }
@media (width &gt;= 48rem) {
  .md\\:p-8 { … }
}</pre></li>
</ol>`, 'From text to CSS. Unknown tokens cost nothing, which is why the scanner can afford to be generous.')}
<p>Two consequences follow. A class must appear somewhere <em>in full</em>, so <code>'bg-' + color + '-500'</code> never produces anything; write out <code>bg-red-500</code> and <code>bg-green-500</code> and choose between them. And since junk is free, the scanner doesn't need to understand your framework. In v4 it finds your source files on its own and skips whatever <code>.gitignore</code> lists. When a class lives somewhere it can't see, such as a database, name it in your CSS with <code>@source inline("bg-red-500")</code>.</p>
<p>The in-browser compiler this game uses does the same job a different way: it watches the page's <code>class</code> attributes as they change and compiles new names on the spot.</p>`
            },
            {
                title: 'Anatomy of a class',
                say: 'Anatomy of a class. A class name is a small sentence, read left to right. Take m d, hover, bg sky 500 slash 50. Variants come first, and each adds a condition: from 48 rem up, and while hovered. Then the utility name picks the CSS property, background colour. The value picks from the theme, the colour sky 500. And an optional modifier after a slash adjusts it: here, fifty percent opacity. A leading minus makes a value negative, and a trailing exclamation mark makes the declaration important. Tap through the examples to see each part labelled.',
                html: `
<p>A class name is a small sentence, read left to right. Variants come first and each one adds a condition. Then the utility name picks the CSS property, the value picks from the theme, and an optional modifier after a slash adjusts it: opacity for colours, line height for font sizes. A leading minus makes a value negative, and a trailing <code>!</code> makes the declaration important.</p>
${fig(`${tabs([['a', 'md:hover:bg-sky-500/50'], ['b', 'text-lg/7'], ['c', '-mt-4'], ['d', 'p-4!']])}
${[
        ['a', [['md:', 'Variant', 'from 48rem wide and up', 'text-neon-cyan'], ['hover:', 'Variant', 'while a pointer is over it', 'text-neon-cyan'], ['bg', 'Utility', 'sets background-color', 'text-neon-pink'], ['-sky-500', 'Value', 'the theme colour --color-sky-500', 'text-neon-gold'], ['/50', 'Modifier', '50% opacity, mixed in OKLab', 'text-neon-lime']]],
        ['b', [['text', 'Utility', 'sets font-size (and a line height)', 'text-neon-pink'], ['-lg', 'Value', '--text-lg, which is 1.125rem', 'text-neon-gold'], ['/7', 'Modifier', 'line height of 7 spacing steps: 1.75rem', 'text-neon-lime']]],
        ['c', [['-', 'Sign', 'makes the value negative', 'text-neon-cyan'], ['mt', 'Utility', 'sets margin-top', 'text-neon-pink'], ['-4', 'Value', '4 spacing steps: 1rem, so -1rem', 'text-neon-gold']]],
        ['d', [['p', 'Utility', 'sets padding on all sides', 'text-neon-pink'], ['-4', 'Value', '4 spacing steps: 1rem', 'text-neon-gold'], ['!', 'Important', 'adds !important to the declaration', 'text-neon-lime']]]
    ].map(([id, parts]) => panel(id, `<p class="rounded-xl bg-black/40 px-4 py-5 text-center font-mono text-2xl font-bold [overflow-wrap:anywhere] sm:text-3xl">${parts.map(([text, , , color]) => `<span class="${color}">${esc(text)}</span>`).join('')}</p>
<ul class="mt-3 grid gap-1.5">${parts.map(([text, kind, meaning, color]) => `<li class="flex items-baseline gap-3 rounded-lg bg-white/5 px-3 py-2"><span class="w-20 shrink-0 font-mono font-bold ${color}">${esc(text)}</span><span><b class="text-white">${kind}</b> <span class="text-slate-300">${meaning}</span></span></li>`).join('')}</ul>`)).join('')}`, 'Every Tailwind class follows the same grammar, so an unfamiliar one can usually be read on sight.', { attrs: 'data-fig="tabs"' })}`
            },
            {
                title: 'Four cascade layers',
                say: 'Four cascade layers. The CSS Tailwind generates starts with one line: at layer theme, base, components, utilities. Cascade layers are a native CSS feature. When two rules clash, the browser first asks which layer each is in, and only then compares specificity. A rule in a later layer wins over an earlier one, however specific the earlier selector. So utilities, last in the list, beat anything in base or components. The catch is CSS written outside any layer: unlayered CSS beats every layer. A plain card rule in an old stylesheet silently wins against p 6.',
                html: `
<p>The CSS Tailwind generates starts with one line that fixes the order of everything after it:</p>
${code('css', '@layer theme, base, components, utilities;')}
<p>Cascade layers are a native CSS feature. When two rules clash, the browser first asks which <em>layer</em> each one is in, and only then compares specificity. A rule in a later layer wins over a rule in an earlier one, even if the earlier selector is far more specific. So <code>utilities</code>, last in the list, beat anything in <code>base</code> or <code>components</code>.</p>
${fig(`<div class="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
  <ol class="flex flex-col gap-1.5">
    <li class="rounded-xl border-2 border-dashed border-neon-pink bg-neon-pink/10 p-3"><p class="font-mono font-bold text-neon-pink">no layer</p><p class="text-sm text-slate-300">CSS outside any @layer. Beats every layer below.</p></li>
    <li class="rounded-xl bg-(--accent)/25 p-3"><p class="font-mono font-bold text-white">utilities</p><p class="text-sm text-slate-300"><span class="font-mono">flex</span>, <span class="font-mono">p-4</span>, <span class="font-mono">hover:bg-sky-500</span></p></li>
    <li class="rounded-xl bg-(--accent)/15 p-3"><p class="font-mono font-bold text-white">components</p><p class="text-sm text-slate-300">your own <span class="font-mono">.card</span>, <span class="font-mono">.btn</span>, third-party CSS</p></li>
    <li class="rounded-xl bg-(--accent)/10 p-3"><p class="font-mono font-bold text-white">base</p><p class="text-sm text-slate-300">Preflight: margins removed, borders solid and 0 wide</p></li>
    <li class="rounded-xl bg-white/5 p-3"><p class="font-mono font-bold text-white">theme</p><p class="text-sm text-slate-300">variables: <span class="font-mono">--color-sky-500</span>, <span class="font-mono">--spacing</span></p></li>
  </ol>
  <div class="flex w-8 flex-col items-center" aria-hidden="true"><span class="text-xs font-bold tracking-widest text-(--accent) uppercase [writing-mode:vertical-rl] rotate-180">wins</span><div class="mt-2 w-1 flex-1 rounded-full bg-linear-to-b from-(--accent) to-transparent"></div></div>
</div>`, 'Higher in the stack wins a conflict, whatever the selectors look like. The dashed slab at the top is the one that catches people out.')}
<p>The catch is that top slab. CSS written <em>outside</em> any layer beats all layered CSS. A plain <code>.card { padding: 0 }</code> in an old stylesheet silently wins against <code>p-6</code> on the same element.</p>`
            },
            {
                title: 'Watch a layer win',
                say: 'Watch a layer win. Both boxes in this section carry p 6, and each also has a class from a small style sheet that sets padding to zero. The left rule is unlayered; the right one sits inside the components layer. Same selector strength, opposite results: the unlayered rule wins and the padding disappears, while on the right the utility wins. A common mistake is dropping an old reset or component stylesheet next to Tailwind without layers. Import it into a layer instead, and the utilities can override it again.',
                html: `
<p>Both boxes below carry <code>p-6</code>. Each also has a class from a small style sheet that sets <code>padding: 0</code>. The left rule is unlayered; the right one sits in <code>@layer components</code>. Same selector strength, opposite results.</p>
${fig(`<style>.article-demo-plain { padding: 0; } @layer components { .article-demo-layered { padding: 0; } }</style>
<div class="grid grid-cols-2 gap-3">
  <div class="min-w-0">${label('Unlayered rule')}<div class="rounded-xl bg-black/30 p-3"><div data-m="a" class="article-demo-plain rounded-lg bg-neon-pink/20 p-6 outline-2 outline-neon-pink/60"><div class="rounded-md bg-neon-pink px-2 py-1 text-center font-mono text-sm font-bold text-void-950">p-6</div></div></div><p class="mt-2 text-sm text-slate-300">padding: ${out('pad:a', 'font-mono text-neon-pink')}</p></div>
  <div class="min-w-0">${label('Rule in a layer')}<div class="rounded-xl bg-black/30 p-3"><div data-m="b" class="article-demo-layered rounded-lg bg-neon-lime/20 p-6 outline-2 outline-neon-lime/60"><div class="rounded-md bg-neon-lime px-2 py-1 text-center font-mono text-sm font-bold text-void-950">p-6</div></div></div><p class="mt-2 text-sm text-slate-300">padding: ${out('pad:b', 'font-mono text-neon-lime')}</p></div>
</div>
${code('css', `
/* Unlayered: beats every utility */
.article-demo-plain { padding: 0; }

/* In a layer: utilities still win */
@layer components {
  .article-demo-layered { padding: 0; }
}`, { tight: true })}`, 'This is a live demo: the style sheet above is really on this page, and the paddings are measured from the boxes.')}
${mistake(`<p>Dropping an old reset or component stylesheet next to Tailwind without layers. Import it into one instead: <span class="font-mono text-neon-pink">@import "./legacy.css" layer(components);</span> and utilities can override it again.</p>`)}`
            },
            {
                title: 'Why utilities rarely fight',
                say: 'Why utilities rarely fight. Every utility is a single class selector, so they all have the same specificity. When two of them set the same property, the one written later in the generated CSS wins. The order in your class attribute does not matter at all. Tailwind sorts its output so this usually does what you mean: broad utilities come before narrow ones, so p x 2 is written after p 8 and wins on the sides. Variants come after plain utilities, and breakpoints come in size order, so m d p 8 beats p 4 from 48 rem up.',
                html: `
<p>Every utility is a single class selector, so they all have the same specificity. When two of them set the same property, the one that comes later in the generated CSS wins. The order in your <code>class</code> attribute doesn't matter at all: <code>class="p-8 px-2"</code> and <code>class="px-2 p-8"</code> are identical.</p>
${fig(`${stage(`<div class="flex justify-center"><div data-target data-m="t" class="rounded-xl bg-(--accent)/15 outline-2 outline-(--accent)/60"><div class="rounded-md bg-(--accent) px-2 py-1 text-center font-mono text-sm font-bold text-void-950">content</div></div></div>`)}
${chips([{ label: 'Classes on the box', options: ['p-8 px-2', 'px-2 p-8', 'p-8', 'px-2'] }])}
${readout()}
<p class="mt-2 text-sm text-slate-300">Top padding ${out('pad:t')} &middot; left padding ${out('padl:t')}</p>`, 'The first two chips give the same result: <code>px-2</code> is written after <code>p-8</code> in the CSS, so it wins on the left and right whichever comes first in the attribute.', { attrs: 'data-fig="switch"' })}
<p>Tailwind sorts its output so this usually does what you mean. Broad utilities come before narrow ones: <code>p-8</code> sets all four sides and <code>px-2</code> only two, so <code>px-2</code> is written later and wins on the sides. Variants come after plain utilities, and breakpoints come in size order, so <code>md:p-8</code> beats <code>p-4</code> from 48rem up.</p>
${tip('<p>Two utilities that set the same property under the same condition, like <span class="font-mono text-neon-lime">p-4 p-8</span>, are a bug rather than a cascade. Remove one, or add a variant so each has its own condition.</p>')}`
            },
            {
                title: 'Variants are wrappers',
                say: 'Variants are wrappers. A variant does not create a new kind of utility. It takes the utility\'s CSS and wraps it in a condition: a pseudo-class, an attribute selector, a media query or a container query. Pick a class in this section to see exactly what Tailwind wrote for it, read straight from this page. Two details are worth knowing. Hover is wrapped in a hover media query, so on a phone a tap does not leave an element stuck in its hover state. And dark is, by default, a media query on the system colour scheme.',
                html: `
<p>A variant doesn't create a new kind of utility. It takes the utility's CSS and wraps it in a condition: a pseudo-class, an attribute selector, a media or container query. Pick a class below to see exactly what Tailwind wrote for it, read straight out of this page's style sheet.</p>
${fig(`<div data-live="css"><div class="flex flex-wrap gap-1.5">${['hover:bg-sky-500', 'md:p-8', 'dark:bg-slate-900', 'group-hover:underline', 'aria-expanded:rotate-180', '@md:flex-row', 'motion-safe:animate-spin', 'bg-sky-500!'].map(c => `<button data-class="${c}">${c}</button>`).join('')}</div>
<pre data-css-out class="mt-3 max-h-72 min-h-28 overflow-auto rounded-xl bg-black/50 p-3 font-mono text-[0.8125rem] leading-relaxed text-slate-200"></pre></div>`, 'Live from this page: the same compiler that styles the game produced these rules.')}
<p>Two details are worth knowing. <code>hover:</code> is wrapped in <code>@media (hover: hover)</code>, so on a phone a tap doesn't leave an element stuck in its hover state. And <code>dark:</code> is a media query on <code>prefers-color-scheme</code> by default; the colour article shows how to switch it to a class you control.</p>`
            }
        ]
    },

    // ================================================================ 3
    {
        id: 'box-model', part: 'layout', color: '#ffd24a',
        title: 'The spacing scale and the box model, in pictures',
        summary: 'Padding, border, margin and gap, measured live. One variable sets them all, and one habit keeps them tidy.',
        sections: [
            {
                title: 'Four boxes in one',
                say: 'Four boxes in one. Every element is a set of nested rectangles. The content sits in the middle. Padding wraps the content and shares its background. The border wraps the padding. Margin sits outside the border, always transparent, pushing neighbours away. Try the chips in this section and watch the measurements change. Because padding shares the background, it is space that belongs to the element. Margin belongs to nobody; it is a gap the element asks for. That is why a button gets padding, not margin: the coloured, clickable area should grow.',
                html: `
<p>Every element on a page is a set of nested rectangles. The <strong>content</strong> sits in the middle. <strong>Padding</strong> wraps the content and shares its background. The <strong>border</strong> wraps the padding. <strong>Margin</strong> sits outside the border, always transparent, pushing neighbours away.</p>
${fig(`${stage(`<div class="grid place-items-center"><div class="grid rounded-sm bg-[repeating-linear-gradient(45deg,rgb(255_210_74/0.25)_0_6px,transparent_6px_12px)] outline-1 outline-neon-gold/60 outline-dashed"><div data-target data-m="box" class="border-neon-pink bg-neon-cyan/25"><div data-m="content" class="grid h-14 w-28 place-items-center bg-neon-cyan font-mono text-sm font-bold text-void-950">content</div></div></div></div>`, 'min-h-56 grid place-items-center')}
${chips([{ label: 'Padding', options: ['p-0', 'p-2', { set: 'p-4', on: true }, 'p-8'] }, { label: 'Border', options: ['border-0', { set: 'border-2', on: true }, 'border-8'] }, { label: 'Margin', options: ['m-0', { set: 'm-3', on: true }, 'm-6'] }])}
<ul class="mt-4 grid grid-cols-2 gap-1.5 text-sm sm:grid-cols-4">
  <li class="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2"><span class="size-3 shrink-0 rounded-sm bg-[repeating-linear-gradient(45deg,rgb(255_210_74/0.7)_0_2px,transparent_2px_4px)]"></span>Margin ${out('margin:box', 'ml-auto font-mono text-neon-gold')}</li>
  <li class="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2"><span class="size-3 shrink-0 rounded-sm bg-neon-pink"></span>Border ${out('border:box', 'ml-auto font-mono text-neon-pink')}</li>
  <li class="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2"><span class="size-3 shrink-0 rounded-sm bg-neon-cyan/40"></span>Padding ${out('pad:box', 'ml-auto font-mono text-neon-cyan')}</li>
  <li class="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2"><span class="size-3 shrink-0 rounded-sm bg-neon-cyan"></span>Content ${out('w:content', 'ml-auto font-mono text-white')}</li>
</ul>`, 'Live: the box wears the classes you pick, and the numbers are measured from it. The hatched area is its margin.', { attrs: 'data-fig="switch"' })}
<p>Because padding shares the background, it's space that belongs to the element. Margin belongs to nobody; it's a gap the element asks for. That's why a button gets padding, not margin: the coloured, clickable area should grow. Preflight also sets <code>box-sizing: border-box</code> on everything, so a width you give an element includes its padding and border.</p>`
            },
            {
                title: 'One variable runs the scale',
                say: 'One variable runs the scale. Every spacing utility in version 4 is a multiple of a single variable. p 4 compiles to the spacing variable times four, and spacing is a quarter of a rem, so one step is four pixels at the default font size. Because the scale is a variable, you can change it for part of a page. The card in this section never changes its classes; only the spacing variable on its wrapper does, and everything scales together: padding, gap, even the avatar size. And since the step is in rem, it follows the reader\'s font size setting.',
                html: `
<p>Every spacing utility in v4 is a multiple of a single variable. <code>p-4</code> compiles to <code>calc(var(--spacing) * 4)</code>, and <code>--spacing</code> is <code>0.25rem</code>, so one step is 4px at the default font size. Any whole number works, and halves like <code>p-2.5</code> too.</p>
<p>Since the scale is a variable, it can be changed for part of a page. The card below never changes its classes; only <code>--spacing</code> on its wrapper does. Everything scales together: padding, gap, even the avatar, because <code>size-12</code> uses the same unit.</p>
${fig(`${stage(`<div data-target><div data-m="card" class="flex items-center gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10"><div data-m="av" class="size-12 shrink-0 rounded-full bg-linear-to-br from-neon-gold to-neon-pink"></div><div class="min-w-0 flex-1 space-y-1"><p class="font-bold text-white">Harbour lights</p><p class="text-sm text-slate-400">Tonight, pier 4</p></div><span class="rounded-lg bg-neon-gold px-3 py-2 text-sm font-bold text-void-950">Go</span></div></div>`)}
${chips([{ label: '--spacing on the wrapper', options: [{ set: '[--spacing:0.2rem]', label: '0.2rem' }, { set: '', label: '0.25rem (default)', on: true }, { set: '[--spacing:0.3rem]', label: '0.3rem' }] }])}
${readout()}
<p class="mt-2 text-sm text-slate-300">Card padding (p-4) ${out('pad:card')} &middot; avatar (size-12) ${out('w:av')}</p>`, 'One variable, every spacing utility. The classes on the card stay the same throughout.', { attrs: 'data-fig="switch"' })}
${tip('<p>Because the step is in <span class="font-mono text-neon-lime">rem</span>, it follows the reader\'s browser font size. Someone who raises their default text size gets proportionally roomier spacing, not cramped text in the same old boxes.</p>')}`
            },
            {
                title: 'Margins collapse; gaps don\'t',
                say: 'Margins collapse; gaps do not. Put a paragraph with m b 8 above one with m t 4, and you might expect 48 pixels between them. You get 32. Vertical margins between blocks in normal flow collapse: the larger one wins and the smaller disappears into it. It is an old rule from document layout, meant for paragraphs, and it surprises everyone once. Inside flex and grid containers margins do not collapse, and gap never collapses at all. That makes gap predictable: the space between children is exactly what the parent says.',
                html: `
<p>Put a block with <code>mb-8</code> above one with <code>mt-4</code> and you might expect 48px between them. You get 32px. Vertical margins between blocks in normal flow <em>collapse</em>: the larger one wins and the smaller one disappears into it. It's an old rule from document layout, meant for paragraphs, and it surprises everyone at least once.</p>
${fig(`<div class="grid grid-cols-3 gap-2">${[
        ['Block', '', 'mb-8', 'mt-4', 'x'],
        ['Flex column', 'flex flex-col', 'mb-8', 'mt-4', 'y'],
        ['Gap', 'flex flex-col gap-8', '', '', 'z']
    ].map(([title, parent, a, b, key]) => `<div class="min-w-0">${label(title)}<div class="${parent} rounded-xl bg-black/30 p-2"><div data-m="${key}1" class="${a} rounded-md bg-neon-gold px-1 py-2 text-center font-mono text-xs font-bold text-void-950">${a || 'A'}</div><div data-m="${key}2" class="${b} rounded-md bg-neon-cyan px-1 py-2 text-center font-mono text-xs font-bold text-void-950">${b || 'B'}</div></div><p class="mt-2 text-center text-sm">gap ${out(`gap:${key}1:${key}2`, 'font-mono text-(--accent)')}</p></div>`).join('')}</div>`, 'Measured live. In normal block flow the two margins collapse into the larger one; in a flex column they add up; with gap you get exactly what you asked for.')}
<p>Margins don't collapse inside flex and grid containers, and <code>gap</code> never collapses at all. That makes gap predictable: the space between children is exactly what the parent says, and there's no stray margin on the first or last child to cancel out. Collapsing also stops at padding and borders, which is why adding <code>p-px</code> to a parent can suddenly make a child's top margin appear inside it instead of above it.</p>`
            },
            {
                title: 'Inside belongs to the child, between belongs to the parent',
                say: 'Inside belongs to the child; between belongs to the parent. A rule of thumb that keeps layouts tidy: a component pads its own inside, and the parent decides the space between components. A card has p 5; the list of cards has gap 4; the card itself has no margin at all. Follow it and components become portable. Drop the card into a sidebar, a grid or a modal and it looks right, because it carries no assumptions about its neighbours. Give the card a bottom margin instead, and every new context has to fight it, starting with the last card in the list.',
                html: `
<p>A rule of thumb that keeps layouts tidy: a component pads its own inside, and the parent decides the space between components. A card has <code>p-5</code>; the list of cards has <code>gap-4</code>. The card itself has no margin at all.</p>
${fig(`${tabs([['parent', 'Parent owns the gaps'], ['margin', 'Cards carry margins']])}
${panel('parent', `<div class="flex flex-col gap-4 rounded-xl bg-[repeating-linear-gradient(45deg,rgb(94_242_255/0.3)_0_5px,transparent_5px_10px)]">${['Rain alerts', 'Night buses', 'Open late'].map(t => `<div class="rounded-xl bg-void-900 bg-[repeating-linear-gradient(-45deg,rgb(255_79_216/0.4)_0_5px,transparent_5px_10px)] p-5"><div class="rounded-md bg-void-900 px-3 py-2 text-sm font-semibold">${t}</div></div>`).join('')}</div>`)}
${panel('margin', `<div class="flow-root rounded-xl bg-[repeating-linear-gradient(45deg,rgb(255_210_74/0.35)_0_5px,transparent_5px_10px)]">${['Rain alerts', 'Night buses', 'Open late'].map(t => `<div class="mb-4 rounded-xl bg-void-900 bg-[repeating-linear-gradient(-45deg,rgb(255_79_216/0.4)_0_5px,transparent_5px_10px)] p-5"><div class="rounded-md bg-void-900 px-3 py-2 text-sm font-semibold">${t}</div></div>`).join('')}</div>
<p class="mt-2 text-sm text-neon-gold">The last card's margin hangs off the bottom of the list.</p>`)}
<ul class="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
  <li class="flex items-center gap-2"><span class="size-4 shrink-0 rounded bg-[repeating-linear-gradient(-45deg,rgb(255_79_216/0.8)_0_3px,transparent_3px_6px)]"></span><span><b class="font-mono text-neon-pink">p-5</b>: the card's own inside</span></li>
  <li class="flex items-center gap-2"><span class="size-4 shrink-0 rounded bg-[repeating-linear-gradient(45deg,rgb(94_242_255/0.8)_0_3px,transparent_3px_6px)]"></span><span><b class="font-mono text-neon-cyan">gap-4</b>: the list's space between</span></li>
</ul>`, 'Hatching marks who owns each piece of space. Compare the two and look at the bottom edge.', { attrs: 'data-fig="tabs"' })}
<p>Follow it and components become portable. Drop the card into a sidebar, a grid or a modal and it looks right, because it doesn't carry assumptions about its neighbours. Give the card <code>mb-4</code> instead and every new context has to fight that margin, starting with the last card in the list, which now has space hanging off its bottom edge.</p>`
            },
            {
                title: 'Proximity is meaning',
                say: 'Proximity is meaning. Spacing is not decoration; it tells the reader what belongs together. A label a few pixels above its field, and well clear of the previous field, reads as one unit. Space everything equally and a form turns into a list of unrelated lines, and the eye has to work out the grouping from the words. Compare the two forms in this section. Pick a small set of steps and give each a job: a small step inside a group, a medium one between related items, a large one between sections.',
                html: `
<p>Spacing isn't decoration; it tells the reader what belongs together. A label 6px above its field and 24px below the previous field reads as one unit. Space everything equally and a form turns into a list of unrelated lines, and the eye has to work out the grouping from the words.</p>
${fig(`${tabs([['even', 'Even spacing'], ['grouped', 'Grouped spacing']])}
${panel('even', stage(`<div class="mx-auto max-w-xs space-y-3">${['Name', 'Email', 'Password'].map(t => `<p class="text-sm font-semibold text-slate-200">${t}</p><div class="h-11 rounded-lg border border-white/15 bg-black/30"></div>`).join('')}</div>`))}
${panel('grouped', stage(`<div class="mx-auto max-w-xs space-y-6">${['Name', 'Email', 'Password'].map(t => `<div><p class="text-sm font-semibold text-slate-200">${t}</p><div class="mt-1.5 h-11 rounded-lg border border-white/15 bg-black/30"></div></div>`).join('')}</div>`))}`, 'Even: <code>space-y-3</code> between every element. Grouped: <code>mt-1.5</code> inside each field group and <code>space-y-6</code> between groups. Same elements, clearer structure.', { attrs: 'data-fig="tabs"' })}
<p>Pick a small set of steps and give each a job: for example <code>1.5</code> inside a group, <code>4</code> between related items, <code>8</code> or <code>12</code> between sections. Fewer values with clear jumps between them make the hierarchy readable at a glance.</p>`
            },
            {
                title: 'Off the scale, on purpose',
                say: 'Off the scale, on purpose. Sometimes the scale is right and the result still looks off by a pixel. The classic case is a button with a one pixel border next to one without: same padding, but the bordered one is two pixels taller. The fix is to subtract the border from the padding, still using the scale: p y, with a calc of the spacing function of 2, minus one pixel. The spacing function means the same value p y 2 would use, so the button still follows the scale if the spacing variable ever changes.',
                html: `
<p>Sometimes the scale is right and the result still looks off by a pixel. The classic case is a button with a 1px border sitting next to one without. Same padding, but the bordered one is 2px taller. The fix is to subtract the border from the padding, still using the scale:</p>
${code('html', '<button class="border px-4 py-[calc(--spacing(2)-1px)]">Secondary</button>')}
${fig(`${stage(`<div class="flex flex-wrap items-start justify-center gap-3">
  <div class="text-center"><span data-m="b1" class="inline-flex rounded-lg bg-neon-gold px-4 py-2 font-semibold text-void-950">Primary</span><p class="mt-2 font-mono text-xs text-slate-400">py-2</p><p class="font-mono text-sm">${out('h:b1')}</p></div>
  <div class="text-center"><span data-m="b2" class="inline-flex rounded-lg border border-neon-gold px-4 py-2 font-semibold text-neon-gold">Secondary</span><p class="mt-2 font-mono text-xs text-slate-400">border py-2</p><p class="font-mono text-sm">${out('h:b2', 'font-mono text-neon-pink')}</p></div>
  <div class="text-center"><span data-m="b3" class="inline-flex rounded-lg border border-neon-gold px-4 py-[calc(--spacing(2)-1px)] font-semibold text-neon-gold">Secondary</span><p class="mt-2 font-mono text-xs text-slate-400">border py-[calc(…-1px)]</p><p class="font-mono text-sm">${out('h:b3')}</p></div>
</div>`)}`, 'Heights measured live. The plain bordered button is 2px taller than the first; the corrected one matches it.')}
<p><code>--spacing(2)</code> is a CSS function Tailwind provides. It means the same value <code>py-2</code> would use, so the button still follows the scale if <code>--spacing</code> ever changes. For true one-offs, brackets take any value at all, and <code>p-px</code> gives exactly one pixel.</p>`
            }
        ]
    },

    // ================================================================ 4
    {
        id: 'flex-or-grid', part: 'layout', color: '#ff4fd8',
        title: 'Flexbox or grid: how to choose',
        summary: 'Flex lays things out along a line from the content out; grid draws tracks from the layout in. A practical way to pick.',
        sections: [
            {
                title: 'One question decides most cases',
                say: 'One question decides most cases: do I care about one direction or two? Flexbox arranges items along a single line, a row or a column, and lets each item\'s content suggest its size. Grid defines rows and columns up front and places items into them, so things line up in both directions at once. Put another way, flex works from the content out, and grid works from the layout in. A navigation bar where each link is as wide as its text is a flex job. A gallery where every card lines up with the one above it is a grid job.',
                html: `
<p>Ask: do I care about one direction, or two? Flexbox arranges items along a single line, a row or a column, and lets each item's content suggest its size. Grid defines rows and columns up front and places items into them, so things line up in both directions at once.</p>
${fig(`<div class="grid gap-4 sm:grid-cols-2">
  <div class="min-w-0">${label('flex: one axis')}<div class="flex flex-wrap gap-1.5 rounded-xl bg-black/30 p-2">${['Home', 'Docs', 'Changelog', 'Blog', 'Search the site'].map(t => `<span class="rounded-lg bg-neon-pink/80 px-2.5 py-1.5 text-sm font-semibold text-void-950">${t}</span>`).join('')}</div><p class="mt-2 text-sm text-slate-300"><b class="text-neon-pink">&rarr;</b> items flow along the line, sized by their content, then wrap</p></div>
  <div class="min-w-0">${label('grid: two axes')}<div class="grid grid-cols-3 gap-1.5 rounded-xl bg-black/30 p-2">${Array.from({ length: 6 }, (_, i) => `<span class="grid h-9 place-items-center rounded-lg bg-neon-cyan/80 text-sm font-bold text-void-950">${i + 1}</span>`).join('')}</div><p class="mt-2 text-sm text-slate-300"><b class="text-neon-cyan">&rarr; &darr;</b> tracks first; items line up in rows and columns</p></div>
</div>`, 'Content out versus layout in. Notice how the flex items have five different widths, while the grid cells are all equal.')}
<p>Put another way: flex works from the content out, grid works from the layout in. A navigation bar where each link is as wide as its text is a flex job. A gallery where every card must line up with the one above it is a grid job.</p>`
            },
            {
                title: 'Flex: the main axis and the cross axis',
                say: 'Flex has two axes. The main axis runs the way items flow: left to right for flex row, top to bottom for flex col. The cross axis runs across it. justify always works on the main axis, and items always works on the cross axis. That is why switching to flex col seems to swap what the alignment classes do. They did not change; the axes turned. Try it in this section and watch the two coloured bars, which mark the main and cross axes, rotate with the direction.',
                html: `
<p>Flexbox has two axes. The <strong>main axis</strong> runs in the direction items flow: left to right for <code>flex-row</code>, top to bottom for <code>flex-col</code>. The <strong>cross axis</strong> runs across it. <code>justify-*</code> always works on the main axis and <code>items-*</code> on the cross axis.</p>
${fig(`<p class="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm"><span class="flex items-center gap-2"><span class="h-1 w-6 rounded-full bg-neon-pink"></span><b class="text-neon-pink">main axis</b> <span class="font-mono text-slate-400">justify-*</span></span><span class="flex items-center gap-2"><span class="h-1 w-6 rounded-full bg-neon-cyan"></span><b class="text-neon-cyan">cross axis</b> <span class="font-mono text-slate-400">items-*</span></span></p>
<div data-target class="relative flex h-52 gap-2 rounded-xl bg-black/30 p-3 pr-5 pb-5 outline-1 outline-white/15 outline-dashed">
  <span aria-hidden="true" class="pointer-events-none absolute right-5 bottom-1.5 left-3 h-1 rounded-full bg-neon-pink/80 group-data-[dir=col]/fig:top-3 group-data-[dir=col]/fig:right-1.5 group-data-[dir=col]/fig:bottom-5 group-data-[dir=col]/fig:left-auto group-data-[dir=col]/fig:h-auto group-data-[dir=col]/fig:w-1"></span>
  <span aria-hidden="true" class="pointer-events-none absolute top-3 right-1.5 bottom-5 w-1 rounded-full bg-neon-cyan/80 group-data-[dir=col]/fig:top-auto group-data-[dir=col]/fig:right-5 group-data-[dir=col]/fig:bottom-1.5 group-data-[dir=col]/fig:left-3 group-data-[dir=col]/fig:h-1 group-data-[dir=col]/fig:w-auto"></span>
  ${['A', 'Bee', 'Cats'].map(t => `<div class="rounded-lg bg-neon-pink px-3 py-2 font-bold text-void-950">${t}</div>`).join('')}
</div>
${chips([
        { label: 'Direction', options: [{ set: 'flex-row', attr: 'data-dir=row' }, { set: 'flex-col', attr: 'data-dir=col' }] },
        { label: 'Main axis', options: ['justify-start', 'justify-center', 'justify-between', 'justify-end'] },
        { label: 'Cross axis', options: ['items-stretch', 'items-start', 'items-center', 'items-end'] }
    ])}
${readout()}`, 'The pink bar marks the main axis, the cyan bar the cross axis. Switch to <code>flex-col</code> and both turn; the meaning of <code>justify</code> and <code>items</code> stays tied to them.', { attrs: 'data-fig="switch" data-dir="row"', cls: 'group/fig' })}
<p>That's why switching to <code>flex-col</code> seems to swap what the alignment classes do. They didn't change; the axes turned.</p>`
            },
            {
                title: 'How flex items share space',
                say: 'How flex items share space. Each flex item starts from a basis: its content size, or whatever basis says. Then the container compares the total with its own width. If there is room left over, items that can grow share it out. If there is too little, items shrink. The common shorthands are just settings of those values. flex 1 starts from zero and shares everything, so items end up equal whatever text they hold. flex auto starts from the content and shares the rest, so longer content stays wider. flex none neither grows nor shrinks. Watch the widths in this section.',
                html: `
<p>Each flex item starts from a <em>basis</em>: its content size, or whatever <code>basis-*</code> says. Then the container compares the total with its own width. If there's room left over, items with <code>grow</code> share it out in proportion. If there's too little, items shrink, by default all of them, in proportion to their size.</p>
<p>The common shorthands are just three settings of those values. <code>flex-1</code> is <code>flex: 1 1 0%</code>: start from zero and share everything, so items end up equal however much text they hold. <code>flex-auto</code> is <code>1 1 auto</code>: start from the content and share the rest, so longer content stays wider. <code>flex-none</code> neither grows nor shrinks.</p>
${fig(`<div data-target class="flex gap-2 rounded-xl bg-black/30 p-2">${[['c1', 'Go'], ['c2', 'Settings'], ['c3', 'Rain and wind alerts']].map(([m, t]) => `<div data-m="${m}" class="min-w-0 rounded-lg bg-neon-pink px-2 py-2 text-sm font-semibold text-void-950">${t}</div>`).join('')}</div>
<p class="mt-2 grid grid-cols-3 gap-2 text-center font-mono text-sm">${out('w:c1')}${out('w:c2')}${out('w:c3')}</p>
${chips([{ label: 'On every child (with *:)', options: ['*:flex-none', '*:flex-initial', '*:flex-auto', { set: '*:flex-1', on: true }] }])}
${readout()}`, 'Widths measured live. <code>flex-initial</code> (<code>0 1 auto</code>) is the browser default: never grow, shrink if needed.', { attrs: 'data-fig="switch"' })}
${mistake('<p>Text that refuses to truncate inside a flex item. An item won\'t shrink below its content\'s minimum width, so <span class="font-mono text-neon-pink">truncate</span> appears to do nothing. Add <span class="font-mono text-neon-pink">min-w-0</span> to the item.</p>')}
<p>Ratios work too: <code>grow-2</code> on one item and <code>grow</code> on another gives the first twice the share of the leftover space. Note that it's the <em>leftover</em> that's split, not the whole width, unless the basis is zero, as it is with <code>flex-1</code>.</p>`
            },
            {
                title: 'Grid: draw the tracks, then place',
                say: 'Grid: draw the tracks, then place. A grid starts with a template on the parent. grid cols 3 makes three equal columns. The f r unit means a share of the free space, after fixed tracks have taken theirs. Items fill the cells in order, but you can also place them by line number. Lines are the edges between tracks, counted from one, so a three column grid has lines one to four. col start 2, col span 2 starts at line two and covers two tracks. Move the highlighted item around and watch the others flow around it.',
                html: `
<p>A grid starts with a template on the parent. <code>grid-cols-3</code> makes three equal columns, and <code>grid-cols-[12rem_1fr]</code> makes a fixed sidebar and a flexible main column. The <code>fr</code> unit means a share of the free space, after fixed tracks have taken theirs.</p>
<p>Items fill the cells in order, but you can also place them by <strong>line number</strong>. Lines are the edges between tracks, counted from 1, so a three-column grid has lines 1 to 4. <code>col-start-2 col-span-2</code> starts at line 2 and covers two tracks. Move the highlighted item:</p>
${fig(`<div aria-hidden="true" class="mb-1 grid grid-cols-3 font-mono text-xs font-bold text-neon-pink"><span class="-ml-0.5">1</span><span class="-ml-0.5">2</span><span class="flex justify-between"><span class="-ml-0.5">3</span><span class="-mr-0.5">4</span></span></div>
<div class="relative grid grid-cols-3 grid-rows-[repeat(2,3.5rem)] rounded-xl bg-black/30">
  <div aria-hidden="true" class="pointer-events-none absolute inset-0 grid grid-cols-3"><div class="border-l-2 border-dashed border-neon-pink/50"></div><div class="border-l-2 border-dashed border-neon-pink/50"></div><div class="border-x-2 border-dashed border-neon-pink/50"></div></div>
  <div data-target class="relative m-1.5 grid place-items-center rounded-lg bg-neon-pink font-bold text-void-950">Me</div>
  ${Array.from({ length: 4 }, (_, i) => `<div class="m-1.5 grid place-items-center rounded-lg bg-white/10 text-sm text-slate-400">${i + 1}</div>`).join('')}
</div>
${chips([{ label: 'Placement', options: ['col-start-1', 'col-start-2 col-span-2', 'col-span-full', 'col-start-3 row-start-2'] }])}
${readout()}`, 'The dashed lines are grid lines, numbered along the top. The grey items are auto-placed into whatever cells remain.', { attrs: 'data-fig="switch"' })}`
            },
            {
                title: 'Content-sized or container-sized',
                say: 'Content-sized or container-sized. The clearest way to feel the difference is to give both the same content. In this section there are eight tags of different lengths. With flex and flex wrap, each tag is as wide as its word, and rows fill up like text. With grid cols 3, every tag gets a column-width cell and the edges line up down the page. Neither is better. Tags, toolbar buttons and breadcrumbs want the flex behaviour. Product cards, dashboards and forms with aligned labels want grid. The question is whether alignment across rows matters.',
                html: `
<p>The clearest way to feel the difference is to give both the same content. Below are eight tags of different lengths. With <code>flex flex-wrap</code>, each tag is as wide as its word and rows fill up like text. With <code>grid grid-cols-3</code>, every tag gets a column-width cell and the edges line up down the page.</p>
${fig(`${stage(`<div data-target>${['CSS', 'Layout', 'Responsive design', 'Grid', 'Flexbox', 'Accessibility', 'Colour', 'Type'].map(t => `<span class="rounded-full bg-neon-pink/15 px-3 py-1.5 text-center text-sm text-neon-pink ring-1 ring-neon-pink/40">${t}</span>`).join('')}</div>`, 'p-3')}
${chips([{ label: 'The container', options: ['flex flex-wrap gap-2', 'grid grid-cols-3 gap-2', 'grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2'] }])}
${readout()}`, 'The third option fits as many 7rem columns as there is room for: grid sizing, chosen by the container.', { attrs: 'data-fig="switch"' })}
<p>Neither is better. Tags, buttons in a toolbar and breadcrumbs want the flex behaviour: they should be only as big as they need. Product cards, dashboards and forms with aligned labels want the grid behaviour. The question is whether alignment <em>across rows</em> matters.</p>`
            },
            {
                title: 'A checklist, and the stacking trick',
                say: 'A checklist. A row of things that should wrap like words: flex with flex wrap. One item pushed to the far end: flex, and m l auto on that item. Rows and columns that must line up: grid. A page frame with header, sidebar and main: grid with a template. Layers on top of each other: grid, by putting items in the same cell. Give two children col start 1 and row start 1 and they stack, without absolute positioning. Unlike absolute children, they still take part in sizing, so text over an image can never spill out.',
                html: `
<ul>
<li>A row of things that should wrap like words: <code>flex flex-wrap</code>.</li>
<li>One item pushed to the far end: <code>flex</code>, plus <code>ml-auto</code> on that item.</li>
<li>Rows and columns that must line up: <code>grid</code>.</li>
<li>A page frame with header, sidebar, main and footer: <code>grid</code> with a template.</li>
<li>Centring one thing: either; <code>grid place-items-center</code> is the shortest.</li>
<li>Layers on top of each other: grid, by putting items in the same cell.</li>
</ul>
<p>That last one deserves a demo. Give two children <code>col-start-1 row-start-1</code> and they occupy the same cell, stacked, without <code>absolute</code> positioning. Unlike absolute children, they still take part in sizing: the cell grows to fit the taller one, so text over an image can never spill out.</p>
${fig(`<div class="grid overflow-hidden rounded-xl">
  <img src="/art/article-flex-or-grid.webp" alt="" class="col-start-1 row-start-1 size-full min-h-40 object-cover">
  <div class="col-start-1 row-start-1 self-end bg-void-950/80 p-3 backdrop-blur-sm"><p class="font-bold text-white">Block 7, after midnight</p><p data-target="cap" class="text-sm text-slate-300">Most windows are dark by now, but a handful still glow: a student finishing an essay, a baker starting the dough for the morning, someone watching the rain. The caption grows, and the cell grows with it, so nothing spills over the edge.</p></div>
</div>
${chips([{ label: 'Caption', for: 'cap', options: [{ set: 'line-clamp-1', label: 'one line' }, { set: 'line-clamp-none', label: 'full text' }] }])}`, 'Image and caption share one grid cell. Show the full text and the whole cell grows; no fixed heights, no overflow.', { attrs: 'data-fig="switch"' })}`
            }
        ]
    },

    // ================================================================ 5
    {
        id: 'responsive', part: 'layout', color: '#5ef2ff',
        title: 'Mobile-first, then container queries',
        summary: 'Breakpoints for the page, container queries for the parts. How each works, and when to reach for which.',
        sections: [
            {
                title: 'Unprefixed means every size',
                say: 'Unprefixed means every size. Tailwind is mobile-first: a class with no prefix applies at every screen width, and a prefix like m d adds a rule that switches on from a width upward. So you write the phone layout first, with plain classes, then layer on changes for bigger screens. The default breakpoints are in rem, so they scale if the reader enlarges their font: s m at 40 rem, m d at 48, l g at 64, x l at 80 and 2 x l at 96. At the usual sixteen pixels that is 640 to 1536 pixels. The ruler in this section shows where your screen sits right now.',
                html: `
<p>Tailwind is mobile-first: a class with no prefix applies at every screen width, and a prefix like <code>md:</code> adds a rule that switches on from a width upward. So you write the phone layout first, with plain classes, then layer on changes for bigger screens.</p>
<p>The default breakpoints are in rem, which means they move if the reader enlarges their default font size: <code>sm</code> 40rem, <code>md</code> 48rem, <code>lg</code> 64rem, <code>xl</code> 80rem, <code>2xl</code> 96rem. At the usual 16px that's 640 to 1536 pixels. The ruler shows where your screen sits right now.</p>
${fig(`<div data-live="breakpoints"><p class="text-sm text-slate-300">Your window is <b data-width class="font-mono text-(--accent)"></b> wide.</p><div data-ruler class="mt-3"></div><ul data-active class="mt-3 grid gap-1.5 text-sm"></ul></div>`, 'Live: resize the window or turn your phone to watch the marker move and prefixes switch on.')}`
            },
            {
                title: 'Read a prefix as “from here up”',
                say: 'Read a prefix as: from here up. The most common slip is reading s m as: on small screens. It means from 640 pixels up, so s m hidden hides an element on tablets and desktops, and leaves it visible on phones. To target phones only, use the plain class and undo it at a breakpoint, or use the max variants: max s m hidden hides below 640 pixels. Stacked classes resolve by width. In text base, m d text large, x l text x l, every rule that applies is in play, and the larger breakpoint wins because its media query is written later.',
                html: `
${mistake('<p>Reading <span class="font-mono text-neon-pink">sm:</span> as “on small screens”. It means “from 640px up”, so <span class="font-mono text-neon-pink">sm:hidden</span> hides an element on tablets and desktops and leaves it visible on phones. To target phones only, use the plain class and undo it at a breakpoint, or use <span class="font-mono text-neon-pink">max-sm:hidden</span>, which hides below 640px.</p>')}
<p>Stacked classes resolve by width. In <code>text-base md:text-lg xl:text-xl</code>, every rule that applies is in play, and the larger breakpoint wins because Tailwind writes media queries in size order. Here's how that string resolves in each range, with your current range lit:</p>
${fig(`<div data-live="bprange">
  <div class="rounded-xl bg-black/30 p-4"><p data-m="t" class="font-serif text-base text-white md:text-lg xl:text-xl">This sentence wears text-base md:text-lg xl:text-xl.</p><p class="mt-2 text-sm text-slate-400">On your screen it is ${out('fs:t')}</p></div>
  <ul class="mt-3 grid gap-1.5 text-sm">${[['0', '768', '0 to 767px', 'text-base', '16px'], ['768', '1280', '768 to 1279px', 'md:text-lg', '18px'], ['1280', '', '1280px and up', 'xl:text-xl', '20px']].map(([min, max, range, cls, size]) => `<li data-min="${min}"${max ? ` data-max="${max}"` : ''} class="flex flex-wrap items-center justify-between gap-x-3 rounded-lg bg-white/5 px-3 py-2 text-slate-400 data-on:bg-(--accent)/15 data-on:text-white"><span>${range}</span><span class="font-mono">${cls} &rarr; ${size}</span></li>`).join('')}</ul>
</div>`, 'Every prefix is a lower bound. The widest one that applies wins.')}
<p>Prefixes stack into ranges too: <code>md:max-lg:flex</code> applies only from 768px up to 1023px. Still, default to mobile-first. It keeps base styles simple, and phones get the least CSS to override.</p>`
            },
            {
                title: 'Components don\'t know where they live',
                say: 'Components do not know where they live. Media queries ask about the screen. That is right for the page frame, such as whether a sidebar shows, but it is wrong for components. A card in the main column of a desktop page has lots of room; the same card in a narrow sidebar on the same desktop has very little. A card using m d flex row would try to go horizontal in both places, because the screen is wide. Container queries fix this by asking about the nearest marked ancestor instead, so the card adapts to the space it is given.',
                html: `
<p>Media queries ask about the <em>screen</em>. That's right for the page frame, such as whether the sidebar shows, but it's wrong for components. A card in the main column of a desktop page has lots of room; the same card in a 300px sidebar of the same page has very little. A <code>md:flex-row</code> card would try to go horizontal in both places, because the screen is wide.</p>
${fig(`${tabs([['media', 'md:flex-row (screen)'], ['container', '@sm:flex-row (container)']])}
${['media', 'container'].map(kind => panel(kind, `<div class="rounded-xl border border-white/15 bg-void-950 p-2">
  <div class="mb-2 flex gap-1" aria-hidden="true"><span class="size-2 rounded-full bg-white/20"></span><span class="size-2 rounded-full bg-white/20"></span><span class="size-2 rounded-full bg-white/20"></span><span class="ml-2 h-2 flex-1 rounded-full bg-white/10"></span></div>
  <div class="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2">
    <div class="rounded-lg bg-white/5 p-2"><p class="mb-1.5 text-xs text-slate-400">main column</p><div class="flex gap-2 rounded-md bg-white/10 p-1.5"><div class="aspect-square w-12 shrink-0 rounded bg-neon-cyan/70"></div><div class="flex-1 space-y-1.5 pt-1"><div class="h-1.5 w-3/4 rounded bg-white/50"></div><div class="h-1.5 w-1/2 rounded bg-white/25"></div></div></div></div>
    <div class="rounded-lg bg-white/5 p-2"><p class="mb-1.5 text-xs text-slate-400">sidebar</p>${kind === 'media'
        ? '<div class="flex gap-1 rounded-md bg-white/10 p-1.5 outline-2 outline-neon-pink"><div class="aspect-square w-12 shrink-0 rounded bg-neon-cyan/70"></div><div class="min-w-0 flex-1 space-y-1 pt-1"><div class="h-1.5 w-full rounded bg-white/50"></div><div class="h-1.5 w-1/2 rounded bg-white/25"></div></div></div><p class="mt-1.5 text-xs text-neon-pink">squeezed</p>'
        : '<div class="space-y-1.5 rounded-md bg-white/10 p-1.5 outline-2 outline-neon-lime"><div class="aspect-video rounded bg-neon-cyan/70"></div><div class="h-1.5 w-3/4 rounded bg-white/50"></div><div class="h-1.5 w-1/2 rounded bg-white/25"></div></div><p class="mt-1.5 text-xs text-neon-lime">stacked to fit</p>'}</div>
  </div>
</div>`)).join('')}`, 'One desktop screen, two copies of the same card. A breakpoint sees only the wide screen; a container query sees each card\'s own column.', { attrs: 'data-fig="tabs"' })}
<p>Container queries fix this by asking about the nearest marked ancestor instead. Mark a parent with <code>@container</code>, then use <code>@sm:</code>, <code>@md:</code> and friends inside it. The card adapts to the space it's given, wherever it's dropped.</p>`
            },
            {
                title: 'Container queries, hands on',
                say: 'Container queries, hands on. Drag the slider in this section to resize the container. The card inside has at container on its wrapper, and switches layout at the container sizes: at 3 x s, sixteen rem, it goes horizontal, and at x s, twenty rem, it shows a button. The page never changes width; only the box does. When containers nest, name them: at container slash card on the parent, then at s m slash card inside, so the query skips past closer containers. There are max versions too, like at max s m.',
                html: `
<p>Drag the slider to resize the container. The card inside has <code>@container</code> on its wrapper and switches layout at container sizes: at <code>@3xs</code> (16rem, 256px) it goes horizontal, at <code>@xs</code> (20rem, 320px) it shows a button. The page never changes width; only the box does.</p>
${fig(`<label class="flex items-center gap-3 text-sm"><span class="shrink-0">Width</span><input data-range type="range" min="180" step="1" data-start="1" class="h-11 min-w-0 flex-1 accent-(--accent)"><b data-range-out class="w-14 shrink-0 text-right font-mono text-(--accent)"></b></label>
<div class="mt-2">
  <div data-range-target data-m="cq" class="@container rounded-xl outline-2 outline-(--accent)/60 outline-dashed">
    <div class="flex flex-col gap-3 rounded-xl bg-white/5 p-3 @3xs:flex-row @3xs:items-center">
      <div class="aspect-video w-full shrink-0 rounded-lg bg-linear-to-br from-neon-cyan to-neon-violet @3xs:aspect-square @3xs:w-16 @sm:w-24"></div>
      <div class="min-w-0 flex-1"><p class="leading-tight font-bold text-white">Night market guide</p><p class="mt-1 line-clamp-2 text-sm text-slate-400 @sm:line-clamp-none">Twelve stalls worth the walk, from noodles to neon repair, mapped street by street.</p></div>
      <span class="hidden shrink-0 rounded-full bg-(--accent) px-3 py-1.5 text-sm font-bold text-void-950 @xs:block">Open</span>
    </div>
  </div>
</div>
<p class="mt-3 flex flex-wrap gap-1 font-mono text-xs" data-out="cq:cq"></p>`, 'Lit sizes are the container queries that match the box right now. On a phone the box tops out near 340px; on a wide screen you can reach @md and beyond.', { attrs: 'data-fig="range"' })}
${code('html', `
<div class="@container">
  <article class="flex flex-col gap-3 @3xs:flex-row @3xs:items-center">
    <img class="aspect-video w-full @3xs:aspect-square @3xs:w-16" …>
    <div class="min-w-0 flex-1">…</div>
    <a class="hidden @xs:block" …>Open</a>
  </article>
</div>`)}
<p>When containers nest, name them: <code>@container/card</code> on the parent, then <code>@sm/card:</code> inside, so the query skips past closer containers. There are max versions too: <code>@max-sm:</code>. And the container sizes are theme variables like the breakpoints, so <code>--container-*</code> in <code>@theme</code> adds or changes them.</p>`
            },
            {
                title: 'The one rule containers impose',
                say: 'The one rule containers impose. At container sets container type to inline size. To make queries possible, the browser must know the container\'s width without looking at its children, so the container stops sizing from its content. A block that fills its parent is unaffected. But a container that was shrink-wrapping its content, such as anything with w fit, collapses toward zero. Toggle it in this section and watch the width. The fix is to put at container on a wrapper that already has a definite width: a grid cell, a full-width block, or a flex item with flex 1.',
                html: `
<p><code>@container</code> sets <code>container-type: inline-size</code>. To make queries possible, the browser must know the container's width without looking at its children, so the container stops sizing from its content. A block that fills its parent is unaffected. But a container that was shrink-wrapping its content, such as a flex item with no width or anything with <code>w-fit</code>, collapses towards zero.</p>
${fig(`${stage(`<div data-target data-m="fit" class="w-fit rounded-lg bg-neon-cyan/15 outline-2 outline-neon-cyan/70"><p class="px-3 py-2 text-sm whitespace-nowrap">I size from my content</p></div>`, 'p-3')}
${chips([{ label: 'On the w-fit box', options: [{ set: '', label: 'no container' }, { set: '@container', label: '@container' }] }])}
${readout()}
<p class="mt-2 text-sm text-slate-300">Box width: ${out('w:fit')}</p>`, 'With <code>@container</code> the box can no longer ask its text how wide to be, so it collapses and the text spills out.', { attrs: 'data-fig="switch"' })}
${tip('<p>Put <span class="font-mono text-neon-lime">@container</span> on a wrapper that already has a definite width: a grid cell, a full-width block, or a flex item with <span class="font-mono text-neon-lime">flex-1</span> or a basis.</p>')}`
            },
            {
                title: 'Choosing, and testing on a real phone',
                say: 'Choosing, and testing on a real phone. Use breakpoints for decisions about the page: how many columns, whether the navigation collapses, how big the outer padding is. Use container queries for anything reusable: cards, media objects, form rows and widgets. Then test on a device, not only a narrow desktop window. Phones have no hover, so anything hidden behind hover needs another way in. The browser bars come and go, which is what h d v h is for. And a notch or home indicator eats the edges, which the safe area insets give back.',
                html: `
<p>Use breakpoints for decisions about the page: how many columns, whether the navigation collapses, how big the outer padding is. Use container queries for anything reusable: cards, media objects, form rows, widgets. Many projects end up with breakpoints in a handful of layout files and container queries everywhere else.</p>
${fig(`<div class="grid gap-3 sm:grid-cols-2">
  <div class="rounded-xl bg-white/5 p-4">${label('Breakpoints: md:, lg:')}<ul class="space-y-1.5 text-sm text-slate-200"><li>&rarr; columns of the page</li><li>&rarr; navigation: bar or menu button</li><li>&rarr; outer padding and max width</li><li>&rarr; showing or hiding whole regions</li></ul></div>
  <div class="rounded-xl bg-(--accent)/10 p-4 ring-1 ring-(--accent)/30">${label('Containers: @sm:, @md:')}<ul class="space-y-1.5 text-sm text-slate-200"><li>&rarr; cards and list items</li><li>&rarr; media objects: image beside or above</li><li>&rarr; form rows: label beside or above</li><li>&rarr; widgets dropped into any column</li></ul></div>
</div>`, 'A useful split: the page decides with breakpoints, the parts decide with containers.')}
<p>Then test on a device, not only a narrow desktop window. Phones differ in ways width can't show. There's no hover, so anything hidden behind <code>hover:</code> needs another way in. The browser bars come and go, which is what <code>h-dvh</code> is for. And a notch or home indicator eats the edges, which <code>pb-[env(safe-area-inset-bottom)]</code> gives back. This library was laid out the same way: at 390px first.</p>`
            }
        ]
    },

    // ================================================================ 6
    {
        id: 'color', part: 'look', color: '#ff9b5e',
        title: 'Colour: OKLCH, opacity and dark mode',
        summary: 'Why v4 defines its palette in OKLCH, what the slash really does, and dark mode built as a palette rather than a filter.',
        sections: [
            {
                title: 'Three numbers you can reason about',
                say: 'Three numbers you can reason about. Every colour in Tailwind version 4\'s palette is written in O K L C H. The three numbers are lightness, from black to white; chroma, where zero is grey and higher is more vivid; and hue, an angle round the colour wheel. The win over hex or H S L is that lightness is perceptual. In H S L, yellow and blue at the same lightness look nothing alike. In O K L C H, equal lightness looks equally light, so you can change a hue and keep its contrast. Move the sliders and compare the two rows.',
                html: `
<p>Every colour in Tailwind v4's default palette is written in OKLCH, for example <code>--color-sky-500: oklch(68.5% 0.169 237.323)</code>. The three numbers are <strong>lightness</strong> (0% is black, 100% white), <strong>chroma</strong> (0 is grey; higher is more vivid) and <strong>hue</strong> (an angle round the colour wheel).</p>
<p>The win over hex or HSL is that lightness is <em>perceptual</em>. In HSL, yellow and blue at “50% lightness” look nothing alike in brightness. In OKLCH, equal lightness looks equally light, so you can change the hue of a colour and keep its contrast against the background.</p>
${fig(`<div data-live="oklch">
  <div data-swatch class="grid h-28 place-items-center rounded-xl font-display text-2xl font-black">Aa neon</div>
  <p data-code-out class="mt-2 font-mono text-sm text-slate-300 [overflow-wrap:anywhere]"></p>
  <div class="mt-3 grid gap-1">${[['l', 'Lightness', 0, 100, 1, 70], ['c', 'Chroma', 0, 0.37, 0.01, 0.15], ['h', 'Hue', 0, 360, 1, 250]].map(([k, name, min, max, step, value]) => `<label class="flex items-center gap-3 text-sm"><span class="w-28 shrink-0">${name} <b data-v="${k}" class="font-mono text-(--accent)"></b></span><input data-k="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" class="h-11 min-w-0 flex-1 accent-(--accent)"></label>`).join('')}</div>
  <div class="mt-3">${label('OKLCH: six hues at your lightness')}<div data-row="ok" class="flex gap-1"></div></div>
  <div class="mt-3">${label('HSL: six hues at one “lightness”')}<div data-row="hsl" class="flex gap-1"></div></div>
</div>`, 'The OKLCH row keeps an even brightness across hues; the HSL row, all at the same nominal lightness, jumps from dull blue to glaring yellow.')}
<p>OKLCH also reaches the wider P3 gamut that most modern phones and laptops can show, which is why v4's palette looks more vivid on those screens than older palettes did. On a screen that can't show a colour, the browser maps it to the nearest one it can, so nothing breaks.</p>`
            },
            {
                title: 'Reading a scale',
                say: 'Reading a scale. Each palette family has eleven shades, from 50 to 950. The chart in this section is read live from this page\'s theme. Lightness steps down steadily from shade to shade, while chroma rises toward the middle and falls away at both ends, because very light and very dark colours cannot be very saturated. A practical habit falls out of this: use the light end for backgrounds and tints, the middle for accents and buttons, and the dark end for text on light surfaces, and for surfaces in dark mode.',
                html: `
<p>Each palette family has eleven shades, 50 to 950. Here is violet, read live from this page's theme: lightness in grey, chroma in orange. Lightness steps down steadily, while chroma rises towards the middle and falls away at both ends: very light and very dark colours can't be very saturated.</p>
${fig(`<div data-live="scale" data-family="violet"><div data-bars class="flex items-end gap-1"></div><p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm"><span class="flex items-center gap-2"><span class="size-3 rounded-sm bg-slate-300"></span>lightness (L)</span><span class="flex items-center gap-2"><span class="size-3 rounded-sm bg-(--accent)"></span>chroma (C), relative</span></p><p data-mid class="mt-2 font-mono text-xs text-slate-400 [overflow-wrap:anywhere]"></p></div>`, 'Live from the theme: each bar pair is one shade\'s OKLCH values.')}
<p>A practical habit falls out of the shape. Use the light end (50 to 200) for backgrounds and tints, the middle (400 to 600) for accents and buttons, and the dark end (700 to 950) for text on light surfaces and for surfaces in dark mode. Then check the actual contrast; the accessibility article has a live checker.</p>`
            },
            {
                title: 'Opacity belongs to the colour',
                say: 'Opacity belongs to the colour. opacity 50 fades a whole element: background, text, border and every child. Usually that is not what you want. The slash syntax fades just one colour: bg black slash 50 is a half-transparent background behind fully opaque text. Under the hood, version 4 does this with colour mix, mixing the theme variable with transparent in the O K lab space. Because it mixes a variable, it works with any colour, including your own and arbitrary ones. Compare the panels over the photo in this section.',
                html: `
<p><code>opacity-50</code> fades a whole element: background, text, border and every child. Usually that's not what you want. The slash syntax fades just one colour: <code>bg-black/50</code> is a half-transparent background behind fully opaque text.</p>
${fig(`<div class="relative overflow-hidden rounded-xl"><img src="/art/article-color.webp" alt="" class="absolute inset-0 size-full object-cover"><div class="relative grid min-h-52 place-items-center p-4"><div data-target class="rounded-xl px-6 py-4 text-center"><p class="font-display text-2xl font-black text-white">Paint shop</p><p class="text-sm text-slate-200">Open until 2am</p></div></div></div>
${chips([{ label: 'The panel', options: ['bg-black opacity-50', { set: 'bg-black/50', on: true }, 'bg-black/75'] }])}
${readout()}`, 'With <code>opacity-50</code> the words fade along with the panel. With <code>/50</code> only the background does.', { attrs: 'data-fig="switch"' })}
<p>Under the hood, v4 does this with <code>color-mix()</code>: <code>bg-black/50</code> compiles to <code>color-mix(in oklab, var(--color-black) 50%, transparent)</code>. Because it mixes the theme variable, it works with any colour, including your own and arbitrary ones such as <code>bg-(--brand)/40</code>.</p>`
            },
            {
                title: 'Light on dark: depth from lightness',
                say: 'Light on dark: depth from lightness. On a dark interface, shadows barely show: black on near-black. Depth comes from lightness instead. Each raised surface gets a little lighter, and translucent white does it in a way that works on any base colour: bg white slash 5 for a card, slash 10 for something on top of it, and hairline borders at white slash 10. Saturated colours need the same care. Pure neon on black vibrates at small sizes, so use lighter, calmer shades for text, and save vivid colour for large shapes, glows and accents.',
                html: `
<p>On a dark interface, shadows barely show: black on near-black. Depth comes from lightness instead. Each raised surface gets a little lighter, and translucent white does it in a way that works on any base colour: <code>bg-white/5</code> for a card, <code>bg-white/10</code> for something on top of the card, hairline borders at <code>border-white/10</code>.</p>
${fig(`${tabs([['shadow', 'Shadows only'], ['light', 'Lighter surfaces']])}
${panel('shadow', `<div class="rounded-xl bg-void-950 p-4"><div class="rounded-xl bg-void-950 p-4 shadow-xl shadow-black"><p class="font-bold text-white">Settings</p><p class="mt-1 text-sm text-slate-400">Narration, sound, motion</p><div class="mt-3 w-fit rounded-lg bg-void-950 px-3 py-2 text-sm text-white shadow-2xl shadow-black">Saved</div></div></div>`)}
${panel('light', `<div class="rounded-xl bg-void-950 p-4"><div class="rounded-xl bg-white/5 p-4 ring-1 ring-white/10"><p class="font-bold text-white">Settings</p><p class="mt-1 text-sm text-slate-400">Narration, sound, motion</p><div class="mt-3 w-fit rounded-lg bg-white/10 px-3 py-2 text-sm text-white shadow-lg shadow-(--accent)/25 ring-1 ring-white/15">Saved</div></div></div>`)}`, 'Same three layers. Black shadows vanish into the background; small steps of lightness, a hairline ring and a coloured glow make the layers readable.', { attrs: 'data-fig="tabs"' })}
<p>Saturated colours need the same care. Pure neon on black vibrates and blurs at small sizes. For text, use lighter, calmer shades (the 200 to 300 range), and save the vivid ones for large shapes, glows and accents. A coloured shadow such as <code>shadow-lg shadow-cyan-500/30</code> reads as light, which a black shadow on black never can.</p>`
            },
            {
                title: 'Dark mode, two ways',
                say: 'Dark mode, two ways. Out of the box, the dark variant follows the operating system: it compiles to a prefers color scheme dark media query. That is the right default, and it needs no JavaScript. If you want a toggle in your interface, redefine the variant in your CSS with at custom variant, so that it follows a dark class or a data attribute instead. Then your script decides when to add it to the html element. The demo in this section flips one card with an attribute, without touching your system setting.',
                html: `
<p>Out of the box, <code>dark:</code> follows the operating system: it compiles to a <code>prefers-color-scheme: dark</code> media query. That's the right default, and it needs no JavaScript. If you want a toggle in your interface, redefine the variant in your CSS so it follows a class or an attribute instead:</p>
${code('css', `
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));`, { title: 'app.css' })}
<p>Now <code>dark:bg-slate-900</code> applies inside any element with the <code>dark</code> class, and your script decides when to put it on <code>&lt;html&gt;</code>. Use <code>[data-theme=dark]</code> in the selector if you prefer an attribute. The demo flips one card with an attribute, without touching your system setting.</p>
${fig(`<div class="rounded-xl bg-slate-200 p-5 transition-colors group-data-[theme=dark]/theme:bg-slate-950 motion-reduce:transition-none">
  <div class="rounded-2xl bg-white p-5 text-slate-900 shadow-lg ring-1 ring-black/5 group-data-[theme=dark]/theme:bg-slate-900 group-data-[theme=dark]/theme:text-slate-100 group-data-[theme=dark]/theme:shadow-none group-data-[theme=dark]/theme:ring-white/10">
    <p class="text-xs font-bold tracking-widest text-sky-700 uppercase group-data-[theme=dark]/theme:text-sky-300">Forecast</p>
    <p class="mt-1 text-xl font-black">Rain until 4am</p>
    <p class="mt-1 text-sm text-slate-600 group-data-[theme=dark]/theme:text-slate-400">Then clearing over the harbour.</p>
    <span class="mt-4 inline-block rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white group-data-[theme=dark]/theme:bg-sky-300 group-data-[theme=dark]/theme:text-slate-950">Details</span>
  </div>
</div>
${chips([{ label: 'Theme', options: [{ set: '', label: 'light', attr: 'data-theme=light' }, { set: '', label: 'dark', attr: 'data-theme=dark' }] }])}`, 'To flip inside this page, the demo uses <code>group-data-[theme=dark]/theme:</code>. In your project, with the custom variant above, each of those would simply be <code>dark:</code>.', { attrs: 'data-fig="switch" data-theme="light"', cls: 'group/theme' })}`
            },
            {
                title: 'A dark palette, not an inverted one',
                say: 'A dark palette, not an inverted one. Dark mode is not the light design with the colours flipped. A few habits make it feel designed. Avoid pure black and pure white: near-black surfaces and slightly dimmed text are easier on the eyes and leave room for elevation. Lower the chroma of large areas: a vivid brand colour that works as a light button can glare as a dark background. Swap shadows for lighter surfaces and borders. Check contrast again. And set scheme dark, so scrollbars and form controls match.',
                html: `
<p>Dark mode isn't the light design with the colours flipped. A few habits make it feel designed rather than inverted:</p>
<ul>
<li><strong>Avoid pure black and pure white.</strong> Near-black surfaces like <code>slate-950</code> and slightly dimmed text like <code>slate-200</code> are easier on the eyes and leave room for elevation.</li>
<li><strong>Lower the chroma of large areas.</strong> A vivid brand colour that works as a light-mode button can glare as a dark-mode background; use its 900 or 950 shade, or a <code>/20</code> tint.</li>
<li><strong>Swap shadows for lighter surfaces and borders</strong>, as above.</li>
<li><strong>Check contrast again.</strong> Light-mode pairs don't carry over automatically.</li>
<li><strong>Set <code>scheme-dark</code></strong> so scrollbars and form controls match.</li>
</ul>
${fig(`<div class="grid gap-3 sm:grid-cols-2">
  <div class="min-w-0">${label('Inverted')}<div class="rounded-xl bg-black p-4"><div class="rounded-xl bg-sky-500 p-4 text-white"><p class="font-black">Rain until 4am</p><p class="text-sm text-white">Then clearing over the harbour.</p><span class="mt-3 inline-block rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-black">Details</span></div></div></div>
  <div class="min-w-0">${label('Designed')}<div class="rounded-xl bg-slate-950 p-4"><div class="rounded-xl bg-sky-400/10 p-4 text-slate-200 ring-1 ring-white/10"><p class="font-black text-slate-50">Rain until 4am</p><p class="text-sm text-slate-400">Then clearing over the harbour.</p><span class="mt-3 inline-block rounded-lg bg-sky-300 px-3 py-1.5 text-sm font-semibold text-slate-950">Details</span></div></div></div>
</div>`, 'Inverted: pure black, a saturated slab and pure white. Designed: a near-black base, a tinted surface, dimmed secondary text and a calmer accent.')}`
            }
        ]
    },

    // ================================================================ 7
    {
        id: 'typography', part: 'look', color: '#7dffb0',
        title: 'Typography that reads well',
        summary: 'Line length, line height, hierarchy and spacing between letters: the few decisions that make text comfortable.',
        sections: [
            {
                title: 'Measure: how long a line should be',
                say: 'Measure: how long a line should be. The biggest single factor in how comfortable text is to read is line length, which typographers call the measure. Lines of roughly 45 to 75 characters let the eye sweep across and find the start of the next line easily. Much longer, and readers lose their place on the way back. Tailwind\'s max w prose is 65 c h: 65 widths of the zero character in the current font, which lands near the middle of that range whatever the size. Drag the slider in this section and watch the count.',
                html: `
<p>The biggest single factor in how comfortable text is to read is line length, which typographers call the <em>measure</em>. Lines of roughly 45 to 75 characters let the eye sweep across and find the start of the next line easily. Much longer, and readers lose their place on the way back; much shorter, and constant line breaks chop sentences into fragments.</p>
<p>Tailwind's <code>max-w-prose</code> is <code>65ch</code>: 65 widths of the zero character in the current font, which lands near the middle of that range whatever the font size. Drag the slider and watch the count:</p>
${fig(`<label class="flex items-center gap-3 text-sm"><span class="shrink-0">Width</span><input data-range type="range" min="160" step="1" data-start="1" class="h-11 min-w-0 flex-1 accent-(--accent)"><b data-range-out class="w-14 shrink-0 text-right font-mono text-(--accent)"></b></label>
<div class="mt-2"><div data-range-target class="rounded-xl bg-black/30 p-4"><p data-m="para" class="font-serif text-lg leading-relaxed text-slate-200">Rain had been falling on the market since dusk, and the stallholders had long stopped noticing it. Steam rose from the noodle carts, neon smeared across the puddles, and somewhere a radio played the same song for the third time that hour.</p></div></div>
<p class="mt-3 text-sm" data-out="chars:para"></p>`, 'Counted live from the first line. On a phone you\'ll usually sit below 45, and that\'s fine: the screen decides. The cap matters on wide screens.', { attrs: 'data-fig="range"' })}
<p>This article caps its paragraphs the same way, which is why the text column stays narrow on a wide monitor while figures can be wider.</p>`
            },
            {
                title: 'Line height shrinks as size grows',
                say: 'Line height shrinks as size grows. Body text needs generous line height, around one and a half to one point seven times the font size, so the eye can track from one line to the next. Big headings need much less. At 48 pixels, a line height of one and a half opens gaps so wide that a two-line heading falls apart into two separate lines. Tailwind\'s font sizes come with a matching line height for this reason: text base sets one and a half, text 4 x l about one point one, and text 5 x l and up exactly one.',
                html: `
<p>Body text needs generous line height, around 1.5 to 1.7 times the font size, so the eye can track from one line to the next. Big headings need much less. At 48px, a 1.5 line height opens gaps so wide that a two-line heading falls apart into two separate lines.</p>
${fig(`${stage(`<p data-target data-m="hd" class="font-display text-4xl font-black text-white">Rain on the neon market, again tonight</p>`)}
${chips([{ label: 'Line height', options: [{ set: '', label: 'text-4xl default' }, 'leading-none', 'leading-tight', 'leading-normal', 'leading-loose'] }])}
${readout()}
<p class="mt-2 text-sm text-slate-300">Line height is ${out('lh:hd')} times the font size.</p>`, 'Measured live. For a heading this size, the built-in 1.11 or <code>leading-tight</code> (1.25) hold the lines together; <code>leading-loose</code> (2) pulls them apart.', { attrs: 'data-fig="switch"' })}
<p>Tailwind's font sizes come with a matching line height for this reason: <code>text-base</code> sets 1.5, <code>text-4xl</code> about 1.11, and <code>text-5xl</code> and up exactly 1. Override it in the same class with a slash, <code>text-4xl/tight</code>, or separately with <code>leading-*</code>.</p>`
            },
            {
                title: 'Hierarchy with fewer sizes',
                say: 'Hierarchy with fewer sizes. When everything needs to look important, the reflex is to make it bigger. Resist it. Size is only one of several signals, and you get cleaner hierarchy by mixing a few: weight, colour, and case with spacing for small labels. The card in this section carries the same content twice. The first uses size and bold for everything, so nothing stands out. The second uses three sizes and leans on weight and colour. Three or four sizes cover most screens: one for body, one smaller for details, one or two for headings.',
                html: `
<p>When everything needs to look important, the reflex is to make it bigger. Resist it. Size is only one of several signals, and you get cleaner hierarchy by mixing a few: <strong>weight</strong> (<code>font-semibold</code>), <strong>colour</strong> (<code>text-slate-400</code> for secondary text), and <strong>case with spacing</strong> (<code>text-xs uppercase tracking-widest</code> for small labels).</p>
${fig(`${tabs([['size', 'Size and bold for everything'], ['mix', 'Size, weight and colour']])}
${panel('size', stage(`<div class="space-y-1 text-white"><p class="text-xl font-bold">MARKET TOUR</p><p class="text-2xl font-bold">Night food walk</p><p class="text-xl font-bold">Friday, 9pm, Old Town</p><p class="text-lg font-bold">Twelve stalls in two hours, rain or shine.</p></div>`))}
${panel('mix', stage(`<div><p class="text-xs font-bold tracking-widest text-(--accent) uppercase">Market tour</p><p class="mt-1 text-2xl font-black text-white">Night food walk</p><p class="mt-1 text-sm text-slate-400">Friday, 9pm, Old Town</p><p class="mt-3 text-base text-slate-300">Twelve stalls in two hours, rain or shine.</p></div>`))}`, 'The same four lines. In the first version every line competes; in the second the title leads and the rest fall into place.', { attrs: 'data-fig="tabs"' })}
<p>Three or four sizes cover most screens: one for body text, one smaller for details, one or two larger for headings. Each new size should earn its place.</p>
<p>Weight behaves differently on dark backgrounds. Light text on a dark surface looks heavier than the same weight dark-on-light, because the bright strokes bleed into the darkness around them. That's why dark designs often step body text down to <code>font-normal</code> or use <code>antialiased</code>, and keep <code>font-bold</code> and <code>font-black</code> for the few things that should jump out.</p>`
            },
            {
                title: 'Letter spacing follows size',
                say: 'Letter spacing follows size. Fonts are spaced for reading at body size. At large sizes the gaps between letters look too loose, so display headings often get a little negative tracking: tracking tight is minus point zero two five e m. At small sizes, and especially in capitals, letters crowd together, so small uppercase labels get positive tracking, like tracking wider or tracking widest. Because tracking is measured in e m, it scales with the text. Try both ends in this section.',
                html: `
<p>Fonts are spaced for reading at body size. At large sizes the gaps between letters look too loose, so display headings often get a little negative tracking: <code>tracking-tight</code> is <code>-0.025em</code>. At small sizes, and especially in capitals, letters crowd together, so small uppercase labels get positive tracking: <code>tracking-wider</code> or <code>tracking-widest</code>.</p>
${fig(`${stage(`<p data-target="big" class="font-display text-5xl font-black text-white">Night Ward</p><p data-target="small" class="mt-4 text-xs font-bold text-(--accent) uppercase">New episode &middot; chapter three</p>`)}
${chips([{ label: 'The heading', for: 'big', options: ['tracking-normal', { set: 'tracking-tight', on: true }, 'tracking-tighter', 'tracking-wide'] }, { label: 'The small label', for: 'small', options: ['tracking-normal', 'tracking-wide', 'tracking-wider', { set: 'tracking-widest', on: true }] }])}
${readout('big')}${readout('small')}`, 'Tighten the big, loosen the small. Because tracking is in <code>em</code>, the same class scales with the text it\'s on.', { attrs: 'data-fig="switch"' })}`
            },
            {
                title: 'Balanced headings, pretty paragraphs',
                say: 'Balanced headings, pretty paragraphs. Browsers break lines greedily: they fit as many words as possible on each line and move on. For headings that often leaves one short word alone on the last line. text balance asks the browser to even out the line lengths instead. It is meant for short text; browsers only balance a handful of lines. For paragraphs, text pretty is the better fit: it mostly leaves the layout alone but avoids a single orphaned word at the end. Resize the box in this section to compare.',
                html: `
<p>Browsers break lines greedily: they fit as many words as possible on each line and move on. For headings that often leaves one short word alone on the last line. <code>text-balance</code> asks the browser to even out the line lengths instead. It's meant for short text; browsers only balance a handful of lines, so it's not for paragraphs.</p>
<p>For paragraphs, <code>text-pretty</code> is the better fit: it mostly leaves the layout alone but avoids a single orphaned word on the last line. Resize the box to compare:</p>
${fig(`<label class="flex items-center gap-3 text-sm"><span class="shrink-0">Width</span><input data-range type="range" min="180" step="1" data-start="0.8" class="h-11 min-w-0 flex-1 accent-(--accent)"><b data-range-out class="w-14 shrink-0 text-right font-mono text-(--accent)"></b></label>
<div class="mt-2"><div data-range-target class="space-y-4 rounded-xl bg-black/30 p-4">
  <div>${label('Default wrapping')}<p class="font-display text-2xl leading-tight font-black text-white">The night market reopens after the long winter rains</p></div>
  <div>${label('text-balance')}<p class="font-display text-2xl leading-tight font-black text-balance text-white">The night market reopens after the long winter rains</p></div>
</div></div>`, 'Same heading, same width. The balanced one shares its words evenly between lines.', { attrs: 'data-fig="range"' })}
<p>Narrow columns bring the opposite problem: long words that won't fit leave ragged gaps. <code>hyphens-auto</code> lets the browser hyphenate, but only when it knows the language, so it depends on a <code>lang</code> attribute such as <code>&lt;html lang="en"&gt;</code>. For URLs and code that must never overflow their box, <code>wrap-break-word</code> breaks them only where it has to.</p>`
            },
            {
                title: 'Sizes that respect the reader',
                say: 'Sizes that respect the reader. Set font sizes in rem, as all of Tailwind\'s sizes are. A rem follows the reader\'s browser setting, so someone who sets their default text larger gets every size scaled up; pixel sizes ignore that preference. For big headings that should shrink smoothly on small screens, clamp in brackets gives a fluid size with a floor and a ceiling. Keep rem values for the floor and ceiling. And keep body text at sixteen pixels or more on phones: on an iPhone, a form field under sixteen pixels makes the page zoom in when it gets focus.',
                html: `
<p>Set font sizes in <code>rem</code>, as all of Tailwind's sizes are. A rem follows the reader's browser setting, so someone who sets their default text to 20px gets every size scaled up. Pixel sizes ignore that preference.</p>
<p>For big headings that should shrink smoothly on small screens, <code>clamp()</code> in brackets gives a fluid size with a floor and a ceiling. Keep rem values for the floor and the ceiling, so the reader's setting still counts:</p>
${code('html', '<h1 class="text-[clamp(1.75rem,6vw,3.5rem)] leading-tight">Rain, then neon</h1>')}
${fig(`${stage(`<p data-m="cl" class="font-display text-[clamp(1.75rem,6vw,3.5rem)] leading-tight font-black text-white">Rain, then neon</p>`)}
<p class="mt-3 text-sm text-slate-300">Your window is ${out('vw')} wide, so this heading is ${out('fs:cl')}. It never goes below 28px or above 56px.</p>`, 'Live. Resize a desktop window to watch the size slide between its floor and ceiling.')}
<p>And keep body text at 16px (<code>text-base</code>) or larger on phones. Smaller body text forces people to zoom, and on an iPhone any form field under 16px makes the page zoom in when it gets focus.</p>`
            }
        ]
    },

    // ================================================================ 8
    {
        id: 'variants', part: 'craft', color: '#ff5e7a',
        title: 'States and variants, in depth',
        summary: 'Hover, focus, group, peer, has, data and aria: how variants work, which one wins, and how to let real state drive the look.',
        sections: [
            {
                title: 'A variant is a condition',
                say: 'A variant is a condition. Every variant answers one question: when should this class apply? Hover, while a pointer is over the element. m d, when the screen is 48 rem or wider. aria expanded, when an attribute says so. The utility after the colon does not change; only the condition does. Stacked variants must all be true at once, and in version 4 they read left to right, like a sentence. Try the real button in this section with a mouse, a finger and the keyboard, then switch it to disabled. Each state is a separate class.',
                html: `
<p>Every variant answers one question: <em>when</em> should this class apply? <code>hover:</code> while a pointer is over the element. <code>md:</code> when the screen is 48rem or wider. <code>aria-expanded:</code> when an attribute says so. The utility after the colon doesn't change; only the condition does.</p>
<p>Stacked variants must all be true at once, and in v4 they're applied left to right, like reading a sentence: <code>md:hover:</code> means “on wide screens, while hovered”. Try the real button below with a mouse, a finger and the keyboard:</p>
${fig(`${stage(`<div class="grid place-items-center py-4"><button data-target type="button" class="min-h-11 rounded-xl bg-(--accent) px-5 py-3 font-display font-bold text-void-950 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon-cyan active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300 motion-reduce:transition-none">Join the queue</button></div>`)}
${chips([{ label: 'Attribute', options: [{ set: '', label: 'enabled', tattr: '' }, { set: '', label: 'disabled', tattr: 'disabled=' }] }])}
<ul class="mt-4 grid gap-1.5 text-sm">${[['hover:bg-white', 'while a mouse is over it (not on touch screens)'], ['focus-visible:outline-2', 'when it has keyboard focus'], ['active:scale-95', 'while it is being pressed'], ['disabled:bg-slate-600', 'when it has the disabled attribute']].map(([c, when]) => `<li class="flex flex-wrap gap-x-3 rounded-lg bg-white/5 px-3 py-2"><span class="font-mono text-(--accent)">${c}</span><span class="text-slate-300">${when}</span></li>`).join('')}</ul>`, 'A real button with four state classes. Each one waits for its own condition.', { attrs: 'data-fig="switch"' })}
<p>Notice what a phone does with it. There's no hover on a touch screen, and v4's <code>hover:</code> only applies on devices that can really hover, so the white never appears there. That's deliberate: it stops a tapped button from staying white after your finger has gone. Never put anything people need behind <code>hover:</code> alone. Give touch users <code>active:</code> feedback, and keep information visible or one tap away.</p>`
            },
            {
                title: 'Focus: any or visible',
                say: 'Focus: any, or visible. The focus variant applies whenever an element has focus, including right after a mouse click. focus visible applies only when the browser decides a focus indicator helps: after keyboard navigation, or always for text fields. That is why focus rings belong on focus visible. Mouse users do not see a ring flash on every click, and keyboard users always see where they are. Click both buttons in this section, then use the Tab key to move between them, and compare.',
                html: `
<p><code>focus:</code> applies whenever an element has focus, including right after a mouse click. <code>focus-visible:</code> applies only when the browser decides a focus indicator is helpful: after keyboard navigation, or always for text fields. That's why focus rings belong on <code>focus-visible:</code>. Mouse users don't see a ring flash on every click, and keyboard users always see where they are.</p>
${fig(`${stage(`<div class="flex flex-wrap justify-center gap-4 py-3">
  <button type="button" class="min-h-11 rounded-xl bg-white/10 px-4 font-semibold text-white focus:outline-2 focus:outline-offset-2 focus:outline-neon-gold">focus:outline-2</button>
  <button type="button" class="min-h-11 rounded-xl bg-white/10 px-4 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan">focus-visible:outline-2</button>
</div>`)}`, 'Click or tap each button: only the first one shows an outline. Then press Tab to move between them: both do.')}
<p>Its sibling <code>focus-within:</code> styles a parent while anything inside it has focus. It's the natural way to light up a whole search bar or form group when its field is active. Unlike <code>focus-visible:</code>, it doesn't care how focus arrived, so pair it with a calm style, such as a border colour, rather than a heavy ring.</p>`
            },
            {
                title: 'Which state wins',
                say: 'Which state wins. A disabled button can still be hovered, so what if hover sets one background and disabled sets another? Both selectors have the same specificity, so the order Tailwind writes them in decides. Version 4 uses a fixed order: hover, then focus, focus visible, active, enabled and disabled. Later wins. So disabled beats hover, and active beats focus, whatever order you write them in. Breakpoints come after all of these, which has a surprise: on a wide screen, m d bg cyan beats hover bg white, unless you write m d hover.',
                html: `
<p>A disabled button can still be hovered. So what happens when <code>hover:bg-white</code> and <code>disabled:bg-slate-600</code> are both on it? Both selectors have the same specificity, so the order Tailwind writes them in decides. v4 uses a fixed order for interaction variants. Later wins, whatever order you type them in the class attribute:</p>
${fig(`<ol class="grid gap-1">${['hover:', 'focus:', 'focus-visible:', 'active:', 'enabled:', 'disabled:', 'md:, lg: … then @sm: … dark:'].map((v, i) => `<li class="flex items-center gap-3 rounded-lg px-3 py-2 font-mono text-sm" style="background:color-mix(in oklab, var(--accent) ${6 + i * 5}%, transparent)"><span class="w-5 text-right text-xs text-slate-400">${i + 1}</span><span class="text-white">${v}</span>${i === 6 ? '<span class="ml-auto text-xs font-sans text-slate-300">written last</span>' : ''}</li>`).join('')}</ol>
<div class="mt-4 grid gap-3 sm:grid-cols-2">
  <div class="rounded-xl bg-black/30 p-4 text-center"><button type="button" disabled class="min-h-11 rounded-xl bg-(--accent) px-4 font-bold text-void-950 hover:bg-white disabled:bg-slate-600 disabled:text-slate-300">Hover me</button><p class="mt-2 font-mono text-xs text-slate-400">hover:bg-white disabled:bg-slate-600</p><p class="mt-1 text-sm">Disabled wins: it stays grey.</p></div>
  <div class="rounded-xl bg-black/30 p-4 text-center"><span class="inline-grid min-h-11 place-items-center rounded-xl bg-(--accent) px-4 font-bold text-void-950 hover:bg-white md:bg-neon-cyan">Hover me</span><p class="mt-2 font-mono text-xs text-slate-400">hover:bg-white md:bg-neon-cyan</p><p class="mt-1 text-sm">From 768px up, md wins and hover does nothing.</p></div>
</div>`, 'The order Tailwind writes variants in, verified against this page\'s compiled CSS. Both buttons are live.')}
<p>The second demo is the surprise. Breakpoints are written after interaction variants, so on wide screens <code>md:bg-neon-cyan</code> beats <code>hover:bg-white</code> even while hovered. If you want a hover colour on wide screens too, say so: <code>md:hover:bg-white</code>.</p>`
            },
            {
                title: 'Parents and siblings: group and peer',
                say: 'Parents and siblings: group and peer. Plenty of states belong to another element. Mark a parent with group, and any child can react to it: group hover can nudge an arrow when the whole card is hovered. Mark an element with peer, and its later siblings can react to it, with peer checked, peer invalid or peer focus. The word later matters. Peer compiles to the CSS sibling combinator, which only looks forward, so the peer must come before the element it styles in the HTML. When groups nest, give them names.',
                html: `
<p>Plenty of states belong to another element. Mark a parent with <code>group</code> and any child can react to it: <code>group-hover:translate-x-1</code> nudges an arrow when the whole card is hovered. Mark an element with <code>peer</code> and its <em>later siblings</em> can react: <code>peer-checked:</code>, <code>peer-invalid:</code>, <code>peer-focus-visible:</code>.</p>
${fig(`<div class="grid gap-3">
  <label class="relative flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-white/5 p-3">
    <input type="checkbox" class="peer sr-only">
    <span aria-hidden="true" class="relative h-7 w-12 shrink-0 rounded-full bg-slate-600 transition peer-checked:bg-neon-lime peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-neon-cyan after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5 motion-reduce:transition-none motion-reduce:after:transition-none"></span>
    <span class="flex-1 text-slate-200">Rain alerts</span>
    <span class="font-mono text-sm text-slate-500 peer-checked:hidden">off</span><span class="hidden font-mono text-sm text-neon-lime peer-checked:inline">on</span>
  </label>
  <button type="button" class="group flex min-h-11 w-full items-center justify-between rounded-xl bg-white/5 p-3 text-left text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"><span>Read the night guide</span><span aria-hidden="true" class="text-(--accent) transition group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none">&rarr;</span></button>
</div>
<div class="mt-4 grid gap-2 text-sm sm:grid-cols-2">
  <div class="rounded-xl bg-neon-lime/10 p-3"><p class="mb-2 font-bold text-neon-lime">Works</p><p class="flex flex-wrap items-center gap-1.5 font-mono"><span class="rounded bg-white/10 px-2 py-1">input.peer</span>&rarr;<span class="rounded bg-white/10 px-2 py-1">span.peer-checked:…</span></p></div>
  <div class="rounded-xl bg-neon-pink/10 p-3"><p class="mb-2 font-bold text-neon-pink">Never matches</p><p class="flex flex-wrap items-center gap-1.5 font-mono"><span class="rounded bg-white/10 px-2 py-1">span.peer-checked:…</span>&rarr;<span class="rounded bg-white/10 px-2 py-1">input.peer</span></p></div>
</div>`, 'A switch made from a hidden checkbox and its later siblings, and a card whose arrow follows the whole card. Underneath them, the order <code>peer</code> needs in the HTML.')}
<p>The “later” matters. <code>peer</code> compiles to the CSS sibling combinator <code>~</code>, which only looks forward, so the peer must come <em>before</em> the element it styles. If the design needs the label first, keep the order in the markup and move it visually with <code>order-first</code>, or style from the parent with <code>has-*</code>. When groups nest, name them: <code>group/card</code> and <code>group-hover/card:</code>.</p>`
            },
            {
                title: 'has-*: styling from what\'s inside',
                say: 'has: styling from what is inside. The has variant turns the relationship around: a parent styles itself based on its descendants. It compiles to the CSS has selector, which every major browser now supports. A list of radio options can highlight the chosen card with no JavaScript at all: has checked, border accent. It combines with groups, too. group has invalid lets any child react when the form group holds an invalid field, and has with an image selector can remove a card\'s padding only when it contains a picture.',
                html: `
<p><code>has-*</code> turns the relationship around: a parent styles itself based on what's inside it. It compiles to the CSS <code>:has()</code> selector, which every major browser now supports. A list of radio options can highlight the chosen one with no JavaScript at all:</p>
${fig(`<fieldset class="grid gap-2"><legend class="sr-only">Choose a tour</legend>${[['Night owl', 'Every evening after 9pm', 'free', true], ['Early bird', 'Markets as they open, 5am', '£4', false], ['Rain walk', 'Only on wet nights', '£6', false]].map(([name, sub, price, on]) => `
  <label class="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition has-checked:border-(--accent) has-checked:bg-(--accent)/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--accent) motion-reduce:transition-none">
    <input type="radio" name="article-tour" class="size-5 shrink-0 accent-(--accent)"${on ? ' checked' : ''}>
    <span class="min-w-0 flex-1"><b class="block text-white">${name}</b><span class="text-sm text-slate-400">${sub}</span></span><span class="font-mono text-sm text-slate-300">${price}</span>
  </label>`).join('')}</fieldset>`, 'Real radio buttons. The highlighted card comes from <code>has-checked:</code> on each label; there is no script.')}
<p>It combines with groups, too: <code>group-has-invalid:</code> lets any child react when the form group holds an invalid field, and <code>has-[img]:p-0</code> removes a card's padding only when it contains a picture.</p>`
            },
            {
                title: 'Let attributes carry the state',
                say: 'Let attributes carry the state. When JavaScript changes state, it is tempting to add and remove styling classes. A sturdier pattern is to change one attribute and let variants do the rest. Accessible components already set attributes like aria expanded or aria pressed, so style from those, for example aria expanded, rotate 180. The look can never disagree with what a screen reader announces. For state with no ARIA attribute, use data attributes: data active matches when the attribute exists, and data, state equals open, matches a value.',
                html: `
<p>When JavaScript changes state, it's tempting to add and remove styling classes. A sturdier pattern is to change one attribute and let variants do the rest. Accessible components already have to set <code>aria-expanded</code>, <code>aria-selected</code> or <code>aria-pressed</code>, so style from those: <code>aria-expanded:rotate-180</code>. The look can never disagree with what a screen reader announces.</p>
${fig(`<div class="rounded-xl bg-white/5">
  <button type="button" data-toggle-aria="aria-expanded" aria-expanded="false" aria-controls="article-acc" class="peer group/acc flex min-h-11 w-full items-center gap-3 rounded-xl px-4 py-3 text-left font-semibold text-white hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-(--accent)"><span class="flex-1">Opening hours</span><span class="font-mono text-xs font-normal text-slate-400">aria-expanded="<span class="group-aria-expanded/acc:hidden">false</span><span class="hidden group-aria-expanded/acc:inline">true</span>"</span><svg viewBox="0 0 24 24" aria-hidden="true" class="size-5 fill-none stroke-current stroke-2 text-(--accent) transition group-aria-expanded/acc:rotate-180 motion-reduce:transition-none"><path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <div id="article-acc" class="hidden px-4 pb-4 text-sm text-slate-300 peer-aria-expanded:block">Every night from 6pm to 2am. Closed on Mondays, unless it's raining.</div>
</div>
<button type="button" data-toggle-aria="aria-pressed" aria-pressed="false" class="mt-3 min-h-11 rounded-full border border-white/15 px-4 font-semibold text-slate-200 aria-pressed:border-transparent aria-pressed:bg-(--accent) aria-pressed:text-void-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)">&#9733; Favourite</button>`, 'The script only flips <code>aria-expanded</code> and <code>aria-pressed</code>. The chevron, the panel and the button colour all follow from variants.')}
${code('js', `
button.addEventListener('click', () => {
  const open = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!open));
});`)}
<p>For state that has no ARIA attribute, use <code>data-*</code>. <code>data-active:</code> matches when the attribute exists at all, and <code>data-[state=open]:</code> matches a value. Many component libraries use exactly this convention, so their markup is easy to style.</p>
<p>The payoff is that state lives in one place. A script that toggles a class <em>and</em> an ARIA attribute can let them drift apart after one careless edit; a script that only sets the attribute can't. It also keeps your JavaScript free of styling decisions, so a redesign never has to touch it.</p>`
            }
        ]
    },

    // ================================================================ 9
    {
        id: 'accessibility', part: 'craft', color: '#3dffd0',
        title: 'Accessibility you get from good classes',
        summary: 'Contrast, focus, hiding, motion and touch targets: what the right classes give people using every kind of device.',
        sections: [
            {
                title: 'Contrast you can measure',
                say: 'Contrast you can measure. W C A G, the web\'s accessibility standard, sets minimum contrast ratios between text and its background: four point five to one for normal text, and three to one for large text and for the edges of controls and icons that carry meaning. A ratio runs from one to one, no difference, to twenty one to one, black on white. Palette numbers help you guess, but lightness is not contrast, so measure. Pick a text colour and a background in this section; the ratio is computed from the colours your browser actually draws.',
                html: `
<p>WCAG, the web's accessibility standard, sets minimum contrast ratios between text and its background: <strong>4.5:1</strong> for normal text, and <strong>3:1</strong> for large text (24px, or about 18.7px bold) and for the edges of controls and icons that carry meaning. A ratio runs from 1:1 (no difference) to 21:1 (black on white).</p>
<p>The palette's numbers help you guess, but lightness isn't contrast, so measure. Pick a text colour and a background; the ratio is computed from the colours your browser actually draws.</p>
${fig(`<div data-target class="rounded-xl p-5 font-display"><p class="text-lg font-bold">Last train 00:40</p><p class="text-sm">Platform 3, change at Harbour</p></div>
<p data-ratio class="mt-3 font-mono text-3xl font-black text-white"></p>
<ul data-verdicts class="mt-2 grid gap-1.5 text-sm"></ul>
${chips([{ label: 'Text', options: ['text-white', 'text-slate-300', { set: 'text-slate-500', on: true }, 'text-neon-cyan', 'text-void-950'] }, { label: 'Background', options: [{ set: 'bg-void-950', on: true }, 'bg-slate-700', 'bg-violet-500', 'bg-neon-pink', 'bg-white'] }])}
${readout()}`, 'Live: the ratio uses the WCAG formula on the rendered colours. Try <code>text-slate-500</code> on <code>bg-void-950</code>, then on <code>bg-slate-700</code>.', { attrs: 'data-fig="switch" data-live="contrast"' })}
<p>Watch for the places contrast hides. Placeholder text is usually far too faint to carry information, so never use it instead of a label. Text over photos changes contrast from one pixel to the next; a scrim such as <code>bg-black/60</code> behind it makes the ratio predictable. And translucent colours like <code>text-white/50</code> depend on whatever is underneath, so check them on the real background.</p>`
            },
            {
                title: 'Focus that survives every mode',
                say: 'Focus that survives every mode. Anyone navigating by keyboard, switch or voice control needs to see which element has focus. The good pattern is an outline on focus visible, with an offset, in a colour that contrasts with everything around it. Prefer outlines over rings for this. Tailwind\'s ring utilities are drawn with box shadow, and in Windows high contrast mode, forced colours, the browser removes box shadows. An outline stays. If you hide the default outline, use outline hidden: it keeps a transparent outline that forced colours mode makes visible again.',
                html: `
<p>Anyone navigating by keyboard, switch or voice control needs to see which element has focus. The browser draws a default outline, and the worst thing you can do is remove it with nothing in its place. The good pattern is an outline on <code>focus-visible:</code> with a gap, in a colour that contrasts with everything around it:</p>
${code('html', '<button class="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan">')}
<p>Prefer outlines over rings for this. Tailwind's <code>ring-*</code> utilities are drawn with <code>box-shadow</code>, and in Windows' forced-colours (high contrast) mode the browser removes box shadows. An outline stays, recoloured to the system palette.</p>
${fig(`${stage(`<div data-target class="flex flex-wrap justify-center gap-6 py-4">
  <div class="text-center"><span class="inline-grid min-h-11 place-items-center rounded-lg bg-white/10 px-4 font-semibold text-white ring-2 ring-neon-cyan ring-offset-2 ring-offset-void-900">Ring focus</span><p class="mt-3 font-mono text-xs text-slate-400">ring-2</p></div>
  <div class="text-center"><span class="inline-grid min-h-11 place-items-center rounded-lg bg-white/10 px-4 font-semibold text-white outline-2 outline-offset-2 outline-neon-cyan">Outline focus</span><p class="mt-3 font-mono text-xs text-slate-400">outline-2</p></div>
</div>`)}
${chips([{ label: 'Display mode', options: [{ set: '', label: 'normal' }, { set: '**:[box-shadow:none]! **:[outline-color:white]!', label: 'simulate forced colours' }] }])}`, 'Both buttons are drawn in their focused state. The simulation does what forced-colours mode does to them: box shadows removed, outlines recoloured. Only one indicator survives.', { attrs: 'data-fig="switch"' })}
<p>If you do hide the default outline, use <code>outline-hidden</code>, not a bare <code>outline-style: none</code>. It hides the outline normally but keeps a transparent one that forced-colours mode makes visible again.</p>`
            },
            {
                title: 'Hidden from whom?',
                say: 'Hidden from whom? There are several ways to hide something, and they differ in who they hide it from. hidden removes the element for everyone. invisible hides it but keeps its space. s r only hides it from the screen, but screen readers still read it. opacity zero only makes it see-through: it is still read aloud and still gets clicks. And aria hidden does the reverse: visible, but silent to screen readers. s r only is the useful middle, for things like a label on an icon button, and with not s r only it makes the classic skip link.',
                html: `
<p>There are several ways to hide something, and they differ in who they hide it from:</p>
${fig(`<div class="overflow-x-auto"><table class="w-full min-w-[19rem] text-left text-sm">
  <thead><tr class="text-xs tracking-wider text-slate-400 uppercase"><th class="py-2 pr-2 font-bold">Class</th><th class="px-1 py-2 text-center font-bold">Seen</th><th class="px-1 py-2 text-center font-bold">Read aloud</th><th class="px-1 py-2 text-center font-bold">Space</th><th class="px-1 py-2 text-center font-bold">Clicks</th></tr></thead>
  <tbody class="divide-y divide-white/10">${[
        ['hidden', 0, 0, 0, 0], ['invisible', 0, 0, 1, 0], ['sr-only', 0, 1, 0, 0], ['opacity-0', 0, 1, 1, 1], ['aria-hidden="true"', 1, 0, 1, 1]
    ].map(([c, ...cells]) => `<tr><td class="py-2 pr-2 font-mono text-(--accent) [overflow-wrap:anywhere]">${esc(c)}</td>${cells.map(v => `<td class="px-1 py-2 text-center">${v ? '<span class="font-bold text-neon-lime">yes</span>' : '<span class="text-slate-500">no</span>'}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`, 'The last two rows cause the most trouble: <code>opacity-0</code> leaves an invisible thing that still gets clicks and still gets read, and <code>aria-hidden</code> on something focusable makes a control keyboard users can reach but screen readers can\'t name.')}
<p><code>sr-only</code> is the useful middle: text that's only for assistive technology, like a name for an icon-only button. Its partner <code>not-sr-only</code> undoes it, which gives you the classic skip link, hidden until it receives keyboard focus:</p>
${code('html', `
<a href="#main"
   class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2
          focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
  Skip to content
</a>`)}`
            },
            {
                title: 'Motion: opt in, not out',
                say: 'Motion: opt in, not out. Movement can trigger dizziness and nausea for people with vestibular disorders, and operating systems have a setting to reduce it. Tailwind gives you two variants for that preference: motion reduce applies when it is on, and motion safe when it is off. Prefer motion safe. Writing motion safe, animate bounce means the animation only exists for people who have not asked to avoid it, so if you forget a case, the default is calm. Reduced motion does not mean no motion: a quick fade is usually fine.',
                html: `
<p>Movement can trigger dizziness and nausea for people with vestibular disorders, and operating systems have a setting to reduce it. Tailwind gives you two variants for that preference: <code>motion-reduce:</code> applies when it's on, <code>motion-safe:</code> when it's off.</p>
<p>Prefer <code>motion-safe:</code>. Writing <code>motion-safe:animate-bounce</code> means the animation only exists for people who haven't asked to avoid it; if you forget a case, the default is calm. Writing <code>animate-bounce motion-reduce:animate-none</code> works too, but every animation then needs its matching undo, and the first one you miss is a bug.</p>
${fig(`<div data-live="motion"><p data-motion class="text-sm"></p>
<div class="mt-4 grid grid-cols-2 gap-3 text-center">
  <div class="rounded-xl bg-black/30 p-4 pt-6"><div class="mx-auto size-10 rounded-lg bg-(--accent) motion-safe:animate-bounce"></div><p class="mt-4 font-mono text-xs text-slate-300 [overflow-wrap:anywhere]">motion-safe:animate-bounce</p><p class="mt-1 text-xs text-neon-lime">opt in</p></div>
  <div class="rounded-xl bg-black/30 p-4 pt-6"><div class="mx-auto size-10 animate-bounce rounded-lg bg-neon-pink motion-reduce:animate-none"></div><p class="mt-4 font-mono text-xs text-slate-300 [overflow-wrap:anywhere]">animate-bounce motion-reduce:animate-none</p><p class="mt-1 text-xs text-neon-gold">opt out</p></div>
</div></div>`, 'Live: both squares read your system setting. They behave the same; the difference is what happens on the day someone forgets the second class.')}
${tip('<p>Reduced motion doesn\'t have to mean no motion. A quick fade is usually fine; large movement, parallax, zooming and spinning are what cause trouble.</p>')}`
            },
            {
                title: 'Targets for thumbs',
                say: 'Targets for thumbs. WCAG 2.2 asks for interactive targets of at least 24 by 24 CSS pixels at level double A, and 44 by 44 at level triple A, which is also what Apple\'s guidelines recommend. On a phone, aim for 44: size 11, or min h 11. The visual can stay small. Make the button big and the icon inside it small, or extend a small element\'s hit area with a pseudo-element: relative, then after absolute with a negative inset, adds tappable area on every side without moving anything. Show the hit areas in this section to see the difference.',
                html: `
<p>WCAG 2.2 asks for interactive targets of at least 24 by 24 CSS pixels at level AA, and 44 by 44 at level AAA, which is also what Apple's guidelines recommend. On a phone, aim for 44px: <code>size-11</code> or <code>min-h-11</code>.</p>
<p>The visual can stay small. Make the button big and the icon inside it small, or extend a small element's hit area with a pseudo-element: <code>relative after:absolute after:-inset-2.5</code> adds 10px of tappable area on every side without moving anything.</p>
${fig(`${stage(`<div data-target class="flex flex-wrap items-start justify-center gap-8 py-4 text-center">
  ${[['a', 'data-hit', 'grid size-6 place-items-center rounded text-slate-200', 'size-6', 'w:a', '24px: AA minimum'], ['b', 'data-hit', 'grid size-11 place-items-center rounded-xl bg-white/10 text-slate-200', 'size-11', 'w:b', '44px: comfortable'], ['c', 'data-hit-after', 'relative grid size-6 place-items-center rounded text-slate-200 after:absolute after:-inset-2.5', 'size-6 after:-inset-2.5', '', '24px drawn, 44px to a finger']].map(([m, hit, cls, name, expr, note]) => `<div class="flex w-28 flex-col items-center"><div class="grid h-14 place-items-center"><span ${hit} data-m="${m}" class="${cls}"><svg viewBox="0 0 24 24" aria-hidden="true" class="size-4 fill-none stroke-current stroke-2"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></span></div><p class="mt-2 font-mono text-xs text-(--accent) [overflow-wrap:anywhere]">${name}</p><p class="text-xs text-slate-400">${note}</p></div>`).join('')}
</div>`)}
${chips([{ label: 'Hit areas', options: [{ set: '', label: 'hidden' }, { set: '[&_[data-hit]]:outline-2 [&_[data-hit]]:outline-dashed [&_[data-hit]]:outline-neon-gold [&_[data-hit-after]]:after:outline-2 [&_[data-hit-after]]:after:outline-dashed [&_[data-hit-after]]:after:outline-neon-gold', label: 'shown', on: true }] }])}`, 'Dashed lines show where a tap counts. The third icon looks like the first but catches taps like the second.', { attrs: 'data-fig="switch"' })}
<p>Space between targets matters as much as their size. Two 44px buttons pressed together invite the wrong tap, so give neighbours a <code>gap-2</code> or more, and keep destructive actions like Delete well away from the ones people press all the time.</p>`
            },
            {
                title: 'Let HTML do the heavy lifting',
                say: 'Let HTML do the heavy lifting. Classes change how things look, not what they are. A div with cursor pointer looks clickable, but it cannot be reached with the keyboard, does not respond to Enter or Space, and is not announced as a button. Start from the right element and style it: a button for actions, a link for navigation, a label tied to every input. Then use the variants that follow people\'s settings: forced colours for high contrast mode, contrast more when someone asks for more contrast, motion safe, and aria and data variants.',
                html: `
<p>Classes change how things look, not what they are. A <code>div</code> with <code>cursor-pointer</code> looks clickable but can't be reached with the keyboard, doesn't respond to Enter or Space, and isn't announced as a button. Start from the right element and style it: <code>button</code> for actions, <code>a</code> for navigation, a <code>label</code> tied to every input.</p>
${fig(`<div class="overflow-x-auto"><table class="w-full min-w-[19rem] text-left text-sm">
  <thead><tr class="text-xs tracking-wider text-slate-400 uppercase"><th class="py-2 pr-2 font-bold"></th><th class="px-2 py-2 font-bold"><span class="font-mono normal-case">&lt;div class="cursor-pointer"&gt;</span></th><th class="px-2 py-2 font-bold"><span class="font-mono normal-case">&lt;button&gt;</span></th></tr></thead>
  <tbody class="divide-y divide-white/10">${[['Reached with Tab', 'no', 'yes'], ['Enter and Space', 'only with extra script', 'built in'], ['Announced as', 'plain text', 'button'], ['Disabled state', 'you build it', 'disabled attribute + disabled:']].map(([what, div, button]) => `<tr><td class="py-2 pr-2 font-semibold text-white">${what}</td><td class="px-2 py-2 text-neon-pink">${esc(div)}</td><td class="px-2 py-2 text-neon-lime">${esc(button)}</td></tr>`).join('')}</tbody>
</table></div>`, 'Styling can make a div look exactly like a button. It can\'t make it behave like one.')}
<p>Then use the variants that follow people's settings:</p>
<ul>
<li><code>forced-colors:</code> for adjustments in high contrast mode.</li>
<li><code>contrast-more:</code> when someone asks for more contrast: stronger borders, darker secondary text.</li>
<li><code>motion-safe:</code> and <code>motion-reduce:</code>, as above.</li>
<li><code>aria-*</code> and <code>data-*</code>, so the look follows the real state.</li>
</ul>`
            }
        ]
    },

    // ================================================================ 10
    {
        id: 'theming', part: 'craft', color: '#ffb84a',
        title: 'Theming with @theme and custom utilities',
        summary: 'Configuration lives in CSS now. Tokens, namespaces, runtime themes, and adding utilities and variants of your own.',
        sections: [
            {
                title: 'Configuration lives in your CSS',
                say: 'Configuration lives in your CSS. Tailwind version 4 is configured in CSS, and a whole project\'s setup can be one file. at import tailwind brings in the theme, Preflight and the utilities. at theme adds design tokens, like colours, fonts and breakpoints. at utility adds classes of your own. And at custom variant adds prefixes of your own. The old JavaScript config file still works if you load it with at config, but new projects do not need it. The annotated file in this section shows all four parts.',
                html: `
<p>Tailwind v4 is configured in CSS. A whole project's setup can be one file:</p>
${code('css', `
@import "tailwindcss";                          /* 1 */

@theme {                                        /* 2 */
  --color-brand-500: oklch(65% 0.2 30);
  --font-display: ui-rounded, system-ui, sans-serif;
  --breakpoint-3xl: 120rem;
}

@utility content-auto {                         /* 3 */
  content-visibility: auto;
}

@custom-variant theme-dusk (&:where([data-theme=dusk], [data-theme=dusk] *)); /* 4 */`, { title: 'app.css' })}
${fig(`<ol class="grid gap-2 sm:grid-cols-2">${[
        ['1', '@import "tailwindcss"', 'the default theme, Preflight and every utility'],
        ['2', '@theme', 'design tokens: each one becomes classes, like bg-brand-500 and 3xl:'],
        ['3', '@utility', 'a class of your own that works with every variant'],
        ['4', '@custom-variant', 'a prefix of your own: theme-dusk:bg-black']
    ].map(([n, name, what]) => `<li class="flex gap-3 rounded-xl bg-white/5 p-3"><span class="grid size-7 shrink-0 place-items-center rounded-full bg-(--accent) font-mono text-sm font-bold text-void-950">${n}</span><span><b class="font-mono text-white">${esc(name)}</b><br><span class="text-sm text-slate-300">${what}</span></span></li>`).join('')}</ol>`, 'Four jobs, four at-rules. Everything else in the file is ordinary CSS.')}
<p>The old <code>tailwind.config.js</code> still works if you load it with <code>@config</code>, but new projects don't need it. Plugins load the same way, from CSS: <code>@plugin "@tailwindcss/typography";</code>. Having everything in one stylesheet means your design tokens sit next to the CSS that uses them, and any tool that understands CSS variables can read them.</p>`
            },
            {
                title: 'Namespaces: a variable\'s name is its job',
                say: 'Namespaces: a variable\'s name is its job. Inside at theme, the start of a variable\'s name decides which utilities it creates. Add colour brand 500 and you get bg brand 500, text brand 500, border brand 500 and every other colour utility at once, with every variant and opacity modifier. Fonts make font classes, text sizes make text classes, radius makes rounded, breakpoints make prefixes, and the single spacing variable feeds padding, margin, gap and sizes. This game\'s own theme adds a few names, which is why classes like text neon cyan exist here.',
                html: `
<p>Inside <code>@theme</code>, the start of a variable's name decides which utilities it creates. Add <code>--color-brand-500</code> and you get <code>bg-brand-500</code>, <code>text-brand-500</code>, <code>border-brand-500</code>, <code>fill-brand-500</code> and every other colour utility, with every variant and opacity modifier, at once.</p>
${fig(`<ul class="grid gap-1.5 text-sm">${[
        ['--color-*', 'bg-*, text-*, border-*, ring-*, fill-*, …'],
        ['--font-*', 'font-* (families)'],
        ['--text-*', 'text-* (sizes)'],
        ['--font-weight-*', 'font-* (weights)'],
        ['--radius-*', 'rounded-*'],
        ['--shadow-*', 'shadow-*'],
        ['--breakpoint-*', 'sm:, md:, … variants'],
        ['--container-*', '@sm:, @md:, … and max-w-*'],
        ['--animate-*', 'animate-*'],
        ['--spacing', 'p-*, m-*, gap-*, w-*, h-*, inset-*, …']
    ].map(([ns, utils]) => `<li class="grid grid-cols-[minmax(0,9rem)_auto_minmax(0,1fr)] items-center gap-2 rounded-lg bg-white/5 px-3 py-2"><span class="font-mono text-(--accent) [overflow-wrap:anywhere]">${ns}</span><span aria-hidden="true" class="text-slate-500">&rarr;</span><span class="font-mono text-slate-200 [overflow-wrap:anywhere]">${utils}</span></li>`).join('')}</ul>
<div data-live="themevars" class="mt-5">${label('This game\'s own @theme, read from the page')}<ul class="grid gap-1.5 text-sm sm:grid-cols-2">${['neon-cyan', 'neon-pink', 'neon-gold', 'neon-lime', 'neon-violet', 'void-900'].map(name => `<li class="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2"><span class="size-7 shrink-0 rounded-md bg-${name} ring-1 ring-white/20"></span><span class="font-mono text-white">bg-${name}</span><span data-var="--color-${name}" class="ml-auto font-mono text-xs text-slate-400"></span></li>`).join('')}</ul></div>`, 'Top: the main namespaces. Bottom: tokens this game adds in index.html, with values read live from the page.')}
<p>This game's own theme adds a handful of names: <code>--color-void-950</code>, five neon colours, a display font and four animations. That's why classes like <code>bg-void-900</code> and <code>text-neon-cyan</code> exist here and nowhere else.</p>`
            },
            {
                title: '@theme or :root?',
                say: 'At theme or root? Both create CSS custom properties. The difference is that at theme also generates utilities, and only emits the variables that are actually used. A variable in root is just a variable, available to var, invisible to Tailwind. So if it is a design token you want as a class, put it in at theme; if it is a value for your own CSS, put it in root. Two modifiers cover the edge cases: at theme inline, for tokens that reference other variables, and at theme static, to emit every variable even when no class uses it.',
                html: `
<p>Both create CSS custom properties. The difference is that <code>@theme</code> also generates utilities, and only emits the variables that are actually used. A variable in <code>:root</code> is just a variable: available to <code>var()</code>, invisible to Tailwind.</p>
${fig(`<div class="grid gap-3 sm:grid-cols-2">
  <div class="rounded-xl bg-(--accent)/10 p-4 ring-1 ring-(--accent)/30">${label('@theme { --color-mint: … }')}<ul class="space-y-1.5 text-sm"><li><b class="text-neon-lime">yes</b> makes bg-mint, text-mint, …</li><li><b class="text-neon-lime">yes</b> usable as var(--color-mint)</li><li><b class="text-neon-gold">only if used</b> emitted in the CSS</li></ul></div>
  <div class="rounded-xl bg-white/5 p-4">${label(':root { --mint: … }')}<ul class="space-y-1.5 text-sm"><li><b class="text-slate-500">no</b> classes</li><li><b class="text-neon-lime">yes</b> usable as var(--mint)</li><li><b class="text-neon-lime">always</b> emitted in the CSS</li></ul></div>
</div>`, 'Same syntax, different reach. Use @theme for tokens, :root for plain values.')}
<p>Two modifiers cover the edge cases. <code>@theme inline</code> is for tokens that reference other variables: the utility then uses the value directly, instead of a variable that might resolve differently deeper in the page. <code>@theme static</code> emits every variable even when no class uses it, which helps when JavaScript reads them.</p>`
            },
            {
                title: 'Themes are variables in a new scope',
                say: 'Themes are variables in a new scope. Because utilities point at variables instead of copying values, switching themes needs no new classes. Redefine the variables for part of the page, and every utility inside follows. The demo in this section does exactly that with arbitrary properties on a wrapper: the card\'s classes never change; only the variables do. One common mistake: using at theme inline for tokens you want to re-theme. Inline bakes the value into the utility, so redefining the variable later has no effect.',
                html: `
<p>Because utilities point at variables instead of copying values, switching themes doesn't need new classes. Redefine the variables for part of the page, and every utility inside follows:</p>
${code('css', `
[data-theme="sunset"] {
  --color-neon-cyan: oklch(82% 0.15 70);
  --color-neon-pink: oklch(66% 0.23 25);
}`)}
<p>The demo below does exactly that, with arbitrary properties on the wrapper. The card's classes never change; only the variables do.</p>
${fig(`${stage(`<div data-target><div class="rounded-2xl bg-neon-cyan/10 p-5 ring-1 ring-neon-cyan/40"><p class="text-xs font-bold tracking-widest text-neon-cyan uppercase">Tonight</p><p class="mt-1 text-xl font-black text-white">Lantern parade</p><p class="mt-1 text-sm text-slate-300">From the old gate to the river, 10pm.</p><span class="mt-4 inline-block rounded-lg bg-neon-pink px-4 py-2 text-sm font-bold text-void-950">Save the date</span></div></div>`)}
${chips([{ label: 'Theme on the wrapper', options: [{ set: '', label: 'neon' }, { set: '[--color-neon-cyan:oklch(82%_0.15_70)] [--color-neon-pink:oklch(66%_0.23_25)]', label: 'sunset' }, { set: '[--color-neon-cyan:oklch(86%_0.14_160)] [--color-neon-pink:oklch(72%_0.17_135)]', label: 'moss' }] }])}
${readout()}`, 'The card uses <code>bg-neon-cyan/10</code>, <code>text-neon-cyan</code> and <code>bg-neon-pink</code> throughout. Only the wrapper changes.', { attrs: 'data-fig="switch"' })}
${mistake('<p>Using <span class="font-mono text-neon-pink">@theme inline</span> for tokens you want to re-theme. Inline bakes the value into the utility, so redefining the variable later has no effect.</p>')}`
            },
            {
                title: 'Your own utilities',
                say: 'Your own utilities. When the CSS you need has no utility, add one with at utility. It becomes a first-class class: every variant works with it, and it is sorted into the utilities layer with the rest. Utilities can take values, too. A name ending in dash star declares a functional utility, and the value function says what may follow the dash: a theme namespace, a bare number, or a bracketed arbitrary value. With the example in this section, tab github, tab 4 and tab with 12 in brackets all work.',
                html: `
<p>When the CSS you need has no utility, add one with <code>@utility</code>. It becomes a first-class class: every variant works with it (<code>hover:</code>, <code>md:</code>, <code>dark:</code>), and it's sorted into the utilities layer with the rest.</p>
${code('css', `
@utility scrollbar-hidden {
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
}`)}
<p>Utilities can take values too. A name ending in <code>-*</code> declares a functional utility, and <code>--value()</code> says what may follow the dash: a theme namespace, a bare number, or a bracketed arbitrary value.</p>
${code('css', `
@theme {
  --tab-size-github: 8;
}

@utility tab-* {
  tab-size: --value(--tab-size-*, integer, [integer]);
}`)}
${fig(`<ul class="mb-4 grid gap-1.5 text-sm">${[['tab-github', 'theme: --tab-size-github', '8'], ['tab-4', 'a bare integer', '4'], ['tab-[12]', 'an arbitrary value', '12']].map(([cls, from, value]) => `<li class="grid grid-cols-[minmax(0,6rem)_minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-white/5 px-3 py-2"><span class="font-mono text-(--accent)">${cls}</span><span class="text-slate-300">${from}</span><span class="font-mono text-white">tab-size: ${value}</span></li>`).join('')}</ul>
<pre data-target class="overflow-x-auto rounded-xl bg-black/50 p-3 font-mono text-sm text-slate-200">if (raining) {
	take("umbrella");
	if (late) {
		run();
	}
}</pre>
${chips([{ label: 'tab-size (here as [tab-size:N])', options: ['[tab-size:2]', { set: '[tab-size:4]', on: true }, '[tab-size:8]'] }])}`, 'Top: how <code>tab-*</code> resolves its value. Bottom: real tab characters at each size, using the arbitrary property a <code>tab-*</code> class would compile to.', { attrs: 'data-fig="switch"' })}
<p>How is this different from <code>@apply</code>? <code>@apply</code> copies existing utilities into a class you name, and that class lives wherever you wrote it. <code>@utility</code> creates a new utility that Tailwind treats like its own: it's only emitted when used, it's sorted with the others, and variants just work. Reach for it when you find yourself writing the same arbitrary property, like <code>[content-visibility:auto]</code>, again and again.</p>`
            },
            {
                title: 'Custom variants',
                say: 'Custom variants. At custom variant is the same idea for prefixes. Give it a name and a selector, where the ampersand stands for the element. For anything more complex, like a media query, use the block form, with at slot marking where the utility\'s CSS goes. And inside your own CSS, at variant applies any variant, built-in or custom, without you having to remember its selector. That keeps hand-written CSS in step with the rest of the project.',
                html: `
<p><code>@custom-variant</code> is the same idea for prefixes. Give it a name and a selector, where <code>&amp;</code> stands for the element. For anything more complex, such as a media query, use the block form with <code>@slot</code> marking where the utility's CSS goes:</p>
${code('css', `
@custom-variant theme-dusk (&:where([data-theme=dusk], [data-theme=dusk] *));

@custom-variant short-landscape {
  @media (orientation: landscape) and (max-height: 30rem) {
    @slot;
  }
}`)}
<p>Now <code>theme-dusk:bg-slate-900</code> and <code>short-landscape:hidden</code> work like any built-in variant, and stack with the rest. Inside your own CSS, <code>@variant</code> applies any variant, built-in or custom, without you having to remember its selector:</p>
${code('css', `
.legacy-card {
  background: white;

  @variant dark {
    background: var(--color-slate-900);
  }
}`)}`
            },
            {
                title: 'Keeping a theme healthy',
                say: 'Keeping a theme healthy. When tokens are shared across a product, name them for their role, not their look: surface, ink, accent. A rebrand then changes values in one file instead of class names in hundreds. Keep raw palette names for one-off decoration. Decide, too, whether you are extending the defaults or replacing them. Adding names is safe. To remove a whole namespace, reset it with colour star, initial, inside at theme. This game takes the other route on purpose: it only adds new names, because its games teach the default scale.',
                html: `
<p>When tokens are shared across a product, name them for their role, not their look: <code>--color-surface</code>, <code>--color-ink</code>, <code>--color-accent</code>. A rebrand then changes values in one file instead of class names in hundreds. Keep raw palette names like <code>sky-600</code> for one-off decoration.</p>
${fig(`<div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
  <div class="rounded-xl bg-white/5 p-3">${label('Named by look, in 40 files')}<p class="flex flex-wrap gap-1.5 font-mono text-xs">${['bg-sky-600', 'text-slate-900', 'border-slate-200', 'bg-white', 'hover:bg-sky-700'].map(c => `<span class="rounded bg-neon-pink/15 px-1.5 py-0.5 text-neon-pink">${c}</span>`).join('')}</p></div>
  <p aria-hidden="true" class="text-center text-2xl text-(--accent)"><span class="sm:hidden">&darr;</span><span class="hidden sm:inline">&rarr;</span></p>
  <div class="rounded-xl bg-(--accent)/10 p-3 ring-1 ring-(--accent)/30">${label('Named by role, set in one @theme')}<p class="flex flex-wrap gap-1.5 font-mono text-xs">${['bg-accent', 'text-ink', 'border-line', 'bg-surface', 'hover:bg-accent-strong'].map(c => `<span class="rounded bg-neon-lime/15 px-1.5 py-0.5 text-neon-lime">${c}</span>`).join('')}</p></div>
</div>`, 'The same five decisions. Named by role, a rebrand edits five variables and touches no markup.')}
<p>Decide, too, whether you're extending the defaults or replacing them. Adding names is safe. To remove a whole namespace, reset it first: <code>--color-*: initial;</code> inside <code>@theme</code> leaves only the colours you define. This game takes the other route on purpose: it only adds new names, because its games teach the default scale.</p>
${quote('Tokens are a contract. Name them for the job they do, and the values can change without anyone touching the markup.')}`
            }
        ]
    }
];

// Minutes to read, from the body text (figures and code excluded), at about 200 words a minute.
export function wordCount(article) {
    return article.sections.reduce((sum, section) => {
        const text = section.html
            .replace(/<figure[\s\S]*?<\/figure>/g, ' ')
            .replace(/<div data-code[^>]*><pre>[\s\S]*?<\/pre><\/div>/g, ' ')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&[a-z#0-9]+;/g, ' ');
        return sum + text.split(/\s+/).filter(word => /[A-Za-z0-9]/.test(word)).length;
    }, 0);
}

export const readingMinutes = article => Math.max(2, Math.round(wordCount(article) / 200) + 1);

// The narration lines for tools/gen-voice.mjs: one per section.
export function articleLines() {
    return ARTICLES.flatMap(article => article.sections.map((section, index) => ({ id: `article-${article.id}-${index + 1}`, voice: 'narrator', text: section.say })));
}
