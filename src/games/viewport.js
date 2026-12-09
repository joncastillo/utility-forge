// Viewport Pilot: drag a mini browser window wider and narrower until the layout does what the order says,
// then tap Hold. The class that is winning at the current width lights up in the code line while you drag.
// The window is a div, so the viewport classes in the prompt (md:) run here as container queries (@min-[48rem]:).
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { ORDERS, BREAKPOINTS, MIN_WIDTH, MAX_WIDTH } from '../../data/viewport.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'round', label: 'Order' }, { id: 'time', label: 'Time' }] };

const ROUNDS = 10;
const BP = Object.fromEntries(BREAKPOINTS.map(point => [point.name, point.rem]));
BP['2xl'] = 96;

// 'md:max-lg:block' -> { lo: 768, hi: 1024, container: '@min-[48rem]:@max-[64rem]:block', variants: 2 }
function parse(token) {
    const parts = token.split(':');
    const utility = parts.pop();
    let lo = 0;
    let hi = Infinity;
    const container = parts.map(part => {
        const max = part.startsWith('max-');
        const name = part.replace(/^(max|min)-/, '');
        const arbitrary = name.match(/^\[(\d+)px\]$/);
        const px = arbitrary ? +arbitrary[1] : BP[name] * 16;
        if (max) hi = Math.min(hi, px);
        else lo = Math.max(lo, px);
        return `@${max ? 'max' : 'min'}-[${arbitrary ? `${px}px` : `${BP[name]}rem`}]`;
    });
    return { token, lo, hi, variants: parts.length, container: [...container, utility].join(':') };
}

// The class that wins at a width: it has to match, and the one with more conditions, then the later breakpoint, wins.
function winnerAt(parsed, width) {
    let best = null;
    for (const item of parsed) {
        if (width < item.lo || width >= item.hi) continue;
        if (!best || item.variants > best.variants || (item.variants === best.variants && item.lo >= best.lo)) best = item;
    }
    return best;
}

function zoneOf(parsed, goal) {
    let lo = null;
    let hi = null;
    for (let width = MIN_WIDTH; width <= MAX_WIDTH; width++) {
        if (winnerAt(parsed, width)?.token !== goal) continue;
        lo ??= width;
        hi = width;
    }
    return { lo, hi };
}

const shuffle = list => {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
};

const px2rem = px => `${+(px / 16).toFixed(2)}rem`;

