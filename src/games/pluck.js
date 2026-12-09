// Class Barber: a grumpy creature grows one hair per class of a real element. Press a hair's tag, pull it away from
// the head until it is stretched far enough, let go: it snaps out. Pluck every hair that changes nothing in the
// rendered element; pluck one that matters and the element breaks for real, and the creature takes it personally.
// What "changes nothing" means is measured, not written down: every box of the element is compared with and
// without the class (measureRound / removableNow).
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { createRain } from '../core/rain.js';
import { ROUNDS, LINES } from '../../data/pluck.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'time', label: 'Time' }, { id: 'lives', label: 'Lives' }] };

const START_LIVES = 4;
const PULL = 54;            // how far a hair must stretch before it comes out
const MAX_PULL = 150;
const COLORS = ['#ff4fd8', '#5ef2ff', '#ffd24a', '#b6ff4a', '#a48bff', '#ff9b5e', '#7dffb0', '#ff7a9c'];
const TOTAL_DEAD = ROUNDS.reduce((sum, round) => sum + round.hairs.filter(hair => hair.dead && !(hair.twin && round.hairs.findIndex(other => other.c === hair.twin) < round.hairs.indexOf(hair))).length, 0);

const pick = list => list[Math.floor(Math.random() * list.length)];
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// ---------------------------------------------------------------- sounds made here (the shared set has no yelp)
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
        wobble.frequency.value = 22;
        depth.gain.value = vibrato;
        wobble.connect(depth).connect(oscillator.frequency);
        wobble.start(start);
        wobble.stop(start + duration + 0.05);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
}
const sound = {
    creak: amount => tone([[0, 180 + amount * 520]], 0.035, 'sawtooth', 0.018),
    ready: () => tone([[0, 1250], [1, 1650]], 0.07, 'sine', 0.05),
    pop: () => { tone([[0, 520], [1, 90]], 0.11, 'square', 0.07); tone([[0, 1900], [1, 700]], 0.05, 'sine', 0.05); },
    yelp: () => tone([[0, 520], [0.25, 1180], [1, 430]], 0.3, 'sawtooth', 0.05, 0.04, 40),
    howl: () => { tone([[0, 330], [0.3, 880], [1, 180]], 0.62, 'sawtooth', 0.07, 0.03, 55); tone([[0, 170], [1, 90]], 0.5, 'square', 0.03, 0.05); },
    boing: () => tone([[0, 240], [0.3, 420], [1, 200]], 0.28, 'triangle', 0.06, 0, 30),
    grumble: () => tone([[0, 120], [0.5, 96], [1, 110]], 0.32, 'sawtooth', 0.04, 0, 14)
};

// ---------------------------------------------------------------- the creature, drawn in units where its head is 100 wide
const creatureSvg = `
<g data-shake>
  <ellipse cx="0" cy="168" rx="168" ry="84" fill="url(#pk-body)"/>
  <path d="M-92 -26 C-150 -62 -160 4 -100 30 Z" fill="url(#pk-skin)" stroke="#0a3f47" stroke-width="2"/>
  <path d="M92 -26 C150 -62 160 4 100 30 Z" fill="url(#pk-skin)" stroke="#0a3f47" stroke-width="2"/>
  <path d="M-102 -18 C-134 -36 -138 0 -106 14 Z" fill="#0e5a63" opacity="0.7"/>
  <path d="M102 -18 C134 -36 138 0 106 14 Z" fill="#0e5a63" opacity="0.7"/>
  <ellipse cx="0" cy="0" rx="100" ry="92" fill="url(#pk-skin)"/>
  <ellipse data-flush cx="0" cy="0" rx="100" ry="92" fill="#ff2148" opacity="0"/>
  <ellipse cx="0" cy="0" rx="98" ry="90" fill="none" stroke="url(#pk-rim)" stroke-width="5" opacity="0.9"/>
  <ellipse cx="-34" cy="-60" rx="40" ry="15" fill="#fff" opacity="0.2" transform="rotate(-20 -34 -60)"/>
  <ellipse cx="-58" cy="26" rx="20" ry="12" fill="#ff5c8a" opacity="0.28"/>
  <ellipse cx="58" cy="26" rx="20" ry="12" fill="#ff5c8a" opacity="0.28"/>
  <g data-bumps></g>
  ${[-1, 1].map(side => `
  <g transform="translate(${side * 37} -4)">
    <ellipse rx="26" ry="24" fill="#0a3f47"/>
    <ellipse rx="24" ry="22" fill="#f6fdff"/>
    <g clip-path="url(#pk-eye)">
      <g data-pupil><circle r="11" fill="#141428"/><circle r="5" fill="#000"/><circle cx="-4" cy="-4" r="3.4" fill="#fff"/></g>
      <rect data-lid x="-26" y="-26" width="52" height="12" fill="#27b3a6"/>
      <rect data-lid2 x="-26" y="26" width="52" height="0" fill="#27b3a6"/>
    </g>
    <rect data-brow="${side}" x="-27" y="-7" width="54" height="13" rx="6.5" fill="#062a31"/>
  </g>`).join('')}
  <ellipse cx="0" cy="22" rx="14" ry="10" fill="#17988f"/>
  <ellipse cx="-4" cy="19" rx="5" ry="3" fill="#fff" opacity="0.25"/>
  <path data-mouth d="" fill="none" stroke="#062a31" stroke-width="6" stroke-linecap="round"/>
  <g data-yell opacity="0"><ellipse cx="0" cy="56" rx="26" ry="20" fill="#2a0716" stroke="#062a31" stroke-width="4"/><ellipse cx="0" cy="68" rx="14" ry="7" fill="#ff5c8a"/><rect x="-13" y="37" width="11" height="8" rx="2" fill="#fff"/><rect x="2" y="37" width="11" height="8" rx="2" fill="#fff"/></g>
  <path data-vein d="M58 -58 l9 -9 l-2 11 l11 -5 l-9 11" fill="none" stroke="#ff3156" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>
  <path data-tear d="M-37 26 q-7 12 0 17 q7 -5 0 -17" fill="#9be9ff" opacity="0"/>
</g>`;

