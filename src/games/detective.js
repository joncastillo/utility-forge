// Effect Detective: an exhibit is shown BEFORE and AFTER one class was added (rendered with the real class).
// Four suspects; tap the class that did it. After the verdict every suspect's mug shot shows what it would have done.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { CASES, cssOf } from '../../data/detective.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'case', label: 'Case' }] };

const PLAN = [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3];

const shuffle = list => {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
};

const CHECKER = 'bg-[repeating-conic-gradient(#cbd5e1_0_25%,#f1f5f9_0_50%)] bg-[length:20px_20px]';
const SIGN = 'flex size-24 flex-col items-center justify-center gap-1 rounded-2xl bg-linear-to-br from-pink-500 via-amber-400 to-cyan-400';
const SIGN_INNER = '<span class="self-start pl-2 text-xs leading-none font-black text-white">&#9679; NO. 7</span><span class="text-3xl leading-none">&#127836;</span><span class="rounded bg-slate-900 px-1.5 py-0.5 text-xs leading-none font-black text-white">OPEN &#10148;</span>';

// The exhibit with some classes added to the part under investigation. ghost: a dashed outline of where it started.
const big = html => `<div class="absolute inset-0 sm:[zoom:1.4]">${html}</div>`;
const SCENES = {
    card: (added, ghost) => `<div class="absolute inset-0 grid place-items-center ${CHECKER}">${ghost ? '<div class="absolute size-24 rounded-2xl border-2 border-dashed border-slate-500/70"></div>' : ''}<div class="relative ${SIGN} ${added}">${SIGN_INNER}</div></div>`,
    glyph: added => `<div class="absolute inset-0 grid place-items-center ${CHECKER}"><div class="grid size-24 place-items-center text-8xl leading-none font-black text-pink-500 ${added}">&#9733;</div></div>`,
    glass: added => `<div class="absolute inset-0 bg-[repeating-linear-gradient(45deg,#f472b6_0_10px,#facc15_10px_20px,#22d3ee_20px_30px,#0f172a_30px_40px)]"><p class="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-3xl leading-none font-black text-white [text-shadow:0_2px_0_#0f172a]">NOODLES</p><div class="absolute inset-x-5 inset-y-7 rounded-xl border-2 border-white/80 bg-white/20 ${added}"></div></div>`,
    blend: added => `<div class="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(90deg,#facc15_0_20px,#38bdf8_20px_40px,#1e293b_40px_60px)]"><div class="grid size-24 place-items-center rounded-full bg-pink-500 text-base font-black text-white ${added}">RAMEN</div></div>`,
    move: added => `<div class="absolute inset-0 grid items-center px-3 ${CHECKER}"><div class="relative h-12 rounded-full bg-slate-900/25"><div data-mover class="absolute top-1 left-1 size-10 rounded-full bg-pink-500 shadow-[0_0_12px_rgba(236,72,153,0.9)] ${added}"></div></div></div>`
};

