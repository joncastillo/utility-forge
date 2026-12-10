// Redline: the designer's mockup is on top, its spacing measured in pixels the way a design tool shows it
// (padding inside, margin outside, gaps between). Spin three drums to spell the class that builds it
// (kind + side + amount), then ship. Nothing previews while you dial: turning 24px into px-6 is the game.
// On ship the classes go on the real element and both versions are measured box by box, so any classes that
// land every box in the same place are right.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, compiled, tokensOf } from '../core/tw.js';
import { POOLS, KINDS, SIDES, AMOUNTS, QUIPS } from '../../data/redline.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const DRUMS = { kind: KINDS, side: SIDES, amt: AMOUNTS };
const DRUM_KEYS = ['kind', 'side', 'amt'];
const DRUM_NAMES = { kind: 'Kind', side: 'Side', amt: 'Amount' };
const INK = { padding: '#b6ff4a', margin: '#ff9b5e', gap: '#a48bff' };
const KIND_WORDS = { p: 'padding', m: 'margin', '-m': 'negative margin', gap: 'gap', space: 'space between' };
const SIDE_WORDS = { '': 'every side', x: 'left and right', y: 'top and bottom', t: 'top', r: 'right', b: 'bottom', l: 'left' };
const pick = list => list[Math.floor(Math.random() * list.length)];
const tidy = value => `${+value.toFixed(1)}`;

// A slot is { kind, side, amt }. The class it spells, whether or not Tailwind knows it.
const compose = slot => (slot.kind === 'gap' || slot.kind === 'space'
    ? `${slot.kind}${slot.side ? `-${slot.side}` : ''}-${slot.amt}`
    : `${slot.kind}${slot.side}-${slot.amt}`);

function parse(token) {
    const found = token.match(/^(-?)(p|m)([xytrbl]?)-(.+)$/) || token.match(/^(-?)(gap|space)-(?:([xy])-)?(.+)$/);
    return { kind: found[1] + found[2], side: found[3] || '', amt: found[4] };
}

// Why a spelled class is not a real one, or '' when it is.
function invalid(slot) {
    const name = compose(slot);
    if (slot.amt === 'auto' && slot.kind !== 'm') return `${name} is not a class: auto only works on a margin, where there is leftover space to hand out.`;
    if (slot.kind === 'gap' && !['', 'x', 'y'].includes(slot.side)) return `${name} is not a class: a gap has no sides, only gap, gap-x and gap-y.`;
    if (slot.kind === 'space' && !['x', 'y'].includes(slot.side)) return `${name} is not a class: space needs a direction, space-x or space-y.`;
    return '';
}

function explain(token) {
    const { kind, side, amt } = parse(token);
    if (amt === 'auto') {
        if (side === 'x' || side === '') return `${token}: the left and right margins share the leftover space, which centres the box`;
        return `${token}: the ${SIDE_WORDS[side]} margin takes all the leftover space and pushes the box away from that side`;
    }
    const size = amt === 'px' ? '1px exactly' : `${amt} × 4px = ${tidy(Number(amt) * 4)}px`;
    if (kind === 'p') return `${token}: padding on ${SIDE_WORDS[side]}, ${size}`;
    if (kind === 'm') return `${token}: margin on ${SIDE_WORDS[side]}, ${size}`;
    if (kind === '-m') return `${token}: the minus pulls the box toward that side, ${size}`;
    if (kind === 'gap') return `${token}: ${size} between ${side === 'x' ? 'columns' : side === 'y' ? 'rows' : 'the children'} of a flex or grid box`;
    return `${token}: ${size} of margin between the children, flex or not`;
}

