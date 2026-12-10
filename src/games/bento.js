// Bento Box: the tray is a real CSS grid. The chef calls a dish and its classes (col-span-2 row-span-2,
// col-start-4, or nothing at all); drag across the tray to draw the cells it will cover, then serve.
// The dish is then dropped into the grid for real and the browser places it. Later dishes depend on the earlier
// ones, so the game is grid auto-placement: where the cursor is, what a span needs, what a start line pins.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, tokensOf } from '../core/tw.js';
import { BENTOS, QUIPS } from '../../data/bento.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const COLS = { 3: 'grid-cols-3', 4: 'grid-cols-4' };
const ROWS = { 2: 'grid-rows-2', 3: 'grid-rows-3' };
const TINTS = ['bg-rose-500/85', 'bg-amber-500/85', 'bg-emerald-500/85', 'bg-sky-500/85', 'bg-violet-500/85'];
const pick = list => list[Math.floor(Math.random() * list.length)];

export default async function bento(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const steps = BENTOS.flatMap((box, boxIndex) => box.dishes.map((dish, dishIndex) => ({ box, boxIndex, dishIndex, dish })));

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-2.5 pb-3 backdrop-blur">
    <div class="flex items-center justify-between gap-2 text-xs font-bold"><span data-round class="font-mono text-slate-400"></span><code data-box class="font-mono text-neon-violet"></code></div>
    <div class="mt-2 flex items-center gap-3">
      <span data-emoji class="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 text-3xl"></span>
      <div class="min-w-0 flex-1"><p data-name class="text-xs font-semibold tracking-wide text-slate-400 uppercase"></p><code data-cls class="block font-mono text-lg leading-tight font-black text-white sm:text-2xl"></code></div>
      <img data-chef src="/art/cameo-cat.webp" alt="Chef Maneki" draggable="false" class="-my-3 size-16 shrink-0 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]">
    </div>
    <div class="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div data-light class="h-full w-full origin-left rounded-full bg-neon-violet shadow-[0_0_14px_rgba(164,139,255,0.9)]"></div></div>
  </div>
  <div class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-black/55 ring-1 ring-white/15">
    <div class="grid min-h-0 flex-1 place-items-center p-3">
      <div data-tray class="relative aspect-4/3 max-h-full w-full max-w-md touch-none rounded-2xl bg-[#2a1a12] p-2 shadow-[inset_0_0_0_3px_#5b3a26,0_10px_30px_rgba(0,0,0,0.6)]">
        <div data-cells class="absolute inset-2 grid gap-1.5"></div>
        <div data-grid class="pointer-events-none absolute inset-2 grid gap-1.5"></div>
      </div>
    </div>
    <p data-info class="flex min-h-20 items-center border-t border-white/10 bg-void-900/70 px-4 py-2 text-sm leading-snug text-slate-200"></p>
  </div>
  <button data-serve class="flex h-14 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-neon-violet font-display text-lg font-black tracking-wide text-void-950 outline-0 transition-transform duration-100 active:scale-[0.97] disabled:opacity-40">SERVE <kbd class="rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const tray = $('[data-tray]');
    const cellsEl = $('[data-cells]');
    const gridEl = $('[data-grid]');
    const infoEl = $('[data-info]');
    const light = $('[data-light]');
    const serveButton = $('[data-serve]');
    const { holder } = await precompile([...new Set([...Object.values(COLS), ...Object.values(ROWS), ...TINTS, 'aspect-4/3', ...BENTOS.flatMap(box => box.dishes.flatMap(dish => tokensOf(dish[2])))])]);

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let right = 0;
    let stepIndex = -1;
    let step = null;
    let round = null;
    let drawn = null;     // { c1, r1, c2, r2 } in cells, inclusive
    let drag = null;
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

    // The cells a real dish covers: every cell whose centre is inside it.
    function cellsOf(node) {
        const rect = node.getBoundingClientRect();
        const hit = [...cellsEl.children].filter(cell => {
            const box = cell.getBoundingClientRect();
            const x = box.left + box.width / 2;
            const y = box.top + box.height / 2;
            return x > rect.left && x < rect.right && y > rect.top && y < rect.bottom;
        }).map(cell => ({ c: Number(cell.dataset.c), r: Number(cell.dataset.r) }));
        if (!hit.length) return null;
        return { c1: Math.min(...hit.map(cell => cell.c)), r1: Math.min(...hit.map(cell => cell.r)), c2: Math.max(...hit.map(cell => cell.c)), r2: Math.max(...hit.map(cell => cell.r)) };
    }
    const same = (a, b) => a && b && a.c1 === b.c1 && a.r1 === b.r1 && a.c2 === b.c2 && a.r2 === b.r2;
    const words = area => (area ? `column${area.c1 === area.c2 ? ` ${area.c1}` : `s ${area.c1}-${area.c2}`}, row${area.r1 === area.r2 ? ` ${area.r1}` : `s ${area.r1}-${area.r2}`}` : 'nothing');

    function draw() {
        for (const cell of cellsEl.children) {
            const c = Number(cell.dataset.c);
            const r = Number(cell.dataset.r);
            const on = drawn && c >= drawn.c1 && c <= drawn.c2 && r >= drawn.r1 && r <= drawn.r2;
            cell.style.background = on ? 'rgba(164,139,255,0.45)' : '';
            cell.style.boxShadow = on ? 'inset 0 0 0 2px #a48bff' : '';
        }
        serveButton.disabled = !drawn || !live();
    }

    function nextStep() {
        if (ended) return;
        stepIndex++;
        if (stepIndex >= steps.length || lives <= 0) return finish();
        step = steps[stepIndex];
        const { box, dish, dishIndex } = step;
        if (dishIndex === 0) {
            const layout = `${COLS[box.cols]} ${ROWS[box.rows]}`;
            cellsEl.className = `absolute inset-2 grid gap-1.5 ${layout}`;
            gridEl.className = `pointer-events-none absolute inset-2 grid gap-1.5 ${layout}`;
            cellsEl.innerHTML = Array.from({ length: box.cols * box.rows }, (_, index) => `<button data-c="${index % box.cols + 1}" data-r="${Math.floor(index / box.cols) + 1}" aria-label="Cell" class="rounded-lg bg-black/35 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] outline-0"></button>`).join('');
            gridEl.innerHTML = '';
            tray.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
        }
        // The dish goes into the real grid now, unseen: the browser has already decided where it lands.
        gridEl.insertAdjacentHTML('beforeend', `<div data-dish class="invisible grid min-h-0 min-w-0 place-items-center rounded-lg text-3xl shadow-[inset_0_0_0_2px_rgba(255,255,255,0.35)] ${TINTS[dishIndex % TINTS.length]} ${dish[2]}"><span>${dish[0]}</span></div>`);
        round = { done: false, total: box.time + (firstPlay ? 8 : 0), node: gridEl.lastElementChild };
        round.left = round.total;
        round.truth = cellsOf(round.node);
        drawn = null;
        $('[data-round]').textContent = `${box.name} · dish ${dishIndex + 1}/${box.dishes.length}`;
        $('[data-box]').textContent = `${COLS[box.cols]} ${ROWS[box.rows]}`;
        $('[data-emoji]').innerHTML = dish[0];
        $('[data-name]').textContent = `Chef Maneki calls: ${dish[1]}`;
        $('[data-chef]').animate([{ transform: 'rotate(-14deg) scale(1.15)' }, { transform: 'none' }], { duration: 350, easing: 'ease-out' });
        $('[data-cls]').innerHTML = dish[2] ? esc(dish[2]) : '<span class="text-slate-400">no class</span>';
        info(stepIndex === 0 ? 'Drag across the tray to draw the cells this dish will cover, then serve.' : 'Where does it land? The dishes already in the box count.');
        draw();
        updateStats();
        sfx.whoosh();
    }

    function serve(late = false) {
        if (!round || round.done || ended || (shell.paused && !late) || (!drawn && !late)) return;
        round.done = true;
        drag = null;
        const { dish, box } = step;
        const ok = !late && same(drawn, round.truth);
        round.node.classList.remove('invisible');
        round.node.animate([{ transform: 'scale(0.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.5,.4,1)' });
        if (ok) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            right++;
            const gained = Math.round(120 + 80 * Math.max(0, round.left / round.total)) + Math.min(streak - 1, 6) * 20;
            score += gained;
            const { x, y } = fx.center(round.node);
            fx.burst(x, y, { count: 28, colors: ['#a48bff', '#ffd24a', '#ffffff'] });
            fx.text(x, y - 30, `+${gained}`, '#b6ff4a', 26, 0.9);
            sfx.hit(Math.min(streak, 7));
            shell.bump('score');
            info(`<b class="text-neon-lime">Right.</b> ${esc(dish[3])} <span class="text-slate-500">${esc(pick(QUIPS.right))}</span>`);
            drawn = null;
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(tray, 9);
            $('[data-chef]').animate([{ transform: 'none' }, { transform: 'rotate(180deg)', offset: 0.3 }, { transform: 'rotate(180deg)', offset: 0.8 }, { transform: 'none' }], { duration: 1600 });
            shell.bump('lives');
            review.push({ q: `${box.name} (${COLS[box.cols]}): where does ${dish[1]} land with ${dish[2] || 'no class'}?`, a: words(round.truth), note: `You drew ${words(drawn)}. ${dish[3]}` });
            info(`<b class="text-neon-pink">${late ? 'Too slow.' : 'Not there.'}</b> It took ${esc(words(round.truth))}. ${esc(dish[3])}`);
        }
        draw();
        updateStats();
        after(ok ? 2.2 : 4.6, nextStep);
    }

    // ---- drawing: press on a cell, drag to another, the rectangle between them is the call
    const cellAt = event => {
        const node = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('[data-c]');
        return node && cellsEl.contains(node) ? { c: Number(node.dataset.c), r: Number(node.dataset.r) } : null;
    };
    const span = (a, b) => ({ c1: Math.min(a.c, b.c), r1: Math.min(a.r, b.r), c2: Math.max(a.c, b.c), r2: Math.max(a.r, b.r) });
    function setArea(area) {
        if (!live()) return;
        drawn = area;
        draw();
    }
    const onDown = event => {
        if (!live()) return;
        const cell = cellAt(event);
        if (!cell) return;
        event.preventDefault();
        drag = cell;
        sfx.click();
        setArea(span(cell, cell));
    };
    const onMove = event => {
        if (!drag || !live()) return;
        const cell = cellAt(event);
        if (cell) setArea(span(drag, cell));
    };
    const onUp = () => {
        drag = null;
    };
    const onServe = event => {
        event.preventDefault();
        serve();
    };
    const onKey = event => {
        if (event.key !== 'Enter' || !live()) return;
        event.preventDefault();
        serve();
    };
    cellsEl.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    serveButton.addEventListener('click', onServe);
    document.addEventListener('keydown', onKey);

    api.test?.({ state: () => (live() ? { truth: round.truth, drawn } : null), setArea, serve: () => serve() });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && right >= steps.length - 1 ? 3 : survived ? 2 : right >= Math.ceil(steps.length * 0.55) ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Dishes placed', `${right} / ${steps.length}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Rule', 'the flow only moves forward'], ['Stars', `finish: 2 · ${steps.length - 1} right: 3`]],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        holder.remove();
        timers.length = 0;
    };

    const done = new Promise(resolve => {
        finished = resolve;
    });
    updateStats();
    await shell.countdown();
    if (shell.destroyed) return done;
    nextStep();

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
        if (round.left <= 0) serve(true);
    });
    return done;
}

// Draws the area the browser gave the dish, then serves.
export async function bot(hooks) {
    const state = hooks.state();
    if (!state?.truth) return;
    hooks.setArea(state.truth);
    hooks.serve();
}
