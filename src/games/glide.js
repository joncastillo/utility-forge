// Gate Glider: hold to thrust a courier drone through the neon canyon. A request comes up ("background: sky 500,
// half transparent"), then a tower wall with two to four gaps, each gap painted by a real Tailwind class. Fly through
// the gap whose class does what was asked. Shields are lost only at a gate: a wrong gap, or a wall (no answer).
// A patrol drone knocks points and the streak off, never a shield, so a run is lost on classes, not on flying.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { createRain } from '../core/rain.js';
import { precompile, tokensOf } from '../core/tw.js';
import { TIERS, PLAN } from '../../data/glide.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'gate', label: 'Gate' }, { id: 'shields', label: 'Shields' }] };

const START_SHIELDS = 4;
const DRONE_R = 13;
const CHECKER = 'bg-[repeating-conic-gradient(#e2e8f0_0_25%,#64748b_0_50%)] bg-[length:16px_16px]';
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (from, to, t) => from + (to - from) * t;
const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};

const images = {};
function image(name) {
    if (!images[name]) {
        const img = new Image();
        img.decoding = 'async';
        img.src = `/art/${name}.webp`;
        images[name] = img;
    }
    return images[name];
}
const ready = img => img.complete && img.naturalWidth > 0;

// What a gap (or the request card, in a reversed round) shows for one option: the real class at work.
function swatch(gate, [cls, , extra = '']) {
    const dark = '<i class="absolute inset-0 bg-slate-950/90"></i>';
    const middle = html => `${dark}<span class="absolute inset-0 grid place-items-center text-white">${html}</span>`;
    if (gate.kind === 'bg') return `<i class="absolute inset-0 ${CHECKER}"></i><i class="absolute inset-0 ${esc(cls)}"></i>`;
    if (gate.kind === 'grad') return `${dark}<i class="absolute inset-0 ${esc(`${gate.base} ${extra} ${cls}`)}"></i>`;
    if (gate.kind === 'box') return middle(`<b class="grid h-12 w-16 place-items-center rounded-lg text-2xl font-black ${cls.startsWith('border-') ? 'border-4' : ''} ${esc(cls)}">Aa</b>`);
    if (gate.kind === 'svg') return middle(`<svg viewBox="0 0 24 24" class="size-14"><circle cx="12" cy="12" r="8" fill="#334155" stroke="#94a3b8" stroke-width="2.5" class="${esc(cls)}"/></svg>`);
    if (gate.kind === 'current') return middle(`<b class="rounded-lg border-4 px-2.5 py-0.5 text-2xl font-black text-neon-pink ${esc(cls)}">Aa</b>`);
    return middle(`<input type="checkbox" checked tabindex="-1" aria-hidden="true" class="pointer-events-none size-10 ${esc(cls)}">`);
}

