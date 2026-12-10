// Bug Surgery: a sick component lies on the table. Its classes are organs in cavities; ONE of them causes the
// complaint on the chart. Hold that organ's label and drag: the tweezers carry it along the channel, up the
// winding throat and out of the mouth. Touch a wall and the buzzer goes, the patient yelps and your steadiness drops.
// The right organ out: the real component on the monitor is cured (it is real Tailwind, the class is really gone).
// A healthy organ out: the component gets worse for a moment and it costs a life.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { createRain } from '../core/rain.js';
import { TIERS, YELPS, OOPS } from '../../data/surgery.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'steady', label: 'Steady' }, { id: 'lives', label: 'Lives' }] };

const START_LIVES = 3;
const STEADY = 3;           // wall touches before the patient sends a bill (points, never a life)
const BLOB = 9;             // radius of an organ
const EXIT_Y = 50;
const COLORS = ['#ff4fd8', '#5ef2ff', '#ffd24a', '#b6ff4a', '#a48bff', '#ff9b5e'];
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const pick = list => list[Math.floor(Math.random() * list.length)];
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};
const classLists = html => [...html.matchAll(/class="([^"]*)"/g)].map(match => match[1].replace('{c}', ''));

// ---------------------------------------------------------------- sounds made here: buzzer, yelp, squelch
let audio = null;
function voice() {
    if (sfx.muted) return null;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    audio ||= new Context();
    if (audio.state === 'suspended') audio.resume();
    return audio;
}
function tone(points, duration, type = 'triangle', volume = 0.09, delay = 0, vibrato = 0) {
    const ctx = voice();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    points.forEach(([at, frequency], index) => (index ? oscillator.frequency.exponentialRampToValueAtTime(frequency, start + at * duration) : oscillator.frequency.setValueAtTime(frequency, start)));
    if (vibrato) {
        const wobble = ctx.createOscillator();
        const depth = ctx.createGain();
        wobble.frequency.value = 24;
        depth.gain.value = vibrato;
        wobble.connect(depth).connect(oscillator.frequency);
        wobble.start(start);
        wobble.stop(start + duration + 0.05);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.setValueAtTime(volume, start + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
}
const sound = {
    buzz: () => { tone([[0, 96]], 0.42, 'sawtooth', 0.11); tone([[0, 101]], 0.42, 'square', 0.06); tone([[0, 193]], 0.42, 'sawtooth', 0.04); },
    yelp: () => tone([[0, 480], [0.3, 1250], [1, 520]], 0.34, 'sawtooth', 0.05, 0.1, 45),
    grab: () => { tone([[0, 1500], [1, 2100]], 0.04, 'square', 0.03); tone([[0, 2100], [1, 1700]], 0.04, 'square', 0.03, 0.05); },
    squelch: () => { tone([[0, 240], [0.4, 90], [1, 420]], 0.22, 'sine', 0.1); tone([[0, 900], [1, 300]], 0.1, 'triangle', 0.04, 0.08); },
    groan: () => tone([[0, 220], [0.4, 160], [1, 110]], 0.7, 'sawtooth', 0.05, 0.05, 12),
    sigh: () => { tone([[0, 520], [1, 780]], 0.18, 'sine', 0.06); tone([[0, 780], [1, 1040]], 0.3, 'sine', 0.06, 0.16); },
    beep: () => tone([[0, 990]], 0.05, 'sine', 0.025)
};

export default async function surgery(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const tall = innerWidth / innerHeight < 0.9;
    const cases = TIERS.map(tier => ({ ...pick(tier.patients), tier }));

    shell.body.innerHTML = `
<div data-root class="relative h-full overflow-hidden select-none [-webkit-touch-callout:none]">
  <div data-sky class="absolute inset-0"></div>
  <div class="absolute inset-0 bg-linear-to-b from-void-950/80 via-void-950/55 to-void-950/85"></div>
  <div data-probe aria-hidden="true" class="pointer-events-none absolute top-0 left-0 -z-10 flow-root h-28 w-[300px] overflow-hidden opacity-0"></div>
  <div class="relative mx-auto flex h-full max-w-6xl flex-col gap-2 p-3 lg:flex-row lg:gap-6 lg:p-6">
    <div class="contents lg:flex lg:w-[27rem] lg:shrink-0 lg:flex-col lg:justify-center lg:gap-3">
      <div class="order-1 rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2 backdrop-blur">
        <div class="flex items-baseline justify-between gap-2">
          <p data-step class="truncate text-xs font-bold tracking-[0.2em] text-neon-pink uppercase"></p>
          <p class="shrink-0 font-mono text-xs font-bold text-neon-lime"><span data-heart class="inline-block text-neon-pink">&#9829;</span> <span data-bpm>72</span> bpm</p>
        </div>
        <p class="text-sm leading-snug text-slate-100 lg:text-base"><span class="font-bold text-slate-400">Complaint:</span> <span data-complaint></span></p>
      </div>
      <div data-panel class="order-2 rounded-2xl border border-white/10 bg-void-900/80 p-2 backdrop-blur lg:p-3">
        <div class="relative mx-auto w-[300px] lg:[zoom:1.25]">
          <div data-stage class="flow-root h-28 w-[300px] overflow-hidden rounded-lg bg-[#070817] bg-[linear-gradient(rgba(94,242,255,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(94,242,255,0.07)_1px,transparent_1px)] bg-[size:20px_20px]"></div>
        </div>
        <div class="mt-1.5 flex min-h-10 items-start gap-2 px-1 [@media(max-height:740px)]:min-h-0">
          <p data-code class="min-w-0 flex-1 font-mono text-xs leading-5 break-words text-slate-500 lg:text-sm"></p>
          <p data-tag class="shrink-0 rounded bg-black/60 px-1.5 py-0.5 text-xs font-black tracking-widest text-neon-lime uppercase">Live</p>
        </div>
      </div>
      <div data-note class="relative z-20 order-4 flex h-[6.5rem] shrink-0 items-center [@media(max-height:740px)]:h-[4.75rem] overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2 text-sm leading-snug backdrop-blur lg:h-36 lg:text-base"></div>
    </div>
    <div data-field class="relative order-3 min-h-0 flex-1 touch-none">
      <svg data-board class="absolute inset-0 size-full touch-none" role="img" aria-label="The patient: one organ per class">
        <defs>
          <linearGradient id="sg-skin" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1a2150"/><stop offset="1" stop-color="#0a0c22"/></linearGradient>
          <radialGradient id="sg-pit" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#16040f"/><stop offset="1" stop-color="#040208"/></radialGradient>
          <filter id="sg-glow" x="-150%" y="-50%" width="400%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
          <radialGradient id="sg-shine" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity="0.85"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/></radialGradient>
        </defs>
        <g data-body></g>
        <g data-organs></g>
        <g data-tool style="display:none"><image href="/art/sprite-tweezers.webp" x="-65.5" y="-121.5" width="130" height="130" style="filter:drop-shadow(0 0 3px rgba(94,242,255,0.9)) brightness(1.15)"/></g>
      </svg>
      <button data-next class="animate-glow absolute top-[38%] left-1/2 hidden min-h-14 -translate-x-1/2 rounded-2xl bg-neon-pink px-7 text-lg font-black whitespace-nowrap text-void-950 shadow-[0_0_34px_rgba(255,79,216,0.65)] active:scale-95"></button>
    </div>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const fieldEl = $('[data-field]');
    const boardEl = $('[data-board]');
    const bodyEl = $('[data-body]');
    const organsEl = $('[data-organs]');
    const toolEl = $('[data-tool]');
    const stageEl = $('[data-stage]');
    const probeEl = $('[data-probe]');
    const codeEl = $('[data-code]');
    const noteEl = $('[data-note]');
    const panelEl = $('[data-panel]');
    const nextEl = $('[data-next]');

    const sky = createRain($('[data-sky]'), { url: `/art/game-surgery${tall ? '-tall' : ''}.webp`, still: true, rain: 0.8, drops: 0.3 });
    const everyPatient = TIERS.flatMap(tier => tier.patients);
    const { holder, missing } = await precompile(everyPatient.flatMap(patient => [...classLists(patient.html), ...patient.organs]));
    if (missing.length) console.error(`[surgery] Tailwind wrote no CSS for: ${missing.join(' ')}`);

    // Every patient, checked against the browser: sick with all organs in, cured without the culprit, and still
    // sick without any other single organ. A disagreement is a bug in data/surgery.js.
    async function selfCheck() {
        for (const patient of everyPatient) {
            const verdict = async organs => {
                probeEl.innerHTML = patient.html.replace('{c}', organs.join(' '));
                await Promise.all([...probeEl.querySelectorAll('img')].map(image => image.decode().catch(() => {})));
                return !!patient.healthy(probeEl.querySelector('[data-p]'));
            };
            if (!patient.organs.includes(patient.culprit)) console.error(`[surgery] ${patient.id}: the culprit is not among the organs`);
            if (await verdict(patient.organs)) console.error(`[surgery] ${patient.id}: healthy before the operation`);
            for (const organ of patient.organs) {
                const healthy = await verdict(patient.organs.filter(item => item !== organ));
                if (healthy !== (organ === patient.culprit)) console.error(`[surgery] ${patient.id}: without ${organ} the patient is ${healthy ? 'healthy' : 'still sick'}`);
                if (organ !== patient.culprit && !patient.why[organ]) console.error(`[surgery] ${patient.id}: no "why" for ${organ}`);
            }
            if (shell.over) return;
        }
        probeEl.innerHTML = '';
    }
    selfCheck();

    // ------------------------------------------------------------ state
    let score = 0;
    let lives = START_LIVES;
    let steady = STEADY;
    let buzzes = 0;
    let wrongPulls = 0;
    let cured = 0;
    let firstTry = 0;
    let caseIndex = -1;
    let patient = null;
    let organs = [];
    let phase = 'idle';       // operate: organs can be pulled. watch / between: looking at what happened
    let held = null;
    let pointer = null;
    let lock = 0;
    let time = 0;
    let caseTime = 0;
    let caseWrong = 0;
    let bpm = 72;
    let beat = 0;
    let mood = 'calm';
    let moodTime = 0;
    let finished = null;
    let geo = { k: 1, w: 366, h: 430, cx: 183, width: 44, tol: 12, segments: [], trunk: [] };
    const review = [];
    const timers = [];
    const later = (seconds, fn) => timers.push({ at: seconds, fn });

    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('steady', Array.from({ length: STEADY }, (_, index) => `<span class="${index < steady ? 'text-neon-lime' : 'text-white/20'}">&#9679;</span>`).join(''));
        shell.stat('lives', `<span class="text-neon-pink">&#9829;</span> ${Math.max(0, lives)}`);
    };
    const note = html => {
        noteEl.innerHTML = `<div class="animate-rise w-full">${html}</div>`;
    };
    const code = cls => `<code class="font-mono font-bold text-neon-cyan">${esc(cls)}</code>`;

    function renderCode() {
        const tag = stageEl.querySelector('[data-p]')?.tagName.toLowerCase() || 'div';
        codeEl.innerHTML = `&lt;${tag} class="${patient.organs.map(organ => `<span class="${organs.find(item => item.c === organ)?.state === 'gone' ? 'text-neon-lime line-through decoration-2' : 'font-bold text-neon-cyan'}">${esc(organ)}</span>`).join(' ')}"&gt;`;
    }
    function applyStage(list) {
        const target = stageEl.querySelector('[data-p]');
        if (target) target.className = target.dataset.tpl.replace('{c}', list.join(' '));
    }

    // ------------------------------------------------------------ the board, laid out in CSS pixels
    function layout() {
        const box = fieldEl.getBoundingClientRect();
        if (box.width < 50 || box.height < 50 || !patient) return;
        // Never smaller than life-size on a full phone screen; a short screen (a browser tab with its bars) shrinks the board.
        const k = clamp(Math.min(box.width / 366, box.height / 366), 0.72, 1.7);
        const w = box.width / k;
        const h = box.height / k;
        boardEl.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
        const { tier } = patient;
        const cx = w / 2;
        const width = tier.width + (firstPlay ? 3 : 0);
        const rows = Math.ceil(organs.length / 2);
        const step = clamp((h - 250) / Math.max(1, rows), 45, 56);
        const rowY = row => h - 30 - (rows - 1 - row) * step;
        const top = 78;
        const bottom = rowY(0) - 30 - width / 2;
        // The throat: a serpentine of level runs, far enough apart that a wall stands between them.
        const sway = Math.max(12, Math.min(tier.sway, cx - width / 2 - 14));
        const levels = Math.max(2, Math.min(tier.bends + 1, Math.floor((bottom - top - 12) / (width + 13)) + 1));
        const each = (bottom - top - 12) / (levels - 1);
        const trunk = [{ x: cx, y: 36 }];
        let x = cx;
        for (let level = 0; level < levels; level++) {
            const y = top + 6 + level * each;
            trunk.push({ x, y });
            x = level === levels - 1 ? cx : cx + (level % 2 ? 1 : -1) * sway;
            trunk.push({ x, y });
        }
        trunk.push({ x: cx, y: rowY(rows - 1) });
        const segments = [];
        for (let index = 1; index < trunk.length; index++) segments.push([trunk[index - 1], trunk[index]]);
        const reach = width / 2 + 12;
        const pill = Math.min(142, cx - reach - 6);
        organs.forEach((organ, index) => {
            const side = index % 2 ? 1 : -1;
            const y = rowY(Math.floor(index / 2));
            organ.side = side;
            organ.rest = { x: cx + side * (reach + 2), y };
            organ.join = { x: cx, y };
            organ.pill = { x: side < 0 ? cx - reach - pill : cx + reach, y: y - 20, w: pill, h: 40 };
            segments.push([{ x: cx + side * (reach - 2), y }, organ.join]);
            if (organ.state === 'in') organ.pos = { ...organ.rest };
        });
        geo = { k, w, h, cx, width, tol: width / 2 - BLOB, segments, trunk, rows, top, bottom };
        drawBoard();
    }

    function drawBoard() {
        const { w, h, cx, width, segments, trunk } = geo;
        const path = segments.map(([a, b]) => `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`).join('');
        const throat = `M${trunk.map(point => `${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join('L')}`;
        const eye = width / 2 + 22;
        // A few ribs, so the patient reads as a body on an x-ray table.
        const ribs = Array.from({ length: Math.max(0, Math.floor((geo.bottom - geo.top - 10) / 34)) }, (_, index) => {
            const y = geo.top + 14 + index * 34;
            return `<path d="M26 ${(y + 22).toFixed(1)}Q${cx.toFixed(1)} ${(y - 26).toFixed(1)} ${(w - 26).toFixed(1)} ${(y + 22).toFixed(1)}" fill="none" stroke="#5ef2ff" stroke-opacity="0.09" stroke-width="7" stroke-linecap="round"/>`;
        }).join('');
        bodyEl.innerHTML = `
<rect x="5" y="64" width="${(w - 10).toFixed(1)}" height="${(h - 69).toFixed(1)}" rx="34" fill="url(#sg-skin)" stroke="#5ef2ff" stroke-opacity="0.35" stroke-width="1.5"/>
<rect x="5" y="64" width="${(w - 10).toFixed(1)}" height="${(h - 69).toFixed(1)}" rx="34" fill="none" stroke="#ff4fd8" stroke-opacity="0.12" stroke-width="10" filter="url(#sg-glow)"/>
${ribs}
<rect x="${(cx - eye - 26).toFixed(1)}" y="4" width="${(eye * 2 + 52).toFixed(1)}" height="66" rx="20" fill="url(#sg-skin)" stroke="#5ef2ff" stroke-opacity="0.5" stroke-width="1.5"/>
<path d="${throat}${path}" fill="none" stroke="#ff4fd8" stroke-width="${width + 12}" stroke-linecap="round" stroke-linejoin="round" opacity="0.35" filter="url(#sg-glow)"/>
<path data-wall d="${throat}${path}" fill="none" stroke="#ff4fd8" stroke-width="${width + 5}" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${throat}${path}" fill="none" stroke="#0b0312" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${throat}" fill="none" stroke="#ff4fd8" stroke-opacity="0.16" stroke-width="2" stroke-dasharray="2 9" stroke-linecap="round" stroke-linejoin="round"/>
<path data-flash d="${throat}${path}" fill="none" stroke="#fff" stroke-width="${width + 7}" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>
<path d="${throat}${path}" fill="none" stroke="#0b0312" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
<text data-eye="-1" x="${(cx - eye).toFixed(1)}" y="42" text-anchor="middle" font-family="${MONO}" font-size="26" font-weight="800" fill="#5ef2ff">&lt;</text>
<text data-eye="1" x="${(cx + eye).toFixed(1)}" y="42" text-anchor="middle" font-family="${MONO}" font-size="26" font-weight="800" fill="#5ef2ff">&gt;</text>
<path d="M${(cx - 7).toFixed(1)} 34l7 -8l7 8M${(cx - 7).toFixed(1)} 44l7 -8l7 8" fill="none" stroke="#b6ff4a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>
<text x="${cx.toFixed(1)}" y="60" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#b6ff4a" opacity="0.85">OUT</text>`;
        organsEl.innerHTML = organs.map(organ => {
            const { pill } = organ;
            const textX = organ.side < 0 ? pill.x + 12 : pill.x + pill.w - 12;
            const fit = organ.c.length * 7.5 > pill.w - 22 ? ` textLength="${(pill.w - 22).toFixed(0)}" lengthAdjust="spacingAndGlyphs"` : '';
            return `<g data-organ="${organ.index}">
  <rect data-pill x="${pill.x.toFixed(1)}" y="${pill.y.toFixed(1)}" width="${pill.w.toFixed(1)}" height="${pill.h}" rx="12" fill="#090a1c" fill-opacity="0.95" stroke="${organ.color}" stroke-width="2"/>
  <rect data-gold x="${(pill.x - 3).toFixed(1)}" y="${(pill.y - 3).toFixed(1)}" width="${(pill.w + 6).toFixed(1)}" height="${pill.h + 6}" rx="15" fill="none" stroke="#ffd24a" stroke-width="3" opacity="0"/>
  <text data-label x="${textX.toFixed(1)}" y="${(pill.y + 24.5).toFixed(1)}" text-anchor="${organ.side < 0 ? 'start' : 'end'}" font-family="${MONO}" font-size="12.5" font-weight="700" fill="#fff"${fit}>${esc(organ.c)}</text>
  <g data-blob><circle r="${BLOB + 4}" fill="${organ.color}" opacity="0.3" filter="url(#sg-glow)"/><circle r="${BLOB}" fill="${organ.color}" stroke="#0b0312" stroke-width="1.5"/><circle r="${BLOB}" fill="url(#sg-shine)"/></g>
</g>`;
        }).join('');
        organs.forEach(organ => {
            organ.group = organsEl.querySelector(`[data-organ="${organ.index}"]`);
            organ.blob = organ.group.querySelector('[data-blob]');
            organ.pillEl = organ.group.querySelector('[data-pill]');
            organ.goldEl = organ.group.querySelector('[data-gold]');
            organ.labelEl = organ.group.querySelector('[data-label]');
        });
        paint();
    }

    const FACES = { calm: ['<', '>'], ouch: ['>', '<'], sick: ['x', 'x'], happy: ['^', '^'], blink: ['-', '-'] };
    function paint() {
        for (const organ of organs) {
            if (!organ.blob) continue;
            const pulse = organ.state === 'held' ? 1.18 : 1 + Math.sin(time * 4 + organ.index) * 0.05;
            organ.blob.setAttribute('transform', `translate(${organ.pos.x.toFixed(1)} ${organ.pos.y.toFixed(1)}) scale(${pulse.toFixed(3)})`);
            organ.blob.style.display = organ.state === 'gone' || organ.state === 'away' ? 'none' : '';
            const out = organ.state !== 'in';
            organ.pillEl.setAttribute('stroke-dasharray', out ? '5 5' : '');
            organ.labelEl.setAttribute('fill', organ.state === 'gone' ? '#b6ff4a' : out ? '#94a3b8' : '#fff');
            organ.labelEl.setAttribute('text-decoration', organ.state === 'gone' ? 'line-through' : 'none');
            organ.goldEl.setAttribute('opacity', organ.hint && organ.state === 'in' ? (0.55 + 0.45 * Math.sin(time * 7)).toFixed(2) : '0');
        }
        const eyes = FACES[mood === 'calm' && time % 3.4 > 3.25 ? 'blink' : mood];
        bodyEl.querySelectorAll('[data-eye]').forEach((eye, index) => {
            if (eye.textContent !== eyes[index]) eye.textContent = eyes[index];
        });
        if (held) {
            const aim = pointer ? Math.atan2(pointer.x - held.pos.x, -(pointer.y - held.pos.y)) * 180 / Math.PI : held.side * -32;
            toolEl.style.display = '';
            toolEl.setAttribute('transform', `translate(${held.pos.x.toFixed(1)} ${held.pos.y.toFixed(1)}) rotate(${clamp(aim, -150, 150).toFixed(1)})`);
        } else {
            toolEl.style.display = 'none';
        }
    }

    const pagePoint = point => {
        const box = boardEl.getBoundingClientRect();
        return { x: box.left + point.x * geo.k, y: box.top + point.y * geo.k };
    };
    function wallDistance(point) {
        let best = Infinity;
        for (const [a, b] of geo.segments) {
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
            best = Math.min(best, Math.hypot(point.x - a.x - dx * t, point.y - a.y - dy * t));
        }
        return best;
    }
    const setMood = (next, seconds = 1.2) => {
        mood = next;
        moodTime = seconds;
    };

    // ------------------------------------------------------------ patients
    function startPatient() {
        caseIndex++;
        if (caseIndex >= cases.length) return finish();
        patient = cases[caseIndex];
        caseTime = 0;
        caseWrong = 0;
        held = null;
        organs = shuffle(patient.organs).map((c, index) => ({ c, index, color: COLORS[index % COLORS.length], state: 'in', pos: { x: 0, y: 0 }, rest: { x: 0, y: 0 }, hint: false }));
        stageEl.innerHTML = patient.html;
        const target = stageEl.querySelector('[data-p]');
        target.dataset.tpl = target.className;
        applyStage(patient.organs);
        $('[data-step]').textContent = `Patient ${caseIndex + 1} of ${cases.length} · ${patient.name}`;
        $('[data-complaint]').innerHTML = `&ldquo;${esc(patient.complaint)}&rdquo;`;
        $('[data-tag]').textContent = 'Live';
        $('[data-tag]').className = $('[data-tag]').className.replace('text-neon-pink', 'text-neon-lime');
        renderCode();
        layout();
        bodyEl.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 350 });
        organsEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 });
        setMood('calm', 0);
        updateStats();
        note(caseIndex === 0
            ? '<p class="text-slate-100">Find the <b class="text-neon-gold">one</b> class that causes the complaint. Hold its label and drag: the organ must go up the channel and out of the mouth <b class="text-neon-pink">without touching a wall</b>.</p>'
            : `<p class="text-slate-200"><b class="text-neon-pink">${esc(patient.name)}</b> is on the table. One organ causes the complaint. The channel is ${patient.tier.width <= 35 ? 'tight' : 'narrower'} now.</p>`);
        if (caseIndex > 0) sfx.whoosh();
        phase = 'operate';
    }

    // The three things a hand does. Pointer events call these, and so does the bot.
    function grab(index) {
        const organ = organs[index];
        if (phase !== 'operate' || lock > 0 || held || !organ || organ.state !== 'in' || shell.paused || shell.over) return false;
        held = organ;
        organ.state = 'held';
        sound.grab();
        return true;
    }
    function moveTo(x, y) {
        const organ = held;
        if (!organ || phase !== 'operate') return;
        const dx = x - organ.pos.x;
        const dy = y - organ.pos.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2));
        for (let step = 1; step <= steps; step++) {
            const point = { x: organ.pos.x + dx / steps, y: organ.pos.y + dy / steps };
            if (wallDistance(point) > geo.tol) return buzz(organ, point);
            organ.pos = point;
            if (point.y <= EXIT_Y) return extract(organ);
        }
    }
    function release() {
        if (!held) return;
        held.state = 'back';
        held = null;
        pointer = null;
    }

    function buzz(organ, at) {
        const spot = pagePoint(at);
        const head = pagePoint({ x: geo.cx, y: 78 });
        buzzes++;
        steady--;
        held = null;
        pointer = null;
        organ.state = 'back';
        lock = 0.45;
        bpm = 178;
        setMood('ouch', 1.1);
        sound.buzz();
        sound.yelp();
        navigator.vibrate?.(60);
        fx.burst(spot.x, spot.y, { count: 22, colors: ['#ff4fd8', '#ffffff', '#ffd24a'], speed: 260, life: 0.6 });
        fx.text(head.x, head.y, pick(YELPS), '#ff4fd8', 22, 1.2);
        fx.shake(fieldEl, 7);
        bodyEl.querySelector('[data-flash]')?.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 420 });
        shell.bump('steady');
        if (steady <= 0) {
            // Lives are for wrong diagnoses only. A shaky hand costs points.
            const bill = Math.min(score, 200);
            score -= bill;
            steady = STEADY;
            shell.bump('score');
            note(`<p><b class="text-neon-pink">&#10007; Three slips.</b> <span class="text-slate-200">The patient bills you ${bill ? `${bill} points` : 'nothing, since you have nothing'} for the bruises. Go slower in the bends.</span></p>`);
        } else {
            note(`<p><b class="text-neon-pink">BZZZT.</b> <span class="text-slate-200">You touched the wall: the organ slipped back. ${steady} slip${steady === 1 ? '' : 's'} left before it costs you points.</span></p>`);
        }
        updateStats();
    }

    function extract(organ) {
        const spot = pagePoint(organ.pos);
        held = null;
        pointer = null;
        organ.state = 'away';
        sound.squelch();
        fx.burst(spot.x, spot.y, { count: 20, colors: [organ.color, '#ffffff'], speed: 240, life: 0.6 });
        if (organ.c === patient.culprit) return cure(organ);
        // A healthy organ: the patient really loses that class for a moment.
        wrongPulls++;
        caseWrong++;
        lives--;
        phase = 'watch';
        bpm = 150;
        setMood('sick', 2.4);
        applyStage(patient.organs.filter(item => item !== organ.c));
        $('[data-tag]').textContent = `no ${organ.c}`;
        $('[data-tag]').className = $('[data-tag]').className.replace('text-neon-lime', 'text-neon-pink');
        panelEl.animate([{ boxShadow: '0 0 0 3px #ff4fd8, 0 0 40px rgba(255,79,216,0.7)' }, { boxShadow: '0 0 0 0 rgba(255,79,216,0)' }], { duration: 1600 });
        fx.shake(panelEl, 8);
        sfx.hurt();
        sound.groan();
        shell.bump('lives');
        updateStats();
        const culprit = organs.find(item => item.c === patient.culprit);
        culprit.hint = true;
        note(`<p><b class="text-neon-pink">&#10007; ${esc(pick(OOPS))}</b> <span class="text-slate-200">${esc(patient.why[organ.c] || '')}</span></p><p class="text-slate-300">Stitching it back in. Look at ${code(patient.culprit)}.</p>`);
        const entry = { q: `${patient.name}: "${patient.complaint}"`, a: patient.culprit, note: `${patient.lesson} You pulled ${organ.c}: ${patient.why[organ.c] || ''}` };
        if (!review.some(item => item.note === entry.note)) review.push(entry);
        later(2.4, () => {
            if (lives <= 0) return finish();
            applyStage(patient.organs);
            $('[data-tag]').textContent = 'Live';
            $('[data-tag]').className = $('[data-tag]').className.replace('text-neon-pink', 'text-neon-lime');
            organ.state = 'in';
            organ.pos = { ...organ.rest };
            phase = 'operate';
        });
    }

    function cure(organ) {
        organ.state = 'gone';
        phase = 'between';
        cured++;
        if (!caseWrong) firstTry++;
        bpm = 64;
        setMood('happy', 99);
        applyStage(patient.organs.filter(item => item !== organ.c));
        $('[data-tag]').textContent = 'Cured';
        renderCode();
        const gained = 300 + steady * 100 + Math.max(0, Math.round(200 - caseTime * 8)) + (caseWrong ? 0 : 200);
        score += gained;
        const centre = fx.center(stageEl);
        sfx.perfect();
        sound.sigh();
        fx.burst(centre.x, centre.y, { count: 60, colors: ['#b6ff4a', '#5ef2ff', '#ffffff', '#ffd24a'], speed: 380 });
        fx.text(centre.x, centre.y - 14, `CURED +${gained}`, '#b6ff4a', 28, 1.3);
        panelEl.animate([{ boxShadow: '0 0 0 3px #b6ff4a, 0 0 40px rgba(182,255,74,0.6)' }, { boxShadow: '0 0 0 0 rgba(182,255,74,0)' }], { duration: 1400 });
        shell.bump('score');
        updateStats();
        const last = caseIndex === cases.length - 1;
        note(`<p class="font-bold text-neon-lime">&ldquo;${esc(patient.cure)}&rdquo;</p><p class="text-slate-200">${esc(patient.lesson)}</p>`);
        later(0.7, () => {
            nextEl.innerHTML = `${last ? 'Finish' : 'Next patient'} &rarr;<kbd class="ml-2 rounded bg-black/20 px-1.5 text-xs">Enter</kbd>`;
            nextEl.classList.remove('hidden');
        });
    }

    function next() {
        if (phase !== 'between' || shell.paused || shell.over) return;
        nextEl.classList.add('hidden');
        phase = 'idle';
        startPatient();
    }

    // ------------------------------------------------------------ pointer: hold a label (or the organ), drag
    const boardPoint = event => {
        const box = boardEl.getBoundingClientRect();
        return { x: (event.clientX - box.left) / geo.k, y: (event.clientY - box.top) / geo.k };
    };
    function organAt(point) {
        let best = null;
        for (const organ of organs) {
            if (organ.state !== 'in') continue;
            const { pill } = organ;
            const inPill = point.x >= pill.x - 4 && point.x <= pill.x + pill.w + 4 && point.y >= pill.y - 3 && point.y <= pill.y + pill.h + 3;
            const near = Math.hypot(point.x - organ.pos.x, point.y - organ.pos.y);
            if ((inPill || near < 24) && (!best || near < best.near)) best = { organ, near };
        }
        return best?.organ || null;
    }
    let drag = null;
    function onDown(event) {
        if (phase !== 'operate' || shell.paused || held) return;
        const point = boardPoint(event);
        const organ = organAt(point);
        if (!organ || !grab(organ.index)) return;
        event.preventDefault();
        boardEl.setPointerCapture?.(event.pointerId);
        drag = { id: event.pointerId, dx: organ.pos.x - point.x, dy: organ.pos.y - point.y };
        pointer = point;
    }
    function onMove(event) {
        if (!drag || drag.id !== event.pointerId) return;
        if (!held) return (drag = null);
        const point = boardPoint(event);
        pointer = point;
        moveTo(point.x + drag.dx, point.y + drag.dy);
    }
    function onUp(event) {
        if (!drag || drag.id !== event.pointerId) return;
        drag = null;
        release();
    }
    const onClick = event => {
        if (event.target.closest('[data-next]')) next();
    };
    const onKey = event => {
        if (event.key === 'Enter' && phase === 'between' && !shell.paused) {
            event.preventDefault();
            next();
        }
    };
    boardEl.addEventListener('pointerdown', onDown);
    boardEl.addEventListener('pointermove', onMove);
    boardEl.addEventListener('pointerup', onUp);
    boardEl.addEventListener('pointercancel', onUp);
    shell.body.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    const observer = new ResizeObserver(() => {
        if (held) release();
        layout();
    });
    observer.observe(fieldEl);

    function cleanup() {
        document.removeEventListener('keydown', onKey);
        observer.disconnect();
        holder.remove();
        sky.destroy();
    }
    shell.onCleanup = cleanup;
    shell.onPauseChange = paused => {
        if (paused) sky.pause?.();
        else sky.resume?.();
        if (paused) {
            drag = null;
            release();
        }
    };

    api.test?.({
        // Where the culprit is and the way out for it, as points on the board.
        plan: () => {
            if (phase !== 'operate' || lock > 0 || held) return null;
            const organ = organs.find(item => item.c === patient.culprit);
            if (!organ || organ.state !== 'in') return null;
            const up = geo.trunk.filter(point => point.y < organ.join.y - 0.5).reverse();
            return { index: organ.index, path: [organ.rest, organ.join, ...up], wrong: organs.find(item => item.c !== patient.culprit && item.state === 'in')?.index };
        },
        waiting: () => phase === 'between',
        grab, moveTo, release, next
    });

    const result = new Promise(resolve => {
        finished = resolve;
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        phase = 'done';
        cleanup();
        const lost = START_LIVES - Math.max(0, lives);
        const survived = lives > 0;
        const stars = survived ? (lost === 0 && buzzes <= 2 ? 3 : lost <= 1 ? 2 : 1) : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Patients cured', `${cured} / ${cases.length}`], ['Right organ first time', `${firstTry} / ${cases.length}`], ['Wall touches', `${buzzes}`], ['Lives left', `${Math.max(0, lives)} / ${START_LIVES}`]],
            review
        });
    }

    updateStats();
    startPatient();

    api.loop(dt => {
        time += dt;
        lock = Math.max(0, lock - dt);
        if (phase === 'operate') caseTime += dt;
        for (let index = timers.length - 1; index >= 0; index--) {
            const timer = timers[index];
            timer.at -= dt;
            if (timer.at <= 0) {
                timers.splice(index, 1);
                timer.fn();
                if (shell.over) return;
            }
        }
        for (const organ of organs) {
            if (organ.state !== 'back') continue;
            organ.pos.x += (organ.rest.x - organ.pos.x) * Math.min(1, dt * 14);
            organ.pos.y += (organ.rest.y - organ.pos.y) * Math.min(1, dt * 14);
            if (Math.hypot(organ.rest.x - organ.pos.x, organ.rest.y - organ.pos.y) < 1) {
                organ.pos = { ...organ.rest };
                organ.state = 'in';
            }
        }
        if (moodTime > 0 && mood !== 'happy') {
            moodTime -= dt;
            if (moodTime <= 0) mood = 'calm';
        }
        const rest = mood === 'happy' ? 64 : 72 + (STEADY - steady) * 14 + (held ? 16 : 0);
        bpm += (rest - bpm) * Math.min(1, dt * 0.9);
        beat += dt * bpm / 60;
        if (beat >= 1) {
            beat -= 1;
            $('[data-bpm]').textContent = Math.round(bpm);
            $('[data-heart]').animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 220 });
            if (held) sound.beep();
        }
        paint();
    });

    return result;
}

// Takes the culprit out along the middle of the channel, with the same grab / move / release a hand uses.
export async function bot(hooks) {
    if (hooks.waiting()) return hooks.next();
    const plan = hooks.plan();
    if (!plan || !hooks.grab(plan.index)) return;
    for (let index = 1; index < plan.path.length; index++) {
        const from = plan.path[index - 1];
        const to = plan.path[index];
        const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 6));
        for (let step = 1; step <= steps; step++) {
            hooks.moveTo(from.x + (to.x - from.x) * step / steps, from.y + (to.y - from.y) * step / steps);
            if (step % 4 === 0) await new Promise(resolve => setTimeout(resolve, 8));
        }
    }
    hooks.release();
}