export default async function detective(shell, game, api) {
    const first = api.stars(game.id) === 0;
    // Build the docket: ramping tiers, and at least one "feel the transition" case in tiers 2 and 3.
    const pool = { 1: shuffle(CASES.filter(item => item.tier === 1)), 2: shuffle(CASES.filter(item => item.tier === 2)), 3: shuffle(CASES.filter(item => item.tier === 3)) };
    for (const tier of [2, 3]) pool[tier].unshift(...pool[tier].splice(pool[tier].findIndex(item => item.scene === 'move'), 1));
    const taken = { 1: 0, 2: 0, 3: 0 };
    const picked = PLAN.map(tier => pool[tier][taken[tier]++]);
    // Within a tier the order is random again, so the transition case is not always first.
    const docket = [1, 2, 3].flatMap(tier => shuffle(picked.filter(item => item.tier === tier)));

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2 overflow-y-auto p-3 select-none sm:justify-center sm:gap-3 sm:p-5">
  <div data-head class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 py-3 backdrop-blur">
    <div class="flex items-center justify-between gap-3">
      <p data-file class="text-xs font-bold tracking-[0.2em] text-neon-pink uppercase"></p>
      <p data-clock class="font-mono text-sm font-bold text-slate-300 tabular-nums"></p>
    </div>
    <h3 data-prompt class="mt-0.5 text-lg leading-tight font-black sm:text-2xl">Which class did this?</h3>
    <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div data-timer class="h-full w-full origin-left rounded-full bg-neon-pink"></div></div>
  </div>
  <div data-exhibits class="grid shrink-0 grid-cols-2 gap-2 sm:gap-3">
    <figure class="rounded-2xl border border-white/10 bg-void-900/80 p-2 backdrop-blur">
      <figcaption class="mb-1.5 px-1 text-xs font-bold tracking-widest text-slate-400 uppercase">Before</figcaption>
      <div data-before class="relative h-40 overflow-hidden rounded-xl sm:h-56"></div>
      <p data-base class="mt-1.5 h-4 truncate px-1 font-mono text-xs leading-4 text-slate-400"></p>
    </figure>
    <figure class="rounded-2xl border border-neon-pink/40 bg-void-900/80 p-2 shadow-[0_0_24px_rgba(255,79,216,0.15)] backdrop-blur">
      <figcaption class="mb-1.5 px-1 text-xs font-bold tracking-widest text-neon-pink uppercase">After</figcaption>
      <div data-after class="relative h-40 overflow-hidden rounded-xl sm:h-56"></div>
      <p data-added class="mt-1.5 h-4 truncate px-1 font-mono text-xs leading-4 font-bold text-neon-pink">+ ???</p>
    </figure>
  </div>
  <p data-hint class="shrink-0 px-1 text-center text-sm text-slate-300"></p>
  <div data-suspects class="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3"></div>
  <button data-reveal class="invisible shrink-0 rounded-2xl border border-white/10 bg-void-900/80 p-3 text-left backdrop-blur sm:p-4">
    <div class="flex items-start justify-between gap-3">
      <pre data-css class="min-w-0 flex-1 font-mono text-sm leading-snug whitespace-pre-wrap text-neon-cyan"></pre>
      <span class="relative grid h-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/10 px-4 text-sm font-bold text-white"><span data-next-bar class="absolute inset-0 origin-left bg-white/15"></span><span class="relative">Next &#9654;</span></span>
    </div>
    <p data-why class="mt-2 text-sm leading-snug text-slate-200"></p>
  </button>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const all = docket.flatMap(item => [item.culprit, ...item.decoys, item.base || '']).filter(Boolean);
    const { holder, missing } = await precompile([...new Set(all)]);
    if (missing.length) console.error(`Effect Detective: no CSS for ${missing.join(' ')}`);

    let index = -1;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let solved = 0;
    let round = null;
    let timeLeft = 0;
    let moveClock = 0;
    let moved = false;
    let nextIn = 0;
    let finished = null;
    const review = [];

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', streak > 1 ? `<span class="text-neon-gold">${streak}&times;</span>` : `${streak}`);
        shell.stat('case', `${Math.min(index + 1, docket.length)}/${docket.length}`);
    }

    // Transition cases: every dot moves across its track at the same moment, each with its own classes.
    function toggleMovers(force) {
        moved = force ?? !moved;
        for (const mover of shell.body.querySelectorAll('[data-mover]')) {
            const travel = mover.parentElement.clientWidth - mover.offsetWidth - 8;
            mover.style.translate = moved ? `${travel}px 0` : '0 0';
        }
    }

    function startCase() {
        index++;
        if (index >= docket.length) return finish();
        const item = docket[index];
        const scene = SCENES[item.scene];
        const options = shuffle([item.culprit, ...item.decoys]);
        round = { ...item, options, limit: item.scene === 'move' ? 20 : Math.max(11, 15 - index * 0.3), done: false };
        timeLeft = round.limit;
        moved = false;
        moveClock = 0.6;
        const base = item.base || '';
        $('[data-file]').textContent = `Case ${index + 1} of ${docket.length} · ${item.group}`;
        $('[data-base]').textContent = base || 'as it was';
        $('[data-added]').textContent = '+ ???';
        $('[data-before]').innerHTML = big(scene(base, false));
        $('[data-after]').innerHTML = big(scene(`${base} ${item.culprit}`, item.scene === 'card' && /rotate|scale|translate|skew/.test(item.culprit)));
        $('[data-hint]').innerHTML = item.scene === 'move'
            ? 'Both dots have <code class="text-neon-cyan">' + esc(base) + '</code>. Tap a track to send them again.'
            : first && index === 0 ? 'Compare the two. Then tap the suspect.' : '&nbsp;';
        $('[data-suspects]').innerHTML = options.map((option, n) => `
<button data-suspect="${n}" class="flex min-h-24 flex-col items-stretch gap-1.5 rounded-2xl border border-white/15 bg-void-900/80 p-2 text-center backdrop-blur transition active:scale-95">
  <span data-mug class="relative grid h-14 place-items-center overflow-hidden rounded-lg bg-black/40 text-2xl font-black text-white/25">?</span>
  <code class="grid flex-1 place-items-center px-1 text-sm leading-tight font-bold text-white">${esc(option)}</code>
</button>`).join('');
        const reveal = $('[data-reveal]');
        reveal.classList.add('invisible');
        $('[data-exhibits]').animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
        updateStats();
    }

    function pick(option, timeout = false) {
        if (!round || round.done || shell.paused || shell.over) return;
        round.done = true;
        const hit = !timeout && option === round.culprit;
        const buttons = [...shell.body.querySelectorAll('[data-suspect]')];
        const chosen = buttons[round.options.indexOf(option)];
        const right = buttons[round.options.indexOf(round.culprit)];
        // Mug shots: what each suspect would have done to the exhibit.
        buttons.forEach((button, n) => {
            const mug = button.querySelector('[data-mug]');
            const classes = round.options[n];
            if (round.scene === 'move') {
                mug.innerHTML = `<span class="font-mono text-sm font-bold text-slate-200">${esc(cssOf(classes).split(': ').pop().replace(';', '').replace(/cubic-bezier.*/, 'curve'))}</span>`;
            } else {
                mug.innerHTML = `<div class="pointer-events-none absolute top-0 left-1/2 h-40 w-44 -translate-x-1/2" style="zoom:0.35"><div class="relative h-full w-full">${SCENES[round.scene](classes, false)}</div></div>`;
                mug.classList.remove('bg-black/40');
            }
            button.disabled = true;
            if (button === right) button.className += ' border-neon-lime! bg-neon-lime/15! shadow-[0_0_20px_rgba(182,255,74,0.35)]';
            else if (button === chosen) button.className += ' border-neon-pink! bg-neon-pink/15!';
            else button.className += ' opacity-60';
        });
        $('[data-added]').textContent = `+ ${round.culprit}`;
        if (hit) {
            streak++;
            solved++;
            bestStreak = Math.max(bestStreak, streak);
            const gained = Math.round((100 + 100 * timeLeft / round.limit) * (1 + Math.min(streak - 1, 5) * 0.2));
            score += gained;
            sfx.hit(streak);
            const { x, y } = fx.center(chosen);
            fx.burst(x, y, { count: 34, colors: ['#ff4fd8', '#b6ff4a', '#ffffff'] });
            fx.text(x, y - 30, `+${gained}`, '#b6ff4a', 28);
            if (streak > 2) fx.text(x, y + 6, `${streak} solved in a row`, '#ffd24a', 16);
            shell.bump('score');
            shell.bump('streak');
        } else {
            streak = 0;
            sfx.miss();
            fx.shake($('[data-exhibits]'), 8);
            right.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 400, iterations: 2 });
            review.push({ q: `${round.group}: what ${timeout ? 'was added (out of time)' : `you called ${option}`}`, a: round.culprit, note: `${cssOf(round.culprit).replace(/\n/g, ' ')} ${round.why}` });
        }
        $('[data-css]').innerHTML = `<span class="text-slate-400">.${esc(round.culprit.split(' ').join('.'))} {</span>\n${cssOf(round.culprit).split('\n').map(line => `  ${esc(line)}`).join('\n')}\n<span class="text-slate-400">}</span>`;
        $('[data-why]').innerHTML = `<b class="${hit ? 'text-neon-lime' : 'text-neon-pink'}">${hit ? 'Case closed.' : timeout ? 'Out of time.' : `Not ${esc(option)}.`}</b> ${esc(round.why)}`;
        const reveal = $('[data-reveal]');
        reveal.classList.remove('invisible');
        reveal.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
        reveal.scrollIntoView({ block: 'nearest' });
        round.wait = hit ? 2.6 : 5;
        nextIn = round.wait;
        updateStats();
    }

    function next() {
        if (!round?.done || shell.paused || shell.over) return;
        nextIn = 0;
        startCase();
    }

    const onClick = event => {
        const suspect = event.target.closest('[data-suspect]');
        if (suspect) return pick(round.options[+suspect.dataset.suspect]);
        if (event.target.closest('[data-reveal]')) return next();
        if (event.target.closest('[data-exhibits]') && round?.scene === 'move') {
            moveClock = 2.4;
            toggleMovers();
            sfx.click();
        }
    };
    shell.body.addEventListener('click', onClick);
    const onKey = event => {
        if (!round) return;
        if (/^[1-4]$/.test(event.key) && !round.done) pick(round.options[+event.key - 1]);
        else if ((event.code === 'Space' || event.key === 'Enter') && round.done) {
            event.preventDefault();
            next();
        }
    };
    document.addEventListener('keydown', onKey);

    api.test?.({
        current: () => (round ? { culprit: round.culprit, options: round.options, done: round.done } : null),
        pick: option => pick(option),
        next
    });

    const done = new Promise(resolve => {
        finished = resolve;
    });
    const cleanup = () => {
        document.removeEventListener('keydown', onKey);
        holder.remove();
    };
    shell.onCleanup = cleanup;

    function finish() {
        if (shell.over) return;
        shell.over = true;
        cleanup();
        const stars = solved >= 13 ? 3 : solved >= 10 ? 2 : solved >= 7 ? 1 : 0;
        finished({ won: stars > 0, score, stars, lines: [['Cases solved', `${solved} / ${docket.length}`], ['Best streak', `${bestStreak}`], ['Star targets', '7 / 10 / 13 solved'], ['Blur scale', 'xs 4 · sm 8 · md 12 · lg 16px']], review });
    }

    updateStats();
    await shell.countdown();
    startCase();

    api.loop(dt => {
        if (!round) return;
        if (round.scene === 'move') {
            moveClock -= dt;
            if (moveClock <= 0) {
                moveClock = 2.4;
                toggleMovers();
            }
        }
        if (round.done) {
            nextIn -= dt;
            $('[data-next-bar]').style.transform = `scaleX(${Math.max(0, 1 - nextIn / round.wait)})`;
            if (nextIn <= 0) startCase();
            return;
        }
        timeLeft -= dt;
        const part = Math.max(0, timeLeft / round.limit);
        $('[data-timer]').style.transform = `scaleX(${part})`;
        $('[data-clock]').textContent = `${Math.max(0, timeLeft).toFixed(1)}s`;
        if (timeLeft <= 0) pick(null, true);
    });

    return done;
}

export async function bot(hooks) {
    const now = hooks.current();
    if (!now) return;
    if (now.done) hooks.next();
    else hooks.pick(now.culprit);
}
