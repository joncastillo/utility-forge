// Contrast Duel: two signs, one of them readable by everyone. Tap the one that passes; then both contrast ratios are
// revealed, measured from the colors the browser really rendered (computed style -> canvas -> sRGB -> luminance),
// so Tailwind's OKLCH palette is judged exactly as it is drawn.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { MEASURED, KNOWLEDGE } from '../../data/contrast.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

// 1-3: a measured duel of that tier. k: a knowledge duel (reduced motion, screen readers, focus).
const PLAN = [1, 1, 'k', 1, 2, 2, 'k', 2, 2, 'k', 3, 3, 'k', 3];
const LIVES = 3;
const BONUS_TIME = 10;
const PASS = 9; // duels won that still earn one star when the lives run out

const KINDS = {
    body: { title: 'Body text', ask: 'Which sign passes AA for body text?', needs: 'Normal text needs a contrast of at least 4.5 : 1.', min: 4.5 },
    large: { title: 'Large text', ask: 'Which passes AA for LARGE text?', needs: 'Large text (24px, or 18.66px bold) needs only 3 : 1.', min: 3 },
    focus: { title: 'Focus ring', ask: 'Which focus ring can be seen?', needs: 'A focus ring needs 3 : 1 against the surface around it.', min: 3 }
};

const shuffle = list => {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
};

// ---- measuring: any CSS color (oklch included) -> the sRGB pixel the browser paints -> WCAG relative luminance
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const channel = value => {
    const v = value / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
function paint(color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
// The foreground is painted over the background, so a half-transparent text color is judged as it is seen.
function contrast(foreground, background) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1, 1);
    const back = paint(background);
    const front = paint(foreground);
    return (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05);
}
const meterAt = ratio => Math.min(100, Math.log(ratio) / Math.log(21) * 100);

function sample(kind, option) {
    if (kind === 'body') return `<p data-probe class="px-4 text-center text-base ${option.fg}">Open late. Noodles until 3 a.m.</p>`;
    if (kind === 'large') return `<p data-probe class="text-3xl font-bold ${option.fg}">NOODLES</p>`;
    return `<span data-probe class="rounded-lg px-5 py-2 font-semibold outline-2 outline-offset-2 ${option.bg === 'bg-white' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'} ${option.fg}">Order</span>`;
}

