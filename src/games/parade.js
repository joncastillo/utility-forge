// Yamaboko Parade: the floats of the Gion festival wait in the yard in the order they are written in the HTML.
// The street is a real flex container, shown as code only: its direction and wrap classes, and an order class on
// some floats. Tap the floats in the order they will stand on the street (left to right, or top to bottom).
// Then the street is drawn for real and read back by position. Nothing to aim, nothing to time: the call is right
// only if you know what order-2 does next to floats that have no order at all.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, tokensOf } from '../core/tw.js';
import { FLOATS, POOLS, QUIPS } from '../../data/parade.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const READ = { row: 'left to right', col: 'top to bottom', wrap: 'row by row: left to right, then the next row down' };
const pick = list => list[Math.floor(Math.random() * list.length)];
const floatHtml = (index, extra = '') => `<div data-float="${index}" class="grid h-11 w-14 shrink-0 place-items-center rounded-lg text-xs font-black text-white shadow-[0_0_14px_rgba(255,255,255,0.15)] ${FLOATS[index][1]} ${extra}"><span class="leading-none">&#127982;</span><span class="leading-none">${esc(FLOATS[index][0])}</span></div>`;

export default async function parade(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const rounds = POOLS.map(pick);

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-2.5 pb-3 backdrop-blur">
    <div class="flex items-center justify-between gap-2 text-xs font-bold"><span data-round class="font-mono text-slate-400"></span><span data-read class="text-neon-lime"></span></div>
    <pre data-code class="mt-2 overflow-hidden rounded-xl bg-black/50 p-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-300 sm:text-sm"></pre>
    <div class="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div data-light class="h-full w-full origin-left rounded-full bg-neon-lime shadow-[0_0_14px_rgba(182,255,74,0.9)]"></div></div>
  </div>
  <div class="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-black/50 ring-1 ring-white/15">
    <span class="absolute top-2 left-2 z-10 rounded-md bg-black/70 px-2 py-0.5 text-xs font-bold tracking-wide text-white/90">THE STREET</span>
    <img src="/art/cameo-daruma.webp" alt="Daruma-san, parade marshal" draggable="false" class="absolute top-1 right-2 z-10 size-14 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]" style="animation:marshal 1.1s ease-in-out infinite alternate;transform-origin:50% 90%"><style>@keyframes marshal{from{transform:rotate(-12deg)}to{transform:rotate(12deg)}}</style>
    <div data-stage class="grid min-h-0 flex-1 place-items-center p-3 pt-9"></div>
    <p data-info class="flex min-h-16 items-center border-t border-white/10 bg-void-900/70 px-4 py-2 text-sm leading-snug text-slate-200"></p>
  </div>
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 p-3 backdrop-blur">
    <p class="text-center text-xs font-semibold tracking-wide text-slate-400 uppercase">Your call · tap a slot to take a float back</p>
    <div data-call class="mt-2 flex min-h-11 flex-wrap justify-center gap-1.5"></div>
    <p class="mt-3 text-center text-xs font-semibold tracking-wide text-slate-400 uppercase">The yard · in written order</p>
    <div data-yard class="mt-2 flex min-h-11 flex-wrap justify-center gap-1.5"></div>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const stage = $('[data-stage]');
    const infoEl = $('[data-info]');
    const callEl = $('[data-call]');
    const yardEl = $('[data-yard]');
    const light = $('[data-light]');
    const { holder } = await precompile([...new Set([...FLOATS.flatMap(item => tokensOf(item[1])), ...POOLS.flat().flatMap(spec => [...tokensOf(spec.street), ...Object.values(spec.orders)])])]);

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let right = 0;
    let roundIndex = -1;
    let round = null;
    let call = [];
    let ended = false;
    let finished = null;
    const review = [];
    const timers = [];
    const after = (seconds, fn) => timers.push({ left: seconds, fn });
    const live = () => round && !round.done && !ended && !shell.paused && !shell.over;
    const info = html => {
        infoEl.innerHTML = `<span>${html}</span>`;
    };

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
    }

    // The street as it really renders, read back by position.
    function truth() {
        const order = [...stage.querySelectorAll('[data-float]')].map(node => ({ index: Number(node.dataset.float), rect: node.getBoundingClientRect() }));
        order.sort((a, b) => (round.read === 'row' ? a.rect.left - b.rect.left : Math.abs(a.rect.top - b.rect.top) > 4 ? a.rect.top - b.rect.top : a.rect.left - b.rect.left));
        return order.map(item => item.index);
    }

    function draw() {
        callEl.innerHTML = Array.from({ length: round.count }, (_, slot) => (call[slot] === undefined
            ? `<div class="grid h-11 w-14 place-items-center rounded-lg border-2 border-dashed border-white/20 font-mono text-sm text-slate-500">${slot + 1}</div>`
            : `<button data-slot="${slot}" class="outline-0">${floatHtml(call[slot])}</button>`)).join('');
        yardEl.innerHTML = Array.from({ length: round.count }, (_, index) => `<button data-pick="${index}" class="outline-0 ${call.includes(index) ? 'pointer-events-none opacity-20' : ''}">${floatHtml(index)}</button>`).join('');
    }

    function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= rounds.length || lives <= 0) return finish();
        round = { ...rounds[roundIndex], done: false };
        round.total = round.time + (firstPlay ? 8 : 0);
        round.left = round.total;
        call = [];
        $('[data-round]').textContent = `Parade ${roundIndex + 1}/${rounds.length}`;
        $('[data-read]').textContent = `Call it ${READ[round.read]}`;
        const lines = Array.from({ length: round.count }, (_, index) => `  &lt;${esc(FLOATS[index][0])}${round.orders[index] ? ` class="<b class="text-neon-gold">${esc(round.orders[index])}</b>"` : ''} /&gt;`);
        $('[data-code]').innerHTML = `&lt;div class="flex <b class="text-neon-cyan">${esc(round.street.replace(/ ?w-48/, ''))}</b>"&gt;\n${lines.join('\n')}\n&lt;/div&gt;`;
        // The real street is built now and kept unseen until the call is made.
        stage.innerHTML = `<div data-street class="invisible flex gap-1.5 ${round.street}">${Array.from({ length: round.count }, (_, index) => floatHtml(index, round.orders[index] || '')).join('')}</div>`;
        info('The street stays dark until you call the order.');
        draw();
        updateStats();
        sfx.whoosh();
    }

    function judge(late = false) {
        if (!round || round.done || ended) return;
        round.done = true;
        const real = truth();
        const ok = !late && real.every((index, at) => call[at] === index);
        const street = stage.querySelector('[data-street]');
        street.classList.remove('invisible');
        street.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
        const names = list => list.map(index => (index === undefined ? '?' : FLOATS[index][0])).join(', ');
        if (ok) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            right++;
            const gained = Math.round(150 + 100 * Math.max(0, round.left / round.total)) + Math.min(streak - 1, 5) * 30;
            score += gained;
            const { x, y } = fx.center(street);
            fx.burst(x, y, { count: 36, colors: ['#b6ff4a', '#ffd24a', '#ff4fd8', '#ffffff'] });
            fx.text(x, y - 34, `+${gained}`, '#b6ff4a', 28, 0.9);
            sfx.hit(Math.min(streak, 7));
            shell.bump('score');
            info(`<b class="text-neon-lime">Right.</b> ${esc(round.why)} <span class="text-slate-500">${esc(pick(QUIPS.right))}</span>`);
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(stage, 9);
            shell.bump('lives');
            review.push({ q: `flex ${round.street.replace(/ ?w-48/, '')}${Object.entries(round.orders).map(([index, cls]) => `, ${FLOATS[index][0]}: ${cls}`).join('')}`, a: names(real), note: `You called ${late && !call.length ? 'nothing' : names(Array.from({ length: round.count }, (_, at) => call[at]))}. ${round.why}` });
            info(`<b class="text-neon-pink">${late ? 'Too slow.' : 'Wrong order.'}</b> ${esc(round.why)}`);
        }
        updateStats();
        after(ok ? 2.6 : 4.6, nextRound);
    }

    // The two taps: a float from the yard joins the call, a slot gives its float back.
    function pickFloat(index) {
        if (!live() || call.includes(index) || index >= round.count) return;
        call.push(index);
        sfx.click();
        draw();
        if (call.length === round.count) judge();
    }
    function takeBack(slot) {
        if (!live() || call[slot] === undefined) return;
        call.splice(slot, 1);
        sfx.key();
        draw();
    }
    const onYard = event => {
        const node = event.target.closest('[data-pick]');
        if (node) pickFloat(Number(node.dataset.pick));
    };
    const onCall = event => {
        const node = event.target.closest('[data-slot]');
        if (node) takeBack(Number(node.dataset.slot));
    };
    const onKey = event => {
        if (!live()) return;
        if (/^[1-6]$/.test(event.key)) pickFloat(Number(event.key) - 1);
        else if (event.key === 'Backspace') takeBack(call.length - 1);
        else return;
        event.preventDefault();
    };
    yardEl.addEventListener('click', onYard);
    callEl.addEventListener('click', onCall);
    document.addEventListener('keydown', onKey);

    api.test?.({ state: () => (live() ? { real: truth(), called: call.length } : null), pickFloat });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && right >= rounds.length - 1 ? 3 : survived ? 2 : right >= 5 ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Parades called', `${right} / ${rounds.length}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Rule', 'lowest order first; no class means 0'], ['Stars', `finish: 2 · ${rounds.length - 1} right: 3`]],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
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
        const part = Math.max(0, round.left / round.total);
        light.style.transform = `scaleX(${part})`;
        light.style.backgroundColor = part < 0.3 ? '#ff4fd8' : '';
        if (round.left <= 0) judge(true);
    });
    return done;
}

// Reads the street the way the game does and taps the floats in that order.
export async function bot(hooks) {
    const state = hooks.state();
    if (state) hooks.pickFloat(state.real[state.called]);
}