export default async function redline(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const rounds = POOLS.map(pool => {
        const spec = pick(pool);
        return { ...spec, answer: pick(spec.answers), slots: spec.slots || 1 };
    });

    const drumHtml = key => `
<div class="min-w-0 flex-1">
  <p data-drum-name="${key}" class="mb-1 text-center text-xs font-semibold tracking-wide text-slate-400 uppercase">${DRUM_NAMES[key]}</p>
  <div data-drum="${key}" class="h-[132px] snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-xl bg-black/50 [mask-image:linear-gradient(transparent,black_22%,black_78%,transparent)] ring-1 ring-white/15 [scrollbar-width:none]">
    <div class="h-11"></div>
    ${DRUMS[key].map((value, index) => `<div data-i="${index}" class="flex h-11 w-full cursor-pointer snap-center items-center justify-center font-mono text-xl font-bold text-slate-400">${value === '' ? '<span class="font-sans text-sm italic">all</span>' : esc(value)}</div>`).join('')}
    <div class="h-11"></div>
  </div>
</div>`;
    const panelHtml = (name, label) => `
<div data-panel="${name}" class="relative min-h-0 overflow-hidden rounded-2xl bg-black/50 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[length:16px_16px] ring-1 ring-white/15 backdrop-blur-xs">
  <span data-label class="absolute top-2 left-2 z-10 rounded-md bg-black/70 px-2 py-0.5 text-xs font-bold tracking-wide text-white/90">${label}</span>
  <div data-frame class="absolute inset-x-4 top-12 bottom-2"><div data-c></div><div data-ink class="pointer-events-none absolute inset-0"></div></div>
</div>`;

    shell.body.innerHTML = `
<div data-root class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-2.5 pb-3 backdrop-blur">
    <div class="flex items-center justify-between gap-2 text-xs font-semibold">
      <span data-round class="font-mono font-bold text-slate-400"></span>
      <span class="flex items-center gap-2.5 text-slate-300">
        <span class="flex items-center gap-1"><i class="size-3 rounded-xs" style="background:${INK.padding}"></i>padding</span>
        <span class="flex items-center gap-1"><i class="size-3 rounded-xs" style="background:${INK.margin}"></i>margin</span>
        <span class="flex items-center gap-1"><i class="size-3 rounded-xs" style="background:${INK.gap}"></i>gap</span>
        <span class="text-slate-500">in px</span>
      </span>
    </div>
    <p data-say class="mt-1.5 flex min-h-10 items-center text-sm leading-snug text-slate-100 sm:text-base"></p>
    <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"><div data-light class="h-full w-full origin-left rounded-full bg-neon-gold shadow-[0_0_14px_rgba(255,210,74,0.9)]"></div></div>
  </div>
  <div class="grid min-h-0 flex-1 grid-rows-2 gap-2.5 sm:grid-cols-2 sm:grid-rows-1 sm:gap-3">
    ${panelHtml('spec', 'THE SPEC')}
    ${panelHtml('build', 'YOUR BUILD')}
  </div>
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 p-3 backdrop-blur">
    <div data-slots class="flex items-center gap-2"></div>
    <p data-words class="mt-1.5 hidden h-5 text-center text-xs text-slate-400"></p>
    <div class="relative mt-2 flex gap-2">
      ${DRUM_KEYS.map(drumHtml).join('')}
      <div class="pointer-events-none absolute inset-x-0 bottom-11 h-11 rounded-lg border-y-2 border-neon-gold/70 bg-neon-gold/10"></div>
    </div>
    <button data-ship class="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon-gold font-display text-base font-black tracking-wide text-void-950 outline-0 transition-transform duration-100 active:scale-[0.97] disabled:opacity-40">SHIP IT <kbd class="rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const sayEl = $('[data-say]');
    const light = $('[data-light]');
    const slotsEl = $('[data-slots]');
    const wordsEl = $('[data-words]');
    const shipButton = $('[data-ship]');
    const specPanel = $('[data-panel="spec"]');
    const buildPanel = $('[data-panel="build"]');
    const drumEls = Object.fromEntries(DRUM_KEYS.map(key => [key, $(`[data-drum="${key}"]`)]));
    const classesIn = html => [...html.matchAll(/class="([^"]*)"/g)].flatMap(found => tokensOf(found[1]));
    const { holder } = await precompile([...new Set(POOLS.flat().flatMap(spec => [...classesIn(spec.html), ...spec.answers.flat()]))]);
    wordsEl.classList.toggle('hidden', !firstPlay);

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let exact = 0;
    let roundIndex = -1;
    let round = null;
    let slots = [];
    let active = 0;
    let focus = 'amt';
    let ended = false;
    let finished = null;
    const review = [];
    const timers = [];
    const after = (seconds, fn) => timers.push({ left: seconds, fn });
    const multiplier = () => Math.min(4, 1 + Math.floor(streak / 3));
    const live = () => round && !round.done && !ended && !shell.paused && !shell.over;
    const rowHeight = () => drumEls.kind.querySelector('[data-i]').offsetHeight || 44;

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', multiplier() > 1 ? `${streak} <span class="text-xs text-neon-gold">x${multiplier()}</span>` : `${streak}`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
    }

    // ---- the redlines: measured from the real element, never written down
    function annotate(panel, tokens) {
        const frame = panel.querySelector('[data-frame]');
        const origin = frame.getBoundingClientRect();
        const target = frame.querySelector('[data-t]');
        const rel = rect => ({ x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height });
        const box = rel(target.getBoundingClientRect());
        const style = getComputedStyle(target);
        const side = (property, name) => parseFloat(style.getPropertyValue(`${property}-${name}`)) || 0;
        // Margins that come from an auto class are labelled "auto": the pixels depend on the screen.
        const autos = new Set(tokens.map(parse).filter(part => part.amt === 'auto').flatMap(part => ({ '': ['top', 'right', 'bottom', 'left'], x: ['left', 'right'], y: ['top', 'bottom'], t: ['top'], r: ['right'], b: ['bottom'], l: ['left'] })[part.side]));
        const out = [];
        const band = (x, y, w, h, kind, label, above = false) => {
            if (w < 0.5 || h < 0.5) return;
            const color = INK[kind];
            out.push(`<i class="absolute" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:repeating-linear-gradient(45deg,${color} 0 1.5px,transparent 1.5px 5px),color-mix(in srgb,${color} 22%,transparent);box-shadow:inset 0 0 0 1px ${color}"></i>`);
            if (label === undefined) return;
            // A label sits on its band; when the band is a sliver it moves just outside the long edge.
            const thin = Math.min(w, h) < 16;
            const lx = x + w / 2 + (!above && thin && w < h ? (x + w / 2 < box.x + box.w / 2 ? -14 : 14) : 0);
            const ly = above ? y - 10 : y + h / 2 + (thin && h <= w ? (y + h / 2 < box.y + box.h / 2 ? -13 : 13) : 0);
            out.push(`<b class="absolute z-10 -translate-1/2 rounded bg-black/85 px-1 font-mono text-xs leading-4 whitespace-nowrap" style="left:${lx}px;top:${ly}px;color:${color}">${esc(label)}</b>`);
        };
        const pad = { t: side('padding', 'top'), r: side('padding', 'right'), b: side('padding', 'bottom'), l: side('padding', 'left') };
        band(box.x, box.y, box.w, pad.t, 'padding', tidy(pad.t));
        band(box.x, box.y + box.h - pad.b, box.w, pad.b, 'padding', tidy(pad.b));
        band(box.x, box.y + pad.t, pad.l, box.h - pad.t - pad.b, 'padding', tidy(pad.l));
        band(box.x + box.w - pad.r, box.y + pad.t, pad.r, box.h - pad.t - pad.b, 'padding', tidy(pad.r));
        const name = (value, at) => (autos.has(at) ? 'auto' : tidy(value));
        const mar = { t: side('margin', 'top'), r: side('margin', 'right'), b: side('margin', 'bottom'), l: side('margin', 'left') };
        // A positive margin is drawn outside the box, a negative one over the part it pulls across.
        band(box.x, mar.t > 0 ? box.y - mar.t : box.y, box.w, Math.abs(mar.t), 'margin', name(mar.t, 'top'));
        band(box.x, mar.b > 0 ? box.y + box.h : box.y + box.h + mar.b, box.w, Math.abs(mar.b), 'margin', name(mar.b, 'bottom'));
        band(mar.l > 0 ? box.x - mar.l : box.x, box.y, Math.abs(mar.l), box.h, 'margin', name(mar.l, 'left'));
        band(mar.r > 0 ? box.x + box.w : box.x + box.w + mar.r, box.y, Math.abs(mar.r), box.h, 'margin', name(mar.r, 'right'));
        // Between the children: the next one along the row and the next one down the column.
        const kids = [...target.children].map(child => ({ rect: rel(child.getBoundingClientRect()), style: getComputedStyle(child) }));
        const pushed = (a, b, from, to) => (parseFloat(a.style.getPropertyValue(`margin-${from}`)) || parseFloat(b.style.getPropertyValue(`margin-${to}`)) ? 'margin' : 'gap');
        let across = false;
        let down = false;
        for (const a of kids) {
            const right = kids.filter(b => Math.abs(b.rect.y - a.rect.y) < 1 && b.rect.x > a.rect.x + 1).sort((m, n) => m.rect.x - n.rect.x)[0];
            if (right) {
                const gap = right.rect.x - (a.rect.x + a.rect.w);
                if (Math.abs(gap) >= 0.5) {
                    band(gap > 0 ? a.rect.x + a.rect.w : right.rect.x, a.rect.y, Math.abs(gap), a.rect.h, pushed(a, right, 'right', 'left'), across ? undefined : tidy(gap), true);
                    across = true;
                }
            }
            const below = kids.filter(b => Math.abs(b.rect.x - a.rect.x) < 1 && b.rect.y > a.rect.y + 1).sort((m, n) => m.rect.y - n.rect.y)[0];
            if (below) {
                const gap = below.rect.y - (a.rect.y + a.rect.h);
                if (Math.abs(gap) >= 0.5) {
                    band(a.rect.x, gap > 0 ? a.rect.y + a.rect.h : below.rect.y, a.rect.w, Math.abs(gap), pushed(a, below, 'bottom', 'top'), down ? undefined : tidy(gap));
                    down = true;
                }
            }
        }
        frame.querySelector('[data-ink]').innerHTML = out.join('');
    }

    // Every box of the component, relative to its frame. The two frames are the same size.
    function boxes(panel) {
        const frame = panel.querySelector('[data-frame]');
        const origin = frame.getBoundingClientRect();
        return [...frame.querySelectorAll('[data-c] *')].map(node => {
            const rect = node.getBoundingClientRect();
            return [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height];
        });
    }
    function sameLayout() {
        const want = boxes(specPanel);
        const got = boxes(buildPanel);
        return want.every((rect, index) => rect.every((value, at) => Math.abs(value - got[index][at]) < 0.6));
    }

    // ---- the drums
    function drawSlots() {
        slotsEl.innerHTML = Array.from({ length: round.slots }, (_, index) => {
            const slot = slots[index];
            const on = index === active && !round.done;
            const text = slot ? esc(compose(slot)) : '+ class';
            const tone = !slot ? 'border-dashed border-white/25 text-slate-400' : invalid(slot) ? 'border-neon-pink/70 text-neon-pink' : on ? 'border-neon-gold text-white shadow-[0_0_18px_rgba(255,210,74,0.35)]' : 'border-white/25 text-slate-200';
            const clear = slot && index > 0 && !round.done ? `<span data-clear="${index}" class="absolute inset-y-0 right-0 grid w-11 place-items-center font-sans text-lg text-slate-400" aria-label="Remove this class">&times;</span>` : '';
            return `<button data-slot="${index}" class="relative h-12 min-w-0 flex-1 rounded-xl border-2 bg-black/40 px-2 font-mono text-xl font-black outline-0 ${tone}">${text}${clear}</button>`;
        }).join('');
        const slot = slots[active];
        for (const key of DRUM_KEYS) {
            const index = slot ? DRUMS[key].indexOf(slot[key]) : -1;
            drumEls[key].querySelectorAll('[data-i]').forEach((item, at) => {
                item.classList.toggle('text-white', at === index);
                item.classList.toggle('text-slate-400', at !== index);
            });
            $(`[data-drum-name="${key}"]`).classList.toggle('text-neon-gold', key === focus);
        }
        if (firstPlay && slot) wordsEl.textContent = invalid(slot) ? 'Not a real class.' : `${KIND_WORDS[slot.kind]} · ${slot.kind === 'gap' || slot.kind === 'space' ? ({ '': 'both directions', x: 'between columns', y: 'between rows' })[slot.side] : SIDE_WORDS[slot.side]} · one step is 4px`;
    }
    function syncDrums(smooth = false) {
        const slot = slots[active];
        if (!slot) return;
        const row = rowHeight();
        for (const key of DRUM_KEYS) drumEls[key].scrollTo({ top: DRUMS[key].indexOf(slot[key]) * row, behavior: smooth ? 'smooth' : 'instant' });
    }
    // The one way a drum value changes: a spin, a tap, a key and the bot all end up here.
    function setValue(key, index, smooth = true) {
        if (!live()) return;
        if (!slots[active]) slots[active] = { kind: 'p', side: '', amt: '0' };
        const list = DRUMS[key];
        const value = list[Math.max(0, Math.min(list.length - 1, index))];
        focus = key;
        if (slots[active][key] !== value) {
            slots[active][key] = value;
            sfx.key();
        }
        drawSlots();
        drumEls[key].scrollTo({ top: list.indexOf(value) * rowHeight(), behavior: smooth ? 'smooth' : 'instant' });
    }
    function selectSlot(index) {
        if (!live() || index >= round.slots) return;
        active = index;
        if (!slots[index]) slots[index] = { kind: 'p', side: '', amt: '0' };
        sfx.click();
        drawSlots();
        syncDrums();
    }

    function drawLight() {
        const part = Math.max(0, round.left / round.total);
        light.style.transform = `scaleX(${part})`;
        const low = part < 0.3;
        light.style.backgroundColor = low ? '#ff4fd8' : '';
        light.style.boxShadow = low ? '0 0 14px rgba(255,79,216,0.9)' : '';
    }

    function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= rounds.length || lives <= 0) return finish();
        round = { ...rounds[roundIndex], done: false };
        round.total = round.time + (firstPlay ? 8 : 0);
        round.left = round.total;
        round.tick = 0;
        slots = [{ kind: 'p', side: '', amt: '0' }];
        active = 0;
        focus = 'kind';
        $('[data-round]').textContent = `${roundIndex + 1}/${rounds.length}`;
        sayEl.innerHTML = `<span><b class="text-neon-gold">Designer:</b> &ldquo;${esc(round.say)}&rdquo;${round.slots > 1 ? ' <span class="text-slate-400">Two classes.</span>' : ''}</span>`;
        for (const panel of [specPanel, buildPanel]) {
            panel.querySelector('[data-c]').innerHTML = round.html;
            panel.querySelector('[data-ink]').innerHTML = '';
            panel.classList.remove('ring-neon-lime', 'ring-neon-pink', 'ring-2');
        }
        buildPanel.querySelector('[data-label]').textContent = 'YOUR BUILD · nothing shipped';
        specPanel.querySelector('[data-t]').classList.add(...round.answer);
        annotate(specPanel, round.answer);
        shipButton.disabled = false;
        drawSlots();
        syncDrums();
        // Opacity only: a transform would change the boxes that ship() measures.
        specPanel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
        drawLight();
        updateStats();
        sfx.whoosh();
    }

    // Puts the dialled classes on the real element and measures. The button, Enter, the bot and the clock end here.
    async function ship(late = false) {
        if (!round || round.done || ended || shell.over || (shell.paused && !late)) return;
        round.done = true;
        shipButton.disabled = true;
        const dialled = slots.filter(Boolean);
        const broken = dialled.filter(invalid);
        const mine = dialled.filter(slot => !invalid(slot)).map(compose);
        const target = buildPanel.querySelector('[data-t]');
        if (mine.length) target.classList.add(...mine);
        await compiled(mine);
        if (shell.destroyed || ended) return;
        annotate(buildPanel, mine);
        const right = !broken.length && sameLayout();
        const answer = round.answer.join(' ');
        const shipped = dialled.map(compose).join(' ') || 'nothing';
        buildPanel.querySelector('[data-label]').textContent = `YOUR BUILD · ${shipped}`;
        buildPanel.classList.add('ring-2', right ? 'ring-neon-lime' : 'ring-neon-pink');
        drawSlots();
        const maths = round.answer.map(explain).join('. ');
        if (right) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            exact++;
            const gained = Math.round((150 + 100 * Math.max(0, round.left / round.total)) * multiplier());
            score += gained;
            sfx.hit(Math.min(streak, 7));
            if (streak % 3 === 0) sfx.perfect();
            const { x, y } = fx.center(target);
            fx.burst(x, y, { count: 34, colors: ['#ffd24a', '#b6ff4a', '#ffffff'] });
            fx.text(x, y - 30, `+${gained}`, '#b6ff4a', 28, 0.9);
            shell.bump('score');
            shell.bump('streak');
            sayEl.innerHTML = `<span><b class="tracking-widest text-neon-lime">APPROVED</b> <span class="text-slate-300">${esc(maths)}.</span> <span class="text-slate-500">${esc(pick(QUIPS.exact))}</span></span>`;
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(buildPanel, 9);
            shell.bump('lives');
            // The most useful thing to say: a class that does not exist, a gap on a box that cannot use one, or the sums.
            const container = getComputedStyle(target).display;
            const deadGap = mine.some(token => parse(token).kind === 'gap') && !/flex|grid/.test(container);
            const tip = broken.length ? invalid(broken[0]) : deadGap ? 'gap did nothing: it only works on a flex or grid box, and this one is a plain block.' : '';
            review.push({ q: `Designer: "${round.say}"`, a: answer, note: `You shipped ${shipped}. ${tip ? `${tip} ` : ''}${maths}.` });
            sayEl.innerHTML = `<span><b class="tracking-widest text-neon-pink">${late ? 'TOO SLOW' : 'REJECTED'}</b> <span class="text-slate-200">Spec: <code class="font-bold text-neon-cyan">${esc(answer)}</code>.</span> <span class="text-slate-300">${esc(tip || `${maths}.`)}</span></span>`;
        }
        updateStats();
        after(right ? 2.2 : 4.2, nextRound);
    }

    // ---- input
    const scrollers = DRUM_KEYS.map(key => {
        const onScroll = () => {
            if (!live() || !slots[active]) return;
            const list = DRUMS[key];
            const index = Math.max(0, Math.min(list.length - 1, Math.round(drumEls[key].scrollTop / rowHeight())));
            if (slots[active][key] === list[index]) return;
            slots[active][key] = list[index];
            focus = key;
            sfx.key();
            drawSlots();
        };
        const onClick = event => {
            const item = event.target.closest('[data-i]');
            if (item) setValue(key, Number(item.dataset.i));
        };
        drumEls[key].addEventListener('scroll', onScroll, { passive: true });
        drumEls[key].addEventListener('click', onClick);
        return () => {
            drumEls[key].removeEventListener('scroll', onScroll);
            drumEls[key].removeEventListener('click', onClick);
        };
    });
    const onSlots = event => {
        const clear = event.target.closest('[data-clear]');
        if (clear && live()) {
            slots[Number(clear.dataset.clear)] = null;
            active = 0;
            drawSlots();
            return syncDrums();
        }
        const slot = event.target.closest('[data-slot]');
        if (slot) selectSlot(Number(slot.dataset.slot));
    };
    const onShip = event => {
        event.preventDefault();
        if (!shell.paused) ship();
    };
    const onKey = event => {
        if (!live()) return;
        const at = DRUM_KEYS.indexOf(focus);
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            focus = DRUM_KEYS[(at + (event.key === 'ArrowLeft' ? DRUM_KEYS.length - 1 : 1)) % DRUM_KEYS.length];
            drawSlots();
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            const slot = slots[active] || { kind: 'p', side: '', amt: '0' };
            setValue(focus, DRUMS[focus].indexOf(slot[focus]) + (event.key === 'ArrowUp' ? -1 : 1), false);
        } else if (event.key === 'Tab') {
            selectSlot((active + 1) % round.slots);
        } else if (event.key === 'Enter') {
            ship();
        } else return;
        event.preventDefault();
    };
    slotsEl.addEventListener('click', onSlots);
    shipButton.addEventListener('click', onShip);
    document.addEventListener('keydown', onKey);

    api.test?.({
        current: () => (round && !round.done && !ended ? { answer: round.answer } : null),
        // Dials one class into a slot, a drum at a time.
        dial(index, token) {
            if (!live()) return;
            if (index !== active) selectSlot(index);
            const part = parse(token);
            for (const key of DRUM_KEYS) setValue(key, DRUMS[key].indexOf(part[key]), false);
        },
        ship: () => ship()
    });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && exact >= rounds.length - 1 ? 3 : survived ? 2 : exact >= 5 ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Approved', `${exact} / ${rounds.length}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Rule', 'pixels ÷ 4 = the number'], ['Stars', `finish: 2 · ${rounds.length - 1} approved: 3`]],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
        scrollers.forEach(stop => stop());
        holder.remove();
        timers.length = 0;
    };

    const done = new Promise(resolve => {
        finished = resolve;
    });
    updateStats();
    await shell.countdown();
    if (shell.destroyed) return done;
    nextRound();

    api.loop(dt => {
        for (let index = timers.length - 1; index >= 0; index--) {
            timers[index].left -= dt;
            if (timers[index].left <= 0) timers.splice(index, 1)[0].fn();
        }
        if (!round || round.done || ended) return;
        round.left -= dt;
        if (round.left < 4) {
            round.tick -= dt;
            if (round.tick <= 0) {
                round.tick = 0.45;
                sfx.step();
            }
        }
        drawLight();
        if (round.left <= 0) ship(true);
    });
    return done;
}

export async function bot(hooks) {
    const current = hooks.current();
    if (!current) return;
    current.answer.forEach((token, index) => hooks.dial(index, token));
    hooks.ship();
}
