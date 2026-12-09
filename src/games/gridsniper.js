// Grid Sniper: a target region lights up on the grid. Type grid placement classes to snap your tile
// onto it before the clock runs out. Faster hits score more.
// Targets ramp: single cells, then short spans, then full spans, and from the tenth on some are given as raw CSS.
// On a touch screen the class is built from tap chips (prefixes and digits) and the clock is longer.
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, compiled, tokensOf } from '../core/tw.js';

const TILE = 'grid-tile relative z-10 rounded-xl';
const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const TOUCH_TIME = 1.6; // tapping a class together is slower than typing it on a keyboard
const CSS_FROM = 9;     // hits after which a ghost-mode run starts mixing in raw CSS prompts
const PREFIXES = ['col-start-', 'col-span-', 'row-start-', 'row-span-'];

export default async function gridsniper(shell, game, api) {
    const { cols, rows } = game;
    const learning = !api.stars(game.id);
    const touch = matchMedia('(pointer: coarse)').matches;
    shell.body.innerHTML = `
<div class="relative flex h-full flex-col bg-[radial-gradient(ellipse_at_top,#1a1450,#04040c_70%)]">
  <div class="flex flex-col gap-2 px-4 pt-3 sm:flex-row sm:items-center sm:justify-center sm:gap-6 sm:px-6 sm:pt-4">
    <div data-prompt class="min-h-12 rounded-2xl border border-neon-violet/40 bg-void-900/80 px-4 py-2.5 font-mono text-base sm:px-5 sm:text-lg"></div>
    <div class="w-full sm:w-64">
      <div class="h-2 overflow-hidden rounded-full bg-white/10"><div data-time class="h-full rounded-full bg-linear-to-r from-neon-lime to-neon-cyan" style="width:100%"></div></div>
      <p class="mt-1 text-right font-mono text-xs text-slate-400"><span data-seconds></span>s left</p>
    </div>
  </div>
  <div data-stage class="relative grid min-h-0 flex-1 place-items-center p-6">
    <div data-board class="relative" style="width: min(100%, ${cols * 110}px); aspect-ratio: ${cols * 110} / ${rows * 100};">
      <div data-lines class="pointer-events-none absolute inset-0"></div>
      <div data-cells class="absolute inset-0 grid gap-2 grid-cols-${cols} grid-rows-${rows}">${'<div class="rounded-xl border border-white/5 bg-white/[0.03]"></div>'.repeat(cols * rows)}</div>
      <div data-grid class="absolute inset-0 grid gap-2 grid-cols-${cols} grid-rows-${rows}">
        <div data-ghost class="grid-ghost rounded-xl"></div>
        <div data-tile class="${TILE}"></div>
      </div>
    </div>
  </div>
  <div class="border-t border-white/10 bg-void-900/95 px-5 py-4">
    <label class="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border-2 border-neon-violet/40 bg-black/50 px-4 py-2 focus-within:border-neon-violet">
      <span class="font-mono text-xs whitespace-nowrap text-slate-500 sm:text-sm">&lt;div class="</span>
      <input data-input class="w-full bg-transparent font-mono text-xl text-white outline-none placeholder:text-slate-600" placeholder="col-start-2 col-span-3 row-start-1 ..." spellcheck="false" autocomplete="off" autocapitalize="off">
      <span class="font-mono text-sm text-slate-500">"&gt;</span>
    </label>
    <div class="touch-only mx-auto mt-2 max-w-3xl">
      <div class="grid grid-cols-4 gap-1.5">${PREFIXES.map(prefix => `<button data-put="${prefix}" class="min-h-11 rounded-xl border border-neon-violet/50 bg-neon-violet/10 font-mono text-xs font-bold text-neon-violet active:scale-95">${prefix}</button>`).join('')}</div>
      <div class="mt-1.5 grid grid-cols-8 gap-1">${Array.from({ length: Math.max(cols, rows) }, (_, i) => `<button data-put="${i + 1}" class="min-h-11 rounded-xl border border-white/20 bg-white/5 font-mono text-lg font-bold text-white active:scale-95">${i + 1}</button>`).join('')}<button data-back aria-label="Delete" class="min-h-11 rounded-xl border border-white/20 bg-white/5 text-lg text-slate-200 active:scale-95">&#9003;</button><button data-skip aria-label="Skip this target, costs 4 seconds" class="min-h-11 rounded-xl border border-neon-pink/50 bg-neon-pink/10 text-xs font-bold text-neon-pink active:scale-95">skip</button></div>
    </div>
    <p class="mx-auto mt-2 max-w-3xl text-center text-xs text-slate-400">The numbers on the edges are <b class="text-slate-300">grid lines</b>: <code class="text-neon-violet">col-start-3</code> starts at line 3. <span class="keys-only"><kbd class="rounded bg-white/10 px-1">Tab</kbd> skips a target (costs 4 seconds).</span><span class="touch-only">Skip costs 4 seconds.</span></p>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const tile = $('[data-tile]');
    const ghost = $('[data-ghost]');
    const input = $('[data-input]');
    const prompt = $('[data-prompt]');
    const lines = $('[data-lines]');
    const cells = [...$('[data-cells]').children];

    const vocabulary = [
        ...Array.from({ length: cols + 1 }, (_, i) => `col-start-${i + 1}`), ...Array.from({ length: cols + 1 }, (_, i) => `col-end-${i + 1}`),
        ...Array.from({ length: cols }, (_, i) => `col-span-${i + 1}`), 'col-span-full',
        ...Array.from({ length: rows + 1 }, (_, i) => `row-start-${i + 1}`), ...Array.from({ length: rows + 1 }, (_, i) => `row-end-${i + 1}`),
        ...Array.from({ length: rows }, (_, i) => `row-span-${i + 1}`), 'row-span-full', `grid-cols-${cols}`, `grid-rows-${rows}`
    ];
    const { holder } = await precompile(vocabulary);

    // Numbers for the grid lines, placed in the gaps between cells.
    function drawLines() {
        const board = $('[data-board]').getBoundingClientRect();
        const first = cells[0].getBoundingClientRect();
        const xs = [];
        for (let c = 0; c < cols; c++) xs.push(cells[c].getBoundingClientRect().left - board.left);
        xs.push(cells[cols - 1].getBoundingClientRect().right - board.left);
        const ys = [];
        for (let r = 0; r < rows; r++) ys.push(cells[r * cols].getBoundingClientRect().top - board.top);
        ys.push(cells[(rows - 1) * cols].getBoundingClientRect().bottom - board.top);
        const gap = cells[1].getBoundingClientRect().left - first.right;
        const mid = (list, index) => (index === 0 ? list[0] - 2 : index === list.length - 1 ? list[index] + 2 : list[index] - gap / 2);
        lines.innerHTML = xs.map((x, i) => `<span class="absolute -top-6 -translate-x-1/2 font-mono text-xs font-bold text-neon-violet" style="left:${mid(xs, i)}px">${i + 1}</span>`).join('')
            + ys.map((y, i) => `<span class="absolute -left-6 -translate-y-1/2 font-mono text-xs font-bold text-neon-violet" style="top:${mid(ys, i)}px">${i + 1}</span>`).join('');
    }
    const resizer = new ResizeObserver(drawLines);
    resizer.observe($('[data-board]'));

    let target = null;
    let shownAt = 0;
    let elapsed = 0;
    let score = 0;
    let hits = 0;
    let streak = 0;
    const review = [];

    function newTarget() {
        let next;
        // The ramp: three single cells, three short spans, then anything the level allows.
        // Never the cell the tile already sits in, and never the same region twice in a row.
        const cap = hits < 3 ? 1 : hits < 6 ? 2 : Infinity;
        do {
            const colSpan = rand(1, Math.min(cols - 1, game.maxSpan || cols, cap));
            const rowSpan = rand(1, Math.min(rows, game.maxRowSpan || rows, cap));
            next = { colStart: rand(1, cols - colSpan + 1), colSpan, rowStart: rand(1, rows - rowSpan + 1), rowSpan };
        } while (next.colStart + next.colSpan + next.rowStart + next.rowSpan === 4 || (target && ['colStart', 'colSpan', 'rowStart', 'rowSpan'].every(key => next[key] === target[key])));
        target = next;
        // Late in a run the glowing region gives way to the CSS it stands for, half of the time.
        const mode = game.mode === 'mixed' || (game.mode === 'ghost' && hits >= CSS_FROM) ? (Math.random() < 0.5 ? 'ghost' : 'css') : game.mode;
        target.mode = mode;
        target.classes = `col-start-${target.colStart} col-span-${target.colSpan} row-start-${target.rowStart} row-span-${target.rowSpan}`;
        ghost.className = `grid-ghost rounded-xl ${target.classes} ${mode === 'css' ? 'grid-ghost-hidden' : ''}`;
        const colEnd = target.colStart + target.colSpan;
        const rowEnd = target.rowStart + target.rowSpan;
        prompt.innerHTML = mode === 'css'
            ? `<span class="text-neon-pink">grid-column</span>: <span class="text-neon-lime">${Math.random() < 0.5 ? `${target.colStart} / ${colEnd}` : `${target.colStart} / span ${target.colSpan}`}</span>; <span class="text-neon-pink">grid-row</span>: <span class="text-neon-lime">${target.rowStart} / ${rowEnd}</span>;`
            : `<span class="text-slate-300">Fill the <b class="text-neon-violet">glowing region</b></span>${learning && hits < 2 ? ` <span class="text-slate-400">(${target.classes.replace(/ (col|row)-span-1\b/g, '')})</span>` : ''}`;
        shownAt = elapsed;
        input.value = '';
        tile.className = TILE;
    }

    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('hits', `${hits}`);
        shell.stat('streak', `${streak}`);
    };
    updateStats();

    let checking = false;
    async function check() {
        if (checking || !target || shell.over) return;
        checking = true;
        await compiled(tokensOf(input.value), document, 200);
        checking = false;
        const a = tile.getBoundingClientRect();
        const b = ghost.getBoundingClientRect();
        if (Math.abs(a.left - b.left) < 1.5 && Math.abs(a.top - b.top) < 1.5 && Math.abs(a.width - b.width) < 1.5 && Math.abs(a.height - b.height) < 1.5) hit();
    }

    function hit() {
        const took = elapsed - shownAt;
        streak++;
        hits++;
        const gained = Math.round((100 + Math.max(0, 8 - took) * 30) * (1 + Math.min(streak, 10) * 0.1));
        score += gained;
        sfx.lock();
        sfx.hit(Math.min(streak, 7));
        const { x, y } = fx.center(tile);
        fx.burst(x, y, { count: 40, colors: ['#a48bff', '#5ef2ff', '#ffffff'] });
        fx.text(x, y, `+${gained}`, '#b6ff4a', 30);
        tile.animate([{ boxShadow: '0 0 0 0 rgba(182,255,74,0.9)' }, { boxShadow: '0 0 0 24px rgba(182,255,74,0)' }], { duration: 400 });
        shell.bump('score');
        updateStats();
        newTarget();
    }

    function skip() {
        if (!target || shell.over) return;
        review.push({ q: target.mode === 'css' ? prompt.textContent : 'A region you skipped', a: target.classes });
        streak = 0;
        elapsed += 4;
        sfx.miss();
        updateStats();
        newTarget();
    }

    input.addEventListener('input', () => {
        tile.className = `${TILE} ${input.value}`;
        sfx.key();
        check();
    });
    input.addEventListener('keydown', event => {
        if (event.key === 'Tab') {
            event.preventDefault();
            skip();
        }
    });
    shell.onPauseChange = paused => {
        if (!paused && !touch) input.focus();
    };
    // Touch: the class is put together from chips, so the on-screen keyboard is not needed.
    const onPut = event => {
        if (shell.paused || shell.over || !target) return;
        const put = event.target.closest('[data-put]')?.dataset.put;
        if (put) {
            const text = input.value.replace(/\S+-$/, '').replace(/^\d+$/, '').trimEnd(); // drops a prefix left unfinished
            input.value = /^\d$/.test(put) ? input.value + put : `${text}${text ? ' ' : ''}${put}`;
        } else if (event.target.closest('[data-back]')) {
            input.value = input.value.replace(/-$/.test(input.value) ? /\s*\S+$/ : /.$/, '');
        } else if (event.target.closest('[data-skip]')) {
            return skip();
        } else {
            return;
        }
        input.dispatchEvent(new Event('input'));
    };
    shell.body.addEventListener('click', onPut);

    api.test?.({ target: () => target?.classes, type: text => {
        input.value = text;
        input.dispatchEvent(new Event('input'));
    } });

    let finished = null;
    const done = new Promise(resolve => {
        finished = resolve;
    });

    await shell.countdown();
    drawLines();
    newTarget();
    if (!touch) input.focus();

    const total = (game.time || 60) * (touch ? TOUCH_TIME : 1);
    api.loop(dt => {
        elapsed += dt;
        const left = Math.max(0, total - elapsed);
        $('[data-time]').style.width = `${(left / total) * 100}%`;
        $('[data-seconds]').textContent = Math.ceil(left);
        if (left <= 0) finish();
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        input.blur();
        resizer.disconnect();
        holder.remove();
        if (target) review.push({ q: 'The last region', a: target.classes });
        const [one, two, three] = game.stars;
        const stars = hits >= three ? 3 : hits >= two ? 2 : hits >= one ? 1 : 0;
        finished({ won: stars > 0, score, stars, lines: [['Regions hit', `${hits}`], ['Star targets', `${one} / ${two} / ${three}`], ['Grid', `${cols} x ${rows}`], ['Time', `${total}s`]], review: review.slice(-6) });
    }
    shell.onCleanup = () => {
        resizer.disconnect();
        holder.remove();
    };
    return done;
}

