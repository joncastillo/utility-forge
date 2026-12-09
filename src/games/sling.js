// Neon Sling: pull back the rooftop catapult and lob a charged class capsule across the gap. Every crate on the far
// roof carries a utility class; the first crate the capsule touches applies its class to the text on the order card.
// Hit only the crates that turn "current" into "target". The crates are real rigid bodies (a small box engine below:
// separating axes, clipped contact points, sequential impulses), so stacks topple and trajectories matter.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { createRain } from '../core/rain.js';
import { precompile, tokensOf } from '../core/tw.js';
import { ORDERS, LAYOUTS } from '../../data/sling.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'order', label: 'Order' }, { id: 'lives', label: 'Fuses' }] };

const START_LIVES = 3;
const pick = list => list[Math.floor(Math.random() * list.length)];
const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// ------------------------------------------------------------------ physics
// World units are CSS pixels on a 390px-wide phone; y grows downward.
const GRAVITY = 900;
const DT = 1 / 120;
const ITERATIONS = 8;
const SLOP = 0.4;
const CRATE_W = 104;
const CRATE_H = 44;
const CAPSULE_R = 10;

let nextId = 1;
function makeBox(x, y, w, h, extra = {}) {
    const mass = extra.fixed ? 0 : w * h * (extra.density || 1);
    return { id: nextId++, x, y, a: 0, cos: 1, sin: 0, vx: 0, vy: 0, om: 0, hw: w / 2, hh: h / 2, r: 0, bound: Math.hypot(w, h) / 2, invM: mass ? 1 / mass : 0, invI: mass ? 12 / (mass * (w * w + h * h)) : 0, friction: 0.62, asleep: false, ...extra };
}
function makeBall(x, y, r, mass) {
    return { id: nextId++, x, y, a: 0, cos: 1, sin: 0, vx: 0, vy: 0, om: 0, hw: r, hh: r, r, bound: r, invM: 1 / mass, invI: 2 / (mass * r * r), friction: 0.5, asleep: false, kind: 'capsule' };
}
const invMass = body => (body.asleep ? 0 : body.invM);
const invInertia = body => (body.asleep ? 0 : body.invI);

// Does a circle overlap a box (the box may be posed somewhere else, for looking ahead in time)?
function circleHitsBox(cx, cy, r, box, bx = box.x, by = box.y) {
    const dx = cx - bx;
    const dy = cy - by;
    const lx = box.cos * dx + box.sin * dy;
    const ly = -box.sin * dx + box.cos * dy;
    const qx = lx - clamp(lx, -box.hw, box.hw);
    const qy = ly - clamp(ly, -box.hh, box.hh);
    return qx * qx + qy * qy <= r * r;
}

// Contact between a circle and a box. The normal points from the circle into the box.
function circleBox(circle, box) {
    const dx = circle.x - box.x;
    const dy = circle.y - box.y;
    const lx = box.cos * dx + box.sin * dy;
    const ly = -box.sin * dx + box.cos * dy;
    let qx = clamp(lx, -box.hw, box.hw);
    let qy = clamp(ly, -box.hh, box.hh);
    let nx;
    let ny;
    let sep;
    if (qx === lx && qy === ly) {
        const ex = box.hw - Math.abs(lx);
        const ey = box.hh - Math.abs(ly);
        if (ex < ey) {
            nx = lx > 0 ? -1 : 1;
            ny = 0;
            qx = lx > 0 ? box.hw : -box.hw;
            sep = -ex - circle.r;
        } else {
            nx = 0;
            ny = ly > 0 ? -1 : 1;
            qy = ly > 0 ? box.hh : -box.hh;
            sep = -ey - circle.r;
        }
    } else {
        const ox = qx - lx;
        const oy = qy - ly;
        const dist = Math.hypot(ox, oy);
        if (dist > circle.r) return [];
        nx = ox / dist;
        ny = oy / dist;
        sep = dist - circle.r;
    }
    return [{
        px: box.x + box.cos * qx - box.sin * qy, py: box.y + box.sin * qx + box.cos * qy,
        nx: box.cos * nx - box.sin * ny, ny: box.sin * nx + box.cos * ny, sep, pn: 0, pt: 0
    }];
}

function clipSegment(points, nx, ny, offset) {
    const out = [];
    const d0 = nx * points[0].x + ny * points[0].y - offset;
    const d1 = nx * points[1].x + ny * points[1].y - offset;
    if (d0 <= 0) out.push(points[0]);
    if (d1 <= 0) out.push(points[1]);
    if (d0 * d1 < 0) {
        const t = d0 / (d0 - d1);
        out.push({ x: points[0].x + t * (points[1].x - points[0].x), y: points[0].y + t * (points[1].y - points[0].y) });
    }
    return out;
}

// The edge of a box that faces most against a normal.
function incidentEdge(box, nx, ny) {
    const lx = -(box.cos * nx + box.sin * ny);
    const ly = -(-box.sin * nx + box.cos * ny);
    let a;
    let b;
    if (Math.abs(lx) > Math.abs(ly)) {
        if (lx > 0) {
            a = [box.hw, -box.hh];
            b = [box.hw, box.hh];
        } else {
            a = [-box.hw, box.hh];
            b = [-box.hw, -box.hh];
        }
    } else if (ly > 0) {
        a = [box.hw, box.hh];
        b = [-box.hw, box.hh];
    } else {
        a = [-box.hw, -box.hh];
        b = [box.hw, -box.hh];
    }
    const world = ([x, y]) => ({ x: box.x + box.cos * x - box.sin * y, y: box.y + box.sin * x + box.cos * y });
    return [world(a), world(b)];
}

