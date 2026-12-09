// Neon Match: a pairs game on face-down neon signs. One card of a pair names a typography class, the other shows
// text set with that class (and no name). Flip two: a match stays lit and tells you the CSS; a mismatch flips back.
// Every board has its own clock. Out of time: the signs you never paired turn over, and the run ends there.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, describe } from '../core/tw.js';
import { SIGNS, BOARDS, STARS, QUOTA } from '../../data/match.js';

export const meta = { stats: [{ id: 'pairs', label: 'Pairs' }, { id: 'moves', label: 'Moves' }, { id: 'time', label: 'Time' }] };

const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const FIRST_PLAY_TIME = 1.2; // a first play gets a fifth more time on every board
// The classes the 3D flip is made of, compiled before the first card shows.
const FLIP = ['perspective-[700px]', 'transform-3d', 'backface-hidden', 'rotate-y-180', 'group-data-up:rotate-y-180', 'transition-transform', 'duration-500'];
const ROWS = { 3: 'grid-rows-[repeat(3,minmax(0,8.5rem))]', 4: 'grid-rows-[repeat(4,minmax(0,8.5rem))]', 5: 'grid-rows-[repeat(5,minmax(0,8.5rem))]' };

export default async function match(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const boards = BOARDS.map(board => ({ pairs: board.pairs, seconds: Math.round(board.seconds * (firstPlay ? FIRST_PLAY_TIME : 1)), classes: board.from.flatMap(([take, list]) => shuffle(list).slice(0, take)) }));
    const totalPairs = boards.reduce((sum, board) => sum + board.pairs, 0);

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-2xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-4 sm:p-6">
  <div data-panel class="flex h-[5.5rem] shrink-0 flex-col justify-center overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-4 text-center backdrop-blur">
    <p data-board class="text-xs font-bold tracking-[0.25em] text-neon-violet uppercase"></p>
    <p data-info class="mt-1 text-sm leading-snug text-slate-300 sm:text-base"></p>
  </div>
  <div data-grid class="grid min-h-0 flex-1 grid-cols-4 content-center gap-2 sm:gap-3"></div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const grid = $('[data-grid]');
    const { holder } = await precompile([...FLIP, ...Object.values(ROWS), ...new Set(boards.flatMap(board => board.classes))]);

    let boardIndex = -1;
    let cards = [];
    let phase = 'deal'; // deal -> play <-> resolve -> clear
    let first = null;
    let pending = null;
    let moves = 0;
    let boardMoves = 0;
    let found = 0;
    let boardFound = 0;
    let streak = 0;
    let bestStreak = 0;
    let score = 0;
    let seconds = 0;
    let left = 0;
    let timedOut = false;
    let ended = false;
    let finished = null;
    const slips = {};
    const timers = [];
    const after = (delay, fn) => {
        const timer = { left: delay, fn };
        timers.push(timer);
        return timer;
    };

    function updateStats() {
        shell.stat('pairs', `${found}/${totalPairs}`);
        shell.stat('moves', `${moves}`);
        showClock();
    }
    function showClock() {
        shell.stat('time', `<span class="${left <= 10 ? 'text-neon-pink' : ''}">${clock(Math.ceil(Math.max(0, left)))}</span>`);
    }

    const info = html => {
        const node = $('[data-info]');
        node.innerHTML = html;
        node.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    };

    function cardHtml(card, index) {
        const face = card.kind === 'class'
            ? `<div class="absolute inset-0 flex rotate-y-180 items-center justify-center overflow-hidden rounded-xl border-2 border-neon-cyan/60 bg-[#081a33] p-1 backface-hidden"><code class="w-full text-center font-mono text-xs leading-tight font-bold [overflow-wrap:anywhere] text-neon-cyan drop-shadow-[0_0_8px_rgba(94,242,255,0.6)] sm:text-lg">${esc(card.cls).replace(/-/g, '-<wbr>')}</code></div>`
            : `<div class="absolute inset-0 flex rotate-y-180 items-center overflow-hidden rounded-xl border-2 border-neon-pink/60 bg-[#22102f] p-1.5 backface-hidden sm:p-3"><div class="w-full min-w-0 text-left text-sm font-normal text-white sm:text-xl"><p class="${card.cls}">${esc(SIGNS[card.cls].text)}</p></div></div>`;
        return `
<button data-card="${index}" aria-label="Sign ${index + 1}" class="group relative min-h-11 min-w-0 outline-0 perspective-[700px]">
  <div class="relative size-full transition-transform duration-500 transform-3d group-data-up:rotate-y-180">
    <div class="absolute inset-0 grid place-items-center overflow-hidden rounded-xl border-2 border-neon-violet/50 bg-[#0d0b26] bg-linear-to-br from-neon-violet/25 via-transparent to-neon-pink/20 shadow-[inset_0_0_18px_rgba(164,139,255,0.25)] backface-hidden">
      <span class="grid size-9 place-items-center rounded-full border border-neon-violet/60 font-display text-lg font-black text-neon-violet drop-shadow-[0_0_8px_rgba(164,139,255,0.9)] sm:size-12 sm:text-2xl">?</span>
    </div>
    ${face}
  </div>
</button>`;
    }

    const node = index => grid.children[index];
    const setUp = (index, up) => {
        cards[index].up = up;
        node(index).toggleAttribute('data-up', up);
    };

    function deal() {
        if (ended) return;
        boardIndex++;
        if (boardIndex >= boards.length) return finish();
        const board = boards[boardIndex];
        phase = 'deal';
        first = null;
        pending = null;
        boardMoves = 0;
        boardFound = 0;
        left = board.seconds;
        cards = shuffle(board.classes.flatMap(cls => [{ cls, kind: 'class' }, { cls, kind: 'sign' }])).map(card => ({ ...card, up: false, matched: false }));
        const rows = cards.length / 4;
        grid.className = `grid min-h-0 flex-1 grid-cols-4 content-center gap-2 sm:gap-3 ${ROWS[rows]}`;
        grid.innerHTML = cards.map(cardHtml).join('');
        [...grid.children].forEach((element, index) => element.animate([{ opacity: 0, transform: 'translateY(18px) scale(0.8)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: index * 28, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' }));
        $('[data-board]').textContent = `Board ${boardIndex + 1} of ${boards.length} · ${board.pairs} pairs`;
        sfx.whoosh();
        updateStats();
        if (firstPlay) {
            // A first play gets a look at every sign before they turn over.
            info('Remember them: each <b class="text-neon-cyan">class</b> pairs with the <b class="text-neon-pink">sign</b> it styles.');
            after(0.7, () => cards.forEach((_, index) => setUp(index, true)));
            after(0.7 + 1.6 + board.pairs * 0.22, () => {
                cards.forEach((_, index) => setUp(index, false));
                sfx.whoosh();
            });
            after(0.7 + 2.1 + board.pairs * 0.22, () => {
                phase = 'play';
                info(`Flip two signs. You have ${board.seconds} seconds.`);
            });
        } else {
            info(boardIndex === 0 ? `Flip two: a <b class="text-neon-cyan">class</b> and the <b class="text-neon-pink">sign</b> it styles. ${board.seconds} seconds.` : `New board: more signs, ${board.seconds} seconds.`);
            after(0.5, () => {
                phase = 'play';
            });
        }
    }

    // Turns a mismatched pair face down again (early, when the player taps on).
    function settle() {
        if (!pending) return;
        const [a, b] = pending.pair;
        const at = timers.indexOf(pending.timer);
        if (at !== -1) timers.splice(at, 1);
        pending = null;
        setUp(a, false);
        setUp(b, false);
        phase = 'play';
    }

    // A tap on a card (and the bot's move).
    function flip(index) {
        if (ended || shell.paused || shell.over) return;
        if (phase === 'resolve') settle();
        if (phase !== 'play') return;
        const card = cards[index];
        if (!card || card.up || card.matched) return;
        setUp(index, true);
        node(index).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
        sfx.click();
        if (first === null) {
            first = index;
            return;
        }
        const other = first;
        first = null;
        moves++;
        boardMoves++;
        shell.bump('moves');
        const mate = cards[other];
        if (mate.cls === card.cls && mate.kind !== card.kind) {
            card.matched = true;
            mate.matched = true;
            found++;
            boardFound++;
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            const gained = 100 + Math.min(200, (streak - 1) * 50);
            score += gained;
            const css = SIGNS[card.cls].css || describe(card.cls);
            // Lit once the second card has turned.
            after(0.3, () => {
                for (const at of [other, index]) {
                    const element = node(at);
                    if (!element) continue;
                    element.querySelectorAll('.rotate-y-180').forEach(face => {
                        face.classList.remove('border-neon-cyan/60', 'border-neon-pink/60');
                        face.classList.add('border-neon-lime', 'shadow-[0_0_18px_rgba(182,255,74,0.55)]');
                    });
                    const { x, y } = fx.center(element);
                    fx.burst(x, y, { count: 20, colors: ['#b6ff4a', '#5ef2ff', '#ff4fd8', '#ffffff'], speed: 240 });
                    element.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.2,1.5,.4,1)' });
                }
                const { x, y } = fx.center(node(index));
                fx.text(x, y - 30, streak > 1 ? `+${gained} x${streak}` : `+${gained}`, '#b6ff4a', 24, 0.9);
                sfx.hit(Math.min(streak, 7));
                shell.bump('pairs');
                info(`<code class="font-bold text-neon-lime">${esc(card.cls)}</code> <span class="text-slate-500">&rarr;</span> <span class="text-white">${esc(css)}</span>`);
                updateStats();
                if (boardFound === boards[boardIndex].pairs) clearBoard();
            });
            if (boardFound === boards[boardIndex].pairs) phase = 'clear';
        } else {
            streak = 0;
            slips[card.cls] = (slips[card.cls] || 0) + 1;
            if (mate.cls !== card.cls) slips[mate.cls] = (slips[mate.cls] || 0) + 1;
            phase = 'resolve';
            const pair = [other, index];
            after(0.45, () => {
                if (!pending || pending.pair !== pair) return;
                sfx.miss();
                pair.forEach(at => node(at) && fx.shake(node(at), 6));
            });
            pending = { pair, timer: after(1.25, settle) };
            info(mate.kind === card.kind
                ? `<span class="text-neon-pink">Two ${card.kind === 'class' ? 'classes' : 'signs'}.</span> A pair is one class and one sign.`
                : `<span class="text-neon-pink">Not a pair.</span> Remember where they are.`);
        }
        updateStats();
    }

    function clearBoard() {
        const board = boards[boardIndex];
        const bonus = Math.max(0, board.pairs * 3 - boardMoves) * 25 + Math.floor(Math.max(0, left)) * 5;
        score += bonus;
        sfx.perfect();
        const rect = grid.getBoundingClientRect();
        for (let n = 0; n < 4; n++) fx.burst(rect.left + rect.width * (0.2 + 0.2 * n), rect.top + rect.height * (0.3 + 0.1 * (n % 2)), { count: 22, colors: ['#a48bff', '#ff4fd8', '#5ef2ff', '#ffd24a'] });
        after(1.3, () => info(`<b class="text-neon-gold">Board cleared</b> in ${boardMoves} moves${bonus ? ` &middot; +${bonus} bonus` : ''}`));
        after(2.6, deal);
    }

    // The clock ran out: every sign left turns over so the pairs can be read, then the run ends.
    function timeUp() {
        if (ended || timedOut) return;
        settle();
        timedOut = true;
        phase = 'over';
        first = null;
        left = 0;
        showClock();
        cards.forEach((card, index) => !card.matched && setUp(index, true));
        sfx.hurt();
        fx.shake(grid, 10);
        const short = boards[boardIndex].pairs - boardFound;
        info(`<b class="text-neon-pink">Time is up.</b> ${short} pair${short === 1 ? '' : 's'} left on this board. Read them before the lights go out.`);
        after(3.6, finish);
    }

    const onDown = event => {
        const card = event.target.closest('[data-card]');
        if (!card || !grid.contains(card)) return;
        event.preventDefault();
        flip(Number(card.dataset.card));
    };
    grid.addEventListener('pointerdown', onDown);
    // Keyboard and switch users reach the cards as buttons.
    const onClick = event => {
        const card = event.target.closest('[data-card]');
        if (card && event.detail === 0) flip(Number(card.dataset.card));
    };
    grid.addEventListener('click', onClick);

    api.test?.({
        state: () => ({ phase, cards: cards.map((card, index) => ({ index, pair: card.cls, kind: card.kind, up: card.up, matched: card.matched })) }),
        flip
    });

    function finish() {
        if (ended) return;
        ended = true;
        // Out of time: a pass (one star) if enough pairs were found. All boards cleared: the fewer moves, the more stars.
        const stars = timedOut ? (found >= QUOTA ? 1 : 0) : moves <= STARS.three.moves ? 3 : moves <= STARS.two.moves ? 2 : 1;
        const unpaired = timedOut ? [...new Set(cards.filter(card => !card.matched).map(card => card.cls))].map(cls => ({ q: `Sign: "${SIGNS[cls].text}"`, a: cls, note: `${SIGNS[cls].css}. Not paired before the clock ran out.` })) : [];
        const review = [...unpaired, ...Object.entries(slips).filter(([cls, count]) => count >= 2 && !unpaired.some(item => item.a === cls)).sort((a, b) => b[1] - a[1])
            .map(([cls, count]) => ({ q: `Sign: "${SIGNS[cls].text}"`, a: cls, note: `${SIGNS[cls].css}. Mis-paired ${count} times.` }))].slice(0, 10);
        finished({
            won: stars > 0, score, stars,
            lines: [['Pairs', `${found} / ${totalPairs}`], ['Boards cleared', `${Math.min(boardIndex, boards.length)} / ${boards.length}`], ['Moves', `${moves}`], ['Time played', clock(seconds)], ['Best streak', `${bestStreak}`], ['2 stars', `all boards, ${STARS.two.moves} moves`], ['3 stars', `all boards, ${STARS.three.moves} moves`], ['Out of time', `${QUOTA} pairs still pass`]],
            review
        });
    }

    shell.onCleanup = () => {
        grid.removeEventListener('pointerdown', onDown);
        grid.removeEventListener('click', onClick);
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
            const timer = timers[index];
            timer.left -= dt;
            if (timer.left <= 0) {
                timers.splice(timers.indexOf(timer), 1);
                timer.fn();
            }
        }
        if (phase === 'play' || phase === 'resolve') {
            seconds += dt;
            const was = Math.ceil(left);
            left -= dt;
            if (Math.ceil(left) !== was) {
                showClock();
                if (left <= 10 && left > 0) sfx.step();
            }
            if (left <= 0) timeUp();
        }
    });
    return done;
}

// Knows which cards pair up (from the same state the game keeps) and flips them through the player's own function.
export async function bot(hooks) {
    const { phase, cards } = hooks.state();
    if (phase !== 'play') return;
    const open = cards.filter(card => !card.matched);
    if (!open.length) return;
    const up = open.find(card => card.up);
    if (up) {
        hooks.flip(open.find(card => card.pair === up.pair && card.kind !== up.kind).index);
    } else {
        hooks.flip(open[0].index);
    }
}
