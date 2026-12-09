// Chain Forge: an order in plain words, a tray of links. Tap links to forge the class left to right
// (variants in any order, the utility last), then strike. A correct forge opens a live preview with one switch
// per condition: the class only applies when every stacked variant is true.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { ORDERS, PLAN, VARIANTS, UTILITIES } from '../../data/chain.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'time', label: 'Time' }] };

const MAX_LINKS = 5;
const MISS_COST = 4;
const isVariant = text => text.endsWith(':');
const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};
const clock = seconds => `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.ceil(Math.max(0, seconds)) % 60).padStart(2, '0')}`;
const VARIANT_CHIP = 'border-neon-cyan/60 bg-neon-cyan/10 text-neon-cyan';
const UTILITY_CHIP = 'border-neon-pink/60 bg-neon-pink/10 text-neon-pink';
const structOf = order => order.variants.filter(variant => VARIANTS[variant].kind === 'struct');
const condsOf = order => order.variants.filter(variant => VARIANTS[variant].kind !== 'struct');
const appliedClass = order => `${structOf(order).join('')}${order.utility}`;
const answerOf = order => `${order.variants.join('')}${order.utility}`;

export default async function chain(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const orders = PLAN.flatMap(([tier, count]) => shuffle(ORDERS.filter(order => order.tier === tier)).slice(0, count));
    const totalTime = firstPlay ? 180 : 150; // the clock only runs while forging, not while a preview is open

    shell.body.innerHTML = `
<div data-root class="mx-auto flex h-full max-w-2xl flex-col gap-2 overflow-hidden p-3 sm:justify-center sm:gap-3 sm:p-5">
  <div class="h-1.5 shrink-0 overflow-hidden rounded-full bg-white/10"><div data-timebar class="h-full w-full origin-left rounded-full bg-neon-cyan"></div></div>
  <div class="rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2.5 backdrop-blur">
    <p data-count class="text-xs font-bold tracking-[0.2em] text-neon-cyan uppercase">Order</p>
    <p data-text class="mt-0.5 text-lg leading-snug font-bold text-white sm:text-2xl">Get ready...</p>
  </div>
  <div data-anvil class="relative rounded-2xl border-2 border-neon-gold/50 bg-black/60 p-2 shadow-[inset_0_0_30px_rgba(255,160,40,0.14),0_0_24px_rgba(255,160,40,0.12)]">
    <div data-bar class="flex min-h-12 flex-wrap items-center gap-y-1"></div>
    <p data-out class="mt-1 truncate px-1 font-mono text-xs text-slate-400 sm:text-sm">class=""</p>
  </div>
  <p data-msg class="flex min-h-10 items-center justify-center px-1 text-center text-sm leading-snug text-slate-300"></p>
  <div data-panel class="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-void-900/80 p-2.5 backdrop-blur sm:min-h-64 sm:flex-none sm:p-4"></div>
  <div data-actions class="flex shrink-0 gap-2"></div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const anvilEl = $('[data-anvil]');
    const barEl = $('[data-bar]');
    const outEl = $('[data-out]');
    const msgEl = $('[data-msg]');
    const panelEl = $('[data-panel]');
    const actionsEl = $('[data-actions]');

    const { holder } = await precompile([...new Set(ORDERS.flatMap(order => [order.utility, appliedClass(order), order.preview.base].filter(Boolean)))]);

    let index = -1;
    let order = null;
    let chips = [];
    let links = [];
    let attempts = 0;
    let phase = 'idle';
    let timeLeft = totalTime;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let forged = 0;
    let firstStrike = 0;
    let finished = null;
    let switches = [];
    const review = [];

    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}`);
        shell.stat('time', `<span class="${timeLeft < 20 ? 'text-neon-pink' : ''}">${clock(timeLeft)}</span>`);
        const bar = $('[data-timebar]');
        bar.style.transform = `scaleX(${Math.max(0, timeLeft / totalTime)})`;
        bar.style.background = timeLeft < 20 ? '#ff4fd8' : '';
    };
    const msg = html => {
        msgEl.innerHTML = html ? `<span class="animate-rise">${html}</span>` : '';
    };

    function renderBar() {
        barEl.innerHTML = links.length
            ? links.map((chipIndex, position) => `<button data-link="${position}" aria-label="Remove ${esc(chips[chipIndex].text)}" class="animate-pop ${position ? '-ml-1.5' : ''} min-h-11 rounded-full border-2 px-3.5 font-mono text-sm font-bold shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-base ${isVariant(chips[chipIndex].text) ? 'border-neon-cyan bg-[#0c2c38] text-neon-cyan' : 'border-neon-pink bg-[#3a1034] text-neon-pink'}">${esc(chips[chipIndex].text)}</button>`).join('')
            : '<span class="px-2 text-sm text-slate-400">Tap links below to forge the class, left to right.</span>';
        outEl.innerHTML = `class="<span class="font-bold text-white">${esc(links.map(chipIndex => chips[chipIndex].text).join(''))}</span>"`;
    }

    function renderTray() {
        panelEl.innerHTML = `
<div class="flex min-h-full flex-col justify-center">
<div class="flex flex-wrap justify-center gap-2.5">${chips.map((chip, chipIndex) => `<button data-chip="${chipIndex}" ${chip.used ? 'disabled' : ''} class="relative min-h-14 rounded-xl border-2 px-4 font-mono text-base font-bold transition active:scale-95 sm:text-lg ${isVariant(chip.text) ? VARIANT_CHIP : UTILITY_CHIP} ${chip.used ? 'opacity-20' : ''}">${esc(chip.text)}<kbd class="absolute -top-1.5 -right-1 rounded bg-void-700 px-1 text-xs text-slate-300">${chipIndex + 1}</kbd></button>`).join('')}</div>
<p class="mt-4 text-center text-xs text-slate-400 sm:text-sm"><span class="font-bold text-neon-cyan">when:</span> variants end with a colon &middot; <span class="font-bold text-neon-pink">what</span> is the utility, and it goes last</p>
</div>`;
    }

    function renderActions() {
        if (phase !== 'preview') {
            actionsEl.innerHTML = `
<button data-undo aria-label="Remove the last link" class="grid h-14 w-16 shrink-0 place-items-center rounded-2xl border border-white/15 bg-void-900/80 text-xl text-slate-200 backdrop-blur active:scale-95">&#9003;</button>
<button data-strike class="h-14 flex-1 rounded-2xl bg-linear-to-b from-neon-gold to-amber-500 text-xl font-black tracking-wide text-void-950 shadow-[0_0_26px_rgba(255,190,60,0.45)] transition active:scale-95">&#128296; STRIKE<kbd class="ml-2 rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>`;
        } else {
            actionsEl.innerHTML = `<button data-next class="animate-glow h-14 flex-1 rounded-2xl bg-neon-cyan text-lg font-black text-void-950 shadow-[0_0_26px_rgba(94,242,255,0.45)] active:scale-95">${index + 1 >= orders.length ? 'Finish' : 'Next order'} &rarr;<kbd class="ml-2 rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>`;
        }
    }

    function startOrder() {
        index++;
        if (index >= orders.length) return finish();
        order = orders[index];
        chips = shuffle([...order.variants, order.utility, ...order.decoys]).map(text => ({ text, used: false }));
        links = [];
        attempts = 0;
        phase = 'forge';
        const count = order.variants.length;
        $('[data-count]').textContent = `Order ${index + 1} of ${orders.length} · ${count === 1 ? 'one variant' : count === 2 ? 'two variants stacked' : 'three variants stacked'}`;
        const textEl = $('[data-text]');
        textEl.textContent = order.text;
        textEl.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
        msg(index === 0 ? 'Read the order. Forge the conditions first, then what to do.' : '');
        renderBar();
        renderTray();
        renderActions();
        updateStats();
    }

    // Tap a tray link (by position or by its text). Also what the bot calls.
    function tap(which) {
        if (phase !== 'forge' || shell.paused || shell.over) return;
        const chipIndex = typeof which === 'number' ? which : chips.findIndex(chip => chip.text === which && !chip.used);
        const chip = chips[chipIndex];
        if (!chip || chip.used) return;
        if (links.length >= MAX_LINKS) {
            sfx.miss();
            fx.shake(anvilEl, 5);
            return msg('<span class="text-neon-gold">The bar is full. Tap a link on it to take it off.</span>');
        }
        chip.used = true;
        links.push(chipIndex);
        sfx.key();
        renderBar();
        renderTray();
    }

    function removeAt(position) {
        if (phase !== 'forge' || shell.paused || shell.over || position < 0 || position >= links.length) return;
        chips[links[position]].used = false;
        links.splice(position, 1);
        sfx.click();
        renderBar();
        renderTray();
    }

    function judge(texts) {
        const body = texts.slice(0, -1);
        const last = texts.at(-1);
        if (body.some(text => !isVariant(text))) return 'A utility sits in the middle. The utility is always the <b>last</b> link.';
        if (isVariant(last)) return 'It ends with a variant. Variants say <b>when</b>; finish with <b>what</b> to do.';
        const missing = order.variants.filter(variant => !body.includes(variant)).length;
        const extra = body.filter(variant => !order.variants.includes(variant)).length;
        const parts = [];
        if (last !== order.utility) parts.push('the utility is not the one the order asks for');
        if (missing) parts.push(`${missing} condition${missing === 1 ? ' is' : 's are'} missing`);
        if (extra) parts.push(`${extra} variant link${extra === 1 ? '' : 's'} the order never asked for`);
        return parts.length ? `Not yet: ${parts.join(', ')}.` : '';
    }

    function strike() {
        if (phase !== 'forge' || shell.paused || shell.over) return;
        if (!links.length) {
            fx.shake(anvilEl, 5);
            return msg('<span class="text-neon-gold">Nothing on the anvil yet. Tap some links first.</span>');
        }
        const texts = links.map(chipIndex => chips[chipIndex].text);
        const problem = judge(texts);
        const { x, y } = fx.center(anvilEl);
        if (!problem) {
            forged++;
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            if (!attempts) firstStrike++;
            const gained = 100 * texts.length + 25 * streak + (attempts ? 0 : 50);
            score += gained;
            sfx.hit(streak);
            sfx.boom?.();
            fx.burst(x, y, { count: 55, colors: ['#ffd24a', '#ff9b3d', '#ffffff', '#5ef2ff'], speed: 420, gravity: 500 });
            fx.text(x, y - 46, `+${gained}`, '#ffd24a', 28, 1);
            shell.bump('score');
            shell.bump('streak');
            if (attempts) review.push({ q: order.text, a: answerOf(order), note: 'Forged on the second strike.' });
            return preview(true, texts.join(''));
        }
        attempts++;
        streak = 0;
        timeLeft = Math.max(1, timeLeft - MISS_COST);
        sfx.miss();
        fx.shake(anvilEl, 9);
        fx.text(x, y - 40, `-${MISS_COST}s`, '#ff4fd8', 24, 0.9);
        shell.bump('time');
        updateStats();
        if (attempts >= 2) {
            review.push({ q: order.text, a: answerOf(order), note: `${order.variants.map(variant => `${variant} ${VARIANTS[variant].when}`).join(', ')}. You struck ${texts.join('')}.` });
            return preview(false, answerOf(order));
        }
        msg(`<span class="text-neon-pink">${problem}</span> <span class="text-slate-400">One more strike.</span>`);
    }

    // After a forge: the class on a real element, with a switch for every condition.
    function preview(ok, text) {
        phase = 'preview';
        const conds = condsOf(order);
        const applied = appliedClass(order);
        barEl.innerHTML = `<code class="animate-pop block w-full px-2 py-1.5 text-center font-mono text-lg font-black break-all ${ok ? 'text-neon-lime drop-shadow-[0_0_12px_rgba(182,255,74,0.6)]' : 'text-neon-gold'} sm:text-2xl">${esc(text)}</code>`;
        outEl.innerHTML = ok ? '<span class="font-bold text-neon-lime">Forged.</span> Now try it below.' : '<span class="font-bold text-neon-gold">The answer.</span> See how it behaves below.';
        msg(ok ? '' : '<span class="text-neon-gold">Two strikes: here is the chain. Study it, then move on.</span>');
        const scene = order.preview.scene === 'list'
            ? `<div class="w-56 overflow-hidden rounded-xl border border-white/20 bg-black/70 text-sm text-slate-100">${[1, 2, 3, 4].map(n => `<div data-el class="px-4 py-1.5 ${order.preview.base}">Row ${n}</div>`).join('')}</div>`
            : `<button data-el type="button" class="rounded-xl px-6 py-3 text-base font-bold ${order.preview.base}">${esc(order.preview.label)}</button>`;
        switches = conds.map(variant => ({ variant, on: false }));
        panelEl.innerHTML = `
<div class="flex flex-col gap-2">
  <div data-scene class="grid min-h-28 place-items-center rounded-xl border border-dashed border-white/20 bg-black/40 p-3">${scene}</div>
  ${conds.length ? `<p class="text-center text-xs text-slate-400">Flip the conditions. The class applies only when <b class="text-white">all</b> are true.</p>` : ''}
  <div data-switches class="flex flex-wrap gap-1.5"></div>
  <p data-status class="text-center text-sm font-bold"></p>
  <ul class="space-y-1 rounded-xl bg-black/40 px-3 py-2 font-mono text-xs leading-snug sm:text-sm">
    ${order.variants.map(variant => `<li><b class="text-neon-cyan">${esc(variant)}</b> <span class="text-slate-500">&rarr;</span> <span class="text-slate-200">${esc(VARIANTS[variant].css)}</span></li>`).join('')}
    <li><b class="text-neon-pink">${esc(order.utility)}</b> <span class="text-slate-500">&rarr;</span> <span class="text-slate-200">${esc(UTILITIES[order.utility] || '')}</span></li>
  </ul>
</div>`;
        const els = [...panelEl.querySelectorAll('[data-el]')];
        const sceneEl = panelEl.querySelector('[data-scene]');
        const draw = () => {
            const all = switches.every(item => item.on);
            els.forEach(el => el.classList.toggle(applied, all));
            panelEl.querySelector('[data-switches]').innerHTML = switches.map((item, position) => `<button data-switch="${position}" aria-pressed="${item.on}" class="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-semibold whitespace-nowrap transition active:scale-95 ${item.on ? 'border-neon-lime bg-neon-lime/15 text-neon-lime' : 'border-white/20 bg-white/5 text-slate-300'}"><span class="size-3 shrink-0 rounded-full ${item.on ? 'bg-neon-lime shadow-[0_0_8px_#b6ff4a]' : 'border border-slate-400'}"></span>${esc(VARIANTS[item.variant].when)}</button>`).join('');
            panelEl.querySelector('[data-status]').innerHTML = !switches.length
                ? '<span class="text-neon-lime">Always on: the place in the page decides, no state needed.</span>'
                : all ? `<span class="text-neon-lime">All true &rarr; ${esc(order.utility)} applies</span>` : `<span class="text-slate-400">${switches.filter(item => item.on).length} of ${switches.length} true &rarr; nothing applies yet</span>`;
        };
        const set = (variant, on) => {
            const item = switches.find(entry => entry.variant === variant);
            if (!item || item.on === on || phase !== 'preview') return;
            item.on = on;
            draw();
        };
        // With a mouse, the real thing drives the switch too.
        if (matchMedia('(hover: hover)').matches && els[0]) {
            els[0].addEventListener('mouseenter', () => set('hover:', true));
            els[0].addEventListener('mouseleave', () => set('hover:', false));
            sceneEl.addEventListener('mouseenter', () => set('group-hover:', true));
            sceneEl.addEventListener('mouseleave', () => set('group-hover:', false));
        }
        panelEl.querySelector('[data-switches]').addEventListener('click', event => {
            const button = event.target.closest('[data-switch]');
            if (!button) return;
            const item = switches[Number(button.dataset.switch)];
            item.on = !item.on;
            sfx.click();
            draw();
            if (switches.every(entry => entry.on)) {
                const { x, y } = fx.center(els.find(el => el.offsetParent) || sceneEl);
                fx.burst(x, y, { count: 14, colors: ['#b6ff4a', '#ffffff'], speed: 180 });
            }
        });
        draw();
        renderActions();
        updateStats();
    }

    function next() {
        if (phase !== 'preview' || shell.paused || shell.over) return;
        sfx.whoosh();
        startOrder();
    }

    const onClick = event => {
        const chip = event.target.closest('[data-chip]');
        if (chip) return tap(Number(chip.dataset.chip));
        const link = event.target.closest('[data-link]');
        if (link) return removeAt(Number(link.dataset.link));
        if (event.target.closest('[data-strike]')) return strike();
        if (event.target.closest('[data-undo]')) return removeAt(links.length - 1);
        if (event.target.closest('[data-next]')) return next();
    };
    const onKey = event => {
        if (shell.paused || shell.over || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            if (phase === 'forge') strike();
            else next();
        } else if (event.key === 'Backspace') {
            event.preventDefault();
            removeAt(links.length - 1);
        } else if (/^[1-9]$/.test(event.key)) {
            tap(Number(event.key) - 1);
        }
    };
    shell.body.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);

    function cleanup() {
        document.removeEventListener('keydown', onKey);
        holder.remove();
    }
    shell.onCleanup = cleanup;

    api.test?.({
        state: () => ({ phase, need: order ? [...order.variants, order.utility] : [], links: links.map(chipIndex => chips[chipIndex].text) }),
        tap, strike, next
    });

    const result = new Promise(resolve => {
        finished = resolve;
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        phase = 'done';
        cleanup();
        const complete = index >= orders.length;
        if (complete) score += Math.round(Math.max(0, timeLeft)) * 5;
        // Three stars: one order lost at most, and ten forged on the first strike. One star: half of the orders.
        const stars = forged >= 11 && firstStrike >= 10 ? 3 : forged >= 9 ? 2 : forged >= 6 ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Orders forged', `${forged} / ${orders.length}`], ['First strike', `${firstStrike}`], ['Best streak', `${bestStreak}`], ['Time left', complete ? clock(timeLeft) : '0:00'], ['Star targets', '6 / 9 / 11 forged'], ['3 stars also needs', '10 first strikes']],
            review
        });
    }

    updateStats();
    renderBar();
    renderActions();
    await shell.countdown();
    if (shell.over) return result;
    startOrder();

    api.loop(dt => {
        if (phase !== 'forge') return;
        timeLeft -= dt;
        updateStats();
        if (timeLeft <= 0) {
            sfx.hurt();
            finish();
        }
    });

    return result;
}

export async function bot(hooks) {
    const state = hooks.state();
    if (state.phase === 'preview') return hooks.next();
    if (state.phase !== 'forge') return;
    const want = state.need[state.links.length];
    if (want) hooks.tap(want);
    else hooks.strike();
}