// Contacts between two boxes: find the axis of least overlap, then clip the facing edge against the other box.
// The normal points from A into B.
function boxBox(A, B) {
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const dAx = A.cos * dx + A.sin * dy;
    const dAy = -A.sin * dx + A.cos * dy;
    const dBx = B.cos * dx + B.sin * dy;
    const dBy = -B.sin * dx + B.cos * dy;
    const c11 = Math.abs(A.cos * B.cos + A.sin * B.sin);
    const c12 = Math.abs(-A.cos * B.sin + A.sin * B.cos);
    const c21 = Math.abs(-A.sin * B.cos + A.cos * B.sin);
    const c22 = Math.abs(A.sin * B.sin + A.cos * B.cos);
    const faceAx = Math.abs(dAx) - A.hw - (c11 * B.hw + c12 * B.hh);
    const faceAy = Math.abs(dAy) - A.hh - (c21 * B.hw + c22 * B.hh);
    if (faceAx > 0 || faceAy > 0) return [];
    const faceBx = Math.abs(dBx) - B.hw - (c11 * A.hw + c21 * A.hh);
    const faceBy = Math.abs(dBy) - B.hh - (c12 * A.hw + c22 * A.hh);
    if (faceBx > 0 || faceBy > 0) return [];

    let axis = 0;
    let sep = faceAx;
    let nx = dAx > 0 ? A.cos : -A.cos;
    let ny = dAx > 0 ? A.sin : -A.sin;
    if (faceAy > 0.95 * sep + 0.01 * A.hh) {
        axis = 1;
        sep = faceAy;
        nx = dAy > 0 ? -A.sin : A.sin;
        ny = dAy > 0 ? A.cos : -A.cos;
    }
    if (faceBx > 0.95 * sep + 0.01 * B.hw) {
        axis = 2;
        sep = faceBx;
        nx = dBx > 0 ? B.cos : -B.cos;
        ny = dBx > 0 ? B.sin : -B.sin;
    }
    if (faceBy > 0.95 * sep + 0.01 * B.hh) {
        axis = 3;
        sep = faceBy;
        nx = dBy > 0 ? -B.sin : B.sin;
        ny = dBy > 0 ? B.cos : -B.cos;
    }

    const ref = axis < 2 ? A : B;
    const other = axis < 2 ? B : A;
    const fx0 = axis < 2 ? nx : -nx;
    const fy0 = axis < 2 ? ny : -ny;
    const alongX = axis % 2 === 0;
    const front = ref.x * fx0 + ref.y * fy0 + (alongX ? ref.hw : ref.hh);
    const sx = alongX ? -ref.sin : ref.cos;
    const sy = alongX ? ref.cos : ref.sin;
    const side = ref.x * sx + ref.y * sy;
    const half = alongX ? ref.hh : ref.hw;
    let edge = incidentEdge(other, fx0, fy0);
    edge = clipSegment(edge, -sx, -sy, -side + half);
    if (edge.length < 2) return [];
    edge = clipSegment(edge, sx, sy, side + half);
    if (edge.length < 2) return [];
    const contacts = [];
    for (const point of edge) {
        const depth = fx0 * point.x + fy0 * point.y - front;
        if (depth <= 0) contacts.push({ px: point.x - depth * fx0, py: point.y - depth * fy0, nx, ny, sep: depth, pn: 0, pt: 0 });
    }
    return contacts;
}

function applyImpulse(a, b, contact, px, py) {
    const ima = invMass(a);
    const imb = invMass(b);
    a.vx -= ima * px;
    a.vy -= ima * py;
    a.om -= invInertia(a) * (contact.r1x * py - contact.r1y * px);
    b.vx += imb * px;
    b.vy += imb * py;
    b.om += invInertia(b) * (contact.r2x * py - contact.r2y * px);
}

// One fixed step. world: { bodies, arbiters: Map, time, onTouch(capsule, other) }.
function stepWorld(world) {
    const { bodies } = world;
    world.time += DT;
    for (const body of bodies) {
        if (!body.pose) continue;
        const now = body.pose(world.time);
        body.vx = (now.x - body.x) / DT;
        body.vy = (now.y - body.y) / DT;
        body.x = now.x;
        body.y = now.y;
    }

    const fresh = new Map();
    for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
            let a = bodies[i];
            let b = bodies[j];
            if (!invMass(a) && !invMass(b)) continue;
            const reach = a.bound + b.bound;
            if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > reach * reach) continue;
            if (b.r) [a, b] = [b, a];
            if (a.r && b.r) continue;
            const contacts = a.r ? circleBox(a, b) : boxBox(a, b);
            if (!contacts.length) continue;
            const key = a.id * 100000 + b.id;
            const old = world.arbiters.get(key);
            if (old && old.contacts.length === contacts.length) {
                contacts.forEach((contact, index) => {
                    const before = old.contacts[index];
                    if ((before.px - contact.px) ** 2 + (before.py - contact.py) ** 2 < 36) {
                        contact.pn = before.pn;
                        contact.pt = before.pt;
                    }
                });
            }
            fresh.set(key, { a, b, contacts, friction: Math.sqrt(a.friction * b.friction), bounce: a.r ? 0.28 : 0, isNew: !old });
            if (a.kind === 'capsule') world.onTouch(a, b);
        }
    }
    world.arbiters = fresh;

    for (const body of bodies) {
        if (!invMass(body)) continue;
        body.vy += GRAVITY * DT;
        if (!body.r) body.om *= 0.997;
    }

    for (const arbiter of fresh.values()) {
        const { a, b } = arbiter;
        for (const c of arbiter.contacts) {
            c.r1x = c.px - a.x;
            c.r1y = c.py - a.y;
            c.r2x = c.px - b.x;
            c.r2y = c.py - b.y;
            const rn1 = c.r1x * c.nx + c.r1y * c.ny;
            const rn2 = c.r2x * c.nx + c.r2y * c.ny;
            const kn = invMass(a) + invMass(b) + invInertia(a) * (c.r1x ** 2 + c.r1y ** 2 - rn1 * rn1) + invInertia(b) * (c.r2x ** 2 + c.r2y ** 2 - rn2 * rn2);
            c.massN = kn ? 1 / kn : 0;
            c.tx = c.ny;
            c.ty = -c.nx;
            const rt1 = c.r1x * c.tx + c.r1y * c.ty;
            const rt2 = c.r2x * c.tx + c.r2y * c.ty;
            const kt = invMass(a) + invMass(b) + invInertia(a) * (c.r1x ** 2 + c.r1y ** 2 - rt1 * rt1) + invInertia(b) * (c.r2x ** 2 + c.r2y ** 2 - rt2 * rt2);
            c.massT = kt ? 1 / kt : 0;
            c.bias = -0.2 / DT * Math.min(0, c.sep + SLOP);
            if (arbiter.bounce && arbiter.isNew) {
                const vn = (b.vx - b.om * c.r2y - a.vx + a.om * c.r1y) * c.nx + (b.vy + b.om * c.r2x - a.vy - a.om * c.r1x) * c.ny;
                if (vn < -90) c.bias = Math.max(c.bias, -arbiter.bounce * vn);
            }
            applyImpulse(a, b, c, c.pn * c.nx + c.pt * c.tx, c.pn * c.ny + c.pt * c.ty);
        }
    }

    for (let round = 0; round < ITERATIONS; round++) {
        for (const arbiter of fresh.values()) {
            const { a, b } = arbiter;
            for (const c of arbiter.contacts) {
                let dvx = b.vx - b.om * c.r2y - a.vx + a.om * c.r1y;
                let dvy = b.vy + b.om * c.r2x - a.vy - a.om * c.r1x;
                let push = c.massN * (-(dvx * c.nx + dvy * c.ny) + c.bias);
                const pn = Math.max(c.pn + push, 0);
                push = pn - c.pn;
                c.pn = pn;
                applyImpulse(a, b, c, push * c.nx, push * c.ny);

                dvx = b.vx - b.om * c.r2y - a.vx + a.om * c.r1y;
                dvy = b.vy + b.om * c.r2x - a.vy - a.om * c.r1x;
                let drag = c.massT * -(dvx * c.tx + dvy * c.ty);
                const limit = arbiter.friction * c.pn;
                const pt = clamp(c.pt + drag, -limit, limit);
                drag = pt - c.pt;
                c.pt = pt;
                applyImpulse(a, b, c, drag * c.tx, drag * c.ty);
            }
        }
    }

    for (const body of bodies) {
        if (!invMass(body)) continue;
        body.x += body.vx * DT;
        body.y += body.vy * DT;
        body.a += body.om * DT;
        body.cos = Math.cos(body.a);
        body.sin = Math.sin(body.a);
    }
}

