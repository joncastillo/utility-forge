// Layer Stack: a target picture of overlapping neon signs, and your build of the same signs in the wrong order.
// Select a sign, tap class chips (z-index, position, inset, isolate) until your build looks like the target.
// The classes are real: they go on real elements, and the two stages are compared by what is on top at each point.
// Every stack has a tap budget (par plus a little slack). Run out and the stack is lost: the answer is shown and
// the run moves on. Four of the six stacks have to be solved to win.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, tokensOf } from '../core/tw.js';
import { LEVELS } from '../../data/layerstack.js';

export const meta = { stats: [{ id: 'level', label: 'Stack' }, { id: 'moves', label: 'Taps left' }, { id: 'score', label: 'Score' }] };

const CARD = 'box-border grid cursor-pointer place-items-center rounded-lg border-2 text-sm font-black tracking-wider whitespace-nowrap select-none';
const TONES = {
    pink: 'border-neon-pink bg-[#3b0f35] text-neon-pink shadow-[0_0_16px_rgba(255,79,216,0.5)]',
    cyan: 'border-neon-cyan bg-[#0c3440] text-neon-cyan shadow-[0_0_16px_rgba(94,242,255,0.5)]',
    gold: 'border-neon-gold bg-[#3d3210] text-neon-gold shadow-[0_0_16px_rgba(255,210,74,0.5)]',
    lime: 'border-neon-lime bg-[#24380d] text-neon-lime shadow-[0_0_16px_rgba(182,255,74,0.5)]',
    violet: 'border-neon-violet bg-[#251e52] text-neon-violet shadow-[0_0_16px_rgba(164,139,255,0.5)]',
    glass: 'border-white/60 bg-[#8fd0ff]/30 text-white bg-[repeating-linear-gradient(100deg,rgba(255,255,255,0.14)_0_1px,transparent_1px_9px)]'
};
const DOTS = { pink: 'bg-neon-pink', cyan: 'bg-neon-cyan', gold: 'bg-neon-gold', lime: 'bg-neon-lime', violet: 'bg-neon-violet', glass: 'bg-sky-200' };
const SELECTED = ['outline-3', 'outline-offset-2', 'outline-white'];
const STAGE = 'relative isolate h-[150px] w-[300px] overflow-hidden rounded-xl border border-white/20 bg-[#070817] bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:20px_20px] text-left min-[390px]:[zoom:1.1] sm:[zoom:1.4] lg:[zoom:1.6]';
const COLS = 30;
const ROWS = 15;

// Chips that replace each other: one z-index and one position per sign.
const groupOf = cls => (/^-?z-/.test(cls) ? 'z' : cls === 'relative' || cls === 'absolute' ? 'position' : cls);
const PAR_TOTAL = LEVELS.reduce((sum, level) => sum + level.par, 0);
const NEED = 4; // stacks that have to be solved to win
// Taps allowed on a stack: par, plus slack for a wrong turn or two (a first play gets two more).
const budgetOf = (level, firstPlay) => level.par + Math.max(3, Math.ceil(level.par * 0.75)) + (firstPlay ? 2 : 0);

