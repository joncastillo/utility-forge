// Maneki's Menu: one menu, three screens. The code shows the menu's classes; each of the three screens has a
// counter: how many dishes will sit in the top row at that width? Set all three, then open the shop.
// Each screen is a real iframe at that width with its own Tailwind compiler, so sm:, max-md:, min-[900px]: and
// the rest fire exactly as they would on that device. The game is knowing where each breakpoint starts.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { tokensOf } from '../core/tw.js';
import { createSandbox, setScene, settled, resize } from '../core/sandbox.js';
import { ROUNDS, DISHES, QUIPS } from '../../data/screens.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const SHOWN = 96;      // height of a screen on the page, px
const TINTS = ['bg-rose-500', 'bg-amber-500', 'bg-emerald-500', 'bg-sky-500', 'bg-violet-500', 'bg-pink-500'];
const pick = list => list[Math.floor(Math.random() * list.length)];
const device = width => (width < 600 ? 'Phone' : width < 1000 ? 'Tablet' : 'Laptop');

export default async function screens(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-2.5 pb-3 backdrop-blur">
    <div class="flex items-center justify-between gap-2 text-xs font-bold"><span data-round class="font-mono text-slate-400"></span><span class="text-neon-cyan">dishes in the TOP ROW</span></div>
    <pre data-code class="mt-2 overflow-hidden rounded-xl bg-black/50 p-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-300 sm:text-sm"></pre>
    <div class="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div data-light class="h-full w-full origin-left rounded-full bg-neon-cyan shadow-[0_0_14px_rgba(94,242,255,0.9)]"></div></div>
  </div>
  <div class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-black/55 ring-1 ring-white/15">
    <div class="grid min-h-0 flex-1 grid-cols-3 content-center gap-2 p-2.5 sm:gap-4 sm:p-4">
      ${[0, 1, 2].map(index => `
      <div data-dev="${index}" class="flex min-w-0 flex-col items-center gap-2 rounded-xl border border-white/10 bg-void-900/70 p-1.5">
        <p class="text-center text-xs leading-tight font-bold text-slate-300"><span data-name></span><br><span data-px class="font-mono text-base font-black text-white"></span></p>
        <div data-screen class="relative w-full overflow-hidden rounded-md bg-slate-900 ring-2 ring-white/25" style="height:${SHOWN}px">
          <div data-frame class="pointer-events-none absolute top-0 left-0 origin-top-left"></div>
          <div data-curtain class="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,#1b1b3a_0_8px,#14142c_8px_16px)] font-mono text-3xl font-black text-white/40 transition-opacity duration-300">?</div>
        </div>
        <div class="flex w-full items-center justify-between">
          <button data-step="-1" aria-label="One fewer" class="grid size-10 shrink-0 place-items-center rounded-lg border border-white/20 bg-white/5 text-xl font-black outline-0 active:scale-90">&minus;</button>
          <span data-n class="font-mono text-2xl font-black tabular-nums">1</span>
          <button data-step="1" aria-label="One more" class="grid size-10 shrink-0 place-items-center rounded-lg border border-white/20 bg-white/5 text-xl font-black outline-0 active:scale-90">+</button>
        </div>
      </div>`).join('')}
    </div>
    <div class="flex min-h-24 items-center gap-2 border-t border-white/10 bg-void-900/70 px-3 py-2">
      <img data-chef src="/art/cameo-cat.webp" alt="Chef Maneki" draggable="false" class="size-14 shrink-0 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]">
      <p data-info class="min-w-0 flex-1 text-sm leading-snug text-slate-200"></p>
    </div>
  </div>
  <button data-serve class="flex h-14 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-neon-cyan font-display text-lg font-black tracking-wide text-void-950 outline-0 transition-transform duration-100 active:scale-[0.97] disabled:opacity-40">OPEN THE SHOP <kbd class="rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const devs = [...shell.body.querySelectorAll('[data-dev]')];
    const infoEl = $('[data-info]');
    const light = $('[data-light]');
    const serveButton = $('[data-serve]');
    const chef = $('[data-chef]');
    const boxes = devs.map(dev => createSandbox(dev.querySelector('[data-frame]'), { w: 390, h: 400 }));
    await Promise.all(boxes.map(box => box.ready));

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let right = 0;
    let roundIndex = -1;
    let round = null;
    let ended = false;
    let finished = null;
    const review = [];
    const timers = [];
    const after = (seconds, fn) => timers.push({ left: seconds, fn });
    const live = () => round && round.ready && !round.done && !ended && !shell.paused && !shell.over;
    const info = html => {
        infoEl.innerHTML = html;
    };

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
    }

    const itemHtml = (spec, index) => `<li data-i class="h-20 rounded-xl text-center text-4xl leading-[5rem] ${TINTS[index]} ${spec.each || ''} ${spec.items?.[index] || ''}">${DISHES[index]}</li>`;
    const sceneOf = spec => `<div class="min-h-screen bg-slate-900 p-4"><ul class="gap-3 ${spec.box}">${Array.from({ length: spec.n }, (_, index) => itemHtml(spec, index)).join('')}</ul></div>`;
    const classesOf = spec => `${spec.box} ${spec.each || ''} ${Object.values(spec.items || {}).join(' ')}`;

    // Dishes in the top row of a real screen: the visible ones that share the smallest top edge.
    function topRow(box) {
        const tops = [...box.doc.querySelectorAll('[data-i]')].filter(node => box.win.getComputedStyle(node).display !== 'none' && node.getClientRects().length).map(node => node.getBoundingClientRect().top);
        const first = Math.min(...tops);
        return tops.filter(top => Math.abs(top - first) < 2).length;
    }

    function drawCounts() {
        devs.forEach((dev, index) => {
            dev.querySelector('[data-n]').textContent = round.call[index];
        });
        serveButton.disabled = !live();
    }

    async function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= ROUNDS.length || lives <= 0) return finish();
        const spec = ROUNDS[roundIndex];
        round = { spec, done: false, ready: false, call: [1, 1, 1], truth: null, total: spec.time + (firstPlay ? 8 : 0) };
        round.left = round.total;
        $('[data-round]').textContent = `Menu ${roundIndex + 1}/${ROUNDS.length}`;
        const lines = Object.entries(spec.items || {}).map(([index, cls]) => `  &lt;li class="<b class="text-neon-gold">${esc(cls)}</b>"&gt; <span class="text-slate-500">dish ${Number(index) + 1}</span>`);
        $('[data-code]').innerHTML = `&lt;ul class="<b class="text-neon-cyan">${esc(spec.box)}</b>"&gt;\n  &lt;li${spec.each ? ` class="${esc(spec.each)}"` : ''}&gt; <span class="text-slate-500">&times; ${spec.n} dishes</span>${lines.length ? `\n${lines.join('\n')}` : ''}\n&lt;/ul&gt;`;
        devs.forEach((dev, index) => {
            const width = spec.screens[index];
            const scale = dev.querySelector('[data-screen]').clientWidth / width;
            dev.querySelector('[data-name]').textContent = device(width);
            dev.querySelector('[data-px]').textContent = `${width}px`;
            dev.querySelector('[data-frame]').style.transform = `scale(${scale})`;
            dev.querySelector('[data-curtain]').style.opacity = '1';
            dev.querySelector('[data-n]').className = 'font-mono text-2xl font-black tabular-nums';
            resize(boxes[index], { w: width, h: Math.ceil(SHOWN / scale) });
            setScene(boxes[index], sceneOf(spec));
        });
        info(roundIndex === 0 ? 'Set the counter under each screen: how many dishes in its top row? Then open the shop.' : 'Same menu, three widths. Which prefix is in charge on each?');
        drawCounts();
        updateStats();
        sfx.whoosh();
        const mine = round;
        await Promise.all(boxes.map(box => settled(box, classesOf(spec), 1500)));
        if (mine !== round || ended) return;
        round.truth = boxes.map(topRow);
        round.ready = true;
        drawCounts();
    }

    function step(index, by) {
        if (!live()) return;
        round.call[index] = Math.max(0, Math.min(6, round.call[index] + by));
        sfx.click();
        drawCounts();
    }

    function serve(late = false) {
        if (!round || round.done || !round.ready || ended || (shell.paused && !late)) return;
        round.done = true;
        const { spec } = round;
        const hits = round.truth.map((count, index) => !late && count === round.call[index]);
        const ok = hits.every(Boolean);
        devs.forEach((dev, index) => {
            dev.querySelector('[data-curtain]').style.opacity = '0';
            const n = dev.querySelector('[data-n]');
            n.className = `font-mono text-2xl font-black tabular-nums ${hits[index] ? 'text-neon-lime' : 'text-neon-pink'}`;
            n.textContent = hits[index] ? `${round.truth[index]}` : `${late ? '-' : round.call[index]}→${round.truth[index]}`;
        });
        if (ok) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            right++;
            const gained = Math.round(150 + 100 * Math.max(0, round.left / round.total)) + Math.min(streak - 1, 6) * 20;
            score += gained;
            const { x, y } = fx.center(devs[1]);
            fx.burst(x, y, { count: 30, colors: ['#5ef2ff', '#ffd24a', '#ffffff'] });
            fx.text(x, y - 40, `+${gained}`, '#b6ff4a', 26, 0.9);
            sfx.hit(Math.min(streak, 7));
            shell.bump('score');
            chef.animate([{ transform: 'rotate(-14deg) scale(1.2)' }, { transform: 'none' }], { duration: 350 });
            info(`<b class="text-neon-lime">Right.</b> ${esc(spec.why)} <span class="text-slate-500">${esc(pick(QUIPS.right))}</span>`);
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(devs[hits.indexOf(false)], 8);
            shell.bump('lives');
            chef.animate([{ transform: 'none' }, { transform: 'rotate(180deg)', offset: 0.3 }, { transform: 'rotate(180deg)', offset: 0.8 }, { transform: 'none' }], { duration: 1600 });
            review.push({ q: `${spec.box}${Object.values(spec.items || {}).map(cls => ` · ${cls}`).join('')} at ${spec.screens.join(' / ')}px`, a: round.truth.join(' / '), note: `You said ${late ? 'nothing in time' : round.call.join(' / ')}. ${spec.why}` });
            info(`<b class="text-neon-pink">${late ? 'Too slow.' : 'Not quite.'}</b> ${esc(spec.why)}`);
        }
        serveButton.disabled = true;
        updateStats();
        after(ok ? 3 : 6.5, nextRound);
    }

    const onClick = event => {
        const button = event.target.closest('[data-step]');
        if (button) step(Number(button.closest('[data-dev]').dataset.dev), Number(button.dataset.step));
        else if (event.target.closest('[data-serve]')) serve();
    };
    const onKey = event => {
        if (event.key !== 'Enter' || !live()) return;
        event.preventDefault();
        serve();
    };
    shell.body.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);

    api.test?.({
        state: () => (live() ? { truth: round.truth, call: round.call } : null),
        set(index, count) {
            if (!live()) return;
            round.call[index] = count;
            drawCounts();
        },
        serve: () => serve()
    });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && right >= ROUNDS.length - 1 ? 3 : survived ? 2 : right >= Math.ceil(ROUNDS.length * 0.5) ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Menus right', `${right} / ${ROUNDS.length}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Rule', 'a prefix means "from this width up"'], ['Stars', `finish: 2 · ${ROUNDS.length - 1} right: 3`]],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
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
        if (!round || round.done || !round.ready || ended) return;
        round.left -= dt;
        const part = Math.max(0, round.left / round.total);
        light.style.transform = `scaleX(${part})`;
        light.style.backgroundColor = part < 0.3 ? '#ff4fd8' : '';
        if (round.left <= 0) serve(true);
    });
    return done;
}

// Reads the three real screens, sets the counters, opens the shop.
export async function bot(hooks) {
    const state = hooks.state();
    if (!state?.truth) return;
    state.truth.forEach((count, index) => hooks.set(index, count));
    hooks.serve();
}