export default async function contrastDuel(shell, game, api) {
    const first = api.stars(game.id) === 0;
    const pools = { 1: shuffle(MEASURED.filter(item => item.tier === 1)), 2: shuffle(MEASURED.filter(item => item.tier === 2)), 3: shuffle(MEASURED.filter(item => item.tier === 3)), k: shuffle(KNOWLEDGE) };
    const used = { 1: 0, 2: 0, 3: 0, k: 0 };
    const duels = PLAN.map(slot => pools[slot][used[slot]++]);

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2 overflow-y-auto p-3 select-none sm:justify-center sm:gap-3 sm:p-5">
  <div data-head class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 py-3 backdrop-blur">
    <p data-count class="text-xs font-bold tracking-[0.2em] text-neon-gold uppercase"></p>
    <h3 data-ask class="mt-0.5 text-xl leading-tight font-black sm:text-2xl"></h3>
    <p data-needs class="mt-1 text-sm leading-snug text-slate-300"></p>
    <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div data-timer class="h-full w-full origin-left rounded-full bg-neon-gold"></div></div>
  </div>
  <div data-signs class="grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3"></div>
  <button data-reveal class="invisible shrink-0 rounded-2xl border border-white/10 bg-void-900/80 p-3 text-left backdrop-blur sm:p-4">
    <div class="flex items-center justify-between gap-3">
      <p data-why class="min-w-0 flex-1 text-sm leading-snug text-slate-200"></p>
      <span class="relative grid h-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/10 px-4 text-sm font-bold text-white"><span data-next-bar class="absolute inset-0 origin-left bg-white/15"></span><span class="relative">Next &#9654;</span></span>
    </div>
  </button>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const classes = duels.flatMap(duel => (duel.pair ? duel.pair.flatMap(option => [option.bg, option.fg]) : duel.options.flatMap(option => [...option.demo.matchAll(/class="([^"]*)"/g)].map(match => match[1]))));
    const { holder, missing } = await precompile([...new Set(classes)]);
    if (missing.length) console.error(`Contrast Duel: no CSS for ${missing.join(' ')}`);

    let index = -1;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let correct = 0;
    let lives = LIVES;
    let round = null;
    let bonus = 0;
    let nextIn = 0;
    let finished = null;
    const review = [];

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', streak > 1 ? `<span class="text-neon-gold">${streak}&times;</span>` : `${streak}`);
        shell.stat('lives', `<span class="text-neon-pink">${'&#9829;'.repeat(lives)}</span><span class="text-white/20">${'&#9829;'.repeat(LIVES - lives)}</span>`);
    }

    function startDuel() {
        index++;
        if (index >= duels.length || lives <= 0) return finish();
        const duel = duels[index];
        const measured = !!duel.pair;
        const kind = measured ? KINDS[duel.kind] : { title: 'Know your variants', ask: duel.ask, needs: duel.needs };
        const options = shuffle(measured ? duel.pair.map(option => ({ ...option, code: duel.kind === 'focus' ? `focus-visible:${option.fg}` : `${option.fg} · ${option.bg}` })) : duel.options);
        round = { duel, measured, kind, options, done: false };
        bonus = BONUS_TIME;
        $('[data-count]').textContent = `Duel ${index + 1} of ${duels.length} · ${kind.title}`;
        $('[data-ask]').textContent = kind.ask;
        $('[data-needs]').textContent = kind.needs;
        $('[data-signs]').innerHTML = options.map((option, n) => `
<button data-sign="${n}" class="group rounded-2xl border border-white/15 bg-void-900/80 p-2 text-left backdrop-blur transition active:scale-[0.98]">
  <div data-surface class="relative grid h-28 place-items-center overflow-hidden rounded-xl ring-1 ring-white/10 sm:h-36 ${measured ? option.bg : 'bg-void-950/70'}">${measured ? sample(duel.kind, option) : option.demo}</div>
  <div class="mt-2 flex min-h-11 items-center gap-2 px-1">
    <span class="grid size-7 shrink-0 place-items-center rounded-lg bg-white/10 font-mono text-sm font-bold text-slate-300">${'AB'[n]}</span>
    <code class="min-w-0 flex-1 text-sm leading-tight font-bold text-white">${esc(option.code)}</code>
  </div>
  <div data-result class="invisible flex h-7 items-center gap-2 px-1 text-sm"></div>
</button>`).join('');
        const signs = [...shell.body.querySelectorAll('[data-sign]')];
        if (measured) {
            options.forEach((option, n) => {
                const probe = signs[n].querySelector('[data-probe]');
                const style = getComputedStyle(probe);
                const surface = getComputedStyle(signs[n].querySelector('[data-surface]')).backgroundColor;
                option.ratio = contrast(duel.kind === 'focus' ? style.outlineColor : style.color, surface);
                option.ok = option.ratio >= kind.min;
            });
            // The data is written so exactly one passes. If a palette change ever breaks that, the higher ratio wins.
            if (options.filter(option => option.ok).length !== 1) {
                console.error(`Contrast Duel: ${options.map(option => `${option.code} = ${option.ratio.toFixed(2)}`).join(' vs ')} does not have exactly one pass at ${kind.min}`);
                const best = options.reduce((a, b) => (a.ratio >= b.ratio ? a : b));
                options.forEach(option => {
                    option.ok = option === best;
                });
            }
        }
        round.correct = options.findIndex(option => option.ok);
        $('[data-reveal]').classList.add('invisible');
        signs.forEach((sign, n) => sign.animate([{ opacity: 0, transform: `translateX(${n ? 24 : -24}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.9,.3,1)' }));
        updateStats();
    }

    function pick(choice) {
        if (!round || round.done || shell.paused || shell.over) return;
        round.done = true;
        const { options, kind, duel, measured } = round;
        const signs = [...shell.body.querySelectorAll('[data-sign]')];
        const hit = choice === round.correct;
        signs.forEach((sign, n) => {
            const option = options[n];
            const result = sign.querySelector('[data-result]');
            const tone = option.ok ? 'text-neon-lime' : 'text-neon-pink';
            result.classList.remove('invisible');
            result.innerHTML = measured
                ? `<b class="shrink-0 font-mono text-base tabular-nums ${tone}">${option.ratio.toFixed(2)} : 1</b><span class="shrink-0 text-xs font-black tracking-wider uppercase ${tone}">${option.ok ? 'pass' : 'fail'}</span>
<span class="relative h-2 min-w-0 flex-1 rounded-full bg-white/10"><span data-fill class="absolute inset-y-0 left-0 rounded-full ${option.ok ? 'bg-neon-lime' : 'bg-neon-pink'}" style="width:0%"></span><span class="absolute -inset-y-1 w-0.5 bg-white" style="left:${meterAt(kind.min)}%"></span></span>`
                : `<b class="${tone}">${option.ok ? '&#10003;' : '&#10007;'}</b><span class="min-w-0 truncate ${tone}">${esc(option.says)}</span>`;
            result.querySelector('[data-fill]')?.animate([{ width: '0%' }, { width: `${meterAt(option.ratio)}%` }], { duration: 500, easing: 'ease-out', fill: 'forwards' });
            if (option.freeze) sign.querySelector('[class*="animate-"]')?.style.setProperty('animation', 'none');
            sign.disabled = true;
            sign.className += option.ok ? ' border-neon-lime! shadow-[0_0_24px_rgba(182,255,74,0.3)]' : n === choice ? ' border-neon-pink!' : '';
        });
        const right = options[round.correct];
        const wrong = options[1 - round.correct];
        if (hit) {
            streak++;
            correct++;
            bestStreak = Math.max(bestStreak, streak);
            const gained = Math.round((100 + 100 * Math.max(0, bonus) / BONUS_TIME) * (1 + Math.min(streak - 1, 5) * 0.2));
            score += gained;
            sfx.hit(streak);
            const { x, y } = fx.center(signs[choice].querySelector('[data-surface]'));
            fx.burst(x, y, { count: 34, colors: ['#ffd24a', '#b6ff4a', '#ffffff'] });
            fx.text(x, y - 34, `+${gained}`, '#b6ff4a', 28);
            if (streak > 2) fx.text(x, y + 40, `${streak} in a row`, '#ffd24a', 16);
            shell.bump('score');
            shell.bump('streak');
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(signs[choice], 8);
            shell.bump('lives');
            review.push(measured
                ? { q: `${kind.title} (needs ${kind.min}:1): ${wrong.code} is only ${wrong.ratio.toFixed(2)}:1`, a: right.code, note: `${right.ratio.toFixed(2)}:1. ${duel.note || ''}` }
                : { q: duel.ask, a: right.code, note: duel.why });
        }
        const why = measured
            ? `${esc(right.fg)} reaches <b class="text-neon-lime">${right.ratio.toFixed(2)}</b>, ${esc(wrong.fg === right.fg ? `on ${wrong.bg} only` : wrong.fg)} <b class="text-neon-pink">${wrong.ratio.toFixed(2)}</b>. The line is ${kind.min}. ${esc(duel.note || '')}`
            : esc(duel.why);
        $('[data-why]').innerHTML = `<b class="${hit ? 'text-neon-lime' : 'text-neon-pink'}">${hit ? 'Right.' : 'Not that one.'}</b> ${why}`;
        const reveal = $('[data-reveal]');
        reveal.classList.remove('invisible');
        reveal.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
        reveal.scrollIntoView({ block: 'nearest' });
        round.wait = hit ? 2.8 : 5.5;
        nextIn = round.wait;
        updateStats();
    }

    function next() {
        if (!round?.done || shell.paused || shell.over) return;
        startDuel();
    }

    const onClick = event => {
        const sign = event.target.closest('[data-sign]');
        if (sign) return pick(+sign.dataset.sign);
        if (event.target.closest('[data-reveal]')) next();
    };
    shell.body.addEventListener('click', onClick);
    const onKey = event => {
        if (!round) return;
        const choice = { 1: 0, 2: 1, a: 0, b: 1, ArrowLeft: 0, ArrowRight: 1, ArrowUp: 0, ArrowDown: 1 }[event.key];
        if (choice !== undefined && !round.done) {
            event.preventDefault();
            pick(choice);
        } else if ((event.code === 'Space' || event.key === 'Enter') && round.done) {
            event.preventDefault();
            next();
        }
    };
    document.addEventListener('keydown', onKey);

    api.test?.({ current: () => (round ? { correct: round.correct, done: round.done } : null), pick, next });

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
        const seen = Math.min(index, duels.length);
        // Flawless: three stars. One miss: two. Two misses, or out of lives late in the run: one.
        const stars = lives <= 0 ? (correct >= PASS ? 1 : 0) : lives === LIVES ? 3 : lives === LIVES - 1 ? 2 : 1;
        finished({ won: stars > 0, score, stars, lines: [['Duels won', `${correct} / ${seen}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Best streak', `${bestStreak}`], ['Stars', 'no miss: 3 · one miss: 2'], ['Body text', '4.5 : 1'], ['Large text, focus rings', '3 : 1']], review });
    }

    updateStats();
    if (first) {
        $('[data-ask]').textContent = 'Tap the sign everyone can read.';
        $('[data-needs]').textContent = 'After each tap you see the real contrast ratio of both.';
    }
    await shell.countdown();
    startDuel();

    api.loop(dt => {
        if (!round) return;
        if (round.done) {
            nextIn -= dt;
            $('[data-next-bar]').style.transform = `scaleX(${Math.max(0, 1 - nextIn / round.wait)})`;
            if (nextIn <= 0) startDuel();
            return;
        }
        bonus -= dt;
        $('[data-timer]').style.transform = `scaleX(${Math.max(0, bonus / BONUS_TIME)})`;
    });

    return done;
}

export async function bot(hooks) {
    const now = hooks.current();
    if (!now) return;
    if (now.done) hooks.next();
    else hooks.pick(now.correct);
}
