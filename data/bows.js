// The Boss Walks In: a lineup of rubber ducks in sunglasses in the back room of a mahjong parlour (Boss Duck runs it). One class with a variant is about to go on
// the room, and the player taps everyone it will reach. Nothing here needs a mouse: every variant depends on where
// an element stands or on an attribute it has, so the browser gives the same answer on a phone.
// html: {c} is replaced by the class once the call is made. Every element with data-m is a person who can be tapped.
// tag: what is written under a person (their attributes), so the lineup can be read like markup.
// say: the house rule in words. why: shown after the call.
const man = (tag = '', extra = '') => `<div data-m class="{c} relative grid h-16 w-12 shrink-0 place-items-center rounded-lg bg-slate-700 text-2xl ${extra}"><img data-face src="/art/cameo-duck.webp" alt="" draggable="false" class="pointer-events-none size-11 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">${tag ? `<code class="absolute -bottom-5 left-1/2 -translate-x-1/2 font-mono text-xs whitespace-nowrap text-slate-300">${tag}</code>` : ''}</div>`;
const plain = (tag = '') => man(tag).replace('{c} ', '');
const row = inner => `<div class="flex flex-wrap justify-center gap-x-2 gap-y-7 pb-5">${inner}</div>`;
const men = count => Array.from({ length: count }, () => man()).join('');

