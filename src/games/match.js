// Neon Match: a board of lit signs, each showing the same words set with one class from a typography ladder
// (six letter spacings, six line heights...), and a tray with the classes. Pair every class with its sign: tap one,
// then the other. Nothing is hidden and nothing has to be remembered; telling tracking-wide from tracking-wider
// by eye, and knowing which name is the wider one, is the whole game. A wrong pair costs a life and says which
// way you were off.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, tokensOf } from '../core/tw.js';
import { BOARDS, LIVES } from '../../data/match.js';

export const meta = { stats: [{ id: 'pairs', label: 'Pairs' }, { id: 'lives', label: 'Lives' }, { id: 'time', label: 'Time' }] };

const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};

export default async function match(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const totalPairs = BOARDS.reduce((sum, board) => sum + board.signs.length, 0);

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-2xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-4 sm:p-6">
  <div class="flex h-[5.5rem] shrink-0 flex-col justify-center overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-4 text-center backdrop-blur">
    <p data-board class="text-xs font-bold tracking-[0.25em] text-neon-violet uppercase"></p>
    <p data-info class="mt-1 text-sm leading-snug text-slate-300 sm:text-base"></p>
  </div>
  <div data-grid class="grid min-h-0 flex-1 auto-rows-fr grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3"></div>
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 p-3 backdrop-blur">
    <p class="text-center text-xs font-semibold tracking-wide text-slate-400 uppercase">Tap a class, then the sign it styles</p>
    <div data-tray class="mt-2 flex min-h-24 flex-wrap content-center items-center justify-center gap-2"></div>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const grid = $('[data-grid]');
    const tray = $('[data-tray]');
    const { holder } = await precompile([...new Set(BOARDS.flatMap(board => [...tokensOf(board.look), ...board.signs.map(sign => sign[0])]))]);

    let boardIndex = -1;
    let board = null;
    let cards = [];        // the signs in the order they are laid out: { cls, css, matched }
    let pickedClass = null;
    let pickedCard = null;
    let found = 0;
    let lives = LIVES;
    let slips = 0;
    let streak = 0;
    let bestStreak = 0;
    let score = 0;
    let left = 0;
    let playing = false;
    let ended = false;
    let finished = null;
    const review = [];
    const timers = [];
    const after = (delay, fn) => timers.push({ left: delay, fn });

    function updateStats() {
        shell.stat('pairs', `${found}/${totalPairs}`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
        shell.stat('time', `<span class="${left <= 10 ? 'text-neon-pink' : ''}">${Math.ceil(Math.max(0, left))}s</span>`);
    }
    const info = html => {
        const node = $('[data-info]');
        node.innerHTML = html;
        node.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    };
    const cardEl = index => grid.children[index];
    const tagEl = cls => [...tray.children].find(item => item.dataset.tag === cls);

    function draw() {
        cards.forEach((card, index) => {
            const element = cardEl(index);
            element.classList.toggle('border-neon-cyan', pickedCard === index);
            element.classList.toggle('border-white/15', pickedCard !== index && !card.matched);
        });
        for (const tag of tray.children) {
            const on = tag.dataset.tag === pickedClass;
            tag.classList.toggle('bg-neon-violet', on);
            tag.classList.toggle('text-void-950', on);
            tag.classList.toggle('bg-black/40', !on);
            tag.classList.toggle('text-slate-100', !on);
        }
    }

    function deal() {
        if (ended) return;
        boardIndex++;
        if (boardIndex >= BOARDS.length) return finish();
        board = BOARDS[boardIndex];
        left = Math.round(board.seconds * (firstPlay ? 1.3 : 1));
        pickedClass = null;
        pickedCard = null;
        cards = shuffle(board.signs).map(([cls, css]) => ({ cls, css, matched: false }));
        grid.innerHTML = cards.map((card, index) => `
<button data-card="${index}" class="relative flex min-h-16 min-w-0 flex-col justify-center overflow-hidden rounded-xl border-2 border-white/15 bg-[#160f2c]/90 px-3 py-2 text-left text-white outline-0">
  <span class="block w-full min-w-0 ${board.look} ${card.cls}">${board.text}</span>
  <code data-name class="mt-1 hidden font-mono text-xs font-bold text-neon-lime"></code>
</button>`).join('');
        tray.innerHTML = shuffle(board.signs).map(([cls]) => `<button data-tag="${esc(cls)}" class="h-11 rounded-xl border border-white/20 bg-black/40 px-3 font-mono text-sm font-bold text-slate-100 outline-0 active:scale-95">${esc(cls)}</button>`).join('');
        [...grid.children].forEach((element, index) => element.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: index * 30, fill: 'backwards' }));
        $('[data-board]').textContent = `Board ${boardIndex + 1} of ${BOARDS.length} · ${board.title}`;
        info(board.ladder
            ? `Same words, ${board.signs.length} steps of <b class="text-white">${esc(board.title.toLowerCase())}</b>. Rank them by eye, then name them.`
            : 'Different jobs that look alike at a glance. Read each sign closely.');
        playing = true;
        sfx.whoosh();
        updateStats();
    }

    // A pair was proposed: a class from the tray and a sign from the board.
    function judge() {
        const cls = pickedClass;
        const index = pickedCard;
        const card = cards[index];
        pickedClass = null;
        pickedCard = null;
        if (card.cls === cls) {
            card.matched = true;
            found++;
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            const gained = 100 + Math.min(200, (streak - 1) * 40);
            score += gained;
            const element = cardEl(index);
            element.classList.remove('border-white/15', 'border-neon-cyan');
            element.classList.add('border-neon-lime', 'shadow-[0_0_18px_rgba(182,255,74,0.45)]', 'pointer-events-none');
            const name = element.querySelector('[data-name]');
            name.textContent = cls;
            name.classList.remove('hidden');
            tagEl(cls)?.remove();
            const { x, y } = fx.center(element);
            fx.burst(x, y, { count: 22, colors: ['#b6ff4a', '#5ef2ff', '#ff4fd8', '#ffffff'], speed: 240 });
            fx.text(x, y - 26, `+${gained}`, '#b6ff4a', 24, 0.9);
            sfx.hit(Math.min(streak, 7));
            shell.bump('pairs');
            info(`<code class="font-bold text-neon-lime">${esc(cls)}</code> <span class="text-slate-500">&rarr;</span> <span class="text-white">${esc(card.css)}</span>`);
            if (cards.every(item => item.matched)) {
                playing = false;
                const bonus = Math.floor(Math.max(0, left)) * 5;
                score += bonus;
                sfx.perfect();
                after(1.2, () => info(`<b class="text-neon-gold">Board cleared</b>${bonus ? ` &middot; +${bonus} time bonus` : ''}`));
                after(2.4, deal);
            }
        } else {
            streak = 0;
            slips++;
            lives--;
            sfx.hurt();
            fx.shake(cardEl(index), 7);
            shell.bump('lives');
            // On a ladder, say which way the sign is off without naming it.
            const order = board.signs.map(sign => sign[0]);
            const hint = board.ladder
                ? `That sign is <b class="text-white">${order.indexOf(card.cls) < order.indexOf(cls) ? board.less : board.more}</b> than ${esc(cls)}.`
                : `${esc(cls)} is ${esc(board.signs.find(sign => sign[0] === cls)[1])}. That sign does something else.`;
            info(`<span class="text-neon-pink">Not a pair.</span> ${hint}`);
            review.push({ q: `${board.title}: which sign is ${cls}?`, a: cls, note: `${board.signs.find(sign => sign[0] === cls)[1]}. You picked the sign set with ${card.cls} (${card.css}).${board.ladder ? ` In order: ${order.join(', ')}.` : ''}` });
            if (lives <= 0) {
                playing = false;
                reveal();
                after(3.6, finish);
            }
        }
        draw();
        updateStats();
    }

    // Every sign left gets its name, so the ladder can be read before the run moves on.
    function reveal() {
        cards.forEach((card, index) => {
            if (card.matched) return;
            const name = cardEl(index).querySelector('[data-name]');
            name.textContent = card.cls;
            name.classList.remove('hidden', 'text-neon-lime');
            name.classList.add('text-neon-pink');
        });
    }

    function tapTag(cls) {
        if (!playing || ended || shell.paused || shell.over) return;
        pickedClass = pickedClass === cls ? null : cls;
        sfx.click();
        if (pickedClass !== null && pickedCard !== null) return judge();
        draw();
    }
    function tapSign(index) {
        if (!playing || ended || shell.paused || shell.over || cards[index]?.matched) return;
        pickedCard = pickedCard === index ? null : index;
        sfx.click();
        if (pickedClass !== null && pickedCard !== null) return judge();
        draw();
    }

    function timeUp() {
        playing = false;
        left = 0;
        lives--;
        slips++;
        streak = 0;
        sfx.hurt();
        fx.shake(grid, 10);
        shell.bump('lives');
        cards.filter(card => !card.matched).forEach(card => review.push({ q: `${board.title}: which sign is ${card.cls}?`, a: card.cls, note: `${card.css}. Not paired before the clock ran out.` }));
        reveal();
        info('<b class="text-neon-pink">Time is up.</b> Read the names on the signs you missed.');
        updateStats();
        after(3.6, lives > 0 ? deal : finish);
    }

    const onGrid = event => {
        const card = event.target.closest('[data-card]');
        if (card) tapSign(Number(card.dataset.card));
    };
    const onTray = event => {
        const tag = event.target.closest('[data-tag]');
        if (tag) tapTag(tag.dataset.tag);
    };
    grid.addEventListener('click', onGrid);
    tray.addEventListener('click', onTray);

    api.test?.({
        state: () => (playing && !ended ? { open: cards.map((card, index) => ({ index, cls: card.cls, matched: card.matched })).filter(card => !card.matched) } : null),
        tapTag, tapSign
    });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && slips <= 2 ? 3 : survived ? 2 : found >= Math.ceil(totalPairs * 0.6) ? 1 : 0;
        const seen = new Set();
        finished({
            won: stars > 0, score, stars,
            lines: [['Pairs', `${found} / ${totalPairs}`], ['Wrong pairs and time-outs', `${slips}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Stars', 'finish: 2 · at most 2 slips: 3']],
            review: review.filter(item => !seen.has(item.q) && seen.add(item.q)).slice(0, 10)
        });
    }

    shell.onCleanup = () => {
        holder.remove();
        timers.length = 0;
    };

    const done = new Promise(resolve => {
        finished = resolve;
    });
    updateStats();
    deal();
    api.loop(dt => {
        for (let index = timers.length - 1; index >= 0; index--) {
            timers[index].left -= dt;
            if (timers[index].left <= 0) timers.splice(index, 1)[0].fn();
        }
        if (!playing) return;
        const was = Math.ceil(left);
        left -= dt;
        if (Math.ceil(left) !== was) {
            updateStats();
            if (left <= 10 && left > 0) sfx.step();
        }
        if (left <= 0) timeUp();
    });
    return done;
}

// Reads the open pairs from the game's own state and makes the same two taps a player does.
export async function bot(hooks) {
    const state = hooks.state();
    if (!state?.open.length) return;
    hooks.tapTag(state.open[0].cls);
    hooks.tapSign(state.open[0].index);
}
