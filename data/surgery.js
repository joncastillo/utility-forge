// Bug Surgery: the patients. Each one is a real component with a real symptom, rendered live in a 300px-wide ward.
// width: how wide the channel is, bends: how many level runs the throat has, sway: how far each run goes sideways.
// html: the ward's markup; {c} is replaced by the patient's organs (its class list) on the element marked data-p.
// organs: the classes on the table. culprit: the ONE class whose removal cures the symptom.
// healthy(el): measured on the live element. The game checks at start that it is false with every organ in place,
//              true without the culprit and still false without any single other organ (see selfCheck in the module).
// why: one line per organ, shown when it is pulled by mistake. lesson: shown with the cure.
// Patients are grouped in tiers; a run takes one patient from each tier, in order.
const TILE = 'grid size-10 shrink-0 place-items-center rounded-md text-sm font-black text-void-950';

export const TIERS = [
    {
        width: 46, bends: 1, sway: 40,
        patients: [
            {
                id: 'ghost', name: 'Div Doe', complaint: 'Nobody can see me. I am not even sure I am on the table.',
                html: '<div class="grid h-full place-items-center rounded-lg border border-dashed border-white/25"><button data-p class="{c} bg-neon-pink py-2 font-black text-void-950">Buy now</button></div>',
                organs: ['rounded-xl', 'hidden', 'px-6'], culprit: 'hidden',
                healthy: el => el.offsetWidth > 0,
                lesson: 'hidden is display: none. No box, no space, nothing to see.',
                cure: 'I exist! Look at me. LOOK AT ME.',
                why: {
                    'rounded-xl': 'rounded-xl only rounds the corners. Round corners cannot make a box vanish.',
                    'px-6': 'px-6 is padding on the left and right. Now the invisible patient is also thinner.'
                }
            },
            {
                id: 'funsize', name: 'Sal Badge', complaint: 'I ordered w-36 and h-12. I came out fun-size.',
                html: '<div class="p-3 text-sm leading-6 text-slate-300">Today only: <div data-p class="{c} rounded-md bg-neon-gold text-center leading-[3rem] font-black text-void-950">SALE</div> on all umbrellas.</div>',
                organs: ['w-36', 'inline', 'h-12'], culprit: 'inline',
                healthy: el => el.offsetWidth === 144 && el.offsetHeight === 48,
                lesson: 'An inline box ignores width and height. Without inline a div is a block again and takes its size.',
                cure: 'Nine rem wide. I feel like a billboard.',
                why: {
                    'w-36': 'w-36 is the width the patient asked for. Something else is ignoring it.',
                    'h-12': 'h-12 is the height the patient asked for. Something else is ignoring it.'
                }
            }
        ]
    },
    {
        width: 42, bends: 2, sway: 48,
        patients: [
            {
                id: 'leak', name: 'Paige Turner', complaint: 'My text is leaking out. It is all over the table.',
                html: '<div class="p-1.5"><div data-p class="{c} bg-neon-cyan/15 text-sm leading-5 text-slate-100 outline-2 outline-neon-cyan/60">I have so much to say and nowhere to put it all. Doctor, is that normal? Please be honest with me.</div></div>',
                organs: ['w-56', 'p-2', 'h-12', 'rounded-lg'], culprit: 'h-12',
                healthy: el => el.scrollHeight <= el.clientHeight + 1,
                lesson: 'A fixed height cannot grow with its content. Without h-12 the box is as tall as its text.',
                cure: 'Everything fits. I can finish a sentence in public again.',
                why: {
                    'w-56': 'w-56 only makes the box narrow. Wider, the text still does not fit in the same height.',
                    'p-2': 'p-2 is the padding. Without it the text has a little more room, and still not enough.',
                    'rounded-lg': 'rounded-lg only rounds the corners. The leak is still leaking.'
                }
            },
            {
                id: 'widescreen', name: 'Mo Portrait', complaint: 'My face has gone widescreen. I used to be square.',
                html: '<div class="grid h-full place-items-center"><img data-p alt="" src="/art/npc-mori.webp" class="{c} bg-white/10"></div>',
                organs: ['object-fill', 'w-24', 'rounded-xl', 'aspect-video'], culprit: 'aspect-video',
                healthy: el => el.naturalWidth > 0 && Math.abs(el.offsetWidth / el.offsetHeight - el.naturalWidth / el.naturalHeight) < 0.05,
                lesson: 'aspect-video forces the box to 16:9, whatever shape the picture is. Without it the height follows the picture.',
                cure: 'Square again. My nose is back where I left it.',
                why: {
                    'object-fill': 'object-fill is the default: the picture stretches to whatever box it gets. The shape of the box is the problem.',
                    'w-24': 'w-24 is only the width. Without it the same squashed shape just gets bigger.',
                    'rounded-xl': 'rounded-xl only rounds the corners of a squashed face.'
                }
            },
            {
                id: 'scalped', name: 'Hal Card', complaint: 'Someone chopped the top of my head off. I had hair there.',
                html: '<div class="pt-9"><div data-p class="{c} bg-void-700 text-center text-sm font-bold text-slate-100 outline-2 outline-neon-violet/70"><div class="mx-auto -mt-9 grid size-14 place-items-center rounded-full bg-neon-gold text-3xl">&#128528;</div>Hal</div></div>',
                organs: ['p-3', 'overflow-hidden', 'w-40', 'rounded-2xl'], culprit: 'overflow-hidden',
                healthy: el => getComputedStyle(el).overflowY === 'visible',
                lesson: 'overflow-hidden cuts off everything that sticks out of the box, even what sticks out on purpose.',
                cure: 'My head! All of it! Even the bald spot.',
                why: {
                    'p-3': 'p-3 is the padding. Without it the head is still cut at the edge of the box.',
                    'w-40': 'w-40 is only the width. A wider card cuts the head just the same.',
                    'rounded-2xl': 'rounded-2xl rounds the corners. The cut on top is still a cut.'
                }
            }
        ]
    },
    {
        width: 38, bends: 2, sway: 62,
        patients: [
            {
                id: 'fallout', name: 'Flo Tilda', complaint: 'I keep falling out of the bottom of my parent.',
                html: '<div class="rounded-lg border-2 border-neon-gold/70 p-2 text-sm text-slate-200"><div data-p class="{c} bg-neon-pink"></div>The parent box. It only has one short line.</div>',
                organs: ['mr-3', 'block', 'float-left', 'size-16', 'rounded-lg'], culprit: 'float-left',
                healthy: el => el.offsetHeight > 0 && el.getBoundingClientRect().bottom <= el.parentElement.getBoundingClientRect().bottom + 0.5,
                lesson: 'A float leaves the normal flow, so its parent does not grow around it. flow-root on the parent would wrap it too.',
                cure: 'Tucked in. My parent finally has my back.',
                why: {
                    'mr-3': 'mr-3 is the gap on the right of the patient. It still hangs out of the bottom.',
                    block: 'block changes nothing here: a floated element is already laid out as a block.',
                    'size-16': 'size-16 was the patient\'s whole size. A patient of 0 by 0 pixels is not cured, it is missing.',
                    'rounded-lg': 'rounded-lg only rounds the corners of the part that sticks out.'
                }
            },
            {
                id: 'shoved', name: 'Clare Para', complaint: 'I want to sit next to the picture. Something keeps shoving me under it.',
                html: '<div class="text-sm leading-5 text-slate-100"><div class="float-left mr-3 size-16 rounded-lg bg-neon-cyan"></div><p data-p class="{c} rounded bg-white/10">Me, a caption.</p></div>',
                organs: ['p-1', 'float-none', 'clear-both', 'block', 'overflow-visible'], culprit: 'clear-both',
                healthy: el => el.getBoundingClientRect().top < el.previousElementSibling.getBoundingClientRect().bottom - 2,
                lesson: 'clear-both pushes an element below every float that comes before it.',
                cure: 'Side by side at last. We look good together.',
                why: {
                    'p-1': 'p-1 is 4px of padding. Still shoved under the picture.',
                    'float-none': 'float-none says "do not float": the default. The picture is the one floating.',
                    block: 'A paragraph is a block already. Nothing changed.',
                    'overflow-visible': 'overflow-visible is the default: content may spill. Nothing changed.'
                }
            }
        ]
    },
    {
        width: 35, bends: 3, sway: 62,
        patients: [
            {
                id: 'unseen', name: 'Bea Tween', complaint: 'I am RIGHT HERE between A and C. I take up space. Nobody sees me.',
                html: `<div class="flex h-full items-center justify-center gap-2"><div class="${TILE} bg-neon-cyan">A</div><div data-p class="{c} bg-neon-pink text-center text-sm leading-[3.5rem] font-black text-void-950">B</div><div class="${TILE} bg-neon-gold">C</div></div>`,
                organs: ['opacity-100', 'size-14', 'overflow-hidden', 'invisible', 'inline-block'], culprit: 'invisible',
                healthy: el => getComputedStyle(el).visibility === 'visible' && el.offsetWidth > 0,
                lesson: 'invisible hides the box but keeps its space. (hidden would give the space away too.)',
                cure: 'You can see me! Is my hair alright?',
                why: {
                    'opacity-100': 'opacity-100 is fully solid, the opposite of see-through. Not the problem.',
                    'size-14': 'size-14 was the patient\'s size. Now nobody can see a smaller patient.',
                    'overflow-hidden': 'overflow-hidden cuts off what sticks out. Nothing sticks out here.',
                    'inline-block': 'inline-block is a display, and the box is still there: look at the gap. Something hides it without removing it.'
                }
            },
            {
                id: 'nobox', name: 'Rapp R. Wally', complaint: 'My border, my padding, my background: gone. My kids act like I do not exist.',
                html: `<div class="flex h-full items-center gap-2"><div class="${TILE} bg-neon-cyan">A</div><div data-p class="{c} border-neon-gold bg-neon-gold/20"><div class="${TILE} bg-neon-pink">B</div><div class="${TILE} mt-1 bg-neon-pink">C</div></div><div class="${TILE} bg-neon-cyan">D</div></div>`,
                organs: ['border-2', 'overflow-visible', 'contents', 'p-2', 'rounded-xl'], culprit: 'contents',
                healthy: el => el.getBoundingClientRect().width > 0,
                lesson: 'contents makes the box itself vanish: its children join the parent\'s layout directly.',
                cure: 'A border! Padding! I am a real box again.',
                why: {
                    'border-2': 'border-2 is the border the patient is missing. Now it is even more gone.',
                    'overflow-visible': 'overflow-visible is the default. Nothing changed.',
                    'p-2': 'p-2 is the padding the patient is missing. Something makes the whole box vanish.',
                    'rounded-xl': 'rounded-xl rounds corners. This patient has no corners at the moment.'
                }
            }
        ]
    },
    {
        width: 32, bends: 3, sway: 74,
        patients: [
            {
                id: 'newspaper', name: 'Colm Short', complaint: 'I am one short sentence. Why am I printed like a newspaper?',
                html: '<div class="p-1.5"><p data-p class="{c} rounded-lg bg-white/10 text-sm leading-5 text-slate-100">One short sentence. That is all I ever wanted to be.</p></div>',
                organs: ['gap-6', 'w-64', 'overflow-hidden', 'columns-3', 'p-2', 'block'], culprit: 'columns-3',
                healthy: el => getComputedStyle(el).columnCount === 'auto',
                lesson: 'columns-3 flows the content into three newspaper columns, however little content there is.',
                cure: 'One line of thought. Bliss.',
                why: {
                    'gap-6': 'gap-6 is only the space between the columns. Something else makes the columns.',
                    'w-64': 'w-64 is the width. Wider or narrower, it is still three columns.',
                    'overflow-hidden': 'overflow-hidden cuts off what sticks out. It does not split text.',
                    'p-2': 'p-2 is the padding around the text. Still three columns.',
                    block: 'A paragraph is a block already. Nothing changed.'
                }
            },
            {
                id: 'label', name: 'Lab El', complaint: 'Screen readers adore me. Everyone with eyes walks right past. I am a LABEL.',
                html: '<div class="p-3"><label data-p class="{c} font-bold text-neon-cyan">Your name</label><div class="mt-1 h-10 rounded-lg border border-white/30 bg-black/30"></div></div>',
                organs: ['visible', 'text-sm', 'opacity-100', 'inline-block', 'sr-only', 'px-1'], culprit: 'sr-only',
                healthy: el => el.getBoundingClientRect().width > 10,
                lesson: 'sr-only takes an element off the screen and leaves it for screen readers only.',
                cure: 'Eyes on me! Hello. Yes. I label that box.',
                why: {
                    visible: 'visible is visibility: visible, the default. It cannot bring back what was taken off the screen.',
                    'text-sm': 'text-sm is the font size. Unseen text in any size is unseen.',
                    'opacity-100': 'opacity-100 is fully solid. Not the problem.',
                    'inline-block': 'inline-block is a display that shows the box. Something else takes it off the screen.',
                    'px-1': 'px-1 is 4px of padding. Not the problem.'
                }
            }
        ]
    }
];

// What the patient shouts when the tweezers touch a wall.
export const YELPS = ['OW!', 'Hey! That is my wall!', 'YEOWCH!', 'Steady!', 'Are you a doctor?!', 'That tickles. Badly.', 'Eek!', 'I felt that in my CSS.'];
// The nurse, when a healthy organ comes out.
export const OOPS = ['That one was healthy.', 'Wrong organ, doctor.', 'The patient needed that.', 'Put. It. Back.'];
