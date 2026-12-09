// Box Sorter: crates stamped with a class ride a conveyor belt. Tap a bin (or drag the crate into it) before the
// crate drops off the end. Early waves sort by CSS property, later waves by what the class does to the box.
import { h, esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { WAVES } from '../../data/sorter.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const TONES = [
    { text: 'text-neon-cyan', border: 'border-neon-cyan/60', glow: 'rgba(94,242,255,0.55)', hex: '#5ef2ff' },
    { text: 'text-neon-pink', border: 'border-neon-pink/60', glow: 'rgba(255,79,216,0.55)', hex: '#ff4fd8' },
    { text: 'text-neon-gold', border: 'border-neon-gold/60', glow: 'rgba(255,210,74,0.55)', hex: '#ffd24a' },
    { text: 'text-neon-violet', border: 'border-neon-violet/60', glow: 'rgba(164,139,255,0.55)', hex: '#a48bff' }
];
const START_LIVES = 5;

const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};

// The crates of one wave: every `must` class, filled up with random others, never the same bin three times in a row.
function pickCrates(wave) {
    const must = wave.crates.filter(crate => wave.must.includes(crate[0]));
    const rest = shuffle(wave.crates.filter(crate => !wave.must.includes(crate[0]))).slice(0, Math.max(0, wave.take - must.length));
    let list = shuffle([...must, ...rest]);
    for (let tries = 0; tries < 20 && list.some((crate, index) => index > 1 && crate[1] === list[index - 1][1] && crate[1] === list[index - 2][1]); tries++) list = shuffle(list);
    return list.map(([cls, bin, css, why]) => ({ cls, bin, css, why }));
}

const crateHtml = cls => `
<div class="pointer-events-auto absolute top-0 left-0 w-52 cursor-grab touch-none rounded-xl border-2 border-amber-300/80 bg-linear-to-b from-amber-600 to-amber-800 p-1 shadow-[0_10px_26px_rgba(0,0,0,0.6)] will-change-transform">
  <div class="rounded-lg border border-black/30 bg-[repeating-linear-gradient(90deg,rgba(0,0,0,0.16)_0_2px,transparent_2px_30px)] px-1 py-2.5 text-center">
    <p class="text-xs leading-none font-bold tracking-[0.25em] text-amber-100/80 uppercase">class</p>
    <p class="mt-1 font-mono text-lg leading-tight font-black whitespace-nowrap text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.6)]">${esc(cls)}</p>
  </div>
</div>`;

