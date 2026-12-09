// Shade Hunter: a color class flashes up, real swatches are laid out, tap the exact one before the light fades.
// Rounds ramp from a whole hue (11 shades) to neighbours one step apart, neighbouring hues, reverse (swatch -> class),
// opacity (/50) and gradient stops. Every swatch is painted by the real Tailwind class, so the colors are true.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { SHADES, HUES, PLAN, MODE_TEXT, TIPS } from '../../data/shadehunter.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const pick = list => list[Math.floor(Math.random() * list.length)];
const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};
const hueAt = index => HUES[(index + HUES.length * 4) % HUES.length];
const CHECKER = 'bg-[repeating-conic-gradient(#f8fafc_0_25%,#94a3b8_0_50%)] bg-[length:18px_18px]';

// Builds one round from a line of the plan. tiles: what to tap; correct: the index of the right one.
function build(plan, usedHues) {
    let hueIndex = Math.floor(Math.random() * HUES.length);
    for (let tries = 0; tries < 20 && usedHues.includes(hueIndex); tries++) hueIndex = Math.floor(Math.random() * HUES.length);
    usedHues.push(hueIndex);
    if (usedHues.length > 8) usedHues.shift();
    const hue = HUES[hueIndex];
    const round = { mode: plan.mode, time: plan.time, hue, tiles: [], correct: 0, layout: 'grid' };

    if (plan.mode === 'strip') {
        const shades = plan.order === 'down' ? [...SHADES].reverse() : SHADES;
        const target = pick(SHADES.slice(1, 10));
        round.prompt = `${plan.prefix}-${hue}-${target}`;
        round.tiles = shades.map(shade => ({ kind: plan.prefix, cls: `${plan.prefix}-${hue}-${shade}`, label: `${shade}` }));
        round.correct = shades.indexOf(target);
        round.layout = 'strip';
        round.ends = true;
    } else if (plan.mode === 'near') {
        const start = Math.floor(Math.random() * (SHADES.length - plan.count + 1));
        const shades = SHADES.slice(start, start + plan.count);
        const target = pick(shades);
        const order = shuffle(shades);
        round.prompt = `${plan.prefix}-${hue}-${target}`;
        round.tiles = order.map(shade => ({ kind: plan.prefix, cls: `${plan.prefix}-${hue}-${shade}`, label: `${shade}` }));
        round.correct = order.indexOf(target);
    } else if (plan.mode === 'hues') {
        const shade = pick([400, 500, 600]);
        const offset = Math.floor(Math.random() * plan.count);
        const hues = shuffle(Array.from({ length: plan.count }, (_, index) => hueAt(hueIndex - offset + index)));
        round.prompt = `${plan.prefix}-${hue}-${shade}`;
        round.tiles = hues.map(name => ({ kind: plan.prefix, cls: `${plan.prefix}-${name}-${shade}`, label: name }));
        round.correct = hues.indexOf(hue);
    } else if (plan.mode === 'reverse') {
        const at = 2 + Math.floor(Math.random() * 7);
        const step = pick([-1, 1]);
        const names = plan.near === 'shade'
            ? [SHADES[at], SHADES[at + step], SHADES[at - step], SHADES[at + step * 2]].map(shade => `bg-${hue}-${shade}`)
            : [`bg-${hue}-${SHADES[at]}`, `bg-${hue}-${SHADES[at + step]}`, `bg-${hueAt(hueIndex + 1)}-${SHADES[at]}`, `bg-${hueAt(hueIndex - 1)}-${SHADES[at - step]}`];
        const order = shuffle(names);
        round.prompt = names[0];
        round.swatch = names[0];
        round.tiles = order.map(name => ({ kind: 'name', cls: name, label: name }));
        round.correct = order.indexOf(names[0]);
        round.layout = 'reverse';
    } else if (plan.mode === 'opacity') {
        const shade = pick([500, 600]);
        const target = pick(plan.steps.slice(0, -1));
        const order = shuffle(plan.steps);
        round.prompt = `bg-${hue}-${shade}/${target}`;
        round.tiles = order.map(step => ({ kind: 'opacity', cls: step === 100 ? `bg-${hue}-${shade}` : `bg-${hue}-${shade}/${step}`, label: step === 100 ? 'no slash' : `/${step}` }));
        round.correct = order.indexOf(target);
    } else {
        const other = hueAt(hueIndex + 8);
        const near = hueAt(hueIndex + pick([-1, 1]));
        const mine = `${hue}-500`;
        const [a, b] = plan.stop === 'from' ? ['from', 'to'] : ['to', 'from'];
        const options = [
            { cls: `${a}-${mine} ${b}-${other}-500`, ok: true },
            { cls: `${b}-${mine} ${a}-${other}-500` },
            { cls: `${a}-${near}-500 ${b}-${other}-500` },
            { cls: `${a}-${hue}-${pick([200, 800])} ${b}-${other}-500` }
        ];
        const order = shuffle(options);
        round.prompt = `${a}-${mine}`;
        round.tiles = order.map(option => ({ kind: 'gradient', cls: option.cls, label: option.cls.split(' ').sort((x, y) => (x.startsWith('from') ? -1 : 1) - (y.startsWith('from') ? -1 : 1)).join(' ') }));
        round.correct = order.findIndex(option => option.ok);
        round.wide = true;
    }
    return round;
}

