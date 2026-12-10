// Patch Job: the wall is painted with a real color class. Drag the sliders until your patch of paint vanishes into it.
// The class is spelled out live while you mix, so the eye does the matching and the name comes for free.
// Rounds ramp from one slider (shade) to hue, both, opacity (/40) and finally all three at once.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { SHADES, HUES, ALPHAS, PLAN, MODE_TEXT, TIPS, QUIPS } from '../../data/patchjob.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const STEPS = { hue: HUES, shade: SHADES, alpha: ALPHAS };
const NAMES = { hue: 'Hue', shade: 'Shade', alpha: 'Opacity' };
const CHECKER = 'background-image:repeating-conic-gradient(#f8fafc 0 25%,#94a3b8 0 50%);background-size:24px 24px;';
const pick = list => list[Math.floor(Math.random() * list.length)];
const between = (low, high) => low + Math.floor(Math.random() * (high - low + 1));

const solid = mix => `bg-${HUES[mix.hue]}-${SHADES[mix.shade]}`;
const full = mix => solid(mix) + (ALPHAS[mix.alpha] < 100 ? `/${ALPHAS[mix.alpha]}` : '');
const valueText = (key, index) => key === 'hue' ? HUES[index] : key === 'shade' ? `${SHADES[index]}` : ALPHAS[index] < 100 ? `/${ALPHAS[index]}` : 'no slash';

// How many slider steps apart two mixes are. Red and rose sit at the two ends of the hue slider but are neighbours.
function distance(a, b, keys) {
    return keys.reduce((sum, key) => {
        const gap = Math.abs(a[key] - b[key]);
        return sum + (key === 'hue' ? Math.min(gap, HUES.length - gap) : gap);
    }, 0);
}

// Builds one round from a line of the plan: the wall's mix and where the player's sliders start.
function build(plan, usedHues) {
    let hue = between(0, HUES.length - 1);
    for (let tries = 0; tries < 20 && usedHues.includes(hue); tries++) hue = between(0, HUES.length - 1);
    usedHues.push(hue);
    if (usedHues.length > 8) usedHues.shift();
    const tunes = key => plan.sliders.includes(key);
    const target = { hue, shade: tunes('shade') ? between(1, 9) : between(4, 6), alpha: tunes('alpha') ? between(1, 8) : ALPHAS.length - 1 };
    const start = { ...target };
    for (const key of plan.sliders) {
        do start[key] = between(0, STEPS[key].length - 1);
        while (Math.abs(start[key] - target[key]) < 3);
    }
    return { plan, mode: plan.mode, time: plan.time, target, start };
}