export default async function sorter(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const waves = WAVES.map(wave => ({ ...wave, list: pickCrates(wave) }));
    const total = waves.reduce((sum, wave) => sum + wave.list.length, 0);

    shell.body.innerHTML = `
<div data-root class="relative mx-auto flex h-full max-w-3xl touch-none flex-col gap-2 overflow-hidden p-3 select-none sm:gap-3 sm:p-5">
  <div class="rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2 text-center backdrop-blur">
    <p data-wave class="text-xs font-bold tracking-[0.25em] text-neon-lime uppercase">Wave 1</p>
    <h3 data-title class="text-lg leading-tight font-black sm:text-2xl"></h3>
  </div>
  <div data-belt class="relative mx-auto min-h-40 w-full max-w-md flex-1 overflow-hidden rounded-2xl border border-white/10 bg-void-950/55 shadow-[inset_0_0_40px_rgba(0,0,0,0.7)]">
    <div data-tread class="absolute inset-y-0 right-6 left-6 bg-[repeating-linear-gradient(180deg,rgba(255,255,255,0.09)_0_3px,transparent_3px_34px)]"></div>
    <div class="absolute inset-y-0 left-0 w-6 border-r border-white/10 bg-[repeating-linear-gradient(180deg,#ffd24a_0_10px,#1c1f4d_10px_20px)] opacity-40"></div>
    <div class="absolute inset-y-0 right-0 w-6 border-l border-white/10 bg-[repeating-linear-gradient(180deg,#ffd24a_0_10px,#1c1f4d_10px_20px)] opacity-40"></div>
    <div data-danger class="absolute inset-x-0 bottom-0 flex h-14 items-end justify-center bg-linear-to-t from-neon-pink/45 to-transparent pb-1 text-xs font-black tracking-[0.3em] text-neon-pink/90 uppercase opacity-40">&#9660; edge &#9660;</div>
    <p data-banner class="pointer-events-none absolute inset-x-8 top-1/2 hidden -translate-y-1/2 text-center"></p>
  </div>
  <div data-info class="flex min-h-[4.5rem] items-center rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2 text-sm leading-snug backdrop-blur"></div>
  <div data-bins class="grid gap-2"></div>
  <p class="keys-only hidden text-center text-xs text-slate-400 sm:block">Tap a bin, drag the crate, or press <kbd class="rounded bg-white/10 px-1.5">1</kbd>-<kbd class="rounded bg-white/10 px-1.5">4</kbd></p>
  <div data-layer class="pointer-events-none absolute inset-0 z-10"></div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const rootEl = $('[data-root]');
    const beltEl = $('[data-belt]');
    const treadEl = $('[data-tread]');
    const dangerEl = $('[data-danger]');
    const bannerEl = $('[data-banner]');
    const infoEl = $('[data-info]');
    const binsEl = $('[data-bins]');
    const layerEl = $('[data-layer]');
    // An unseen crate, so Tailwind has the crate's CSS ready before the first one rolls in.
    const primer = h(crateHtml('primer'));
    primer.classList.add('invisible');
    primer.style.pointerEvents = 'none';
    layerEl.append(primer);

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = START_LIVES;
    let sorted = 0;
    let done = 0;
    let waveIndex = -1;
    let crateIndex = 0;
    let wave = null;
    let crate = null;
    let phase = 'idle';
    let timer = 0;
    let tread = 0;
    let finished = null;
    const review = [];

    const multiplier = () => Math.min(5, 1 + Math.floor(streak / 4));
    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}<span class="ml-1 text-xs text-neon-gold">x${multiplier()}</span>`);
        shell.stat('lives', `<span class="text-neon-pink">&#9829;</span> ${lives}`);
    };
    const info = html => {
        infoEl.innerHTML = `<div class="animate-rise w-full">${html}</div>`;
    };

    function geometry() {
        const root = rootEl.getBoundingClientRect();
        const belt = beltEl.getBoundingClientRect();
        return { left: belt.left - root.left, top: belt.top - root.top, width: belt.width, height: belt.height };
    }

    function startWave() {
        waveIndex++;
        if (waveIndex >= waves.length) return finish();
        wave = waves[waveIndex];
        crateIndex = 0;
        $('[data-wave]').textContent = `Wave ${waveIndex + 1} of ${waves.length}`;
        $('[data-title]').textContent = wave.title;
        binsEl.className = `grid gap-2 ${wave.bins.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`;
        binsEl.innerHTML = wave.bins.map((bin, index) => {
            const tone = TONES[index];
            return `<button data-bin="${index}" class="animate-pop relative min-h-[4.25rem] rounded-2xl border-2 ${tone.border} bg-void-900/85 px-1.5 pt-2 pb-1.5 text-center backdrop-blur transition-transform active:scale-95" style="animation-delay:${index * 70}ms">
  <span class="absolute -top-1.5 left-1/2 h-1.5 w-2/3 -translate-x-1/2 rounded-t-md bg-current ${tone.text} opacity-70"></span>
  <span class="block text-base leading-tight font-black ${tone.text} ${/^[a-z-]+$/.test(bin.label) ? 'font-mono' : ''}">${esc(bin.label)}</span>
  <span class="block text-xs leading-tight text-slate-300">${esc(bin.sub)}</span>
  <kbd class="absolute top-1 right-1.5 rounded bg-white/10 px-1 text-xs text-slate-400">${index + 1}</kbd>
</button>`;
        }).join('');
        bannerEl.innerHTML = `<span class="animate-pop block text-xs font-bold tracking-[0.3em] text-neon-lime uppercase">Wave ${waveIndex + 1}</span><span class="animate-pop block text-2xl font-black text-white drop-shadow-[0_0_16px_rgba(182,255,74,0.6)]">${esc(wave.title)}</span>`;
        bannerEl.classList.remove('hidden');
        info(`<p class="text-center text-slate-200">${esc(wave.hint)}</p>`);
        if (waveIndex > 0) sfx.whoosh();
        phase = 'wait';
        timer = waveIndex === 0 ? 1.1 : 1.9;
    }

    function spawn() {
        bannerEl.classList.add('hidden');
        const data = wave.list[crateIndex];
        const el = h(crateHtml(data.cls));
        layerEl.append(el);
        const duration = Math.max(4.2, 7.6 - done * 0.11) * (firstPlay ? 1.2 : 1);
        crate = { ...data, el, t: 0, duration, x: 0, y: 0, dragging: false, drag: null, width: 208, height: 76 };
        place();
        el.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1.5,.4,1)' });
        attachDrag(crate);
        phase = 'falling';
    }

    function place() {
        if (!crate || crate.dragging) return;
        const g = geometry();
        const progress = Math.min(1, crate.t / crate.duration);
        crate.width = crate.el.offsetWidth || crate.width;
        crate.height = crate.el.offsetHeight || crate.height;
        crate.x = g.left + (g.width - crate.width) / 2;
        crate.y = g.top + 8 + progress * (g.height - crate.height * 0.55 - 8);
        crate.el.style.transform = `translate(${crate.x}px, ${crate.y}px)`;
    }

    function binAt(x, y) {
        const el = document.elementsFromPoint(x, y).find(node => node.closest?.('[data-bin]'));
        return el ? Number(el.closest('[data-bin]').dataset.bin) : -1;
    }

    function attachDrag(target) {
        const el = target.el;
        el.addEventListener('pointerdown', event => {
            if (phase !== 'falling' || crate !== target || shell.paused) return;
            el.setPointerCapture?.(event.pointerId);
            target.drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, offsetX: event.clientX - target.x, offsetY: event.clientY - target.y };
        });
        el.addEventListener('pointermove', event => {
            const drag = target.drag;
            if (!drag || drag.id !== event.pointerId || crate !== target || phase !== 'falling') return;
            if (!target.dragging && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 8) {
                target.dragging = true;
                el.classList.add('cursor-grabbing');
            }
            if (!target.dragging) return;
            target.x = event.clientX - drag.offsetX;
            target.y = event.clientY - drag.offsetY;
            el.style.transform = `translate(${target.x}px, ${target.y}px) rotate(-3deg) scale(1.05)`;
            const over = binAt(event.clientX, event.clientY);
            binsEl.querySelectorAll('[data-bin]').forEach((bin, index) => bin.classList.toggle('brightness-150', index === over));
        });
        const release = event => {
            const drag = target.drag;
            if (!drag || drag.id !== event.pointerId) return;
            target.drag = null;
            binsEl.querySelectorAll('[data-bin]').forEach(bin => bin.classList.remove('brightness-150'));
            if (!target.dragging) return;
            target.dragging = false;
            el.classList.remove('cursor-grabbing');
            if (crate !== target || phase !== 'falling') return;
            const over = event.type === 'pointerup' ? binAt(event.clientX, event.clientY) : -1;
            if (over >= 0) sort(over);
            else place();
        };
        el.addEventListener('pointerup', release);
        el.addEventListener('pointercancel', release);
    }

    function fly(target, binEl, ok) {
        const root = rootEl.getBoundingClientRect();
        const bin = binEl.getBoundingClientRect();
        const toX = bin.left - root.left + bin.width / 2 - target.width / 2;
        const toY = bin.top - root.top + bin.height / 2 - target.height / 2;
        const animation = target.el.animate([
            { transform: `translate(${target.x}px, ${target.y}px) scale(1)`, opacity: 1 },
            { transform: `translate(${toX}px, ${toY}px) scale(0.3)`, opacity: 0.15 }
        ], { duration: ok ? 300 : 620, easing: 'cubic-bezier(.5,0,.75,.5)', fill: 'forwards' });
        animation.onfinish = () => target.el.remove();
        setTimeout(() => target.el.remove(), 900);
    }

    function flashBin(binEl, tone, ok) {
        binEl.animate([
            { transform: 'scale(1.12)', boxShadow: `0 0 34px ${ok ? tone.glow : 'rgba(255,79,216,0.7)'}`, background: ok ? tone.glow : 'rgba(255,79,216,0.35)' },
            { transform: 'scale(1)', boxShadow: '0 0 0 rgba(0,0,0,0)' }
        ], { duration: ok ? 420 : 520, easing: 'ease-out' });
    }

    function explain(target, ok, lead) {
        const bin = wave.bins.find(item => item.id === target.bin);
        info(`<p><span class="font-black ${ok ? 'text-neon-lime' : 'text-neon-pink'}">${ok ? '&#10003;' : '&#10007;'} ${lead}</span> <code class="font-mono font-bold text-neon-cyan">${esc(target.cls)}</code> &rarr; <b class="text-white">${esc(bin.label)}</b></p>
<p class="truncate font-mono text-xs text-neon-gold">${esc(target.css)}</p>
<p class="text-slate-300">${esc(target.why)}</p>`);
    }

    function settle(ok) {
        done++;
        crateIndex++;
        crate = null;
        updateStats();
        phase = 'wait';
        timer = ok ? 0.7 : 2.3;
        if (lives <= 0) timer = 1.6;
    }

    // The player's answer: bin index. Also what the bot calls.
    function sort(index) {
        if (phase !== 'falling' || !crate || shell.paused || shell.over) return false;
        const target = crate;
        const correctIndex = wave.bins.findIndex(bin => bin.id === target.bin);
        const bins = [...binsEl.querySelectorAll('[data-bin]')];
        const ok = index === correctIndex;
        if (ok) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            sorted++;
            const gained = (100 + Math.round(50 * (1 - target.t / target.duration))) * multiplier();
            score += gained;
            const { x, y } = fx.center(bins[index]);
            fx.burst(x, y, { count: 30, colors: [TONES[index].hex, '#ffffff', '#b6ff4a'] });
            fx.text(x, y - 34, `+${gained}`, '#b6ff4a', 26, 0.9);
            if (streak > 0 && streak % 4 === 0 && multiplier() <= 5) fx.text(x, y - 70, `x${multiplier()} streak`, '#ffd24a', 22, 1.1);
            sfx.hit(streak);
            shell.bump('score');
            shell.bump('streak');
            flashBin(bins[index], TONES[index], true);
            fly(target, bins[index], true);
            explain(target, true, 'Sorted');
        } else {
            streak = 0;
            lives--;
            sfx.miss();
            fx.shake(beltEl, 9);
            shell.bump('lives');
            flashBin(bins[index], TONES[index], false);
            setTimeout(() => !shell.over && flashBin(bins[correctIndex], TONES[correctIndex], true), 260);
            bins[correctIndex].animate([{ outline: '3px solid #b6ff4a', outlineOffset: '2px' }, { outline: '3px solid rgba(182,255,74,0)', outlineOffset: '6px' }], { duration: 1800 });
            target.el.classList.add('animate-shake');
            fly(target, bins[correctIndex], false);
            explain(target, false, 'Wrong bin.');
            review.push({ q: `${target.cls}: which bin? (${wave.title})`, a: wave.bins[correctIndex].label, note: `${target.css} ${target.why} You chose "${wave.bins[index].label}".` });
        }
        settle(ok);
        return ok;
    }

    function fell() {
        const target = crate;
        const correctIndex = wave.bins.findIndex(bin => bin.id === target.bin);
        const bins = [...binsEl.querySelectorAll('[data-bin]')];
        streak = 0;
        lives--;
        sfx.hurt();
        fx.shake(beltEl, 9);
        shell.bump('lives');
        const animation = target.el.animate([
            { transform: `translate(${target.x}px, ${target.y}px) rotate(0deg)`, opacity: 1 },
            { transform: `translate(${target.x + 30}px, ${target.y + 150}px) rotate(38deg)`, opacity: 0 }
        ], { duration: 480, easing: 'ease-in', fill: 'forwards' });
        animation.onfinish = () => target.el.remove();
        setTimeout(() => target.el.remove(), 800);
        bins[correctIndex].animate([{ outline: '3px solid #b6ff4a', outlineOffset: '2px' }, { outline: '3px solid rgba(182,255,74,0)', outlineOffset: '6px' }], { duration: 1800 });
        flashBin(bins[correctIndex], TONES[correctIndex], true);
        explain(target, false, 'Fell off the belt.');
        review.push({ q: `${target.cls}: which bin? (${wave.title})`, a: wave.bins[correctIndex].label, note: `${target.css} ${target.why} It fell off the belt.` });
        settle(false);
    }

    const onKey = event => {
        const index = '1234'.indexOf(event.key);
        if (index >= 0 && wave && index < wave.bins.length) {
            event.preventDefault();
            sort(index);
        }
    };
    const onBin = event => {
        const bin = event.target.closest('[data-bin]');
        if (bin) sort(Number(bin.dataset.bin));
    };
    document.addEventListener('keydown', onKey);
    binsEl.addEventListener('click', onBin);
    window.addEventListener('resize', place);

    api.test?.({
        current: () => (phase === 'falling' && crate ? { cls: crate.cls, bin: wave.bins.findIndex(bin => bin.id === crate.bin) } : null),
        sort
    });

    const result = new Promise(resolve => {
        finished = resolve;
    });

    updateStats();
    $('[data-title]').textContent = WAVES[0].title;
    info('<p class="text-center text-slate-200">Tap the bin where each crate belongs, or drag the crate into it.</p>');
    await shell.countdown();
    if (shell.over) return result;
    startWave();

    api.loop(dt => {
        if (phase === 'wait') {
            timer -= dt;
            if (timer > 0) return;
            if (lives <= 0) return finish();
            if (crateIndex >= wave.list.length) return startWave();
            return spawn();
        }
        if (phase !== 'falling' || !crate) return;
        crate.t += dt;
        const g = geometry();
        tread = (tread + dt * (g.height / crate.duration)) % 34;
        treadEl.style.backgroundPositionY = `${tread}px`;
        const progress = crate.t / crate.duration;
        dangerEl.style.opacity = progress > 0.7 ? `${0.5 + 0.5 * Math.abs(Math.sin(crate.t * 9))}` : '0.4';
        if (progress >= 1) return fell();
        place();
    });

    function cleanup() {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', place);
    }

    function finish() {
        if (shell.over) return;
        shell.over = true;
        phase = 'done';
        cleanup();
        const misses = done - sorted;
        const survived = lives > 0;
        const stars = survived ? (misses <= 1 ? 3 : misses <= 3 ? 2 : 1) : (sorted >= total * 0.6 ? 1 : 0);
        finished({
            won: stars > 0, score, stars,
            lines: [['Crates sorted', `${sorted} / ${total}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${START_LIVES}`], ['Waves reached', `${Math.min(waveIndex + 1, waves.length)} / ${waves.length}`]],
            review
        });
    }
    shell.onCleanup = cleanup;
    return result;
}

export async function bot(hooks) {
    const crate = hooks.current();
    if (crate) hooks.sort(crate.bin);
}