export default async function glide(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const gates = TIERS.flatMap((tier, index) => shuffle(tier).slice(0, PLAN[index]));
    const total = gates.length;

    shell.body.innerHTML = `
<div data-root role="button" aria-label="Hold anywhere to climb, let go to sink" class="absolute inset-0 touch-none overflow-hidden select-none [-webkit-touch-callout:none]">
  <div data-sky class="absolute inset-0"></div>
  <canvas data-back class="pointer-events-none absolute inset-0 size-full"></canvas>
  <div data-gates class="pointer-events-none absolute inset-0"></div>
  <canvas data-canvas class="pointer-events-none absolute inset-0 size-full"></canvas>
  <div data-card class="pointer-events-none absolute inset-x-2 top-2 mx-auto max-w-xl overflow-hidden rounded-2xl sm:max-w-2xl border border-white/10 bg-void-950/85 shadow-[0_12px_40px_rgba(0,0,0,0.55)]">
    <div class="flex h-21 items-center gap-3 px-3 py-2 sm:h-24 sm:px-5 sm:py-3">
      <div data-sample class="relative hidden size-14 shrink-0 overflow-hidden rounded-xl border-2 border-white/30"></div>
      <div class="min-w-0 flex-1">
        <p data-step class="text-xs font-bold tracking-[0.2em] text-neon-gold uppercase">Get ready</p>
        <p data-ask class="text-lg leading-tight font-black text-white sm:text-2xl">Hold to climb, let go to sink.</p>
        <p data-note class="truncate font-mono text-xs text-slate-300 sm:text-sm"></p>
      </div>
    </div>
    <div class="h-1 bg-white/10"><div data-eta class="h-full w-0 bg-neon-cyan"></div></div>
  </div>
  <div data-info class="pointer-events-none absolute inset-x-2 bottom-2 mx-auto flex min-h-16 max-w-xl items-center rounded-2xl border border-white/10 bg-void-950/85 px-3 py-1.5 text-sm leading-snug text-slate-200 sm:max-w-2xl sm:text-base"></div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const rootEl = $('[data-root]');
    const canvas = $('[data-canvas]');
    const ctx = canvas.getContext('2d');
    const back = $('[data-back]');
    const backCtx = back.getContext('2d');
    const gatesEl = $('[data-gates]');
    const cardEl = $('[data-card]');
    const sampleEl = $('[data-sample]');
    const infoEl = $('[data-info]');
    const etaEl = $('[data-eta]');

    const sky = createRain($('[data-sky]'), { url: `/art/game-glide${innerWidth / innerHeight < 0.9 ? '-tall' : ''}.webp`, drops: 0.12, rain: 1.3, still: true });
    const courierImg = image('sprite-courier');
    const patrolImg = image('sprite-patrol');

    const classes = TIERS.flat().flatMap(gate => [...tokensOf(gate.base), ...gate.options.flatMap(option => [option[0], ...tokensOf(option[2])])]);
    const compiling = precompile([...new Set([...classes, ...tokensOf(CHECKER), 'border-4', 'text-neon-pink'])]);

    // ---- geometry (re-read on resize)
    const view = { w: 0, h: 0, ratio: 1, top: 0, bottom: 0, droneX: 0, wallW: 132 };
    function resize() {
        const rect = rootEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        view.w = rect.width;
        view.h = rect.height;
        view.ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(rect.width * view.ratio);
        canvas.height = Math.round(rect.height * view.ratio);
        back.width = Math.round(rect.width);
        back.height = Math.round(rect.height);
        view.top = cardEl.getBoundingClientRect().bottom - rect.top + 6;
        view.bottom = rect.height - 82;
        view.wallW = rect.width < 640 ? 138 : 190;
        view.droneX = rect.width < 640 ? 74 : Math.round(rect.width * 0.26);
    }
    resize();
    const toPage = (x, y) => {
        const rect = canvas.getBoundingClientRect();
        return { x: rect.left + x, y: rect.top + y };
    };

    // ---- state
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let shields = START_SHIELDS;
    let passed = 0;
    let wrongGates = 0;
    let crashes = 0;
    let bumps = 0;
    let sparksGot = 0;
    let sparksAll = 0;
    let gateIndex = -1;
    let gate = null;
    let lastGate = null;
    let phase = 'idle';
    let timer = 0;
    let clock = 0;
    let scroll = 0;
    let thrust = false;
    let safe = 0;
    let finished = null;
    const drone = { y: 0, vy: 0, tilt: 0 };
    const items = [];
    const puffs = [];
    const review = [];
    const skyline = Array.from({ length: 9 }, (_, index) => ({ x: index * 150 + Math.random() * 60, w: 60 + Math.random() * 70, h: 0.18 + Math.random() * 0.34, seed: Math.random() * 1000 }));
    drone.y = (view.top + view.bottom) / 2;

    const progress = () => clamp(gateIndex / Math.max(1, total - 1), 0, 1);
    const crossTime = () => lerp(2.5, 1.75, progress()) * (firstPlay ? 1.12 : 1);
    const speed = () => (view.w - view.droneX) / crossTime();
    const leadTime = () => lerp(6.4, 5.2, progress()) + (firstPlay ? 0.8 : 0);
    const flight = () => (view.bottom - view.top) / 630;

    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('gate', `${Math.min(Math.max(gateIndex + 1, 0), total)}<span class="text-xs text-slate-400">/${total}</span>`);
        shell.stat('shields', `<span class="text-neon-cyan">${'&#9670;'.repeat(Math.max(0, shields))}</span><span class="text-white/15">${'&#9670;'.repeat(START_SHIELDS - Math.max(0, shields))}</span>`);
    };
    const info = html => {
        infoEl.innerHTML = `<div class="animate-rise w-full">${html}</div>`;
    };

    // ---- gates
    function nextGate() {
        gateIndex++;
        if (gateIndex >= total) {
            gate = null;
            phase = 'outro';
            timer = 1.3;
            $('[data-step]').textContent = 'Canyon cleared';
            $('[data-ask]').textContent = 'Delivery made.';
            $('[data-note]').textContent = '';
            sampleEl.classList.add('hidden');
            etaEl.style.width = '0%';
            return;
        }
        const data = gates[gateIndex];
        const room = view.bottom - view.top - 30;
        const count = Math.min(data.options.length, room < 430 ? 3 : 4);
        const options = shuffle([data.options[0], ...shuffle(data.options.slice(1)).slice(0, count - 1)]);
        const cell = room / count;
        const gapMax = lerp(firstPlay ? 215 : 195, 128, progress()) * Math.max(0.8, flight());
        const gapH = Math.min(cell - 24, gapMax);
        const gaps = options.map((option, index) => {
            const top = view.top + 30 + index * cell + (cell - gapH) / 2;
            return { option, top, bottom: top + gapH, right: option === data.options[0] };
        });
        const el = document.createElement('div');
        el.className = 'absolute top-0 left-0 opacity-70 transition-opacity duration-300 will-change-transform';
        el.style.width = `${view.wallW}px`;
        el.style.height = `${view.h}px`;
        const wall = (top, height, extra = '') => `<div class="absolute inset-x-0 border-x-2 border-void-950 bg-void-800 bg-cover ${extra}" style="top:${top}px;height:${height}px;background-image:linear-gradient(rgba(4,4,12,0.35),rgba(4,4,12,0.62)),url(/art/tex-tower.webp);background-position:50% ${Math.round(top / 8) % 100}%"></div>`;
        let html = '';
        let from = 0;
        for (const gap of gaps) {
            html += wall(from, gap.top - from);
            from = gap.bottom;
        }
        html += wall(from, view.h - from);
        html += `<p class="absolute inset-x-1 truncate rounded-md bg-void-950/90 px-1 text-center text-xs leading-6 font-bold text-neon-gold sm:text-sm sm:leading-7" style="top:${view.top + 2}px">${esc(data.tag)}</p>`;
        html += gaps.map((gap, index) => `
<div data-gap="${index}" class="absolute inset-x-0 overflow-hidden border-y-2 border-neon-cyan/80 shadow-[0_0_18px_rgba(94,242,255,0.35)]" style="top:${gap.top}px;height:${gap.bottom - gap.top}px">
  ${data.reverse ? '<i class="absolute inset-0 bg-void-950/75"></i>' : swatch(data, gap.option)}
  <span class="absolute inset-x-0.5 ${data.reverse ? 'top-1/2 -translate-y-1/2 py-2' : 'top-1 py-0.5'} rounded-md bg-void-950/90 text-center font-mono ${gap.option[0].length > 15 ? 'text-xs' : 'text-[13px]'} leading-tight font-bold whitespace-nowrap text-white sm:text-base">${esc(gap.option[0])}</span>
</div>`).join('');
        el.innerHTML = html;
        gatesEl.append(el);
        gate = { data, gaps, el, lead: leadTime(), left: leadTime(), sx: view.droneX + DRONE_R + speed() * leadTime(), state: 'coming', inside: null, live: false };

        $('[data-step]').innerHTML = `Gate ${gateIndex + 1} of ${total} &middot; ${data.reverse ? 'match the swatch' : 'fly through'}`;
        $('[data-ask]').textContent = data.ask;
        $('[data-note]').textContent = data.note || '';
        sampleEl.classList.toggle('hidden', !data.reverse);
        sampleEl.innerHTML = data.reverse ? swatch(data, data.options[0]) : '';
        cardEl.animate([{ boxShadow: '0 0 0 2px #ffd24a, 0 0 30px rgba(255,210,74,0.6)' }, { boxShadow: '0 0 0 0 rgba(255,210,74,0)' }], { duration: 900 });
        if (gateIndex > 0) sfx.whoosh();
        updateStats();
        shell.bump('gate');
        spawnItems();
    }

    // Sparks to collect and, later on, a patrol drone to dodge. Everything is placed by its arrival time at the
    // courier, so it works the same on a phone and on a wide screen.
    function spawnItems() {
        const v = speed();
        const first = crossTime() + 0.25;
        const lastSpark = gate.lead - 1.25;
        const mid = (view.top + view.bottom) / 2;
        const reach = (view.bottom - view.top) / 2 - 60;
        let patrolY = null;
        if (gateIndex >= 3) {
            const count = gateIndex >= 10 ? 2 : 1;
            for (let index = 0; index < count; index++) {
                const eta = first + 0.15 + index * 0.55 + Math.random() * 0.25;
                if (eta > gate.lead - 2.2) break;
                const y = mid + (Math.random() * 2 - 1) * (reach - 30);
                patrolY = y;
                items.push({ kind: 'patrol', sx: view.droneX + v * eta, y, y0: y, swing: 34 + Math.random() * 22, rate: 1.6 + Math.random(), seed: Math.random() * 6 });
            }
        }
        // A wave of sparks, bending away from the patrol.
        const side = patrolY === null ? (Math.random() < 0.5 ? -1 : 1) : (patrolY > mid ? -1 : 1);
        const centre = mid + side * reach * (0.25 + Math.random() * 0.35);
        const amount = Math.max(3, Math.min(7, Math.floor((lastSpark - first) / 0.32)));
        const turn = Math.random() * Math.PI;
        for (let index = 0; index < amount; index++) {
            const eta = first + index * 0.32;
            const y = clamp(centre + Math.sin(turn + index * 0.8) * reach * 0.38, view.top + 30, view.bottom - 30);
            items.push({ kind: 'spark', sx: view.droneX + v * eta, y, seed: Math.random() * 6 });
            sparksAll++;
        }
    }

    function loseShield() {
        shields--;
        streak = 0;
        safe = 1.5;
        sfx.hurt();
        fx.shake(rootEl, 9);
        shell.bump('shields');
        updateStats();
    }

    function enterGate() {
        const y = drone.y;
        const index = gate.gaps.findIndex(gap => y >= gap.top - 10 && y <= gap.bottom + 10);
        const data = gate.data;
        const right = gate.gaps.find(gap => gap.right);
        const rightEl = gate.el.querySelector(`[data-gap="${gate.gaps.indexOf(right)}"]`);
        const at = toPage(view.droneX + 30, drone.y);
        const ring = (el, color) => el.animate([{ boxShadow: `inset 0 0 0 5px ${color}, 0 0 34px ${color}` }, { boxShadow: `inset 0 0 0 5px ${color}, 0 0 34px ${color}`, offset: 0.7 }, { boxShadow: 'inset 0 0 0 0 transparent' }], { duration: 1500 });
        if (index >= 0 && gate.gaps[index].right) {
            gate.inside = gate.gaps[index];
            gate.state = 'inside';
            passed++;
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            const gained = 100 + Math.min(streak - 1, 8) * 25;
            score += gained;
            ring(rightEl, '#b6ff4a');
            fx.burst(at.x, at.y, { count: 30, colors: ['#b6ff4a', '#5ef2ff', '#ffffff'] });
            fx.text(at.x + 20, at.y - 26, `+${gained}`, '#b6ff4a', 26, 0.9);
            sfx.hit(streak);
            shell.bump('score');
            info(`<p><b class="text-neon-lime">&#10003;</b> <code class="font-mono font-bold text-neon-cyan">${esc(right.option[0])}</code> <span class="text-slate-300">${esc(right.option[1])}</span></p>`);
        } else if (index >= 0) {
            const chosen = gate.gaps[index];
            gate.inside = chosen;
            gate.state = 'inside';
            wrongGates++;
            ring(gate.el.querySelector(`[data-gap="${index}"]`), '#ff4fd8');
            ring(rightEl, '#b6ff4a');
            fx.burst(at.x, at.y, { count: 20, colors: ['#ff4fd8', '#ff8a4a'] });
            loseShield();
            info(`<p><b class="text-neon-pink">&#10007; ${esc(chosen.option[0])}:</b> ${esc(chosen.option[1])} <b class="text-neon-lime">Right gap: <code class="font-mono">${esc(right.option[0])}</code></b></p>`);
            review.push({ q: data.reverse ? `${data.ask} (${right.option[1]})` : data.ask, a: right.option[0], note: `You flew through ${chosen.option[0]}. ${chosen.option[1]}` });
        } else {
            gate.state = 'ghost';
            crashes++;
            ring(rightEl, '#b6ff4a');
            fx.burst(at.x, at.y, { count: 26, colors: ['#ffd24a', '#ff8a4a', '#ffffff'] });
            sfx.boom();
            loseShield();
            drone.vy = 0;
            info(`<p><b class="text-neon-pink">Clipped the wall.</b> The gap for this one was <b class="text-neon-lime"><code class="font-mono">${esc(right.option[0])}</code></b>: ${esc(right.option[1])}</p>`);
            review.push({ q: data.ask, a: right.option[0], note: `You hit the wall. ${right.option[1]}` });
        }
        updateStats();
    }

    // ---- controls: the pointer, the space bar and the bot all call these two
    const press = () => {
        if (shell.paused || shell.over || phase === 'idle') return;
        if (!thrust) {
            drone.vy = Math.min(drone.vy, -70 * flight());
            sfx.step();
        }
        thrust = true;
    };
    const release = () => {
        thrust = false;
    };
    const onDown = event => {
        rootEl.setPointerCapture?.(event.pointerId);
        press();
    };
    const onKeyDown = event => {
        if (event.key !== ' ' && event.key !== 'ArrowUp' && event.key !== 'w') return;
        event.preventDefault();
        if (!event.repeat) press();
    };
    const onKeyUp = event => {
        if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'w') release();
    };
    rootEl.addEventListener('pointerdown', onDown);
    rootEl.addEventListener('pointerup', release);
    rootEl.addEventListener('pointercancel', release);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', release);
    window.addEventListener('resize', resize);
    shell.onPauseChange = paused => {
        if (paused) sky.pause();
        else sky.resume();
        release();
    };
    function cleanup() {
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', release);
        window.removeEventListener('resize', resize);
        sky.destroy();
        compiling.then(({ holder }) => holder.remove());
    }
    shell.onCleanup = cleanup;

    // ---- drawing
    function draw() {
        ctx.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
        ctx.clearRect(0, 0, view.w, view.h);

        // Dark towers sliding past in the middle distance (behind the walls) give the flight its speed.
        backCtx.clearRect(0, 0, view.w, view.h);
        const span = skyline.length * 150;
        for (const tower of skyline) {
            const x = ((tower.x - scroll * 0.35) % span + span) % span - 140;
            const height = tower.h * view.h;
            const top = view.h - height;
            const shade = backCtx.createLinearGradient(0, top, 0, view.h);
            shade.addColorStop(0, 'rgba(6,8,22,0.72)');
            shade.addColorStop(1, 'rgba(3,3,10,0.93)');
            backCtx.fillStyle = shade;
            backCtx.fillRect(x, top, tower.w, height);
            backCtx.fillStyle = 'rgba(140,200,255,0.2)';
            backCtx.fillRect(x, top, tower.w, 1);
            for (let row = 0; row < 9; row++) {
                for (let column = 0; column < 4; column++) {
                    const lit = Math.sin(tower.seed + row * 7.3 + column * 3.1);
                    if (lit < 0.55) continue;
                    backCtx.fillStyle = lit > 0.9 ? 'rgba(255,120,220,0.45)' : 'rgba(255,214,150,0.26)';
                    backCtx.fillRect(x + 9 + column * (tower.w - 20) / 4, top + 12 + row * 17, 2.5, 3.5);
                }
            }
        }

        for (const item of items) {
            if (item.sx > view.w + 60) continue;
            if (item.kind === 'spark') {
                const pulse = 1 + 0.18 * Math.sin(clock * 7 + item.seed);
                const glow = ctx.createRadialGradient(item.sx, item.y, 0, item.sx, item.y, 20);
                glow.addColorStop(0, 'rgba(255,210,74,0.75)');
                glow.addColorStop(1, 'rgba(255,210,74,0)');
                ctx.fillStyle = glow;
                ctx.fillRect(item.sx - 20, item.y - 20, 40, 40);
                ctx.save();
                ctx.translate(item.sx, item.y);
                ctx.rotate(Math.PI / 4 + clock * 1.5 + item.seed);
                ctx.fillStyle = '#fff3c2';
                ctx.fillRect(-5 * pulse, -5 * pulse, 10 * pulse, 10 * pulse);
                ctx.restore();
            } else {
                const glow = ctx.createRadialGradient(item.sx, item.y, 6, item.sx, item.y, 44);
                glow.addColorStop(0, 'rgba(255,79,216,0.5)');
                glow.addColorStop(1, 'rgba(255,79,216,0)');
                ctx.fillStyle = glow;
                ctx.fillRect(item.sx - 44, item.y - 44, 88, 88);
                if (ready(patrolImg)) ctx.drawImage(patrolImg, item.sx - 34, item.y - 26, 68, 51);
                ctx.strokeStyle = `rgba(255,79,216,${0.5 + 0.4 * Math.sin(clock * 10)})`;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(item.sx, item.y, 25, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        for (const puff of puffs) {
            ctx.globalAlpha = puff.life * 1.6;
            ctx.fillStyle = puff.hot ? '#5ef2ff' : '#9aa3c7';
            ctx.beginPath();
            ctx.arc(puff.x, puff.y, 2 + (1 - puff.life * 2) * 5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // The courier.
        const blink = safe > 0 && Math.floor(clock * 14) % 2 === 0;
        ctx.save();
        ctx.translate(view.droneX, drone.y);
        ctx.rotate(drone.tilt);
        ctx.globalAlpha = blink ? 0.35 : 1;
        if (thrust) {
            const jet = ctx.createRadialGradient(-4, 20, 0, -4, 20, 26);
            jet.addColorStop(0, 'rgba(94,242,255,0.85)');
            jet.addColorStop(1, 'rgba(94,242,255,0)');
            ctx.fillStyle = jet;
            ctx.fillRect(-30, -6, 52, 52);
        }
        if (ready(courierImg)) {
            ctx.drawImage(courierImg, -37, -28, 74, 56);
        } else {
            ctx.fillStyle = '#dfe6ff';
            ctx.beginPath();
            ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        if (shields > 0) {
            ctx.strokeStyle = `rgba(94,242,255,${safe > 0 ? 0.9 : 0.22})`;
            ctx.lineWidth = safe > 0 ? 2.5 : 1;
            ctx.beginPath();
            ctx.arc(view.droneX, drone.y, 30, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // ---- bot hooks
    api.test?.({
        press, release,
        // Where the courier is and where it should be: the right gap once a wall is up, clear of patrols before that.
        state() {
            if (phase !== 'fly') return null;
            const mid = (view.top + view.bottom) / 2;
            const right = gate && gate.state !== 'ghost' ? gate.gaps.find(gap => gap.right) : null;
            const wanted = right ? (right.top + right.bottom) / 2 : mid;
            // Patrols about to arrive: pick the lane nearest to where we want to be that is clear of all of them.
            const near = items.filter(item => item.kind === 'patrol' && item.sx > view.droneX - 60 && item.sx < view.droneX + speed() * 1.9);
            const clear = y => y > view.top + 24 && y < view.bottom - 24 && near.every(patrol => Math.abs(patrol.y0 - y) >= 112);
            const lanes = [wanted, ...near.flatMap(patrol => [patrol.y0 - 124, patrol.y0 + 124])].filter(clear);
            const target = lanes.length ? lanes.reduce((best, y) => (Math.abs(y - wanted) < Math.abs(best - wanted) ? y : best)) : wanted;
            return { y: drone.y, vy: drone.vy, target, thrust };
        },
        wrong() {
            const gap = gate?.gaps.find(item => !item.right);
            return gap ? (gap.top + gap.bottom) / 2 : null;
        }
    });

    const result = new Promise(resolve => {
        finished = resolve;
    });

    updateStats();
    info('<p class="text-center"><b class="text-neon-cyan">Hold</b> to climb, <b class="text-neon-cyan">let go</b> to sink<span class="keys-only"> (or hold <kbd class="rounded bg-white/10 px-1.5">Space</kbd>)</span>. Fly through the gap that answers the request.</p>');
    await Promise.race([compiling, new Promise(resolve => setTimeout(resolve, 1700))]);
    resize();
    drone.y = (view.top + view.bottom) / 2;
    const paint = api.loop(dt => {
        clock += dt;
        if (phase === 'idle') draw();
    });
    await shell.countdown();
    paint();
    if (shell.over) return result;
    phase = 'fly';
    nextGate();

    api.loop(dt => {
        clock += dt;
        const v = speed();
        const f = flight();
        scroll += v * dt;
        if (safe > 0) safe -= dt;

        // Flight: gentle gravity, a firm push while held, and a quicker turn-around so a thumb never fights momentum.
        const turning = thrust ? drone.vy > 0 : drone.vy < 0;
        drone.vy += (thrust ? -1250 : 580) * (turning ? 1.7 : 1) * f * dt;
        drone.vy = clamp(drone.vy, -360 * f, 390 * f);
        drone.y += drone.vy * dt;
        let low = view.top + DRONE_R + 2;
        let high = view.bottom - DRONE_R;
        if (gate?.state === 'inside') {
            low = Math.max(low, gate.inside.top + DRONE_R);
            high = Math.min(high, gate.inside.bottom - DRONE_R);
        }
        if (drone.y < low) {
            drone.y = low;
            drone.vy = Math.max(drone.vy, 0);
        } else if (drone.y > high) {
            drone.y = high;
            drone.vy = Math.min(drone.vy, 0);
        }
        drone.tilt += (clamp(drone.vy / (700 * f), -0.3, 0.38) - drone.tilt) * Math.min(1, dt * 10);
        if (thrust && Math.random() < dt * 40) puffs.push({ x: view.droneX - 8 + Math.random() * 10, y: drone.y + 20, vy: 60 + Math.random() * 60, life: 0.5, hot: true });
        for (let index = puffs.length - 1; index >= 0; index--) {
            const puff = puffs[index];
            puff.life -= dt;
            puff.x -= v * dt * 0.6;
            puff.y += puff.vy * dt;
            if (puff.life <= 0) puffs.splice(index, 1);
        }

        // The wall: parked at the right edge as a preview until the canyon scrolls it in.
        if (gate) {
            gate.sx -= v * dt;
            gate.left -= dt;
            const parked = view.w - view.wallW - 4;
            const x = Math.min(gate.sx, parked);
            if (!gate.live && gate.sx <= parked) {
                gate.live = true;
                gate.el.classList.remove('opacity-70');
            }
            gate.el.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
            etaEl.style.width = `${clamp(gate.left / gate.lead, 0, 1) * 100}%`;
            if (gate.state === 'coming' && gate.sx <= view.droneX + DRONE_R) enterGate();
            if (gate.state !== 'coming' && gate.sx + view.wallW < view.droneX - DRONE_R) {
                lastGate?.el.remove();
                lastGate = gate;
                gate = null;
                if (shields > 0) nextGate();
            }
        }
        if (lastGate) {
            lastGate.sx -= v * dt;
            lastGate.el.style.transform = `translate3d(${lastGate.sx.toFixed(1)}px,0,0)`;
            if (lastGate.sx < -view.wallW - 10) {
                lastGate.el.remove();
                lastGate = null;
            }
        }

        for (let index = items.length - 1; index >= 0; index--) {
            const item = items[index];
            item.sx -= v * dt;
            if (item.kind === 'patrol') item.y = item.y0 + Math.sin(clock * item.rate + item.seed) * item.swing;
            const distance = Math.hypot(item.sx - view.droneX, item.y - drone.y);
            if (item.kind === 'spark' && distance < 30) {
                items.splice(index, 1);
                sparksGot++;
                score += 20;
                const at = toPage(item.sx, item.y);
                fx.burst(at.x, at.y, { count: 8, colors: ['#ffd24a', '#ffffff'], speed: 140, life: 0.4 });
                sfx.key();
                updateStats();
            } else if (item.kind === 'patrol' && distance < 20 + DRONE_R && safe <= 0) {
                bumps++;
                const at = toPage(view.droneX, drone.y);
                fx.burst(at.x, at.y, { count: 24, colors: ['#ff4fd8', '#ffffff'] });
                const fine = Math.min(score, 150);
                score -= fine;
                streak = 0;
                safe = 1.5;
                sfx.hurt();
                fx.shake(rootEl, 6);
                shell.bump('score');
                updateStats();
                info(`<p><b class="text-neon-pink">Patrol drone!</b> <span class="text-slate-300">${fine ? `-${fine} points and your streak. ` : 'There goes your streak. '}Shields only go at the gates.</span></p>`);
            } else if (item.sx < -60) {
                items.splice(index, 1);
            }
        }

        if (shields <= 0 && phase === 'fly') {
            phase = 'down';
            timer = 1.1;
        }
        if (phase === 'down' || phase === 'outro') {
            timer -= dt;
            if (timer <= 0) return finish();
        }
        draw();
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        const done = shields > 0 && gateIndex >= total;
        const lost = START_SHIELDS - Math.max(0, shields);
        const stars = !done ? 0 : lost <= 1 ? 3 : lost <= 2 ? 2 : 1;
        if (done) score += shields * 100;
        const seen = new Set();
        finished({
            won: stars > 0, score, stars,
            lines: [['Right gaps', `${passed} / ${total}`], ['Wrong gaps', `${wrongGates}`], ['Walls hit', `${crashes}`], ['Patrols hit (points only)', `${bumps}`], ['Sparks', `${sparksGot} / ${sparksAll}`], ['Shields left', `${Math.max(0, shields)} / ${START_SHIELDS}`]],
            review: review.filter(item => !seen.has(item.a + item.q) && seen.add(item.a + item.q))
        });
    }
    return result;
}

// The bot flies for one short stretch per call, deciding every frame like a thumb would: hold while below the line.
export async function bot(hooks) {
    const until = performance.now() + 140;
    while (performance.now() < until) {
        const now = hooks.state();
        if (!now) return hooks.release();
        if (now.y + now.vy * 0.14 > now.target) hooks.press();
        else hooks.release();
        await new Promise(resolve => requestAnimationFrame(resolve));
    }
}