export default async function viewport(shell, game, api) {
    const first = api.stars(game.id) === 0;
    const tier = number => shuffle(ORDERS.filter(order => order.tier === number));
    const orders = [...tier(1).slice(0, 3), ...tier(2), ...tier(3)].slice(0, ROUNDS).map(order => {
        const parsed = order.code.map(parse);
        return { ...order, parsed, zone: zoneOf(parsed, order.goal), html: order.scene.replace('{code}', `ring-8 ring-fuchsia-500/0 ${parsed.map(item => item.container).join(' ')}`) };
    });

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-5xl flex-col gap-2 p-3 select-none sm:gap-3 sm:p-5">
  <div data-panel class="rounded-2xl border border-white/10 bg-void-900/80 p-3 backdrop-blur sm:p-4">
    <div class="flex items-center justify-between gap-3">
      <p data-count class="text-xs font-bold tracking-[0.25em] text-neon-cyan uppercase"></p>
      <p data-verdict class="truncate text-right text-sm font-bold"></p>
    </div>
    <h3 data-order class="mt-1 text-xl leading-tight font-black sm:text-3xl"></h3>
    <div data-code class="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-sm sm:text-base"></div>
    <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div data-timer class="h-full w-full origin-left rounded-full bg-neon-cyan"></div></div>
  </div>
  <div data-stage class="relative min-h-0 flex-1 touch-none">
    <div data-rig class="absolute top-0 left-0 cursor-ew-resize">
      <div data-ruler class="relative h-12"></div>
      <div data-track class="pointer-events-none absolute top-12 left-0 overflow-hidden rounded-xl border border-dashed border-white/20 bg-void-950/40"></div>
      <div data-win class="relative overflow-hidden rounded-xl bg-slate-50 shadow-[0_0_0_2px_rgba(94,242,255,0.7),0_0_30px_rgba(94,242,255,0.25)]">
        <div data-page class="@container pointer-events-none origin-top-left overflow-hidden"></div>
      </div>
      <div data-handle class="absolute grid w-11 -translate-x-1/2 place-items-center">
        <div class="grid h-20 w-7 place-items-center rounded-full border border-white/40 bg-neon-cyan text-void-950 shadow-[0_0_20px_rgba(94,242,255,0.8)]"><span class="text-sm leading-none font-black">&#8942;&#8942;</span></div>
      </div>
    </div>
  </div>
  <div class="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-void-900/80 px-3 py-2 backdrop-blur">
    <p class="font-mono text-lg font-bold tabular-nums sm:text-xl"><span data-px class="text-white"></span> <span class="text-slate-500">=</span> <span data-rem class="text-neon-cyan"></span></p>
    <div data-bps class="flex gap-1 font-mono text-sm font-bold"></div>
  </div>
  <p data-tip class="min-h-[3.75rem] px-1 text-sm leading-snug text-slate-300 sm:min-h-10"></p>
  <div class="flex items-stretch gap-2 pb-[env(safe-area-inset-bottom)]">
    <button data-nudge="-16" aria-label="Narrower" class="grid min-h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/15 bg-void-900/80 text-2xl font-black text-slate-200 backdrop-blur active:scale-95">&#9664;</button>
    <button data-hold class="min-h-14 flex-1 rounded-2xl bg-neon-cyan text-xl font-black tracking-wide text-void-950 shadow-[0_0_30px_rgba(94,242,255,0.5)] transition active:scale-95 disabled:opacity-40">HOLD <kbd class="ml-2 rounded bg-black/20 px-2 text-sm">Space</kbd></button>
    <button data-nudge="16" aria-label="Wider" class="grid min-h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/15 bg-void-900/80 text-2xl font-black text-slate-200 backdrop-blur active:scale-95">&#9654;</button>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const stage = $('[data-stage]');
    const rig = $('[data-rig]');
    const win = $('[data-win]');
    const page = $('[data-page]');
    const handle = $('[data-handle]');
    const ruler = $('[data-ruler]');
    const TIP = 'This window is a container, not a real screen, so <code class="text-neon-cyan">md:</code> runs in here as the container query <code class="text-neon-cyan">@min-[48rem]:</code>. Same rule, measured on the box instead of the viewport.';
    $('[data-bps]').innerHTML = BREAKPOINTS.map(point => `<span data-bp="${point.name}" class="rounded-lg border border-white/10 px-2 py-1 text-slate-500 transition-colors">${point.name}</span>`).join('');

    const { holder, missing } = await precompile(orders.map(order => order.html.match(/class="[^"]*@m[^"]*"/g).join(' ').replace(/class=|"/g, '')));
    if (missing.length) console.error(`Viewport Pilot: no CSS for ${missing.join(' ')}`);

    let scale = 0.25;
    let pageHeight = 720;
    let width = 480;
    let score = 0;
    let streak = 0;
    let correct = 0;
    let index = -1;
    let round = null;
    let timeLeft = 0;
    let glide = null;
    let finished = null;
    const review = [];
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => !shell.over && fn(), ms));

    function layout() {
        const availWidth = stage.clientWidth - 24;
        const availHeight = stage.clientHeight - 48 - 4;
        if (availWidth <= 0 || availHeight <= 0) return;
        scale = Math.min(availWidth / MAX_WIDTH, availHeight / 620);
        pageHeight = Math.min(1800, availHeight / scale);
        const track = $('[data-track]');
        track.style.width = `${MAX_WIDTH * scale}px`;
        track.style.height = `${pageHeight * scale}px`;
        track.innerHTML = BREAKPOINTS.map(point => `<div class="absolute inset-y-0 border-l border-dashed border-neon-gold/40" style="left:${point.rem * 16 * scale}px"></div><p class="absolute bottom-2 pl-1.5 font-mono text-xs font-bold text-neon-gold/60" style="left:${point.rem * 16 * scale}px">${point.name}</p>`).join('');
        rig.style.width = `${MAX_WIDTH * scale + 24}px`;
        rig.style.left = `${Math.max(0, (stage.clientWidth - 24 - MAX_WIDTH * scale) / 2)}px`;
        win.style.height = `${pageHeight * scale}px`;
        page.style.height = `${pageHeight}px`;
        page.style.transform = `scale(${scale})`;
        handle.style.top = `${48 + pageHeight * scale / 2 - 40}px`;
        const compact = MAX_WIDTH * scale < 700;
        ruler.innerHTML = `
<div class="absolute inset-x-0 bottom-1 h-px bg-white/25" style="width:${MAX_WIDTH * scale}px"></div>
<div data-zone class="absolute bottom-0 hidden h-2.5 rounded-full bg-neon-lime shadow-[0_0_12px_rgba(182,255,74,0.9)]"></div>
${BREAKPOINTS.map((point, n) => `<div class="absolute bottom-1 h-3 w-0.5 bg-neon-gold" style="left:${point.rem * 16 * scale}px"></div>
<p class="absolute font-mono text-xs leading-none font-bold whitespace-nowrap text-neon-gold ${point.rem * 16 > MAX_WIDTH - 160 ? '-translate-x-full pr-1' : '-translate-x-1/2'}" style="left:${point.rem * 16 * scale}px; bottom:${compact && n % 2 ? 34 : 20}px">${point.name} <span class="text-slate-300">${point.rem}rem</span></p>`).join('')}
<p class="absolute bottom-5 left-0 font-mono text-xs leading-none text-slate-400">${MIN_WIDTH}</p>`;
        render();
        if (round?.shown) showZone();
    }

    function render() {
        win.style.width = `${width * scale}px`;
        page.style.width = `${width}px`;
        handle.style.left = `${width * scale}px`;
        $('[data-px]').textContent = `${width}px`;
        $('[data-rem]').textContent = px2rem(width);
        for (const chip of shell.body.querySelectorAll('[data-bp]')) {
            const on = width >= BP[chip.dataset.bp] * 16;
            chip.className = `rounded-lg border px-2 py-1 transition-colors ${on ? 'border-neon-gold/60 bg-neon-gold/15 text-neon-gold' : 'border-white/10 text-slate-500'}`;
        }
        if (!round) return;
        const winner = winnerAt(round.parsed, width);
        if (winner?.token !== round.winner) {
            if (round.winner !== undefined) sfx.step();
            round.winner = winner?.token ?? null;
        }
        for (const chip of shell.body.querySelectorAll('[data-token]')) {
            const item = round.parsed[+chip.dataset.token];
            const matches = width >= item.lo && width < item.hi;
            const wins = winner === item;
            chip.className = `rounded-lg border px-2 py-1 transition-colors duration-150 ${wins ? 'border-neon-cyan bg-neon-cyan/20 font-bold text-neon-cyan shadow-[0_0_14px_rgba(94,242,255,0.45)]' : matches ? 'border-white/10 text-slate-400 line-through decoration-slate-500' : 'border-white/10 text-slate-500'}`;
        }
    }

    function setWidth(value) {
        const next = Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, value)));
        if (next === width) return;
        width = next;
        render();
    }

    function showZone() {
        const zone = ruler.querySelector('[data-zone]');
        if (!zone) return;
        zone.classList.remove('hidden');
        zone.style.left = `${round.zone.lo * scale}px`;
        zone.style.width = `${(round.zone.hi + 1 - round.zone.lo) * scale}px`;
    }

    const zoneText = zone => (zone.lo <= MIN_WIDTH ? `up to ${zone.hi}px` : zone.hi >= MAX_WIDTH ? `${zone.lo}px and up` : `${zone.lo}px to ${zone.hi}px`);

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('round', `${Math.min(index + 1, orders.length)}/${orders.length}`);
        shell.stat('time', `${Math.max(0, Math.ceil(timeLeft))}`);
    }

    function startRound() {
        index++;
        if (index >= orders.length) return finish();
        const order = orders[index];
        round = { ...order, limit: Math.max(10, 16 - index * 0.5), winner: undefined, done: false, shown: false };
        timeLeft = round.limit;
        page.innerHTML = order.html;
        round.target = page.querySelector('[class*="ring-fuchsia-500/0"]');
        $('[data-count]').textContent = `Order ${index + 1} of ${orders.length}`;
        $('[data-order]').textContent = order.order;
        $('[data-verdict]').textContent = '';
        $('[data-tip]').innerHTML = index === 0 ? TIP : 'The glowing class is the one winning at this width. Gold marks are the breakpoints.';
        $('[data-code]').innerHTML = `<span class="text-slate-500">class="</span>${order.parsed.map((item, n) => `<code data-token="${n}">${esc(item.token)}</code>`).join('')}<span class="text-slate-500">"</span>`;
        ruler.querySelector('[data-zone]')?.classList.add('hidden');
        $('[data-hold]').disabled = false;
        $('[data-panel]').animate([{ transform: 'translateY(-8px)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
        // Never start a round already parked in the right place.
        if (width >= order.zone.lo && width <= order.zone.hi) {
            const options = [MIN_WIDTH + 40, 700, 900, MAX_WIDTH - 60].filter(value => value < order.zone.lo - 30 || value > order.zone.hi + 30);
            glide = { from: width, to: options[Math.floor(Math.random() * options.length)] ?? MIN_WIDTH, t: 0, time: 0.35 };
        }
        render();
        updateStats();
    }

    function hold(timeout = false) {
        if (!round || round.done || shell.paused || shell.over) return;
        round.done = true;
        round.shown = true;
        glide = null;
        $('[data-hold]').disabled = true;
        const hit = !timeout && width >= round.zone.lo && width <= round.zone.hi;
        const verdict = $('[data-verdict]');
        showZone();
        if (hit) {
            streak++;
            correct++;
            const gained = Math.round((100 + 200 * timeLeft / round.limit) * (1 + Math.min(streak - 1, 5) * 0.1));
            score += gained;
            sfx.hit(streak);
            sfx.lock();
            const { x, y } = fx.center(win);
            fx.burst(x, y, { count: 40, colors: ['#5ef2ff', '#b6ff4a', '#ffffff'] });
            fx.text(x, y - 20, `+${gained}`, '#b6ff4a', 30);
            if (streak > 2) fx.text(x, y + 22, `${streak} in a row`, '#ffd24a', 18);
            shell.bump('score');
            win.animate([{ boxShadow: '0 0 0 4px #b6ff4a, 0 0 50px rgba(182,255,74,0.8)' }, { boxShadow: '0 0 0 2px rgba(94,242,255,0.7), 0 0 30px rgba(94,242,255,0.25)' }], { duration: 600 });
            verdict.innerHTML = `<span class="text-neon-lime">Locked in &middot; ${esc(zoneText(round.zone))}</span>`;
        } else {
            streak = 0;
            sfx.miss();
            fx.shake(win, 8);
            verdict.innerHTML = `<span class="text-neon-pink">${timeout ? 'Too slow' : `Not at ${width}px`} &middot; ${esc(zoneText(round.zone))}</span>`;
            review.push({ q: `${round.order}: ${round.code.join(' ')}`, a: round.goal, note: `${zoneText(round.zone)}. ${round.why}` });
            // Slide the window to where it should have been, so the right layout is seen.
            const middle = Math.round((Math.max(round.zone.lo, MIN_WIDTH) + Math.min(round.zone.hi, MAX_WIDTH)) / 2);
            later(() => {
                glide = { from: width, to: middle, t: 0, time: 0.5 };
            }, 350);
        }
        $('[data-tip]').innerHTML = `<b class="${hit ? 'text-neon-lime' : 'text-neon-pink'}">${hit ? '&#10003;' : '&#10007;'}</b> ${esc(round.why)}`;
        round.target?.animate([{ boxShadow: '0 0 0 10px rgba(217,70,239,0.9)' }, { boxShadow: '0 0 0 10px rgba(217,70,239,0)' }], { duration: 900 });
        updateStats();
        later(startRound, hit ? 1500 : 2900);
    }

    // ---- input: drag anywhere on the stage, the right edge follows the finger
    let drag = null;
    const onDown = event => {
        if (!round || round.done || shell.paused || shell.over) return;
        const edge = rig.getBoundingClientRect().left + width * scale;
        drag = { offset: Math.abs(event.clientX - edge) < 36 ? edge - event.clientX : 0 };
        glide = null;
        stage.setPointerCapture?.(event.pointerId);
        handle.firstElementChild.style.transform = 'scale(1.15)';
        onMove(event);
    };
    const onMove = event => {
        if (!drag || round?.done) return;
        event.preventDefault();
        setWidth((event.clientX + drag.offset - rig.getBoundingClientRect().left) / scale);
    };
    const onUp = () => {
        drag = null;
        handle.firstElementChild.style.transform = '';
    };
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);

    const nudge = amount => {
        if (!round || round.done || shell.paused) return;
        glide = null;
        setWidth(width + amount);
    };
    for (const button of shell.body.querySelectorAll('[data-nudge]')) button.addEventListener('click', () => nudge(+button.dataset.nudge));
    $('[data-hold]').addEventListener('click', () => hold());
    const onKey = event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            nudge((event.key === 'ArrowLeft' ? -1 : 1) * (event.shiftKey ? 1 : 16));
        } else if (event.code === 'Space' || event.key === 'Enter') {
            event.preventDefault();
            hold();
        }
    };
    document.addEventListener('keydown', onKey);
    const observer = new ResizeObserver(layout);
    observer.observe(stage);

    api.test?.({
        current: () => (round && !round.done ? { zone: round.zone, width } : null),
        setWidth: value => {
            glide = null;
            setWidth(value);
        },
        hold: () => hold()
    });

    const done = new Promise(resolve => {
        finished = resolve;
    });
    const cleanup = () => {
        document.removeEventListener('keydown', onKey);
        observer.disconnect();
        timers.forEach(clearTimeout);
        holder.remove();
    };
    shell.onCleanup = cleanup;

    function finish() {
        if (shell.over) return;
        shell.over = true;
        cleanup();
        const stars = correct >= 9 ? 3 : correct >= 7 ? 2 : correct >= 5 ? 1 : 0;
        finished({ won: stars > 0, score, stars, lines: [['Orders flown', `${correct} / ${orders.length}`], ['Star targets', '5 / 7 / 9 orders'], ['sm / md', '40rem / 48rem'], ['lg / xl', '64rem / 80rem']], review });
    }

    layout();
    $('[data-tip]').innerHTML = TIP;
    if (first) $('[data-order]').textContent = 'Drag the window edge. Park it where the order is true, then HOLD.';
    await shell.countdown();
    layout();
    startRound();

    api.loop(dt => {
        if (glide) {
            glide.t += dt / glide.time;
            const k = Math.min(1, glide.t);
            const target = glide.to;
            setWidth(glide.from + (target - glide.from) * (1 - (1 - k) ** 3));
            if (k >= 1) glide = null;
        }
        if (!round || round.done) return;
        timeLeft -= dt;
        const part = Math.max(0, timeLeft / round.limit);
        const bar = $('[data-timer]');
        bar.style.transform = `scaleX(${part})`;
        bar.style.backgroundColor = part < 0.25 ? '#ff4fd8' : '';
        shell.stat('time', `${Math.max(0, Math.ceil(timeLeft))}`);
        if (timeLeft <= 0) hold(true);
    });

    return done;
}

export async function bot(hooks) {
    const now = hooks.current();
    if (!now) return;
    const middle = Math.round((now.zone.lo + now.zone.hi) / 2);
    if (now.width !== middle) hooks.setWidth(middle);
    else hooks.hold();
}