const classesOf = round => [...round.tiles.flatMap(tile => tile.cls.split(' ')), ...(round.swatch ? [round.swatch] : [])];

export default async function shadehunter(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const used = [];
    const rounds = PLAN.map(plan => build(plan, used));

    shell.body.innerHTML = `
<div data-root class="mx-auto flex h-full max-w-5xl flex-col gap-2.5 p-3 sm:justify-center pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-4 sm:p-6">
  <div data-panel class="relative shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-3 pb-3.5 text-center backdrop-blur">
    <div class="flex items-center justify-between gap-2">
      <span data-round class="w-12 shrink-0 text-left font-mono text-xs font-bold text-slate-400"></span>
      <p data-mode class="min-w-0 text-sm font-semibold text-slate-200 sm:text-lg"></p>
      <span class="flex w-12 shrink-0 justify-end"><span data-mult class="rounded-full bg-neon-violet/20 px-2.5 py-0.5 text-xs font-bold text-neon-violet">x1</span></span>
    </div>
    <div data-prompt class="mt-2 flex min-h-12 items-center justify-center"></div>
    <div class="mt-2 flex justify-center">
      <div class="h-2.5 w-full max-w-md overflow-hidden rounded-full bg-white/10">
        <div data-light class="mx-auto h-full w-full origin-center rounded-full bg-neon-violet shadow-[0_0_14px_rgba(164,139,255,0.9)]"></div>
      </div>
    </div>
  </div>
  <div data-field class="relative min-h-0 flex-1 sm:max-h-[26rem]"></div>
  <div class="flex h-[4.75rem] shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-3 text-center backdrop-blur">
    <p data-result class="text-sm leading-snug text-slate-400 transition-opacity sm:text-base"></p>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const field = $('[data-field]');
    const light = $('[data-light]');
    const { holder } = await precompile([...new Set(rounds.flatMap(classesOf))]);

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let correctCount = 0;
    let roundIndex = -1;
    let round = null;
    let ended = false;
    let finished = null;
    const review = [];
    const timers = [];
    const after = (seconds, fn) => timers.push({ left: seconds, fn });
    const multiplier = () => Math.min(4, 1 + Math.floor(streak / 3));

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
        const mult = $('[data-mult]');
        mult.textContent = `x${multiplier()}`;
        mult.className = `rounded-full px-2.5 py-0.5 text-xs font-bold ${multiplier() > 1 ? 'bg-neon-gold/20 text-neon-gold' : 'bg-neon-violet/20 text-neon-violet'}`;
    }

    const labelHtml = (text, place) => `<span data-label class="pointer-events-none absolute ${place} rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-xs font-bold text-white opacity-0 transition-opacity duration-200">${esc(text)}</span>`;

    function tileHtml(tile, index, current) {
        const strip = current.layout === 'strip';
        const place = strip ? 'top-1/2 right-2 -translate-y-1/2 sm:top-auto sm:right-auto sm:bottom-2 sm:left-1/2 sm:-translate-x-1/2 sm:translate-y-0' : 'bottom-2 left-1/2 max-w-[calc(100%-0.5rem)] -translate-x-1/2 truncate';
        const base = `data-i="${index}" class="group relative min-h-11 min-w-0 overflow-hidden rounded-xl outline-0 ring-1 ring-white/15 transition-transform duration-100 active:scale-[0.97]`;
        const span = current.tiles.length % 2 && !strip && index === current.tiles.length - 1 ? ' max-sm:col-span-2' : '';
        if (tile.kind === 'bg') return `<button ${base}${span} ${tile.cls}">${labelHtml(tile.label, place)}</button>`;
        if (tile.kind === 'text') {
            const size = strip ? 'text-2xl sm:text-4xl' : 'text-5xl sm:text-6xl';
            const word = strip ? '<span class="sm:hidden">Neon</span><span class="max-sm:hidden">Aa</span>' : 'Aa';
            return `<button ${base}${span} grid ${strip ? 'grid-cols-2 sm:grid-cols-1 sm:grid-rows-2' : 'grid-rows-2'} ${size} leading-none font-black"><span data-ink class="grid place-items-center bg-void-950 ${tile.cls}">${word}</span><span class="grid place-items-center bg-white ${tile.cls}">${word}</span>${labelHtml(tile.label, place)}</button>`;
        }
        if (tile.kind === 'opacity') return `<button ${base}${span} ${CHECKER}"><span data-ink class="absolute inset-0 ${tile.cls}"></span>${labelHtml(tile.label, place)}</button>`;
        if (tile.kind === 'gradient') return `<button ${base} bg-linear-to-r ${tile.cls}">${labelHtml(tile.label, place)}</button>`;
        return `<button ${base} grid min-h-14 place-items-center border border-white/10 bg-void-900/85 px-2 font-mono text-base font-bold text-white backdrop-blur hover:bg-void-800 sm:text-lg"><span>${esc(tile.cls)}</span><kbd class="absolute top-1.5 left-2 rounded bg-white/10 px-1.5 text-xs text-slate-400">${index + 1}</kbd></button>`;
    }

    function renderRound() {
        const count = round.tiles.length;
        $('[data-round]').textContent = `${roundIndex + 1}/${rounds.length}`;
        $('[data-mode]').textContent = MODE_TEXT[round.mode];
        $('[data-prompt]').innerHTML = round.layout === 'reverse'
            ? '<span data-code class="font-mono text-3xl font-black text-neon-violet">bg-?-?</span>'
            : `<code data-code class="animate-pop rounded-xl bg-black/40 px-3 py-1 font-mono text-[1.7rem] leading-tight font-black text-white sm:text-4xl">${esc(round.prompt)}</code>`;
        if (round.layout === 'strip') {
            field.innerHTML = `<div class="grid h-full auto-rows-fr grid-cols-1 gap-1.5 sm:grid-cols-11 sm:gap-2">${round.tiles.map((tile, index) => tileHtml(tile, index, round)).join('')}</div>`;
        } else if (round.layout === 'reverse') {
            field.innerHTML = `
<div class="flex h-full flex-col gap-3">
  <div class="relative min-h-24 flex-1 overflow-hidden rounded-3xl ring-1 ring-white/20 ${round.swatch}" data-swatch><span class="absolute inset-0 bg-linear-to-br from-white/15 via-transparent to-black/15"></span></div>
  <div class="grid shrink-0 grid-cols-2 gap-2.5">${round.tiles.map((tile, index) => tileHtml(tile, index, round)).join('')}</div>
</div>`;
        } else {
            const cols = round.wide ? 'grid-cols-1 sm:grid-cols-2' : `grid-cols-2 ${{ 4: 'sm:grid-cols-4', 5: 'sm:grid-cols-5', 6: 'sm:grid-cols-6' }[count] || 'sm:grid-cols-4'}`;
            field.innerHTML = `<div class="grid h-full auto-rows-fr ${cols} gap-2.5 sm:gap-3">${round.tiles.map((tile, index) => tileHtml(tile, index, round)).join('')}</div>`;
        }
        // The ends of a full strip are always named; a very first round names every step.
        if (round.ends) {
            const labels = field.querySelectorAll('[data-label]');
            const all = firstPlay && roundIndex === 0;
            labels.forEach((label, index) => {
                if (all || index === 0 || index === labels.length - 1) label.classList.replace('opacity-0', 'opacity-100');
            });
        }
        field.firstElementChild.animate([{ opacity: 0, transform: 'translateY(14px) scale(0.98)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
        $('[data-result]').innerHTML = roundIndex === 0
            ? `<span class="text-slate-300">${firstPlay ? 'The number is the shade: 50 lightest, 950 darkest.' : 'Three lives. A streak of 3 doubles your points.'}</span>`
            : $('[data-result]').innerHTML;
    }

    function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= rounds.length || lives <= 0) return finish();
        round = { ...rounds[roundIndex], done: false };
        round.total = round.time + (firstPlay ? 2 : 0);
        round.left = round.total;
        round.tick = 0;
        if (roundIndex) $('[data-result]').innerHTML = '<span class="text-slate-500">Tap before the light fades.</span>';
        renderRound();
        drawLight();
        updateStats();
        sfx.whoosh();
    }

    function drawLight() {
        const part = Math.max(0, round.left / round.total);
        light.style.transform = `scaleX(${part})`;
        const low = part < 0.3;
        light.style.backgroundColor = low ? '#ff4fd8' : '';
        light.style.boxShadow = low ? '0 0 14px rgba(255,79,216,0.9)' : '';
        const code = $('[data-code]');
        if (code) {
            code.style.opacity = `${0.5 + 0.5 * part}`;
            code.style.textShadow = `0 0 ${Math.round(part * 26)}px rgba(164,139,255,${(0.35 + part * 0.6).toFixed(2)})`;
        }
    }

    function colorOf(element) {
        if (!element) return '';
        const ink = element.querySelector('[data-ink]');
        const style = getComputedStyle(ink || element);
        return ink && !ink.classList.contains('absolute') ? style.color : style.backgroundColor;
    }

    function reveal(chosen) {
        const tiles = [...field.querySelectorAll('[data-i]')];
        field.querySelectorAll('[data-label]').forEach(label => label.classList.replace('opacity-0', 'opacity-100'));
        tiles.forEach((tile, index) => {
            if (index === round.correct) {
                tile.classList.add('z-10', 'ring-4', 'ring-neon-lime');
                tile.classList.remove('ring-1', 'ring-white/15');
                tile.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
            } else if (index === chosen) {
                tile.classList.add('ring-4', 'ring-neon-pink');
                tile.classList.remove('ring-1', 'ring-white/15');
            } else {
                tile.classList.add('opacity-40');
            }
        });
        const code = $('[data-code]');
        if (code) {
            code.style.opacity = '1';
            if (round.layout === 'reverse') code.textContent = round.prompt;
        }
        return tiles;
    }

    // The player's tap (and the bot's): index of the tile, or -1 when the light ran out.
    function choose(index) {
        if (!round || round.done || ended || shell.paused || shell.over) return;
        if (index >= round.tiles.length) return;
        round.done = true;
        $('[data-result]').style.opacity = '1';
        const hit = index === round.correct;
        const tiles = reveal(index);
        const target = round.layout === 'reverse' ? $('[data-swatch]') : tiles[round.correct];
        const color = colorOf(target);
        const shown = round.mode === 'opacity' ? `${round.prompt.slice(3).replace('/', ' at ')}% alpha` : color;
        const value = round.mode === 'gradient' ? '' : ` <span class="text-slate-500">=</span> <span class="font-mono text-slate-300">${esc(shown)}</span>`;
        const answer = `<code class="font-bold text-neon-cyan">${esc(round.prompt)}</code>${value}`;
        if (hit) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            correctCount++;
            const gained = Math.round((100 + 100 * (round.left / round.total)) * multiplier());
            score += gained;
            sfx.hit(Math.min(streak, 7));
            if (streak > 0 && streak % 3 === 0) sfx.perfect();
            const { x, y } = fx.center(tiles[index]);
            const tint = /^(oklch|rgb|color|#)/.test(color) ? color : '#a48bff';
            fx.burst(x, y, { count: 34, colors: [tint, '#ffffff', tint, '#a48bff'] });
            fx.text(x, y - 30, `+${gained}`, '#b6ff4a', 28, 0.9);
            if (streak % 3 === 0 && streak <= 9) $('[data-mult]').animate([{ transform: 'scale(2.4)', filter: 'brightness(2)' }, { transform: 'scale(1)', filter: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,1.5,.4,1)' });
            shell.bump('score');
            shell.bump('streak');
            $('[data-mode]').innerHTML = '<span class="font-black tracking-widest text-neon-lime">EXACT</span>';
            $('[data-result]').innerHTML = `${answer}<br><span class="text-slate-400">${esc(TIPS[round.mode])}</span>`;
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(field, 9);
            shell.bump('lives');
            const picked = index >= 0 ? round.tiles[index].cls : null;
            const why = index < 0 ? 'The light ran out.' : round.mode === 'opacity' || round.mode === 'gradient' ? `You tapped ${round.tiles[index].label}.` : `You tapped ${picked}.`;
            review.push({ q: `${MODE_TEXT[round.mode]} (${round.mode === 'reverse' ? 'swatch' : round.prompt})`, a: round.layout === 'reverse' ? round.prompt : round.tiles[round.correct].cls, note: `${why} ${TIPS[round.mode]}` });
            $('[data-mode]').innerHTML = `<span class="font-black tracking-widest text-neon-pink">${index < 0 ? 'TOO SLOW' : 'MISS'}</span>`;
            $('[data-result]').innerHTML = `${answer}<br><span class="text-slate-400">${esc(TIPS[round.mode])}</span>`;
        }
        updateStats();
        after(hit ? 1.25 : 2.3, nextRound);
    }

    const onDown = event => {
        const tile = event.target.closest('[data-i]');
        if (!tile || !field.contains(tile)) return;
        event.preventDefault();
        choose(Number(tile.dataset.i));
    };
    const onKey = event => {
        if (event.key >= '1' && event.key <= '9' && round?.layout === 'reverse') choose(Number(event.key) - 1);
    };
    field.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);

    api.test?.({ current: () => (round && !round.done && !ended ? { correct: round.correct, mode: round.mode } : null), pick: choose });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && correctCount >= rounds.length - 1 ? 3 : survived ? 2 : correctCount >= 8 ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Exact picks', `${correctCount} / ${rounds.length}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Stars', 'finish: 2 · one miss at most: 3']],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
        field.removeEventListener('pointerdown', onDown);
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
        if (round.left < 2.2) {
            round.tick -= dt;
            if (round.tick <= 0) {
                round.tick = 0.45;
                sfx.step();
            }
        }
        drawLight();
        if (round.left <= 0) choose(-1);
    });
    return done;
}

export async function bot(hooks) {
    const current = hooks.current();
    if (current) hooks.pick(current.correct);
}