// ------------------------------------------------------------------ drawing helpers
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

function rounded(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// A class name on two lines, split at the hyphen or colon nearest the middle.
function labelLines(cls) {
    if (cls.length <= 10) return [cls];
    const cuts = [...cls.matchAll(/[-:]/g)].map(match => match.index + 1).filter(cut => cut < cls.length);
    if (!cuts.length) return [cls];
    const middle = cls.length / 2;
    const cut = cuts.reduce((best, at) => (Math.abs(at - middle) < Math.abs(best - middle) ? at : best));
    return [cls.slice(0, cut), cls.slice(cut)];
}

const sampleHtml = (order, classes) => {
    const cls = esc(`${order.base} ${classes.join(' ')}`.trim());
    return order.list ? `<ul class="${cls}">${order.list.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : `<p class="${cls}">${esc(order.text)}</p>`;
};

// ------------------------------------------------------------------ the game
export default async function sling(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const orders = ORDERS.map(tier => pick(tier));
    const totalNeed = orders.reduce((sum, order) => sum + order.need.length, 0);

    shell.body.innerHTML = `
<div data-root class="absolute inset-0 touch-none overflow-hidden select-none [-webkit-touch-callout:none]">
  <div data-sky class="absolute inset-0"></div>
  <canvas data-canvas class="absolute inset-0 size-full"></canvas>
  <div class="pointer-events-none absolute inset-x-2 top-2 mx-auto flex max-w-xl flex-col gap-1.5 sm:max-w-2xl">
    <div data-card class="rounded-2xl border border-white/10 bg-void-950/85 p-2 shadow-[0_12px_40px_rgba(0,0,0,0.55)]">
      <div class="flex items-center justify-between gap-2 px-1 pb-1.5">
        <p data-title class="min-w-0 truncate text-sm font-black text-white"></p>
        <p class="flex shrink-0 items-center gap-1.5 text-xs font-bold tracking-wider text-slate-300 uppercase">Capsules <span data-shots class="flex gap-1"></span></p>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <p class="px-1 pb-0.5 text-xs font-bold tracking-[0.2em] text-neon-lime uppercase">Target</p>
          <div class="h-22 overflow-hidden rounded-xl border border-neon-lime/30 bg-black/50 px-1 py-1 text-white"><div data-target class="mx-auto w-39"></div></div>
        </div>
        <div>
          <p class="px-1 pb-0.5 text-xs font-bold tracking-[0.2em] text-neon-cyan uppercase">Current</p>
          <div data-frame class="h-22 overflow-hidden rounded-xl border border-neon-cyan/30 bg-black/50 px-1 py-1 text-white"><div data-current class="mx-auto w-39"></div></div>
        </div>
      </div>
      <div data-brief class="flex flex-wrap items-center gap-1.5 px-0.5 pt-2"></div>
    </div>
  </div>
  <div class="pointer-events-none absolute bottom-3 left-2 right-[4.75rem] sm:inset-x-24">
    <div data-info class="mx-auto flex min-h-14 max-w-2xl items-center rounded-2xl border border-white/10 bg-void-950/85 px-3 py-1.5 text-sm leading-snug text-slate-200 sm:text-base"></div>
  </div>
  <div data-banner class="pointer-events-none absolute inset-x-0 top-[42%] text-center"></div>
  <button data-hint type="button" aria-label="Hint: light up the crates this order needs" class="absolute right-3 bottom-3 flex size-14 flex-col items-center justify-center rounded-2xl border border-neon-gold/50 bg-void-950/85 leading-none text-neon-gold shadow-[0_0_18px_rgba(255,210,74,0.25)] transition active:scale-95">
    <span class="text-xl" aria-hidden="true">&#128161;</span><span class="mt-0.5 text-xs font-bold">Hint<kbd class="ml-1 rounded bg-white/10 px-1">H</kbd></span>
  </button>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const rootEl = $('[data-root]');
    const canvas = $('[data-canvas]');
    const ctx = canvas.getContext('2d');
    const infoEl = $('[data-info]');
    const targetEl = $('[data-target]');
    const currentEl = $('[data-current]');
    const frameEl = $('[data-frame]');
    const briefEl = $('[data-brief]');
    const shotsEl = $('[data-shots]');
    const bannerEl = $('[data-banner]');
    const hintEl = $('[data-hint]');

    // ---- geometry: a fixed world, fitted to the screen
    const box0 = rootEl.getBoundingClientRect();
    const portrait = box0.width < 640;
    const scale0 = portrait ? box0.width / 390 : Math.min(clamp(box0.height / 600, 1, 1.6), box0.width / 560);
    const WW = box0.width / scale0;
    const WH = Math.max(520, box0.height / scale0);
    const ROOF_W = 248;
    const roofX = portrait ? 142 : Math.round(Math.min(WW * 0.56, WW - ROOF_W));
    const roofY = WH - (portrait ? clamp(WH - 537, 150, 250) : 180);
    const padX = portrait ? 58 : Math.round(WW * 0.2);
    const padY = WH - 118;
    const rest = { x: padX, y: padY - 100 };
    const stackX = [roofX + 64, roofX + 172];
    const VMAX = Math.sqrt(GRAVITY * (roofX + ROOF_W - padX + 140 + 1.6 * (padY - roofY)));
    const PULL = 110;
    const view = { scale: scale0, ox: 0, oy: 0, ratio: 1, width: box0.width, height: box0.height };

    function resize() {
        const rect = rootEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        view.width = rect.width;
        view.height = rect.height;
        view.scale = Math.min(rect.width / WW, rect.height / WH);
        view.ox = (rect.width - WW * view.scale) / 2;
        view.oy = rect.height - WH * view.scale;
        view.ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(rect.width * view.ratio);
        canvas.height = Math.round(rect.height * view.ratio);
    }
    resize();
    const toPage = (x, y) => {
        const rect = canvas.getBoundingClientRect();
        return { x: rect.left + view.ox + x * view.scale, y: rect.top + view.oy + y * view.scale };
    };

    const sky = createRain($('[data-sky]'), { url: `/art/game-sling${innerWidth / innerHeight < 0.9 ? '-tall' : ''}.webp`, drops: 0.15, rain: 1.1, still: true });
    const towerImg = image('tex-tower');
    const crateImg = image('sprite-crate');
    const catapultImg = image('sprite-catapult');
    const droneImg = image('sprite-patrol');

    const allClasses = ORDERS.flat().flatMap(order => [...tokensOf(order.base), ...order.need.map(item => item[0]), ...order.decoys.map(item => item[0])]);
    const compiling = precompile([...new Set(allClasses)]);

    // ---- state
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = START_LIVES;
    let hits = 0;
    let wrong = 0;
    let missed = 0;
    let failed = 0;
    let cleared = 0;
    let hints = 0;
    let orderIndex = -1;
    let order = null;
    let applied = [];
    let shots = 0;
    let phase = 'idle';
    let timer = 0;
    let aimClock = 0;
    let accumulator = 0;
    let capsule = null;
    let calm = 0;
    let flash = null;
    let drag = null;
    let aim = null;
    let finished = null;
    let glowNeeded = 0;
    const trail = [];
    const review = [];
    const world = { bodies: [], arbiters: new Map(), time: 0, onTouch };

    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('order', `${Math.min(orderIndex + 1, orders.length)}<span class="text-xs text-slate-400">/${orders.length}</span>`);
        shell.stat('lives', `<span class="text-neon-gold">${'&#9889;'.repeat(Math.max(0, lives))}</span><span class="opacity-20">${'&#9889;'.repeat(START_LIVES - Math.max(0, lives))}</span>`);
    };
    const info = html => {
        infoEl.innerHTML = `<div class="animate-rise w-full">${html}</div>`;
    };
    let bannerCount = 0;
    const banner = (small, big, tone = 'text-white') => {
        const mine = ++bannerCount;
        bannerEl.innerHTML = `<p class="animate-pop text-xs font-bold tracking-[0.3em] text-neon-gold uppercase">${small}</p><p class="animate-pop px-4 text-3xl font-black ${tone} drop-shadow-[0_0_18px_rgba(4,4,12,0.9)]">${big}</p>`;
        setTimeout(() => {
            if (mine === bannerCount) bannerEl.innerHTML = '';
        }, 1500);
    };

    function renderCard() {
        $('[data-title]').innerHTML = `<span class="text-neon-gold">Order ${orderIndex + 1}/${orders.length}</span> &middot; ${esc(order.title)}`;
        targetEl.innerHTML = sampleHtml(order, order.need.map(item => item[0]));
        renderCurrent();
        renderBrief();
        renderShots();
    }
    function renderCurrent() {
        // A wrong crate shows what its class does for a moment, in place of the class it was mistaken for.
        currentEl.innerHTML = sampleHtml(order, flash ? [...applied.filter(cls => cls !== flash.rival), flash.cls] : applied);
    }
    function renderBrief() {
        briefEl.innerHTML = '<span class="text-xs font-bold tracking-wider text-slate-400 uppercase">Needs</span>' + order.need.map(([cls, css]) => {
            const done = applied.includes(cls);
            return `<span class="rounded-lg border px-2 py-0.5 font-mono text-xs font-bold ${done ? 'border-neon-lime/60 bg-neon-lime/15 text-neon-lime' : 'border-white/15 bg-white/5 text-slate-100'}">${done ? `&#10003; ${esc(cls)}` : esc(css)}</span>`;
        }).join('');
    }
    function renderShots() {
        const size = order.need.length + spareFor(orderIndex);
        shotsEl.innerHTML = Array.from({ length: size }, (_, index) => `<i class="block size-3 rounded-full ${index < shots ? 'bg-neon-cyan shadow-[0_0_8px_#5ef2ff]' : 'bg-white/15'}"></i>`).join('');
    }
    const spareFor = index => (index < 3 ? 2 : 1) + (firstPlay ? 1 : 0);
    const remaining = () => order.need.map(item => item[0]).filter(cls => !applied.includes(cls));
    const crates = () => world.bodies.filter(body => body.kind === 'crate');
    const neededCrates = () => crates().filter(crate => crate.role === 'need' && !crate.spent);

    // ---- building a rooftop
    function addCrate(x, y) {
        const crate = makeBox(x, y, CRATE_W, CRATE_H, { kind: 'crate', asleep: true, born: world.time });
        world.bodies.push(crate);
        return crate;
    }
    function label(crate, cls, role, why, rival) {
        crate.cls = cls;
        crate.role = role;
        crate.why = why;
        crate.rival = rival;
        crate.lines = labelLines(cls);
    }

    function buildWorld(layout) {
        world.bodies = [];
        world.arbiters = new Map();
        capsule = null;
        trail.length = 0;
        const add = (x0, y0, x1, y1, extra) => world.bodies.push(makeBox((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, extra));
        add(-80, padY, padX + 56, padY + 500, { kind: 'pad', fixed: true });
        add(roofX, roofY, roofX + ROOF_W + 400, roofY + 500, { kind: 'roof', fixed: true });
        add(roofX + ROOF_W - 18, roofY - 150, roofX + ROOF_W - 6, roofY, { kind: 'wall', fixed: true });
        if (layout.wall) add(roofX + 2, roofY - layout.wall, roofX + 10, roofY, { kind: 'wall', fixed: true });
        if (layout.plate) add(roofX + 2, roofY - layout.plate, roofX + 10, roofY, { kind: 'plate', density: 3, asleep: true });
        let gantryTop = 0;
        if (layout.gantry) {
            const x = stackX[layout.gantry.stack];
            gantryTop = roofY - layout.gantry.up - 8;
            add(x - 58, gantryTop, x + 58, gantryTop + 8, { kind: 'gantry', fixed: true });
        }
        if (layout.mover) {
            const m = layout.mover;
            const x = roofX - 16;
            const mid = roofY - (m.from + m.to) / 2;
            const swing = (m.to - m.from) / 2;
            const phase0 = Math.random() * Math.PI * 2;
            const pose = time => ({ x, y: mid + swing * Math.sin(time * Math.PI * 2 / m.lap + phase0) });
            const start = pose(world.time);
            world.bodies.push(makeBox(start.x, start.y, 10, m.height, { kind: 'mover', fixed: true, pose, lap: m.lap }));
        }
        return layout.crates.map(([stack, row]) => (stack === 'g'
            ? addCrate(stackX[layout.gantry.stack], gantryTop - CRATE_H / 2 - row * CRATE_H)
            : addCrate(stackX[stack], roofY - CRATE_H / 2 - row * CRATE_H)));
    }

    // ---- looking ahead: where does a capsule launched now touch first?
    function predict(vx, vy, path, t0 = world.time) {
        let x = rest.x;
        let y = rest.y;
        for (let k = 0; k < 540; k++) {
            const time = t0 + (k + 1) * DT;
            for (const body of world.bodies) {
                if (body.r) continue;
                if ((x - body.x) ** 2 + (y - body.y) ** 2 > (body.bound + CAPSULE_R + 240) ** 2) continue;
                if (body.pose) {
                    const at = body.pose(time);
                    if (circleHitsBox(x, y, CAPSULE_R, body, at.x, at.y)) return { hit: body, steps: k };
                } else if (circleHitsBox(x, y, CAPSULE_R, body)) {
                    return { hit: body, steps: k };
                }
            }
            vy += GRAVITY * DT;
            x += vx * DT;
            y += vy * DT;
            if (path && k % 6 === 5) path.push(x, y);
            if (y > WH + 60 || x > WW + 80 || x < -80) return { hit: null, steps: k };
        }
        return { hit: null, steps: 540 };
    }

    // Every launch on a grid of angles and powers, with the body each one touches first.
    function scan(angleStep = 1.5, powerStep = 0.025, t0 = world.time) {
        const grid = [];
        for (let angle = 2; angle <= 86; angle += angleStep) {
            const row = [];
            const rad = angle * Math.PI / 180;
            for (let power = 0.3; power <= 1.0001; power += powerStep) {
                const speed = power * VMAX;
                const result = predict(speed * Math.cos(rad), -speed * Math.sin(rad), null, t0);
                row.push({ angle, power, hit: result.hit, steps: result.steps });
            }
            grid.push(row);
        }
        return grid;
    }
    // The launch in a scan that touches `target` first with the most room for error, or null.
    function bestShot(grid, target) {
        let best = null;
        grid.forEach((row, i) => row.forEach((cell, j) => {
            if (cell.hit !== target) return;
            let room = 0;
            for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) if (grid[i + di]?.[j + dj]?.hit === target) room++;
            if (!best || room > best.room || (room === best.room && cell.steps < best.steps)) best = { ...cell, room };
        }));
        if (!best) return null;
        const speed = best.power * VMAX;
        const rad = best.angle * Math.PI / 180;
        return { vx: speed * Math.cos(rad), vy: -speed * Math.sin(rad), room: best.room };
    }
    // The crates the player can reach at all (at some moment of the shield's patrol).
    function reachableSet() {
        const mover = world.bodies.find(body => body.kind === 'mover');
        const times = mover ? [0, 0.25, 0.5, 0.75].map(part => world.time + part * mover.lap) : [world.time];
        const grids = times.map(time => scan(3, 0.05, time));
        return new Set(crates().filter(crate => grids.some(grid => bestShot(grid, crate)?.room >= 2)));
    }

    function startOrder() {
        orderIndex++;
        if (orderIndex >= orders.length) return finish();
        order = orders[orderIndex];
        applied = [];
        flash = null;
        shots = order.need.length + spareFor(orderIndex);
        const layout = LAYOUTS[orderIndex % LAYOUTS.length];
        const built = buildWorld(layout);
        // Needed classes only go on crates the catapult can reach; the buried ones get decoys.
        const canReach = reachableSet();
        const open = shuffle(built.filter(crate => canReach.has(crate)));
        const needy = open.slice(0, order.need.length);
        const others = shuffle(built.filter(crate => !needy.includes(crate)));
        const decoys = shuffle(order.decoys);
        needy.forEach((crate, index) => label(crate, order.need[index][0], 'need', order.need[index][1]));
        others.forEach((crate, index) => {
            const decoy = decoys[index % decoys.length];
            label(crate, decoy[0], 'decoy', decoy[1], decoy[2]);
        });
        // A rooftop that cannot hold every needed class (should not happen) loses the extra ones from the brief.
        if (needy.length < order.need.length) order = { ...order, need: order.need.slice(0, Math.max(1, needy.length)) };
        renderCard();
        updateStats();
        shell.bump('order');
        banner(`Order ${orderIndex + 1} of ${orders.length}`, esc(order.title));
        if (orderIndex === 0) info(`<b class="text-neon-cyan">Pull back anywhere and let go.</b> The first crate the capsule touches adds its class to <b>Current</b>. Make it match <b>Target</b>.`);
        else info(`<span class="text-slate-300">${order.need.length} class${order.need.length > 1 ? 'es' : ''} needed, ${shots} capsules.${layout.mover ? ' Time your shot past the patrol shield.' : layout.wall || layout.plate ? ' The front is fenced: lob over it.' : ''}</span>`);
        if (orderIndex > 0) sfx.whoosh();
        phase = 'intro';
        timer = 0.9;
    }

    function beginAim() {
        if (shell.over) return;
        // Safety net: a needed crate that fell off the roof or got buried is lowered back in by the crane.
        const canReach = reachableSet();
        for (const cls of remaining()) {
            const crate = neededCrates().find(item => item.cls === cls);
            if (crate && canReach.has(crate)) continue;
            if (crate) world.bodies.splice(world.bodies.indexOf(crate), 1);
            const fresh = makeBox(stackX[0] + (Math.random() - 0.5) * 20, roofY - 330, CRATE_W, CRATE_H, { kind: 'crate', born: world.time });
            const spec = order.need.find(item => item[0] === cls);
            label(fresh, cls, 'need', spec[1]);
            world.bodies.push(fresh);
            wakeAll();
            info(`<span class="text-neon-gold">The crane lowers a fresh <code class="font-mono font-bold">${esc(cls)}</code> crate.</span>`);
            phase = 'settle';
            timer = 4;
            calm = 0;
            return;
        }
        phase = 'aim';
        aimClock = 0;
    }

    // ---- launching: the pointer handlers and the bot both end up here
    function launch(vx, vy) {
        if (phase !== 'aim' || shell.paused || shell.over) return false;
        shots--;
        renderShots();
        capsule = makeBall(rest.x, rest.y, CAPSULE_R, 1500);
        capsule.vx = vx;
        capsule.vy = vy;
        capsule.live = true;
        capsule.fuse = 0;
        capsule.age = 0;
        capsule.scored = false;
        world.bodies.push(capsule);
        trail.length = 0;
        phase = 'flight';
        aim = null;
        sfx.whoosh();
        sfx.lock();
        const at = toPage(rest.x, rest.y);
        fx.burst(at.x, at.y, { count: 12, colors: ['#5ef2ff', '#ffffff'], speed: 160, life: 0.4 });
        return true;
    }

    function wakeAll() {
        for (const body of world.bodies) body.asleep = false;
        calm = 0;
    }

    function onTouch(ball, other) {
        if (!ball.fuse) {
            ball.fuse = 1.15;
            if (other.kind !== 'crate') sfx.step();
        }
        if (other.asleep) wakeAll();
        if (other.kind === 'crate' && !other.spent && ball.live) {
            ball.live = false;
            ball.scored = true;
            ball.fuse = Math.min(ball.fuse, 0.7);
            hitCrate(other);
        }
    }

    function hitCrate(crate) {
        crate.spent = true;
        crate.fade = 0.8;
        const at = toPage(crate.x, crate.y);
        if (crate.role === 'need') {
            applied.push(crate.cls);
            hits++;
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            const gained = 100 + Math.min(streak - 1, 6) * 25;
            score += gained;
            crate.tone = '#b6ff4a';
            renderCurrent();
            renderBrief();
            frameEl.animate([{ boxShadow: '0 0 0 2px #b6ff4a, 0 0 26px #b6ff4a' }, { boxShadow: '0 0 0 0 rgba(182,255,74,0)' }], { duration: 700 });
            fx.burst(at.x, at.y, { count: 34, colors: ['#b6ff4a', '#5ef2ff', '#ffffff'] });
            fx.shake(canvas, 5);
            fx.text(at.x, at.y - 30, `+${gained}`, '#b6ff4a', 26, 0.9);
            sfx.boom();
            sfx.hit(streak);
            shell.bump('score');
            info(`<p><b class="text-neon-lime">&#10003; Applied</b> <code class="font-mono font-bold text-neon-cyan">${esc(crate.cls)}</code> &rarr; <span class="font-mono text-neon-gold">${esc(crate.why)}</span></p>`);
            if (!remaining().length) completeOrder();
        } else {
            wrong++;
            streak = 0;
            crate.tone = '#ff4fd8';
            flash = { cls: crate.cls, rival: crate.rival, t: 1.6 };
            renderCurrent();
            frameEl.animate([{ boxShadow: '0 0 0 2px #ff4fd8, 0 0 26px #ff4fd8' }, { boxShadow: '0 0 0 0 rgba(255,79,216,0)' }], { duration: 1500 });
            fx.burst(at.x, at.y, { count: 22, colors: ['#ff4fd8', '#ff8a4a'] });
            fx.shake(frameEl, 7);
            sfx.boom();
            sfx.miss();
            const need = remaining();
            info(`<p><b class="text-neon-pink">&#10007; Wrong crate.</b> ${esc(crate.why)}</p>`);
            review.push({ q: `${order.title}: ${order.need.map(item => item[1]).join(', ')}`, a: need.join(' '), note: crate.why });
        }
        updateStats();
    }

    function completeOrder() {
        cleared++;
        const bonus = shots * 60;
        score += bonus;
        sfx.perfect();
        const at = fx.center(bannerEl);
        if (bonus) fx.text(at.x, at.y + 96, `+${bonus} spare capsules`, '#ffd24a', 20, 1.3);
        banner('Order filled', 'Match!', 'text-neon-lime');
        phase = 'cleared';
        timer = 1.7;
        updateStats();
    }

    function failOrder() {
        failed++;
        lives--;
        streak = 0;
        const need = remaining();
        sfx.hurt();
        fx.shake(rootEl, 10);
        shell.bump('lives');
        glowNeeded = 2.6;
        info(`<p><b class="text-neon-pink">Out of capsules.</b> It still needed <code class="font-mono font-bold text-neon-lime">${esc(need.join(' '))}</code>: ${esc(order.need.filter(item => need.includes(item[0])).map(item => item[1]).join(', '))}.</p>`);
        review.push({ q: `${order.title}: ${order.need.map(item => item[1]).join(', ')}`, a: order.need.map(item => item[0]).join(' '), note: `Ran out of capsules with ${need.join(' ')} still to hit.` });
        applied = order.need.map(item => item[0]);
        renderCurrent();
        renderBrief();
        updateStats();
        phase = 'cleared';
        timer = 2.8;
    }

    // After a shot: wait until the pile is still, then see what is left to do.
    function afterShot() {
        if (capsule) {
            const index = world.bodies.indexOf(capsule);
            if (index >= 0) world.bodies.splice(index, 1);
            if (!capsule.scored) {
                missed++;
                streak = 0;
                sfx.miss();
                info(`<p><b class="text-neon-gold">No crate touched.</b> ${shots > 0 ? 'Pull further for more power, lower for a flatter arc.' : ''}</p>`);
            }
            capsule = null;
        }
        if (phase === 'cleared') return;
        phase = 'settle';
        timer = 4;
        calm = 0;
    }

    function settled() {
        for (const body of world.bodies) {
            if (body.kind === 'crate' || body.kind === 'plate') {
                body.asleep = true;
                body.vx = 0;
                body.vy = 0;
                body.om = 0;
            }
        }
        world.arbiters = new Map();
        if (!remaining().length) return;
        if (shots <= 0) return failOrder();
        beginAim();
    }

    // ---- pointer: pull back anywhere on the field
    const pointerAim = event => {
        const dx = (drag.x - event.clientX) / view.scale;
        const dy = (drag.y - event.clientY) / view.scale;
        const length = Math.hypot(dx, dy);
        const pull = Math.min(length, PULL);
        if (length < 1) return null;
        return { ux: dx / length, uy: dy / length, pull, power: pull / PULL };
    };
    // The hint lights up the crates this order still needs. It costs points, and more than one costs the third star.
    const useHint = () => {
        if (phase !== 'aim' || shell.paused || shell.over || glowNeeded > 0) return;
        hints++;
        score = Math.max(0, score - 50);
        glowNeeded = 3.2;
        sfx.click();
        updateStats();
        const need = remaining();
        info(`<p><b class="text-neon-gold">Hint (-50):</b> the glowing crate${need.length > 1 ? 's hold' : ' holds'} what the brief asks for: <code class="font-mono font-bold text-neon-lime">${esc(need.join(' '))}</code>.</p>`);
    };
    const onKey = event => {
        if (event.key === 'h' || event.key === 'H') useHint();
    };
    const onDown = event => {
        if (event.target.closest('button')) return;
        if (phase !== 'aim' || shell.paused || drag) return;
        rootEl.setPointerCapture?.(event.pointerId);
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
        aim = null;
    };
    const onMove = event => {
        if (!drag || drag.id !== event.pointerId) return;
        aim = pointerAim(event);
    };
    const onUp = event => {
        if (!drag || drag.id !== event.pointerId) return;
        const shot = event.type === 'pointerup' ? pointerAim(event) : null;
        drag = null;
        aim = null;
        if (shot && shot.pull >= 16) launch(shot.ux * shot.power * VMAX, shot.uy * shot.power * VMAX);
    };
    rootEl.addEventListener('pointerdown', onDown);
    rootEl.addEventListener('pointermove', onMove);
    rootEl.addEventListener('pointerup', onUp);
    rootEl.addEventListener('pointercancel', onUp);
    hintEl.addEventListener('click', useHint);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', resize);
    shell.onPauseChange = paused => {
        if (paused) sky.pause();
        else sky.resume();
        drag = null;
        aim = null;
    };
    function cleanup() {
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', resize);
        sky.destroy();
        compiling.then(({ holder }) => holder.remove());
    }
    shell.onCleanup = cleanup;

    // ---- drawing
    function drawTower(x, y, w, h, tint) {
        if (ready(towerImg)) {
            // The photograph has sky down its left edge and a street at the bottom: use the wall in between.
            const sw = towerImg.naturalWidth * 0.84;
            const sh = Math.min(towerImg.naturalHeight * 0.72, sw * h / w);
            ctx.drawImage(towerImg, towerImg.naturalWidth * 0.05, towerImg.naturalHeight * 0.03, sw, sh, x, y, w, h);
        } else {
            ctx.fillStyle = '#11132a';
            ctx.fillRect(x, y, w, h);
        }
        const shade = ctx.createLinearGradient(0, y, 0, y + h);
        shade.addColorStop(0, 'rgba(4,4,12,0.2)');
        shade.addColorStop(1, 'rgba(4,4,12,0.78)');
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#1b1e3a';
        ctx.fillRect(x - 3, y - 5, w + 6, 7);
        ctx.fillStyle = tint;
        ctx.fillRect(x - 3, y - 5, w + 6, 1.5);
    }

    function drawSteel(body, stripes) {
        ctx.save();
        ctx.translate(body.x, body.y);
        ctx.rotate(body.a);
        const w = body.hw * 2;
        const h = body.hh * 2;
        const metal = ctx.createLinearGradient(-body.hw, 0, body.hw, 0);
        metal.addColorStop(0, '#59607c');
        metal.addColorStop(0.5, '#a9b2cf');
        metal.addColorStop(1, '#3a405c');
        ctx.fillStyle = metal;
        ctx.fillRect(-body.hw, -body.hh, w, h);
        if (stripes) {
            ctx.fillStyle = '#ffd24a';
            const long = Math.max(w, h);
            for (let at = -long / 2 + 4; at < long / 2 - 6; at += 16) {
                if (h > w) ctx.fillRect(-body.hw, at, w, 6);
                else ctx.fillRect(at, -body.hh, 6, h);
            }
        }
        ctx.strokeStyle = 'rgba(4,4,12,0.8)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-body.hw, -body.hh, w, h);
        ctx.restore();
    }

    function drawCrate(crate) {
        const pop = clamp((world.time - crate.born) / 0.35, 0, 1);
        const alpha = crate.spent ? clamp(crate.fade / 0.5, 0, 1) : pop;
        if (alpha <= 0) return;
        ctx.save();
        ctx.translate(crate.x, crate.y);
        ctx.rotate(crate.a);
        const grow = crate.spent ? 1 + (1 - alpha) * 0.25 : 0.7 + 0.3 * pop;
        ctx.scale(grow, grow);
        ctx.globalAlpha = alpha;
        const w = CRATE_W;
        const h = CRATE_H;
        rounded(ctx, -w / 2, -h / 2, w, h, 5);
        ctx.fillStyle = '#10142b';
        ctx.fill();
        // The photographed crate fills the middle of its picture; crop the empty margin away.
        if (ready(crateImg)) ctx.drawImage(crateImg, crateImg.naturalWidth * 0.055, crateImg.naturalHeight * 0.165, crateImg.naturalWidth * 0.89, crateImg.naturalHeight * 0.69, -w / 2, -h / 2, w, h);
        rounded(ctx, -w / 2 + 5, -h / 2 + 7, w - 10, h - 14, 3);
        ctx.fillStyle = crate.tone ? `${crate.tone}66` : 'rgba(4,4,14,0.6)';
        ctx.fill();
        const glow = glowNeeded > 0 && crate.role === 'need' && !crate.spent;
        if (crate.tone || glow || !ready(crateImg)) {
            rounded(ctx, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 4);
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = crate.tone || (glow ? '#b6ff4a' : 'rgba(94,242,255,0.75)');
            ctx.stroke();
        }
        if (crate.cos < 0) ctx.rotate(Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let size = 13;
        ctx.font = `700 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        const widest = Math.max(...crate.lines.map(line => ctx.measureText(line).width));
        if (widest > w - 14) {
            size = Math.max(11.5, size * (w - 14) / widest);
            ctx.font = `700 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
        }
        if (crate.lines.length === 2) {
            ctx.fillText(crate.lines[0], 0, -7.5);
            ctx.fillText(crate.lines[1], 0, 8.5);
        } else {
            ctx.fillText(crate.lines[0], 0, 0.5);
        }
        ctx.restore();
    }

    function orb(x, y, radius, core, halo) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.2);
        glow.addColorStop(0, halo);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
        ctx.fill();
        const body = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
        body.addColorStop(0, '#ffffff');
        body.addColorStop(0.45, core);
        body.addColorStop(1, '#0b3f6b');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    function draw() {
        const k = view.ratio * view.scale;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(k, 0, 0, k, view.ox * view.ratio, view.oy * view.ratio);

        // The two towers. They run past the screen edges so no sky shows beside them on wide screens.
        const left = -view.ox / view.scale;
        drawTower(left - 4, padY, padX + 56 - left + 4, WH - padY + 4, '#5ef2ff');
        drawTower(roofX, roofY, WW - left - roofX + 4, WH - roofY + 4, '#ff4fd8');

        for (const body of world.bodies) {
            if (body.kind === 'wall') drawSteel(body, false);
            else if (body.kind === 'plate') drawSteel(body, true);
            else if (body.kind === 'gantry') {
                ctx.strokeStyle = 'rgba(160,170,200,0.55)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(body.x - body.hw + 6, body.y);
                ctx.lineTo(body.x - body.hw + 6, -40);
                ctx.moveTo(body.x + body.hw - 6, body.y);
                ctx.lineTo(body.x + body.hw - 6, -40);
                ctx.stroke();
                drawSteel(body, true);
            } else if (body.kind === 'mover') {
                const pulse = 0.6 + 0.4 * Math.sin(world.time * 9);
                const beam = ctx.createLinearGradient(body.x - 14, 0, body.x + 14, 0);
                beam.addColorStop(0, 'rgba(255,79,216,0)');
                beam.addColorStop(0.5, `rgba(255,79,216,${0.55 * pulse})`);
                beam.addColorStop(1, 'rgba(255,79,216,0)');
                ctx.fillStyle = beam;
                ctx.fillRect(body.x - 14, body.y - body.hh, 28, body.hh * 2);
                ctx.fillStyle = '#ffd9f6';
                ctx.fillRect(body.x - 2.5, body.y - body.hh, 5, body.hh * 2);
                if (ready(droneImg)) ctx.drawImage(droneImg, body.x - 26, body.y - body.hh - 30, 52, 39);
            }
        }
        for (const body of world.bodies) if (body.kind === 'crate') drawCrate(body);

        // The catapult: the photographed machine, two live tethers, and the capsule in its cradle.
        if (ready(catapultImg)) ctx.drawImage(catapultImg, padX - 60, padY - 118, 120, 120);
        let seatX = rest.x;
        let seatY = rest.y;
        if (aim) {
            seatX -= aim.ux * aim.pull * 0.42;
            seatY -= aim.uy * aim.pull * 0.42;
        }
        if (phase === 'aim' || phase === 'intro' || phase === 'settle') {
            const hot = aim ? aim.power : 0;
            ctx.strokeStyle = `rgba(94,242,255,${0.55 + 0.45 * hot})`;
            ctx.lineWidth = 2 + hot * 1.5;
            ctx.beginPath();
            ctx.moveTo(rest.x - 8, rest.y + 3);
            ctx.lineTo(seatX, seatY);
            ctx.lineTo(rest.x + 8, rest.y + 3);
            ctx.stroke();
            if (shots > 0) orb(seatX, seatY, CAPSULE_R, '#5ef2ff', `rgba(94,242,255,${0.35 + 0.3 * hot})`);
        }
        if (aim && aim.pull >= 16) {
            const path = [];
            const speed = aim.power * VMAX;
            predict(aim.ux * speed, aim.uy * speed, path);
            const dots = Math.min(path.length / 2, Math.round(previewDots()));
            for (let index = 0; index < dots; index++) {
                ctx.globalAlpha = 0.95 - 0.6 * index / dots;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(path[index * 2], path[index * 2 + 1], 3.2 - 1.6 * index / dots, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        } else if (phase === 'aim' && !drag && (firstPlay || orderIndex === 0) && aimClock > 0.6) {
            // A ghost thumb shows the gesture until the first pull.
            const t = (aimClock * 0.7) % 1;
            const gx = rest.x + 40 - 44 * Math.min(1, t * 1.4);
            const gy = rest.y + 70 + 52 * Math.min(1, t * 1.4);
            ctx.globalAlpha = 0.75 * (1 - Math.max(0, t - 0.75) * 4);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(gx, gy, 15, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.fill();
            ctx.globalAlpha = 1;
        }

        if (capsule) {
            for (let index = 0; index < trail.length; index += 2) {
                const age = index / trail.length;
                ctx.globalAlpha = age * 0.5;
                ctx.fillStyle = '#5ef2ff';
                ctx.beginPath();
                ctx.arc(trail[index], trail[index + 1], 2 + age * 5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = capsule.fuse && !capsule.live ? clamp(capsule.fuse / 0.4, 0, 1) : 1;
            orb(capsule.x, capsule.y, CAPSULE_R, capsule.live ? '#5ef2ff' : '#8a93b8', capsule.live ? 'rgba(94,242,255,0.5)' : 'rgba(140,150,190,0.2)');
            ctx.globalAlpha = 1;
        }
    }
    const previewDots = () => Math.max(7, (firstPlay ? 17 : 13) - orderIndex * 1.5);

    // ---- bot hooks
    api.test?.({
        solve() {
            if (phase !== 'aim' || aimClock < 0.35) return null;
            const grid = scan();
            return neededCrates().map(crate => bestShot(grid, crate)).filter(shot => shot && shot.room >= 4).sort((one, two) => two.room - one.room)[0] || null;
        },
        launch,
        state: () => ({ phase, order: orderIndex, shots, lives, crates: crates().map(crate => ({ cls: crate.cls, role: crate.role, spent: !!crate.spent })) }),
        // A deliberately bad shot for testing the fail path: aims at a decoy, or into the void.
        solveWrong() {
            if (phase !== 'aim' || aimClock < 0.35) return null;
            const grid = scan(3, 0.05);
            for (const crate of crates().filter(item => item.role === 'decoy' && !item.spent)) {
                const shot = bestShot(grid, crate);
                if (shot) return shot;
            }
            return { vx: 40, vy: -40 };
        }
    });

    const result = new Promise(resolve => {
        finished = resolve;
    });

    updateStats();
    info('<b class="text-neon-cyan">Pull back anywhere and let go.</b> Hit the crates whose class turns <b>Current</b> into <b>Target</b>.');
    await Promise.race([compiling, new Promise(resolve => setTimeout(resolve, 1600))]);
    const paint = api.loop(() => {
        if (phase === 'idle') draw();
    });
    await shell.countdown();
    paint();
    if (shell.over) return result;
    startOrder();

    api.loop(dt => {
        accumulator = Math.min(accumulator + dt, 0.05);
        while (accumulator >= DT) {
            accumulator -= DT;
            stepWorld(world);
            if (capsule) {
                capsule.age += DT;
                if (capsule.fuse) {
                    capsule.fuse -= DT;
                    if (capsule.fuse <= 0.001) capsule.fuse = 0.001;
                }
            }
        }
        if (aim || phase === 'aim') aimClock += dt;
        if (glowNeeded > 0) glowNeeded -= dt;
        if (flash) {
            flash.t -= dt;
            if (flash.t <= 0) {
                flash = null;
                renderCurrent();
            }
        }

        // Spent crates dissolve; anything that left the roof is gone.
        for (let index = world.bodies.length - 1; index >= 0; index--) {
            const body = world.bodies[index];
            if (body.spent) {
                body.fade -= dt;
                if (body.fade <= 0) {
                    world.bodies.splice(index, 1);
                    const at = toPage(body.x, body.y);
                    fx.burst(at.x, at.y, { count: 10, colors: [body.tone, '#ffffff'], speed: 140, life: 0.5 });
                    wakeAll();
                }
            } else if ((body.kind === 'crate' || body.kind === 'plate') && body.y > WH + 90) {
                world.bodies.splice(index, 1);
            }
        }

        if (capsule) {
            trail.push(capsule.x, capsule.y);
            if (trail.length > 36) trail.splice(0, 2);
            const gone = capsule.y > WH + 40 || capsule.x > WW + 60 || capsule.x < -60 || capsule.age > 6;
            const spent = capsule.fuse && capsule.fuse <= 0.001;
            if (gone || spent) afterShot();
        }

        if (phase === 'intro') {
            timer -= dt;
            if (timer <= 0) beginAim();
        } else if (phase === 'settle') {
            timer -= dt;
            const moving = world.bodies.some(body => invMass(body) && !body.r && (Math.abs(body.vx) + Math.abs(body.vy) > 9 || Math.abs(body.om) > 0.25));
            const fading = world.bodies.some(body => body.spent);
            calm = moving || fading ? 0 : calm + dt;
            if (calm > 0.3 || timer <= 0) settled();
        } else if (phase === 'cleared') {
            timer -= dt;
            if (timer <= 0 && !capsule) {
                if (lives <= 0) finish();
                else startOrder();
            }
        }
        draw();
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        phase = 'done';
        const done = lives > 0 && orderIndex >= orders.length;
        const stars = !done ? 0 : failed === 0 && wrong <= 1 && missed <= 4 && hints <= 1 ? 3 : failed <= 1 && wrong <= 3 ? 2 : 1;
        if (done) score += lives * 150;
        const seen = new Set();
        finished({
            won: stars > 0, score, stars,
            lines: [['Orders filled', `${cleared} / ${orders.length}`], ['Classes landed', `${hits} / ${totalNeed}`], ['Wrong crates', `${wrong}`], ['Capsules wasted', `${missed}`], ['Hints used', `${hints}`], ['Fuses left', `${Math.max(0, lives)} / ${START_LIVES}`]],
            review: review.filter(item => !seen.has(item.note) && seen.add(item.note))
        });
    }
    return result;
}

export async function bot(hooks) {
    const shot = hooks.solve();
    if (shot) hooks.launch(shot.vx, shot.vy);
}