export default async function patchjob(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const used = [];
    const rounds = PLAN.map(plan => build(plan, used));

    shell.body.innerHTML = `
<div data-root class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="relative shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-3 pb-3.5 text-center backdrop-blur">
    <div class="flex items-center justify-between gap-2">
      <span data-round class="w-12 shrink-0 text-left font-mono text-xs font-bold text-slate-400"></span>
      <p data-mode class="min-w-0 text-sm font-semibold text-slate-200 sm:text-lg"></p>
      <span class="flex w-12 shrink-0 justify-end"><span data-mult class="rounded-full bg-neon-violet/20 px-2.5 py-0.5 text-xs font-bold text-neon-violet">x1</span></span>
    </div>
    <div class="mt-2.5 flex justify-center">
      <div class="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
        <div data-light class="mx-auto h-full w-full origin-center rounded-full bg-neon-violet shadow-[0_0_14px_rgba(164,139,255,0.9)]"></div>
      </div>
    </div>
  </div>
  <div data-wall class="relative min-h-28 flex-1 overflow-hidden rounded-2xl ring-1 ring-white/15" style="${CHECKER}">
    <div data-target class="absolute inset-0"></div>
    <span class="absolute top-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-xs font-bold tracking-wide text-white/90">THE WALL</span>
    <div data-patch class="absolute overflow-hidden" style="${CHECKER}"><div data-paint-layer class="absolute inset-0"></div></div>
    <div data-tape class="pointer-events-none absolute transition-opacity duration-300 [filter:drop-shadow(0_0_1.5px_rgba(0,0,0,0.9))]">
      <span class="absolute -top-1 -left-1 size-4 border-t-2 border-l-2 border-white"></span>
      <span class="absolute -top-1 -right-1 size-4 border-t-2 border-r-2 border-white"></span>
      <span class="absolute -bottom-1 -left-1 size-4 border-b-2 border-l-2 border-white"></span>
      <span class="absolute -right-1 -bottom-1 size-4 border-r-2 border-b-2 border-white"></span>
      <span data-tag class="absolute top-1.5 left-1/2 -translate-x-1/2 rounded-md bg-black/60 px-2 py-0.5 text-xs font-bold tracking-wide whitespace-nowrap text-white/90">YOUR PATCH</span>
    </div>
    <div data-verdict class="absolute inset-x-2 bottom-2 hidden rounded-xl bg-black/80 px-3 py-2 text-center text-sm leading-snug text-slate-300 backdrop-blur"></div>
  </div>
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 p-3 backdrop-blur">
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs font-semibold tracking-wide text-slate-400 uppercase">Your mix</span>
      <code data-readout class="font-mono text-xl font-black text-white sm:text-2xl"></code>
    </div>
    <div data-sliders class="mt-1.5 flex flex-col gap-2"></div>
    <button data-paint class="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon-violet font-display text-base font-black tracking-wide text-void-950 outline-0 transition-transform duration-100 active:scale-[0.97] disabled:opacity-40">PAINT IT <kbd class="rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const wall = $('[data-wall]');
    const targetLayer = $('[data-target]');
    const patch = $('[data-patch]');
    const paintLayer = $('[data-paint-layer]');
    const tape = $('[data-tape]');
    const verdict = $('[data-verdict]');
    const sliders = $('[data-sliders]');
    const paintButton = $('[data-paint]');
    const light = $('[data-light]');
    const { holder } = await precompile(HUES.flatMap(hue => SHADES.map(shade => `bg-${hue}-${shade}`)));

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let exactCount = 0;
    let closeCount = 0;
    let roundIndex = -1;
    let round = null;
    let mix = null;
    let focus = null;
    let drag = null;
    let ended = false;
    let finished = null;
    const review = [];
    const timers = [];
    const after = (seconds, fn) => timers.push({ left: seconds, fn });
    const multiplier = () => Math.min(4, 1 + Math.floor(streak / 3));
    const live = () => round && !round.done && !ended && !shell.paused && !shell.over;

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
        const mult = $('[data-mult]');
        mult.textContent = `x${multiplier()}`;
        mult.className = `rounded-full px-2.5 py-0.5 text-xs font-bold ${multiplier() > 1 ? 'bg-neon-gold/20 text-neon-gold' : 'bg-neon-violet/20 text-neon-violet'}`;
    }

    // The patch sits on whole pixels and carries its own copy of the checker, shifted to line up with the wall's.
    function layoutPatch() {
        const width = Math.round(wall.clientWidth * 0.5);
        const height = Math.round(wall.clientHeight * 0.46);
        const left = Math.round((wall.clientWidth - width) / 2);
        const top = Math.round((wall.clientHeight - height) * 0.4);
        for (const box of [patch, tape]) Object.assign(box.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
        patch.style.backgroundPosition = `${-left}px ${-top}px`;
    }

    function sliderHtml(key) {
        const locked = !round.plan.sliders.includes(key);
        const segments = STEPS[key].map(() => '<span data-seg class="h-full flex-1"></span>').join('');
        return `
<div data-slider="${key}">
  <div class="flex items-baseline justify-between text-xs font-semibold">
    <span data-name class="text-slate-400">${NAMES[key]}${locked ? ' <span class="text-slate-500">&#128274; already right</span>' : ''}</span>
    <span data-val class="font-mono text-sm text-slate-200"></span>
  </div>
  <div data-track class="relative mt-1 flex ${locked ? 'pointer-events-none h-6 opacity-60' : 'h-11 cursor-ew-resize'} touch-none overflow-hidden rounded-xl ring-1 ring-white/15" ${key === 'alpha' ? `style="${CHECKER}"` : ''}>
    ${segments}
    <span data-ghost class="pointer-events-none absolute inset-y-0 hidden rounded-lg border-4 border-neon-lime shadow-[inset_0_0_0_2px_rgba(0,0,0,0.75)]"></span>
    <span data-thumb class="pointer-events-none absolute inset-y-0 rounded-lg border-4 border-white shadow-[inset_0_0_0_2px_rgba(0,0,0,0.75)]"></span>
  </div>
</div>`;
    }

    // Repaints everything that follows the mix: the patch, the class readout and every slider's track.
    function draw() {
        paintLayer.className = `absolute inset-0 ${solid(mix)}`;
        paintLayer.style.opacity = `${ALPHAS[mix.alpha] / 100}`;
        const part = (key, text) => `<span class="${round.plan.sliders.includes(key) ? 'text-neon-cyan' : ''}">${esc(text)}</span>`;
        $('[data-readout]').innerHTML = `bg-${part('hue', HUES[mix.hue])}-${part('shade', SHADES[mix.shade])}${ALPHAS[mix.alpha] < 100 ? part('alpha', `/${ALPHAS[mix.alpha]}`) : ''}`;
        for (const key of round.plan.show) {
            const box = sliders.querySelector(`[data-slider="${key}"]`);
            const count = STEPS[key].length;
            box.querySelectorAll('[data-seg]').forEach((segment, index) => {
                const at = { ...mix, [key]: index };
                segment.className = `h-full flex-1 ${solid(at)}`;
                segment.style.opacity = key === 'alpha' ? `${ALPHAS[index] / 100}` : '';
            });
            const thumb = box.querySelector('[data-thumb]');
            thumb.style.left = `${mix[key] / count * 100}%`;
            thumb.style.width = `${100 / count}%`;
            box.querySelector('[data-val]').textContent = valueText(key, mix[key]);
            box.querySelector('[data-name]').classList.toggle('text-neon-cyan', key === focus && round.plan.sliders.length > 1);
        }
    }

    // The one way a slider moves: the finger, the keys and the bot all come through here.
    function setValue(key, index) {
        if (!live() || !round.plan.sliders.includes(key)) return;
        const next = Math.max(0, Math.min(STEPS[key].length - 1, index));
        focus = key;
        if (next === mix[key]) return draw();
        mix[key] = next;
        sfx.key();
        draw();
    }

    function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= rounds.length || lives <= 0) return finish();
        round = { ...rounds[roundIndex], done: false };
        round.total = round.time + (firstPlay ? 3 : 0);
        round.left = round.total;
        round.tick = 0;
        mix = { ...round.start };
        focus = round.plan.sliders[0];
        drag = null;
        $('[data-round]').textContent = `${roundIndex + 1}/${rounds.length}`;
        $('[data-mode]').textContent = MODE_TEXT[round.mode];
        targetLayer.className = `absolute inset-0 ${solid(round.target)}`;
        targetLayer.style.opacity = `${ALPHAS[round.target.alpha] / 100}`;
        tape.style.opacity = '1';
        $('[data-tag]').textContent = 'YOUR PATCH';
        verdict.classList.add('hidden');
        paintButton.disabled = false;
        sliders.innerHTML = round.plan.show.map(sliderHtml).join('');
        layoutPatch();
        draw();
        wall.animate([{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' });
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
    }

    // Commits the mix as it stands. The button, Enter, the bot and the clock running out all end the round here.
    function paint(late = false) {
        if (!round || round.done || ended || shell.over || (shell.paused && !late)) return;
        round.done = true;
        drag = null;
        paintButton.disabled = true;
        const keys = round.plan.sliders;
        const off = distance(mix, round.target, keys);
        const wallClass = full(round.target);
        const mine = full(mix);
        const color = getComputedStyle(targetLayer).backgroundColor;
        const wrong = keys.filter(key => mix[key] !== round.target[key]);
        // Show where each slider should have been.
        for (const key of wrong) {
            const ghost = sliders.querySelector(`[data-slider="${key}"] [data-ghost]`);
            ghost.style.left = `${round.target[key] / STEPS[key].length * 100}%`;
            ghost.style.width = `${100 / STEPS[key].length}%`;
            ghost.classList.remove('hidden');
        }
        const answer = `<code class="font-bold text-neon-cyan">${esc(wallClass)}</code>`;
        let head;
        let body;
        if (off === 0) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            exactCount++;
            const gained = Math.round((150 + 100 * Math.max(0, round.left / round.total)) * multiplier());
            score += gained;
            sfx.hit(Math.min(streak, 7));
            if (streak % 3 === 0) sfx.perfect();
            tape.style.opacity = '0';
            const { x, y } = fx.center(patch);
            const tint = /^(oklch|rgb|color|#)/.test(color) ? color : '#a48bff';
            fx.burst(x, y, { count: 34, colors: [tint, '#ffffff', tint, '#a48bff'] });
            fx.text(x, y - 30, `+${gained}`, '#b6ff4a', 28, 0.9);
            if (streak % 3 === 0 && streak <= 9) $('[data-mult]').animate([{ transform: 'scale(2.4)', filter: 'brightness(2)' }, { transform: 'scale(1)', filter: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,1.5,.4,1)' });
            shell.bump('score');
            shell.bump('streak');
            head = '<span class="font-black tracking-widest text-neon-lime">SEAMLESS</span>';
            body = `${answer} <span class="text-slate-500">=</span> <span class="font-mono text-xs text-slate-300">${esc(color)}</span><br>${esc(pick(QUIPS.exact))}`;
        } else {
            const close = off === 1;
            streak = 0;
            if (close) {
                closeCount++;
                score += 60;
                sfx.lock();
                shell.bump('score');
            } else {
                lives--;
                sfx.hurt();
                fx.shake(wall, 9);
                shell.bump('lives');
            }
            $('[data-tag]').textContent = mine;
            review.push({ q: `Match the wall. ${MODE_TEXT[round.mode]}`, a: wallClass, note: `You painted ${mine}. ${wrong.map(key => TIPS[key]).join(' ')}` });
            head = close ? '<span class="font-black tracking-widest text-neon-gold">ONE STEP OFF</span>' : `<span class="font-black tracking-widest text-neon-pink">${late ? 'TOO SLOW' : 'IT SHOWS'}</span>`;
            body = `The wall is ${answer}. ${esc(pick(close ? QUIPS.close : late ? QUIPS.slow : QUIPS.miss))}<br><span class="text-slate-400">${esc(TIPS[wrong[0]])}</span>`;
        }
        $('[data-mode]').innerHTML = head;
        verdict.innerHTML = body;
        verdict.classList.remove('hidden');
        verdict.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
        updateStats();
        after(off === 0 ? 1.6 : 3, nextRound);
    }

    const indexAt = (track, key, clientX) => {
        const box = track.getBoundingClientRect();
        return Math.floor((clientX - box.left) / box.width * STEPS[key].length);
    };
    const onDown = event => {
        const track = event.target.closest('[data-track]');
        if (!track || !live()) return;
        event.preventDefault();
        const key = track.parentElement.dataset.slider;
        drag = { key, track };
        track.setPointerCapture?.(event.pointerId);
        setValue(key, indexAt(track, key, event.clientX));
    };
    const onMove = event => {
        if (drag) setValue(drag.key, indexAt(drag.track, drag.key, event.clientX));
    };
    const onUp = () => {
        drag = null;
    };
    const onPaint = event => {
        event.preventDefault();
        if (!shell.paused) paint();
    };
    const onKey = event => {
        if (!live()) return;
        const keys = round.plan.sliders;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') setValue(focus, mix[focus] + (event.key === 'ArrowLeft' ? -1 : 1));
        else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            focus = keys[(keys.indexOf(focus) + (event.key === 'ArrowUp' ? keys.length - 1 : 1)) % keys.length];
            draw();
        } else if (event.key === 'Enter' || event.key === ' ') paint();
        else return;
        event.preventDefault();
    };
    const onResize = () => layoutPatch();
    sliders.addEventListener('pointerdown', onDown);
    sliders.addEventListener('pointermove', onMove);
    sliders.addEventListener('pointerup', onUp);
    sliders.addEventListener('pointercancel', onUp);
    paintButton.addEventListener('click', onPaint);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    api.test?.({
        current: () => (round && !round.done && !ended ? { sliders: round.plan.sliders, target: round.target, mode: round.mode } : null),
        set: setValue,
        paint: () => paint()
    });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && exactCount >= rounds.length - 2 ? 3 : survived ? 2 : exactCount + closeCount >= 6 ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Seamless', `${exactCount} / ${rounds.length}`], ['One step off', `${closeCount}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Stars', `finish: 2 · ${rounds.length - 2} seamless: 3`]],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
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
        if (round.left < 3) {
            round.tick -= dt;
            if (round.tick <= 0) {
                round.tick = 0.45;
                sfx.step();
            }
        }
        drawLight();
        if (round.left <= 0) paint(true);
    });
    return done;
}

export async function bot(hooks) {
    const current = hooks.current();
    if (!current) return;
    for (const key of current.sliders) hooks.set(key, current.target[key]);
    hooks.paint();
}