// A run plays one spec from each pool, in this order.
export const POOLS = [
    [
        { cls: 'first:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(5)), time: 14, why: 'first: only matches the first child of its parent. Everyone has the class; one duck is first.' },
        { cls: 'last:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(5)), time: 14, why: 'last: only matches the last child of its parent.' }
    ],
    [
        { cls: 'odd:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(5)), time: 14, why: 'odd: matches children 1, 3, 5. Counting starts at one, so the first duck is odd.' },
        { cls: 'even:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(5)), time: 14, why: 'even: matches children 2, 4. Counting starts at one, so the first duck is odd, not even.' }
    ],
    [
        { cls: 'not-first:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(4)), time: 15, why: 'not-first: is everyone except the first child. The usual way to put a divider between items.' },
        { cls: 'nth-3:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(5)), time: 15, why: 'nth-3: is :nth-child(3): the third child, counted from one.' },
        { cls: 'nth-last-2:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(5)), time: 15, why: 'nth-last-2: counts from the end: the second to last child.' }
    ],
    [
        { cls: 'disabled:bg-rose-500', say: 'Every duck is a button with this class. Two are disabled.', time: 15,
            html: row(`${man()}${man('disabled').replace('<div data-m', '<button disabled data-m').replace(/<\/div>$/, '</button>')}${man()}${man('disabled').replace('<div data-m', '<button disabled data-m').replace(/<\/div>$/, '</button>')}${man()}`),
            why: 'disabled: matches only elements that have the disabled attribute.' },
        { cls: 'data-boss:bg-rose-500', say: 'Every duck gets this class. One has the attribute data-boss.', time: 15,
            html: row(`${man()}${man()}${man('data-boss').replace('data-m', 'data-m data-boss')}${man()}`),
            why: 'data-boss: matches elements with a data-boss attribute. Position does not matter.' },
        { cls: 'aria-selected:bg-rose-500', say: 'Every duck gets this class. Look at the attributes.', time: 15,
            html: row(`${man('aria-selected="false"').replace('data-m', 'data-m aria-selected="false"')}${man('aria-selected="true"').replace('data-m', 'data-m aria-selected="true"')}${man()}${man('aria-selected="true"').replace('data-m', 'data-m aria-selected="true"')}`),
            why: 'aria-selected: matches aria-selected="true" only. "false" and a missing attribute do not count.' }
    ],
    [
        { cls: 'peer-checked:bg-rose-500', say: 'The boss is a checked checkbox with the class peer. Every duck gets this class.', time: 18,
            html: row(`${man()}${man()}<label class="grid h-16 w-12 shrink-0 place-items-center rounded-lg bg-amber-500/30 outline-2 outline-amber-400"><input type="checkbox" checked disabled class="peer size-5 accent-amber-400"></label>${man()}${man()}`).replace('<label class="', '<input type="checkbox" checked class="peer sr-only"><label data-boss-seat class="').replace('<input type="checkbox" checked disabled class="peer size-5 accent-amber-400">', '<span class="text-2xl">&#128081;</span>'),
            why: 'peer-checked: looks back at an earlier sibling with the peer class. Only the ducks written AFTER the boss can see him.' },
        { cls: 'peer-checked:bg-rose-500', say: 'The boss is a checkbox with the class peer. He is NOT checked. Every duck gets this class.', time: 18,
            html: row(`<input type="checkbox" class="peer sr-only"><div class="grid h-16 w-12 shrink-0 place-items-center rounded-lg bg-amber-500/30 text-2xl outline-2 outline-amber-400">&#128081;</div>${men(4)}`),
            why: 'peer-checked: needs the peer to be checked. He is not, so nobody moves.' }
    ],
    [
        { cls: 'has-checked:bg-rose-500', say: 'Every duck gets this class. Some hold a ticked box.', time: 18,
            html: row([1, 0, 1, 0, 0].map(on => man(on ? 'checked' : '').replace('<img data-face src="/art/cameo-duck.webp" alt="" draggable="false" class="pointer-events-none size-11 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">', `<span data-face class="flex flex-col items-center text-lg leading-none">&#128374;<input type="checkbox" ${on ? 'checked' : ''} class="pointer-events-none size-4 accent-rose-300"></span>`)).join('')),
            why: 'has-checked: styles a parent when something inside it is checked. It looks down into the element, not sideways.' },
        { cls: 'empty:bg-rose-500', say: 'Every seat gets this class. Some seats have nobody in them.', time: 18,
            html: row([1, 0, 1, 1, 0].map(on => (on ? man() : '<div data-m class="{c} h-16 w-12 shrink-0 rounded-lg bg-slate-700"></div>')).join('')),
            why: 'empty: matches an element with nothing inside it. The ducks are content, so their seats are not empty.' }
    ],
    [
        { cls: '*:bg-rose-500', say: 'This class is on the ROOM, not on anyone in it. The bodyguards stand inside the boss\'s booth.', time: 20,
            html: `<div class="{c} flex flex-wrap justify-center gap-2 rounded-xl p-2 outline-2 outline-dashed outline-white/30">${plain()}${plain()}<div data-m class="flex gap-1 rounded-lg bg-slate-700 p-1 outline-2 outline-amber-400">${plain().replace('bg-slate-700', 'bg-slate-600')}${plain().replace('bg-slate-700', 'bg-slate-600')}</div>${plain()}</div>`,
            why: '*: styles the direct children of the element it is on. The booth is a child and turns; the two bodyguards inside it are grandchildren and do not.' },
        { cls: '**:data-guard:bg-rose-500', say: 'This class is on the ROOM, not on anyone in it. Two ducks have data-guard.', time: 20,
            html: `<div class="{c} flex flex-wrap justify-center gap-x-2 gap-y-7 rounded-xl p-2 pb-7 outline-2 outline-dashed outline-white/30">${plain()}${plain('data-guard').replace('data-m', 'data-m data-guard')}<div class="flex gap-1 rounded-lg p-1 outline-2 outline-amber-400">${plain()}${plain('data-guard').replace('data-m', 'data-m data-guard')}</div></div>`,
            why: '**: reaches every descendant, however deep, and data-guard: narrows it to the ones with that attribute. Both guards turn, even the one inside the booth.' }
    ],
    [
        { cls: 'odd:not-first:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(6)), time: 18, why: 'Stacked variants must all be true: an odd child that is also not the first. That is 3 and 5.' },
        { cls: 'even:not-last:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(6)), time: 18, why: 'Stacked variants must all be true: an even child that is also not the last. 6 is even but last, so 2 and 4.' },
        { cls: 'first:last:bg-rose-500', say: 'Every duck in the row gets this class.', html: row(men(4)), time: 18, why: 'Both must be true at once: first AND last. In a row of four nobody is both, so nobody moves. (only: is the short way to say it.)' }
    ]
];

export const QUIPS = {
    right: ['The room quacks as one.', 'Boss Duck nods. Barely.', 'Nobody gets plucked today.'],
    wrong: ['Someone turned red who should not have. Awkward.', 'Boss Duck noticed.', 'A long silence in the back room. One quack.']
};