export default async function pluck(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const tall = innerWidth / innerHeight < 0.9;

    shell.body.innerHTML = `
<div data-root class="relative h-full overflow-hidden select-none [-webkit-touch-callout:none]">
  <div data-sky class="absolute inset-0"></div>
  <div class="absolute inset-0 bg-linear-to-b from-void-950/85 via-void-950/50 to-void-950/80"></div>
  <div class="relative mx-auto flex h-full max-w-6xl flex-col gap-2 p-3 lg:flex-row lg:gap-6 lg:p-6">
    <div class="contents lg:flex lg:w-[27rem] lg:shrink-0 lg:flex-col lg:justify-center lg:gap-3">
      <div class="order-1 rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2 backdrop-blur">
        <div class="flex items-baseline justify-between gap-2">
          <p data-step class="text-xs font-bold tracking-[0.2em] text-neon-gold uppercase"></p>
          <p data-left class="text-xs font-bold text-slate-300"></p>
        </div>
        <p class="text-sm leading-snug text-slate-100 [@media(max-height:740px)]:hidden lg:text-base">Pluck every hair that changes <b class="text-neon-gold">nothing</b>. Leave the ones that matter.</p>
        <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div data-clock class="h-full w-full origin-left rounded-full bg-neon-gold"></div></div>
      </div>
      <div data-panel class="order-2 rounded-2xl border border-white/10 bg-void-900/80 p-2 backdrop-blur lg:p-3">
        <div class="relative mx-auto w-[300px] lg:[zoom:1.25]">
          <div data-stage class="flow-root min-h-24 w-[300px] rounded-lg bg-[#070817] bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:20px_20px]"></div>
          <p data-broken class="pointer-events-none absolute top-1 right-1 hidden rounded bg-neon-pink px-1.5 py-0.5 text-xs font-black tracking-widest text-void-950 uppercase">It moved!</p>
        </div>
        <p data-code class="mt-1.5 min-h-10 px-1 [@media(max-height:740px)]:min-h-0 font-mono text-xs leading-5 break-words text-slate-500 lg:text-sm"></p>
      </div>
      <div data-note class="relative z-20 order-4 flex h-24 shrink-0 items-center [@media(max-height:740px)]:h-[4.5rem] overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2 text-sm leading-snug backdrop-blur lg:h-32 lg:text-base"></div>
    </div>
    <div data-field class="relative z-10 order-3 min-h-0 flex-1 touch-none">
      <svg data-board class="absolute inset-0 size-full cursor-grab touch-none overflow-visible" role="img" aria-label="The creature's head, one hair per class">
        <defs>
          <radialGradient id="pk-skin" cx="36%" cy="26%" r="85%"><stop offset="0" stop-color="#8ff7dd"/><stop offset="0.5" stop-color="#27b3a6"/><stop offset="1" stop-color="#0b4f5a"/></radialGradient>
          <linearGradient id="pk-rim" x1="0" x2="1"><stop offset="0" stop-color="#ff4fd8"/><stop offset="0.3" stop-color="#ff4fd8" stop-opacity="0"/><stop offset="0.7" stop-color="#5ef2ff" stop-opacity="0"/><stop offset="1" stop-color="#5ef2ff"/></linearGradient>
          <linearGradient id="pk-body" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1b2a55"/><stop offset="1" stop-color="#0a0d24"/></linearGradient>
          <clipPath id="pk-eye"><ellipse rx="24" ry="22"/></clipPath>
          <clipPath id="pk-cut" clipPathUnits="userSpaceOnUse"><rect data-cut x="-200" y="-200" width="2000" height="2000"/></clipPath>
          <filter id="pk-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
        </defs>
        <g clip-path="url(#pk-cut)"><g data-creature>${creatureSvg}</g></g>
        <g data-strands></g>
        <g data-tags></g>
      </svg>
    </div>
  </div>
  <div data-probe aria-hidden="true" class="pointer-events-none invisible absolute top-0 left-0 flow-root w-[300px]"></div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const fieldEl = $('[data-field]');
    const boardEl = $('[data-board]');
    const creatureEl = $('[data-creature]');
    const strandsEl = $('[data-strands]');
    const tagsEl = $('[data-tags]');
    const stageEl = $('[data-stage]');
    const probeEl = $('[data-probe]');
    const codeEl = $('[data-code]');
    const noteEl = $('[data-note]');
    const clockEl = $('[data-clock]');
    const face = {
        shake: creatureEl.querySelector('[data-shake]'), flush: creatureEl.querySelector('[data-flush]'), mouth: creatureEl.querySelector('[data-mouth]'),
        yell: creatureEl.querySelector('[data-yell]'), vein: creatureEl.querySelector('[data-vein]'), tear: creatureEl.querySelector('[data-tear]'),
        bumps: creatureEl.querySelector('[data-bumps]'), pupils: [...creatureEl.querySelectorAll('[data-pupil]')], lids: [...creatureEl.querySelectorAll('[data-lid]')],
        lids2: [...creatureEl.querySelectorAll('[data-lid2]')], brows: [...creatureEl.querySelectorAll('[data-brow]')]
    };

    const sky = createRain($('[data-sky]'), { url: `/art/game-pluck${tall ? '-tall' : ''}.webp`, still: true, rain: 0.9, drops: 0.35 });
    const { holder, missing } = await precompile(ROUNDS.flatMap(round => [...[...round.html.matchAll(/class="([^"]*)"/g)].map(match => match[1].replace('{c}', '')), ...round.hairs.map(hair => hair.c)]));
    if (missing.length) console.error(`[pluck] Tailwind wrote no CSS for: ${missing.join(' ')}`);

    // ------------------------------------------------------------ measuring: the only judge of what a hair does
    // Every box (and line of text) inside the stage, relative to the stage: the rendered result as numbers.
    function signature(round, classes) {
        probeEl.innerHTML = round.html.replace('{c}', classes.join(' '));
        const origin = probeEl.getBoundingClientRect();
        const parts = [];
        const add = rect => parts.push(`${(rect.left - origin.left).toFixed(2)},${(rect.top - origin.top).toFixed(2)},${rect.width.toFixed(2)},${rect.height.toFixed(2)}`);
        for (const el of probeEl.querySelectorAll('*')) add(el.getBoundingClientRect());
        const walker = document.createTreeWalker(probeEl, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (walker.nextNode()) {
            range.selectNodeContents(walker.currentNode);
            for (const rect of range.getClientRects()) add(rect);
        }
        return parts.join('|');
    }
    // The hairs that can go right now: without them the stage still measures exactly like the untouched original.
    const removableNow = (round, classes, original) => classes.filter(cls => signature(round, classes.filter(item => item !== cls)) === original);

    // The data file's `dead` flags against the browser. Disagreement is a bug in the data, said out loud.
    function selfCheck() {
        for (const round of ROUNDS) {
            const all = round.hairs.map(hair => hair.c);
            const original = signature(round, all);
            const measured = new Set(removableNow(round, all, original));
            for (const hair of round.hairs) {
                if (!!hair.dead !== measured.has(hair.c)) console.error(`[pluck] ${round.id}: data says ${hair.c} is ${hair.dead ? 'dead' : 'needed'}, the browser measures it as ${measured.has(hair.c) ? 'dead' : 'needed'}`);
                if (hair.twin && signature(round, all.filter(item => item !== hair.c && item !== hair.twin)) === original) console.error(`[pluck] ${round.id}: ${hair.c} and ${hair.twin} are called twins, yet both can go`);
            }
            if (!measured.size) console.error(`[pluck] ${round.id}: nothing to pluck`);
        }
        probeEl.innerHTML = '';
    }
    selfCheck();

    // ------------------------------------------------------------ state
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = START_LIVES;
    let mistakes = 0;
    let plucked = 0;
    let cleared = 0;
    let anger = 0;
    let roundIndex = -1;
    let round = null;
    let original = '';
    let classes = [];
    let hairs = [];
    let phase = 'idle';       // play: hairs can be pulled. broken / late / between: watching
    let clock = 0;
    let roundMistakes = 0;
    let held = null;
    let time = 0;
    let yell = 0;
    let steam = 0;
    let finished = null;
    let geo = { k: 1, w: 360, h: 420, cx: 180, cy: 300, s: 1 };
    const review = [];
    const timers = [];
    const later = (seconds, fn) => timers.push({ at: seconds, fn });

    const multiplier = () => Math.min(4, 1 + Math.floor(streak / 3));
    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('time', round?.limit ? `${Math.max(0, Math.ceil(clock))}<span class="text-xs text-slate-400">s</span>` : '&infin;');
        shell.stat('lives', `<span class="text-neon-pink">&#9829;</span> ${Math.max(0, lives)}`);
    };
    const note = html => {
        noteEl.innerHTML = `<div class="animate-rise w-full">${html}</div>`;
    };
    const say = (line, html = '', tone = 'text-neon-gold') => note(`<p class="font-bold ${tone}">&ldquo;${esc(line)}&rdquo;</p>${html}`);
    const code = cls => `<code class="font-mono font-bold text-neon-cyan">${esc(cls)}</code>`;

    function renderCode() {
        const kids = round.kids === 1 ? '1 child' : `${round.kids} children`;
        codeEl.innerHTML = `&lt;div class="${round.shown ? `<span class="text-slate-300">${esc(round.shown)}</span> ` : ''}${hairs.map(hair => `<span class="${hair.gone ? 'text-slate-600 line-through' : 'font-bold text-neon-cyan'}">${esc(hair.c)}</span>`).join(' ')}"&gt; <span class="text-slate-400">${kids}</span>`;
        $('[data-left]').textContent = `${hairs.filter(hair => !hair.gone).length} hairs`;
    }

    function applyStage(list = classes) {
        const target = stageEl.querySelector('[data-t]');
        if (target) target.className = target.dataset.tpl.replace('{c}', list.join(' '));
    }

    // ------------------------------------------------------------ the head and its hairs, laid out in CSS pixels
    function layout() {
        const box = fieldEl.getBoundingClientRect();
        if (box.width < 50 || box.height < 50) return;
        // Never smaller than life-size on a full phone screen; a short screen (a browser tab with its bars) shrinks the board.
        const k = clamp(Math.min(box.width / 366, box.height / 390), 0.72, 1.7);
        const w = box.width / k;
        const h = box.height / k;
        boardEl.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h.toFixed(1)}`);
        const count = hairs.length || 3;
        const rows = count >= 7 ? 3 : 2;
        const rowY = [30, 80, 130];
        const scalp = rowY[rows - 1] + 78;
        const radius = clamp((h - scalp) / 1.45, 58, Math.min(w * 0.3, 132));
        const cy = Math.max(scalp + radius * 0.92, h - radius * 0.72);
        const cx = w / 2;
        geo = { k, w, h, cx, cy, s: radius / 100 };
        creatureEl.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${geo.s.toFixed(3)})`);
        boardEl.querySelector('[data-cut]').setAttribute('height', (h + 200).toFixed(1));
        const pad = Math.min(60, w * 0.16);
        hairs.forEach((hair, index) => {
            const t = count === 1 ? 0.5 : index / (count - 1);
            const angle = (-54 + 108 * t) * Math.PI / 180;
            hair.root = { x: cx + Math.sin(angle) * 93 * geo.s, y: cy - Math.cos(angle) * 86 * geo.s };
            hair.rest = { x: pad + t * (w - pad * 2), y: rowY[index % rows] };
            hair.length = Math.hypot(hair.rest.x - hair.root.x, hair.rest.y - hair.root.y);
            if (hair.state !== 'held' && hair.state !== 'fly') hair.tip = { ...hair.rest };
        });
        face.bumps.innerHTML = hairs.map(() => '<path fill="#5fe0cd" stroke="#0b4f5a" stroke-width="1.5"/>').join('');
    }

    function buildHairs() {
        hairs = round.hairs.map((data, index) => ({ ...data, index, color: COLORS[index % COLORS.length], state: 'grow', grow: -index * 0.08, gone: false, vel: { x: 0, y: 0 }, tip: { x: 0, y: 0 }, root: { x: 0, y: 0 }, rest: { x: 0, y: 0 }, spin: 0, fade: 1, ready: false, width: Math.round(data.c.length * 7.7 + 20) }));
        strandsEl.innerHTML = hairs.map(hair => `<g data-strand="${hair.index}"><path fill="none" stroke="${hair.color}" stroke-width="9" stroke-linecap="round" opacity="0.35" filter="url(#pk-glow)"/><path fill="none" stroke="${hair.color}" stroke-width="4.5" stroke-linecap="round"/><path fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/></g>`).join('');
        tagsEl.innerHTML = hairs.map(hair => `<g data-tag="${hair.index}"><rect x="${-hair.width / 2 - 4}" y="-22" width="${hair.width + 8}" height="44" fill="transparent"/><rect data-pill x="${-hair.width / 2}" y="-15" width="${hair.width}" height="30" rx="15" fill="#090a1c" fill-opacity="0.94" stroke="${hair.color}" stroke-width="2"/><text y="4.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12.5" font-weight="700" fill="#fff">${esc(hair.c)}</text></g>`).join('');
        hairs.forEach(hair => {
            hair.strand = [...strandsEl.querySelector(`[data-strand="${hair.index}"]`).children];
            hair.group = strandsEl.querySelector(`[data-strand="${hair.index}"]`);
            hair.tag = tagsEl.querySelector(`[data-tag="${hair.index}"]`);
            hair.pill = hair.tag.querySelector('[data-pill]');
            hair.text = hair.tag.querySelector('text');
        });
        layout();
        hairs.forEach(hair => {
            hair.tip = { ...hair.root };
        });
    }

    function drawHair(hair, dt) {
        const { root, rest } = hair;
        if (hair.state === 'grow') {
            hair.grow += dt * 2.6;
            const g = clamp(hair.grow, 0, 1);
            const ease = 1 - (1 - g) ** 3;
            hair.tip = { x: root.x + (rest.x - root.x) * ease, y: root.y + (rest.y - root.y) * ease };
            if (g >= 1) hair.state = 'on';
        } else if (hair.state === 'on') {
            const goal = { x: rest.x + Math.sin(time * 1.4 + hair.index * 1.7) * 3, y: rest.y + Math.cos(time * 1.1 + hair.index) * 1.5 };
            hair.vel.x += ((goal.x - hair.tip.x) * 240 - hair.vel.x * 9) * dt;
            hair.vel.y += ((goal.y - hair.tip.y) * 240 - hair.vel.y * 9) * dt;
            hair.tip.x += hair.vel.x * dt;
            hair.tip.y += hair.vel.y * dt;
        } else if (hair.state === 'fly') {
            hair.vel.y += 900 * dt;
            hair.tip.x += hair.vel.x * dt;
            hair.tip.y += hair.vel.y * dt;
            hair.loose.x += (hair.tip.x - hair.loose.x) * Math.min(1, dt * 16);
            hair.loose.y += (hair.tip.y + 26 - hair.loose.y) * Math.min(1, dt * 16);
            hair.spin += hair.vel.x * dt * 0.6;
            hair.fade -= dt * 1.25;
            if (hair.fade <= 0) hair.state = 'out';
        }
        const visible = hair.state !== 'out';
        hair.group.style.display = visible ? '' : 'none';
        hair.tag.style.display = visible ? '' : 'none';
        if (!visible) return;
        const from = hair.state === 'fly' ? hair.loose : root;
        const dx = hair.tip.x - from.x;
        const dy = hair.tip.y - from.y;
        const distance = Math.hypot(dx, dy) || 1;
        const stretch = hair.state === 'fly' ? 0 : Math.max(0, distance - hair.length);
        const slack = hair.state === 'fly' ? 1 : clamp(1 - stretch / 34, 0, 1);
        const bend = (hair.index % 2 ? 1 : -1) * 18 * slack * Math.min(1, distance / 60);
        const mx = from.x + dx / 2 - dy / distance * bend;
        const my = from.y + dy / 2 + dx / distance * bend;
        const d = `M${from.x.toFixed(1)} ${from.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${hair.tip.x.toFixed(1)} ${hair.tip.y.toFixed(1)}`;
        const thin = 1 - 0.5 * clamp(stretch / MAX_PULL, 0, 1);
        hair.strand[0].setAttribute('d', d);
        hair.strand[1].setAttribute('d', d);
        hair.strand[2].setAttribute('d', d);
        hair.strand[1].setAttribute('stroke-width', (4.5 * thin).toFixed(2));
        hair.group.style.opacity = hair.fade;
        hair.tag.style.opacity = hair.state === 'grow' ? clamp(hair.grow * 1.4, 0, 1) : hair.fade;
        hair.tag.setAttribute('transform', `translate(${hair.tip.x.toFixed(1)} ${hair.tip.y.toFixed(1)}) rotate(${(hair.spin + (hair.state === 'on' ? hair.vel.x * 0.04 : 0)).toFixed(1)}) scale(${hair.ready ? 1.1 : 1})`);
        // The scalp tents up under a pulled hair.
        const bump = face.bumps.children[hair.index];
        if (bump) {
            const lift = hair.state === 'held' ? Math.min(20, 4 + stretch * 0.22) : hair.state === 'fly' || hair.state === 'out' ? 0 : 3;
            const local = { x: (root.x - geo.cx) / geo.s, y: (root.y - geo.cy) / geo.s };
            const ux = dx / distance;
            const uy = dy / distance;
            bump.setAttribute('d', `M${(local.x + uy * 11).toFixed(1)} ${(local.y - ux * 11).toFixed(1)} Q${(local.x + ux * lift).toFixed(1)} ${(local.y + uy * lift).toFixed(1)} ${(local.x + ux * lift * 1.6).toFixed(1)} ${(local.y + uy * lift * 1.6).toFixed(1)} Q${(local.x + ux * lift).toFixed(1)} ${(local.y + uy * lift).toFixed(1)} ${(local.x - uy * 11).toFixed(1)} ${(local.y + ux * 11).toFixed(1)} Z`);
            bump.style.display = hair.state === 'out' ? 'none' : '';
        }
    }

    function drawFace(dt) {
        yell = Math.max(0, yell - dt * 1.6);
        const strain = held ? clamp((Math.hypot(held.tip.x - held.root.x, held.tip.y - held.root.y) - held.length) / PULL, 0, 1.3) : 0;
        const mad = Math.min(4, anger);
        const squint = clamp(0.12 + mad * 0.1 + strain * 0.42 + yell * 0.5, 0, 0.92);
        face.lids.forEach(lid => lid.setAttribute('height', (4 + squint * 30).toFixed(1)));
        face.lids2.forEach(lid => {
            const rise = strain * 12 + yell * 10;
            lid.setAttribute('y', (26 - rise).toFixed(1));
            lid.setAttribute('height', rise.toFixed(1));
        });
        face.brows.forEach(brow => {
            const side = Number(brow.dataset.brow);
            brow.setAttribute('transform', `translate(0 ${(-33 + squint * 10).toFixed(1)}) rotate(${(side * (10 + mad * 6 + strain * 8)).toFixed(1)})`);
        });
        const look = held ? { x: clamp((held.tip.x - geo.cx) / 14, -8, 8), y: clamp((held.tip.y - geo.cy) / 22, -9, 4) } : { x: Math.sin(time * 0.7) * 3, y: 1 + Math.sin(time * 0.9) * 1.5 };
        face.pupils.forEach(pupil => pupil.setAttribute('transform', `translate(${look.x.toFixed(1)} ${look.y.toFixed(1)})`));
        face.mouth.setAttribute('d', `M-36 ${(62 + mad * 1.5).toFixed(1)} Q0 ${(44 - mad * 4 - strain * 6).toFixed(1)} 36 ${(62 + mad * 1.5).toFixed(1)}`);
        face.mouth.style.opacity = yell > 0.15 ? 0 : 1;
        face.yell.style.opacity = yell > 0.15 ? 1 : 0;
        face.flush.style.opacity = clamp(mad * 0.16 + strain * 0.12 + yell * 0.25, 0, 0.75);
        // Past the second mistake it steams from the ears.
        steam -= dt;
        if (mad >= 2 && steam <= 0 && phase !== 'done') {
            steam = 1.1 - mad * 0.15;
            for (const side of [-1, 1]) {
                const ear = pagePoint({ x: geo.cx + side * 128 * geo.s, y: geo.cy - 34 * geo.s });
                fx.burst(ear.x, ear.y, { count: 5, colors: ['#ffffff', '#cbd5e1'], speed: 70, size: 5, gravity: -160, life: 0.8 });
            }
        }
        face.vein.style.opacity = mad >= 2 || strain > 0.9 ? 0.5 + 0.5 * Math.abs(Math.sin(time * 6)) : 0;
        face.tear.style.opacity = strain > 0.6 || yell > 0.3 ? 0.9 : 0;
        const tremble = strain > 0.2 ? strain * 1.6 : 0;
        face.shake.setAttribute('transform', `translate(${(Math.sin(time * 61) * tremble).toFixed(2)} ${(Math.sin(time * 1.6) * 1.5 + Math.cos(time * 53) * tremble).toFixed(2)})`);
    }

    function jolt(strength = 10) {
        creatureEl.animate([{ translate: `${strength}px ${-strength / 2}px` }, { translate: `${-strength}px ${strength / 3}px` }, { translate: `${strength / 2}px 0` }, { translate: '0 0' }], { duration: 320, easing: 'ease-out' });
    }

    const pagePoint = point => {
        const box = boardEl.getBoundingClientRect();
        return { x: box.left + point.x * geo.k, y: box.top + point.y * geo.k };
    };

    // ------------------------------------------------------------ rounds
    function startRound() {
        roundIndex++;
        if (roundIndex >= ROUNDS.length) return finish();
        round = { ...ROUNDS[roundIndex] };
        round.limit = round.clock ? Math.round(round.clock * (firstPlay ? 1.3 : 1)) : 0;
        clock = round.limit;
        roundMistakes = 0;
        classes = round.hairs.map(hair => hair.c);
        original = signature(round, classes);
        stageEl.innerHTML = round.html;
        const target = stageEl.querySelector('[data-t]');
        target.dataset.tpl = target.className;
        target.style.transition = 'padding 0.25s, margin 0.25s, gap 0.25s';
        stageEl.querySelectorAll('[data-t] > *').forEach(child => {
            child.style.transition = 'margin 0.25s';
        });
        applyStage();
        buildHairs();
        renderCode();
        $('[data-step]').textContent = `Customer ${roundIndex + 1} of ${ROUNDS.length} · ${round.title}`;
        clockEl.style.transform = 'scaleX(1)';
        clockEl.style.opacity = round.limit ? 1 : 0.25;
        clockEl.style.background = '';
        updateStats();
        say(round.say, roundIndex === 0
            ? '<p class="text-slate-200">Press a tag, pull it away from the head until it turns <b class="text-white">white</b>, then let go.</p>'
            : `<p class="text-slate-300">${round.limit ? `${round.limit} seconds on the clock.` : 'No clock yet. Read the classes.'}</p>`);
        if (roundIndex > 0) sfx.whoosh();
        sound.grumble();
        phase = 'play';
    }

    function fling(hair, direction) {
        hair.state = 'fly';
        hair.ready = false;
        hair.loose = { ...hair.root };
        hair.vel = { x: direction.x * 260 + (Math.random() - 0.5) * 120, y: direction.y * 260 - 220 };
        hair.pill.setAttribute('fill', '#090a1c');
        hair.text.setAttribute('fill', '#fff');
    }

    // Pull a hair out. This is what letting go of a stretched hair calls, and what the bot calls.
    function pluckHair(index) {
        const hair = hairs[index];
        if (phase !== 'play' || !hair || hair.gone || shell.paused || shell.over) return null;
        const ok = removableNow(round, classes, original).includes(hair.c);
        const tip = pagePoint(hair.tip);
        const rootAt = pagePoint(hair.root);
        const length = Math.hypot(hair.tip.x - hair.root.x, hair.tip.y - hair.root.y) || 1;
        fling(hair, { x: (hair.tip.x - hair.root.x) / length, y: (hair.tip.y - hair.root.y) / length });
        if (held === hair) held = null;
        sound.pop();
        fx.burst(rootAt.x, rootAt.y, { count: 10, colors: [hair.color, '#ffffff'], speed: 160, size: 3, life: 0.5 });
        if (ok) {
            hair.gone = true;
            classes = classes.filter(cls => cls !== hair.c);
            applyStage();
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            plucked++;
            const gained = 100 * multiplier();
            score += gained;
            yell = 0.45;
            sound.yelp();
            sfx.hit(streak);
            fx.burst(tip.x, tip.y, { count: 26, colors: [hair.color, '#b6ff4a', '#ffffff'] });
            fx.text(tip.x, tip.y - 26, `+${gained}`, '#b6ff4a', 24, 0.9);
            shell.bump('score');
            jolt(5);
            renderCode();
            const left = removableNow(round, classes, original).length;
            say(pick(LINES.good), `<p class="text-slate-200"><b class="text-neon-lime">&#10003; ${code(hair.c)} changed nothing.</b> ${esc(hair.why)}</p>`, 'text-slate-400');
            updateStats();
            if (!left) roundDone();
            return true;
        }
        // A hair that mattered: the element breaks for real, for a moment.
        streak = 0;
        lives--;
        mistakes++;
        roundMistakes++;
        anger++;
        yell = 1.2;
        phase = 'broken';
        const twinGone = hair.twin && !classes.includes(hair.twin);
        const why = twinGone ? `Its twin ${hair.twin} is already gone, so this one was holding the same 16px alone.` : hair.dead ? 'Right now it is the only class doing that job.' : hair.why;
        applyStage(classes.filter(cls => cls !== hair.c));
        $('[data-broken]').classList.remove('hidden');
        $('[data-panel]').animate([{ boxShadow: '0 0 0 3px #ff4fd8, 0 0 40px rgba(255,79,216,0.7)' }, { boxShadow: '0 0 0 0 rgba(255,79,216,0)' }], { duration: 1500 });
        fx.shake($('[data-panel]'), 8);
        jolt(16);
        sound.howl();
        sfx.hurt();
        fx.burst(tip.x, tip.y, { count: 34, colors: ['#ff4fd8', '#ff2148', '#ffffff'], speed: 380 });
        fx.text(rootAt.x, rootAt.y - 40, 'OW!', '#ff4fd8', 34, 1.1);
        shell.bump('lives');
        updateStats();
        say(pick(LINES.bad), `<p class="text-slate-200"><b class="text-neon-pink">&#10007; ${code(hair.c)} mattered.</b> ${esc(why)}</p>`, 'text-neon-pink');
        review.push({ q: `${hair.c} on "${round.shown ? `${round.shown} ` : ''}${round.hairs.map(item => item.c).join(' ')}"`, a: 'keep it', note: why });
        later(2.1, () => {
            $('[data-broken]').classList.add('hidden');
            if (lives <= 0) return finish();
            applyStage();
            hair.state = 'grow';
            hair.grow = 0;
            hair.fade = 1;
            hair.spin = 0;
            hair.vel = { x: 0, y: 0 };
            phase = 'play';
        });
        return false;
    }

    function roundDone() {
        phase = 'between';
        cleared++;
        const bonus = (round.limit ? Math.ceil(clock) * 15 : 150) + (roundMistakes ? 0 : 200);
        score += bonus;
        const centre = fx.center(stageEl);
        later(0.5, () => {
            sfx.perfect();
            fx.burst(centre.x, centre.y, { count: 46, colors: ['#ffd24a', '#5ef2ff', '#ffffff'], speed: 360 });
            fx.text(centre.x, centre.y - 10, roundMistakes ? `TRIMMED +${bonus}` : `CLEAN CUT +${bonus}`, roundMistakes ? '#5ef2ff' : '#b6ff4a', 26, 1.2);
            shell.bump('score');
            updateStats();
        });
        later(1.5, () => say(pick(LINES.done), '<p class="text-slate-300">Every hair left on the head does something you can see.</p>', 'text-neon-lime'));
        later(roundIndex === ROUNDS.length - 1 ? 2.6 : 3.1, startRound);
    }

    function timeUp() {
        phase = 'late';
        lives--;
        mistakes++;
        roundMistakes++;
        streak = 0;
        anger++;
        yell = 0.8;
        sfx.hurt();
        sound.grumble();
        jolt(10);
        shell.bump('lives');
        updateStats();
        const left = [];
        // Show what should have gone: the leftover dead hairs fall out by themselves, one by one.
        let guard = 0;
        let rest = classes;
        while (guard++ < 12) {
            const next = removableNow(round, rest, original)[0];
            if (!next) break;
            left.push(next);
            rest = rest.filter(cls => cls !== next);
        }
        left.forEach((cls, order) => later(0.5 + order * 0.45, () => {
            const hair = hairs.find(item => item.c === cls);
            hair.gone = true;
            classes = classes.filter(item => item !== cls);
            fling(hair, { x: 0, y: -1 });
            sound.pop();
            renderCode();
        }));
        const first = hairs.find(hair => hair.c === left[0]);
        say(pick(LINES.late), `<p class="text-slate-200"><b class="text-neon-pink">Still dead:</b> ${left.map(code).join(' ')}. ${esc(first?.why || '')}</p>`, 'text-neon-pink');
        left.forEach(cls => review.push({ q: `${cls} on "${round.shown ? `${round.shown} ` : ''}${round.hairs.map(item => item.c).join(' ')}"`, a: 'pluck it', note: hairs.find(hair => hair.c === cls).why }));
        later(0.5 + left.length * 0.45 + 2.2, () => (lives <= 0 ? finish() : startRound()));
    }

    // ------------------------------------------------------------ pulling
    const boardPoint = event => {
        const box = boardEl.getBoundingClientRect();
        return { x: (event.clientX - box.left) / geo.k, y: (event.clientY - box.top) / geo.k };
    };
    function hairAt(point) {
        let best = null;
        for (const hair of hairs) {
            if (hair.gone || hair.state !== 'on') continue;
            const dx = Math.abs(point.x - hair.tip.x);
            const dy = Math.abs(point.y - hair.tip.y);
            if (dx <= hair.width / 2 + 6 && dy <= 24 && (!best || dx + dy < best.d)) best = { hair, d: dx + dy };
        }
        return best?.hair || null;
    }
    function setReady(hair, ready) {
        if (hair.ready === ready) return;
        hair.ready = ready;
        hair.pill.setAttribute('fill', ready ? '#ffffff' : '#090a1c');
        hair.text.setAttribute('fill', ready ? '#04040c' : '#fff');
        if (ready) {
            sound.ready();
            navigator.vibrate?.(12);
        }
    }
    let creakAt = 0;
    function onDown(event) {
        if (phase !== 'play' || shell.paused || held) return;
        const point = boardPoint(event);
        const hair = hairAt(point);
        if (!hair) return;
        event.preventDefault();
        boardEl.setPointerCapture?.(event.pointerId);
        held = hair;
        hair.state = 'held';
        hair.pointer = event.pointerId;
        hair.grab = { x: point.x - hair.tip.x, y: point.y - hair.tip.y };
        boardEl.classList.add('cursor-grabbing');
        sfx.click();
    }
    function onMove(event) {
        const hair = held;
        if (!hair || hair.pointer !== event.pointerId) return;
        const point = boardPoint(event);
        let x = point.x - hair.grab.x - hair.root.x;
        let y = point.y - hair.grab.y - hair.root.y;
        const distance = Math.hypot(x, y) || 1;
        const limit = hair.length + MAX_PULL;
        if (distance > limit) {
            x *= limit / distance;
            y *= limit / distance;
        }
        hair.tip = { x: hair.root.x + x, y: hair.root.y + y };
        const stretch = Math.min(distance, limit) - hair.length;
        setReady(hair, stretch >= PULL);
        if (stretch > 6 && Math.abs(stretch - creakAt) > 9) {
            creakAt = stretch;
            sound.creak(clamp(stretch / MAX_PULL, 0, 1));
        }
    }
    function onUp(event) {
        const hair = held;
        if (!hair || hair.pointer !== event.pointerId) return;
        held = null;
        boardEl.classList.remove('cursor-grabbing');
        const ready = hair.ready && event.type === 'pointerup';
        hair.state = 'on';
        if (ready) return pluckHair(hair.index);
        setReady(hair, false);
        sound.boing();
        if (Math.hypot(hair.tip.x - hair.rest.x, hair.tip.y - hair.rest.y) > 16 && phase === 'play') say(pick(LINES.weak), '<p class="text-slate-300">Not far enough. Pull until the tag turns white, then let go.</p>', 'text-slate-300');
    }
    const onKey = event => {
        if (shell.paused || shell.over || event.ctrlKey || event.metaKey || event.altKey) return;
        if (/^[1-9]$/.test(event.key) && hairs[Number(event.key) - 1]?.state === 'on') {
            event.preventDefault();
            pluckHair(Number(event.key) - 1);
        }
    };
    boardEl.addEventListener('pointerdown', onDown);
    boardEl.addEventListener('pointermove', onMove);
    boardEl.addEventListener('pointerup', onUp);
    boardEl.addEventListener('pointercancel', onUp);
    document.addEventListener('keydown', onKey);
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    const observer = new ResizeObserver(onResize);
    observer.observe(fieldEl);

    function cleanup() {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        observer.disconnect();
        holder.remove();
        sky.destroy();
    }
    shell.onCleanup = cleanup;
    shell.onPauseChange = paused => {
        if (paused) sky.pause?.();
        else sky.resume?.();
        if (paused && held) {
            held.state = 'on';
            setReady(held, false);
            held = null;
        }
    };

    api.test?.({
        // The hairs that can go now (measured), and the ones that must stay.
        state: () => (phase === 'play' && hairs.every(hair => hair.state !== 'grow') ? { removable: removableNow(round, classes, original).map(cls => hairs.findIndex(hair => hair.c === cls)), needed: hairs.filter(hair => !hair.gone && !removableNow(round, classes, original).includes(hair.c)).map(hair => hair.index) } : null),
        pluck: pluckHair
    });

    const result = new Promise(resolve => {
        finished = resolve;
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        phase = 'done';
        cleanup();
        const survived = lives > 0;
        const stars = survived ? (mistakes <= 1 ? 3 : mistakes === 2 ? 2 : 1) : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Dead hairs plucked', `${plucked} / ${TOTAL_DEAD}`], ['Customers trimmed', `${cleared} / ${ROUNDS.length}`], ['Mistakes', `${mistakes}`], ['Best streak', `${bestStreak}`]],
            review
        });
    }

    updateStats();
    layout();
    startRound();

    api.loop(dt => {
        time += dt;
        for (let index = timers.length - 1; index >= 0; index--) {
            const timer = timers[index];
            timer.at -= dt;
            if (timer.at <= 0) {
                timers.splice(index, 1);
                timer.fn();
                if (shell.over) return;
            }
        }
        if (phase === 'play' && round.limit && hairs.every(hair => hair.state !== 'grow')) {
            clock -= dt;
            const part = clamp(clock / round.limit, 0, 1);
            clockEl.style.transform = `scaleX(${part})`;
            clockEl.style.background = part < 0.3 ? '#ff4fd8' : '';
            shell.stat('time', `${Math.max(0, Math.ceil(clock))}<span class="text-xs text-slate-400">s</span>`);
            if (clock <= 0) {
                if (held) {
                    held.state = 'on';
                    setReady(held, false);
                    held = null;
                }
                timeUp();
            }
        }
        hairs.forEach(hair => drawHair(hair, dt));
        drawFace(dt);
    });

    return result;
}

// Plucks one dead hair per call, the same way a released pull does.
export async function bot(hooks) {
    const state = hooks.state();
    if (state?.removable.length) hooks.pluck(state.removable[0]);
}