export default async function layerstack(shell, game, api) {
    shell.body.innerHTML = `
<div data-root class="mx-auto flex h-full max-w-6xl flex-col gap-2 overflow-hidden p-3 sm:justify-center sm:gap-3 sm:p-5">
  <div class="rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2 backdrop-blur">
    <p data-step class="text-xs font-bold tracking-[0.2em] text-neon-pink uppercase"></p>
    <p data-goal class="text-sm leading-snug text-slate-100 sm:text-base"></p>
  </div>
  <div class="flex shrink-0 flex-col items-center gap-2 sm:flex-row sm:justify-center sm:gap-6">
    <div class="flex items-stretch gap-1.5">
      <p class="rotate-180 text-center text-xs font-bold tracking-[0.2em] text-neon-gold uppercase [writing-mode:vertical-rl]">Target</p>
      <div data-stage="target" class="${STAGE}"></div>
    </div>
    <div class="flex items-stretch gap-1.5">
      <p class="rotate-180 text-center text-xs font-bold tracking-[0.2em] text-neon-cyan uppercase [writing-mode:vertical-rl]">Yours <span data-match class="text-white">0%</span></p>
      <div data-stage="build" class="${STAGE}"></div>
    </div>
  </div>
  <div class="flex gap-1.5">
    <div data-tabs class="flex min-w-0 flex-1 gap-1.5"></div>
    <button data-hint aria-label="Hint" title="Hint: costs one tap (H)" class="grid size-11 shrink-0 place-items-center rounded-xl border border-neon-gold/50 bg-void-900/80 text-lg font-black text-neon-gold backdrop-blur active:scale-95">?</button>
    <button data-reset aria-label="Reset this stack" title="Reset this stack" class="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 bg-void-900/80 text-lg text-slate-300 backdrop-blur active:scale-95">&#8634;</button>
  </div>
  <div data-note class="flex min-h-11 items-center rounded-xl border border-white/10 bg-black/40 px-3 py-1 text-sm leading-snug sm:min-h-12 sm:px-4 sm:text-base"></div>
  <div data-panel class="min-h-0 flex-1 overflow-y-auto sm:min-h-44 sm:flex-none rounded-2xl border border-white/10 bg-void-900/80 p-2 backdrop-blur sm:p-3"></div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const firstPlay = !api.stars(game.id);
    const targetEl = $('[data-stage="target"]');
    const buildEl = $('[data-stage="build"]');
    const tabsEl = $('[data-tabs]');
    const noteEl = $('[data-note]');
    const panelEl = $('[data-panel]');

    const allClasses = [CARD, STAGE, ...SELECTED, ...Object.values(TONES), ...LEVELS.flatMap(level => [...level.palette, ...level.cards.flatMap(card => [card.size, card.base, card.target, card.start || '', card.labelClass || ''])])];
    const { holder } = await precompile(allClasses.filter(Boolean));

    let levelIndex = 0;
    let level = null;
    let selected = null;
    let player = {};
    let levelMoves = 0;
    let moves = 0;
    let hints = 0;
    let score = 0;
    let solved = false;
    let budget = 0;
    let lost = 0;
    let noteToken = 0;
    let finished = null;
    const results = [];
    const review = [];

    const updateStats = () => {
        shell.stat('level', `${Math.min(levelIndex + 1, LEVELS.length)}/${LEVELS.length}`);
        const left = Math.max(0, budget - levelMoves);
        shell.stat('moves', `<span class="${left <= 2 && !solved ? 'text-neon-pink' : ''}">${left}</span>`);
        shell.stat('score', score.toLocaleString());
    };

    const cardById = id => level.cards.find(card => card.id === id);
    const buildCard = id => buildEl.querySelector(`[data-card="${id}"]`);

    function stageHtml(which) {
        const html = card => {
            const extra = which === 'target' ? card.target : (player[card.id] || []).join(' ');
            const inner = level.cards.filter(child => child.parent === card.id).map(html).join('');
            return `<div data-card="${card.id}" data-fixed="${esc(`${CARD} ${TONES[card.tone]} ${card.size} ${card.base}`)}" class="${CARD} ${TONES[card.tone]} ${card.size} ${card.base} ${extra}"${level.atomic ? ' style="isolation:isolate"' : ''}><span class="pointer-events-none ${card.labelClass || ''}">${esc(card.label)}</span>${inner}</div>`;
        };
        return level.cards.filter(card => !card.parent).map(html).join('');
    }

    function applyBuild() {
        for (const card of level.cards) {
            const el = buildCard(card.id);
            el.className = `${el.dataset.fixed} ${(player[card.id] || []).join(' ')}`;
            if (card.id === selected && !solved) el.classList.add(...SELECTED);
        }
    }

    // What is on top at each point of a stage: the picture, as data. Null when the stage is not fully on screen.
    function signature(stage) {
        const rect = stage.getBoundingClientRect();
        if (rect.width < 10 || rect.left < 0 || rect.top < 0 || rect.right > innerWidth || rect.bottom > innerHeight) return null;
        const out = [];
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
                const x = rect.left + (col + 0.5) / COLS * rect.width;
                const y = rect.top + (row + 0.5) / ROWS * rect.height;
                const top = document.elementsFromPoint(x, y).find(el => stage.contains(el));
                out.push(top && top !== stage ? top.closest('[data-card]')?.dataset.card || '-' : '-');
            }
        }
        return out;
    }

    const sameClasses = () => level.cards.every(card => {
        const want = tokensOf(card.target).sort().join(' ');
        return (player[card.id] || []).slice().sort().join(' ') === want;
    });

    // How much of the build matches the target, 0 to 1.
    function match() {
        const want = signature(targetEl);
        const have = signature(buildEl);
        if (!want || !have) return sameClasses() ? 1 : 0;
        let same = 0;
        want.forEach((id, index) => {
            if (id === have[index]) same++;
        });
        return same / want.length;
    }

    function note(html, hold = 0) {
        const token = ++noteToken;
        noteEl.innerHTML = `<div class="animate-rise w-full">${html}</div>`;
        if (hold) setTimeout(() => token === noteToken && !shell.over && !solved && showCode(), hold);
    }

    function showCode() {
        const card = cardById(selected);
        if (!card) return;
        const mine = player[card.id] || [];
        noteToken++;
        noteEl.innerHTML = `<p class="w-full font-mono text-xs leading-snug break-words sm:text-base"><span class="text-slate-500">&lt;div class="</span><span class="text-slate-400">${esc(card.base || '')}</span>${mine.length ? ` <span class="font-bold text-neon-cyan">${esc(mine.join(' '))}</span>` : ''}<span class="text-slate-500">"&gt;</span> <span class="text-white">${esc(card.label)}</span></p>`;
    }

    function renderTabs() {
        tabsEl.innerHTML = level.cards.map(card => {
            const on = card.id === selected;
            return `<button data-tab="${card.id}" class="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-xl border px-0.5 text-xs font-bold backdrop-blur transition active:scale-95 sm:min-h-12 sm:text-base ${card.locked ? 'border-white/10 bg-black/40 text-slate-500' : on ? 'border-white bg-white/15 text-white' : 'border-white/15 bg-void-900/80 text-slate-300'}">${card.locked ? '<span class="shrink-0">&#128274;</span>' : `<span class="size-2 shrink-0 rounded-full ${DOTS[card.tone]}"></span>`}<span class="truncate">${esc(card.label)}</span></button>`;
        }).join('');
    }

    function renderChips() {
        const mine = player[selected] || [];
        panelEl.innerHTML = `
<div class="grid grid-cols-4 gap-1.5 sm:grid-cols-5 sm:gap-2">${level.palette.map((cls, index) => `<button data-chip="${esc(cls)}" class="relative min-h-11 rounded-xl border px-1 font-mono text-sm font-bold transition active:scale-95 sm:min-h-14 sm:text-lg ${mine.includes(cls) ? 'border-neon-cyan bg-neon-cyan text-void-950 shadow-[0_0_16px_rgba(94,242,255,0.5)]' : 'border-white/20 bg-white/5 text-slate-100'}">${esc(cls)}<kbd class="absolute top-0.5 right-1 text-xs opacity-50">${index + 1}</kbd></button>`).join('')}</div>
<p class="mt-2 text-center text-xs text-slate-400 sm:text-sm">Pick a sign, then tap classes on and off. Par ${level.par} &middot; <b class="${budget - levelMoves <= 2 ? 'text-neon-pink' : 'text-slate-200'}">${budget - levelMoves} tap${budget - levelMoves === 1 ? '' : 's'} left</b>.</p>`;
    }

    function refresh() {
        applyBuild();
        renderTabs();
        if (!solved) renderChips();
        const pct = match();
        $('[data-match]').textContent = `${Math.floor(pct * 100)}%`;
        updateStats();
        return pct;
    }

    function load(index) {
        levelIndex = index;
        level = LEVELS[index];
        solved = false;
        levelMoves = 0;
        budget = budgetOf(level, firstPlay);
        player = Object.fromEntries(level.cards.map(card => [card.id, tokensOf(card.start || '')]));
        selected = level.cards.find(card => !card.locked).id;
        $('[data-step]').textContent = `Stack ${index + 1} of ${LEVELS.length} · ${level.title}`;
        $('[data-goal]').textContent = level.goal;
        targetEl.innerHTML = stageHtml('target');
        buildEl.innerHTML = stageHtml('build');
        buildEl.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300 });
        targetEl.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 300 });
        refresh();
        showCode();
    }

    function select(id) {
        if (solved || shell.paused || shell.over) return;
        const card = cardById(id);
        if (!card) return;
        if (card.locked) {
            sfx.miss();
            note(`<p class="text-neon-gold"><b>${esc(card.label)}</b> is bolted to ${esc(cardById(card.parent)?.label || 'its parent')}: locked. Work on the signs around it.</p>`, 3500);
            return;
        }
        selected = id;
        sfx.click();
        refresh();
        showCode();
    }

    // Tap a class chip: put the class on the selected sign, or take it off. Also what the bot calls.
    function toggle(cls) {
        if (solved || shell.paused || shell.over || !selected || !level.palette.includes(cls)) return;
        const before = signature(buildEl);
        const mine = player[selected];
        const had = mine.includes(cls);
        player[selected] = had ? mine.filter(item => item !== cls) : [...mine.filter(item => groupOf(item) !== groupOf(cls)), cls];
        moves++;
        levelMoves++;
        const pct = refresh();
        const after = signature(buildEl);
        shell.bump('moves');
        if (pct >= 1) return solve();
        if (levelMoves >= budget) return fail();
        showCode();
        const chip = panelEl.querySelector(`[data-chip="${CSS.escape(cls)}"]`);
        const unchanged = before && after && before.join() === after.join();
        if (unchanged && !had) {
            const style = getComputedStyle(buildCard(selected));
            let why = level.nochange;
            if (style.position === 'static' && /^-?z-/.test(cls)) why = 'Nothing moved: z-index is ignored while the sign is static. It needs a position class first.';
            else if (style.position === 'static' && /^(top|right|bottom|left|inset)/.test(cls)) why = 'Nothing moved: top, right, bottom, left and inset only work on a positioned sign.';
            sfx.miss();
            if (chip) fx.shake(chip, 6);
            fx.shake(noteEl, 5);
            note(`<p class="text-neon-pink"><b>No change.</b> <span class="text-slate-200">${esc(why)}</span></p>`, 5000);
        } else {
            sfx.lock();
        }
    }

    function solve() {
        solved = true;
        const extra = Math.max(0, levelMoves - level.par);
        const gained = Math.max(100, 500 - extra * 100);
        score += gained;
        results.push({ level, moves: levelMoves, extra });
        const answer = level.cards.filter(card => card.target && !card.locked && card.target !== (card.start || '')).map(card => `${card.label}: ${card.target}`).join(' · ');
        if (extra > 0) review.push({ q: level.goal, a: answer, note: `${level.lesson} You used ${levelMoves} taps, par is ${level.par}.` });
        applyBuild();
        sfx.perfect();
        const { x, y } = fx.center(buildEl);
        fx.burst(x, y, { count: 60, colors: ['#ff4fd8', '#5ef2ff', '#ffd24a', '#ffffff'], speed: 380 });
        fx.text(x, y - 20, extra ? 'STACKED' : 'PERFECT STACK', extra ? '#5ef2ff' : '#b6ff4a', 30, 1.2);
        shell.bump('score');
        updateStats();
        const last = levelIndex === LEVELS.length - 1;
        note(`<p class="font-mono text-xs break-words text-neon-lime sm:text-sm">${esc(answer)}</p>`);
        panelEl.innerHTML = `
<div class="animate-pop flex h-full flex-col gap-2">
  <p class="text-center text-lg font-black ${extra ? 'text-neon-cyan' : 'text-neon-lime'}">${extra ? 'Stacked' : 'Perfect stack'} <span class="text-sm font-semibold text-slate-300">${levelMoves} tap${levelMoves === 1 ? '' : 's'} · par ${level.par} · +${gained}</span></p>
  <p class="rounded-xl border border-neon-gold/30 bg-neon-gold/10 px-3 py-2 text-sm leading-snug text-slate-100 sm:text-base">${esc(level.lesson)}</p>
  <button data-next class="animate-glow mt-auto min-h-12 rounded-xl bg-neon-pink px-4 font-black text-void-950 shadow-[0_0_24px_rgba(255,79,216,0.5)] active:scale-95">${last ? 'Finish' : 'Next stack'} &rarr;<kbd class="ml-2 rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>
</div>`;
        renderTabs();
    }

    // Out of taps: the stack is lost. The build is set to the answer, so the right picture and its classes are seen.
    function fail() {
        solved = true;
        lost++;
        results.push({ level, moves: levelMoves, extra: levelMoves - level.par, failed: true });
        const answer = level.cards.filter(card => card.target && !card.locked && card.target !== (card.start || '')).map(card => `${card.label}: ${card.target}`).join(' · ');
        review.push({ q: level.goal, a: answer, note: `${level.lesson} Out of taps (${budget}), par is ${level.par}.` });
        player = Object.fromEntries(level.cards.map(card => [card.id, tokensOf(card.target)]));
        applyBuild();
        $('[data-match]').textContent = '100%';
        buildEl.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 500 });
        sfx.hurt();
        fx.shake(buildEl, 10);
        const { x, y } = fx.center(buildEl);
        fx.text(x, y - 20, 'OUT OF TAPS', '#ff4fd8', 28, 1.2);
        updateStats();
        const last = levelIndex === LEVELS.length - 1;
        note(`<p class="font-mono text-xs break-words text-neon-gold sm:text-sm">${esc(answer)}</p>`);
        panelEl.innerHTML = `
<div class="animate-pop flex h-full flex-col gap-2">
  <p class="text-center text-lg font-black text-neon-pink">Out of taps <span class="text-sm font-semibold text-slate-300">par ${level.par} &middot; the answer is on your stage now</span></p>
  <p class="rounded-xl border border-neon-gold/30 bg-neon-gold/10 px-3 py-2 text-sm leading-snug text-slate-100 sm:text-base">${esc(level.lesson)}</p>
  <button data-next class="mt-auto min-h-12 rounded-xl bg-neon-pink px-4 font-black text-void-950 shadow-[0_0_24px_rgba(255,79,216,0.5)] active:scale-95">${last ? 'Finish' : 'Next stack'} &rarr;<kbd class="ml-2 rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>
</div>`;
        renderTabs();
    }

    function advance() {
        if (!solved || shell.paused || shell.over) return;
        sfx.whoosh();
        if (levelIndex + 1 >= LEVELS.length) return finish();
        load(levelIndex + 1);
    }

    // The next tap that moves the build toward the stored answer.
    function nextStep() {
        if (solved) return null;
        for (const card of level.cards) {
            if (card.locked) continue;
            const want = tokensOf(card.target);
            const mine = player[card.id];
            const missing = want.find(cls => !mine.includes(cls));
            if (missing) return { card: card.id, cls: missing };
            const extra = mine.find(cls => !want.includes(cls));
            if (extra) return { card: card.id, cls: extra };
        }
        return null;
    }

    function hint() {
        if (solved || shell.paused || shell.over) return;
        const step = nextStep();
        if (!step) return;
        if (budget - levelMoves <= 1) {
            sfx.miss();
            return note('<p class="text-neon-gold"><b>One tap left.</b> <span class="text-slate-100">A hint costs a tap, so there is no room for one.</span></p>', 3500);
        }
        hints++;
        moves++;
        levelMoves++;
        selected = step.card;
        refresh();
        const on = player[step.card].includes(step.cls);
        const chip = panelEl.querySelector(`[data-chip="${CSS.escape(step.cls)}"]`);
        chip?.classList.add('animate-glow', 'outline-2', 'outline-neon-gold');
        sfx.key();
        note(`<p class="text-neon-gold"><b>Hint (+1 tap):</b> <span class="text-slate-100">${on ? 'take' : 'put'} <code class="font-mono font-bold text-neon-cyan">${esc(step.cls)}</code> ${on ? 'off' : 'on'} ${esc(cardById(step.card).label)}.</span></p>`, 6000);
    }

    function reset() {
        if (solved || shell.paused || shell.over) return;
        player = Object.fromEntries(level.cards.map(card => [card.id, tokensOf(card.start || '')]));
        sfx.whoosh();
        refresh();
        showCode();
    }

    const onClick = event => {
        const chip = event.target.closest('[data-chip]');
        if (chip) return toggle(chip.dataset.chip);
        const tab = event.target.closest('[data-tab]');
        if (tab) return select(tab.dataset.tab);
        const card = event.target.closest('[data-stage="build"] [data-card]');
        if (card) return select(card.dataset.card);
        if (event.target.closest('[data-stage="target"]')) return note('<p class="text-slate-200">That is the target photo. Change <b class="text-neon-cyan">your</b> signs below it.</p>', 3000);
        if (event.target.closest('[data-next]')) return advance();
        if (event.target.closest('[data-hint]')) return hint();
        if (event.target.closest('[data-reset]')) return reset();
    };
    const onKey = event => {
        if (shell.paused || shell.over || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Enter' && solved) {
            event.preventDefault();
            advance();
        } else if (/^[1-9]$/.test(event.key) && level.palette[Number(event.key) - 1]) {
            toggle(level.palette[Number(event.key) - 1]);
        } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            const open = level.cards.filter(card => !card.locked);
            const at = open.findIndex(card => card.id === selected);
            select(open[(at + (event.key === 'ArrowRight' ? 1 : open.length - 1)) % open.length].id);
        } else if (event.key === 'h' || event.key === 'H') {
            hint();
        }
    };
    const onResize = () => !shell.over && level && ($('[data-match]').textContent = `${Math.floor(match() * 100)}%`);
    shell.body.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    function cleanup() {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        holder.remove();
    }
    shell.onCleanup = cleanup;

    api.test?.({ next: nextStep, select, toggle, solved: () => solved, advance });

    const result = new Promise(resolve => {
        finished = resolve;
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        cleanup();
        const extra = results.reduce((sum, item) => sum + item.extra, 0);
        const done = results.length - lost;
        // Three stars: every stack, two spare taps at most. Two: one stack lost at most. One: four stacks solved.
        const stars = done < NEED ? 0 : !lost && extra <= 2 ? 3 : lost <= 1 && extra <= 8 ? 2 : 1;
        finished({
            won: stars > 0, score, stars,
            lines: [['Stacks solved', `${done} / ${LEVELS.length} (need ${NEED})`], ['Taps', `${moves} (par ${PAR_TOTAL})`], ['Perfect stacks', `${results.filter(item => !item.extra && !item.failed).length}`], ['Hints used', `${hints}`], ['3 stars', 'all six, 2 spare taps at most']],
            review
        });
    }

    load(0);
    return result;
}

export async function bot(hooks) {
    if (hooks.solved()) return hooks.advance();
    const step = hooks.next();
    if (!step) return;
    hooks.select(step.card);
    hooks.toggle(step.cls);
}
