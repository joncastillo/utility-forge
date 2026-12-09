// Swipe Verdict: a deck of claims about Tailwind v4. Throw the card right for TRUE, left for FALSE.
// The top card follows the finger, tilts around the point it was grabbed, flies off with the speed of the
// flick or springs back. The buttons and the arrow keys throw it too.
// The deck starts with plain claims and ends with close calls. Every wrong verdict drains the court's trust in you
// (more in the second half); a right one wins a little back. At zero the court closes and the run is lost.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { CLAIMS, CARDS_PER_RUN } from '../../data/swipe.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'left', label: 'Cards' }] };

const BONUS_TIME = 8;
const TRUST = { start: 100, right: 5, wrong: [15, 20] }; // wrong: what a miss costs in the first and in the second half
const LIME = '#b6ff4a';
const PINK = '#ff4fd8';

const shuffle = list => {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
};

// `code` in a claim becomes a code chip. Long class names may break after a dash or colon.
const rich = (text, tone = 'text-neon-lime') => esc(text).replace(/`([^`]+)`/g, (_, code) => `<code class="rounded-md bg-black/45 px-1.5 py-0.5 text-[0.88em] font-bold break-words ${tone}">${code}</code>`);
const multiplierOf = streak => (streak >= 10 ? 4 : streak >= 6 ? 3 : streak >= 3 ? 2 : 1);

export default async function swipe(shell, game, api) {
    const first = api.stars(game.id) === 0;
    // A run is a fresh draw with a near-even, not predictable, split of true and false.
    const half = Math.ceil(CARDS_PER_RUN / 2);
    const draw = (hard, count) => {
        const falses = Math.round(count * 0.4) + Math.floor(Math.random() * 3);
        const pool = CLAIMS.filter(item => !!item.hard === hard);
        return shuffle([...shuffle(pool.filter(item => !item.truth)).slice(0, falses), ...shuffle(pool.filter(item => item.truth)).slice(0, count - falses)]);
    };
    const deck = [...draw(false, half), ...draw(true, CARDS_PER_RUN - half)];

    shell.body.innerHTML = `
<div class="h-full overflow-hidden"><div class="mx-auto flex h-full max-w-xl flex-col gap-2 p-3 select-none sm:gap-3 sm:p-5">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 py-2.5 backdrop-blur">
    <div class="flex items-center justify-between gap-3">
      <p data-count class="text-xs font-bold tracking-[0.2em] text-neon-lime uppercase"></p>
      <p data-multi class="rounded-lg bg-white/10 px-2 py-0.5 font-mono text-sm font-bold text-slate-300">&times;1</p>
    </div>
    <div data-pips class="mt-2 flex gap-1"></div>
    <div class="mt-2 flex items-center gap-2">
      <span class="text-xs font-bold tracking-wider text-slate-400 uppercase">Trust</span>
      <div class="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10"><div data-trust class="h-full w-full origin-left rounded-full bg-neon-lime transition-transform duration-300"></div></div>
      <span data-trust-num class="w-8 text-right font-mono text-sm font-bold text-slate-200 tabular-nums">100</span>
    </div>
  </div>
  <div data-table class="relative z-10 min-h-0 flex-1 touch-none">
    <div data-deck class="absolute inset-x-0 top-1/2 mx-auto h-[min(100%,21rem)] w-[min(100%,22rem)] -translate-y-1/2"></div>
  </div>
  <div data-panel class="min-h-[6.5rem] shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 py-3 backdrop-blur">
    <p data-verdict class="text-sm font-black tracking-wide text-slate-300 uppercase"></p>
    <p data-about class="truncate text-xs text-slate-400"></p>
    <p data-why class="mt-0.5 text-sm leading-snug text-slate-200"></p>
  </div>
  <div class="flex shrink-0 gap-2 pb-[env(safe-area-inset-bottom)]">
    <button data-answer="false" class="flex min-h-16 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-neon-pink/70 bg-neon-pink/15 text-xl font-black text-neon-pink shadow-[0_0_24px_rgba(255,79,216,0.25)] backdrop-blur active:scale-95"><kbd class="rounded bg-black/30 px-2 text-sm">&larr;</kbd>&#10007; FALSE</button>
    <button data-answer="true" class="flex min-h-16 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-neon-lime/70 bg-neon-lime/15 text-xl font-black text-neon-lime shadow-[0_0_24px_rgba(182,255,74,0.25)] backdrop-blur active:scale-95">&#10003; TRUE<kbd class="rounded bg-black/30 px-2 text-sm">&rarr;</kbd></button>
  </div>
</div></div>`;
    const $ = selector => shell.body.querySelector(selector);
    const table = $('[data-table]');
    const deckEl = $('[data-deck]');
    const buttons = { false: $('[data-answer="false"]'), true: $('[data-answer="true"]') };
    $('[data-pips]').innerHTML = deck.map(() => '<span class="h-1.5 flex-1 rounded-full bg-white/10"></span>').join('');
    const pips = [...$('[data-pips]').children];

    let index = 0; // the deck position of the top card
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let correct = 0;
    let trust = TRUST.start;
    let bonus = BONUS_TIME;
    let lockFor = 0;
    let ending = false;
    let started = false;
    let endTimer = 0;
    let finished = null;
    const review = [];
    const stack = []; // live cards, top first: { el, item, x, y, vx, vy, rot, grab }
    const flying = [];
    let drag = null;

    function makeCard(item, number) {
        const el = document.createElement('article');
        el.className = 'absolute inset-0 flex cursor-grab flex-col overflow-hidden rounded-3xl border border-white/15 bg-linear-to-b from-void-700 to-void-900 p-5 shadow-[0_18px_40px_rgba(0,0,0,0.55)] will-change-transform sm:p-6';
        el.innerHTML = `
<div class="flex items-center justify-between text-xs font-bold tracking-[0.25em] text-slate-400 uppercase"><span>Claim ${number}</span><span class="text-neon-lime/80">Tailwind v4</span></div>
<div class="grid min-h-0 flex-1 place-items-center"><p class="text-center text-xl leading-snug font-bold text-white sm:text-2xl">${rich(item.claim)}</p></div>
<p class="touch-only text-center text-sm text-slate-400">&larr; false &nbsp;&middot;&nbsp; swipe &nbsp;&middot;&nbsp; true &rarr;</p>
<p class="keys-only text-center text-sm text-slate-400">drag the card, or use the arrow keys</p>
<div data-wash class="pointer-events-none absolute inset-0 opacity-0"></div>
<div data-stamp="true" class="pointer-events-none absolute top-6 left-5 -rotate-12 rounded-xl border-4 border-neon-lime px-3 py-1 text-3xl font-black tracking-wider text-neon-lime opacity-0">TRUE</div>
<div data-stamp="false" class="pointer-events-none absolute top-6 right-5 rotate-12 rounded-xl border-4 border-neon-pink px-3 py-1 text-3xl font-black tracking-wider text-neon-pink opacity-0">FALSE</div>`;
        return { el, item, x: 0, y: 0, vx: 0, vy: 0, rot: 0, grab: 1, wash: el.querySelector('[data-wash]'), yes: el.querySelector('[data-stamp="true"]'), no: el.querySelector('[data-stamp="false"]') };
    }

    function fill() {
        while (stack.length < 3 && index + stack.length < deck.length) {
            const card = makeCard(deck[index + stack.length], index + stack.length + 1);
            stack.push(card);
            deckEl.prepend(card.el);
        }
    }

    const threshold = () => Math.max(70, deckEl.clientWidth * 0.3);

    function paint() {
        const top = stack[0];
        const pull = top ? Math.min(1, Math.abs(top.x) / threshold()) : 1;
        stack.forEach((card, depth) => {
            if (depth === 0) {
                card.el.style.transform = `translate(${card.x}px, ${card.y}px) rotate(${card.rot}deg)`;
                card.el.style.opacity = 1;
                card.el.style.filter = '';
                const side = card.x > 0 ? LIME : PINK;
                card.yes.style.opacity = card.x > 0 ? pull : 0;
                card.no.style.opacity = card.x < 0 ? pull : 0;
                card.wash.style.opacity = pull * 0.16;
                card.wash.style.background = side;
                card.el.style.borderColor = pull > 0.05 ? side : '';
            } else {
                // The cards underneath rise as the top one leaves.
                const at = depth - pull;
                card.el.style.transform = `translateY(${at * 14}px) scale(${1 - at * 0.05})`;
                card.el.style.filter = `brightness(${1 - at * 0.28})`;
            }
        });
        buttons.true.style.transform = top && top.x > 0 ? `scale(${1 + pull * 0.06})` : '';
        buttons.false.style.transform = top && top.x < 0 ? `scale(${1 + pull * 0.06})` : '';
    }

    function updateStats() {
        const multiplier = multiplierOf(streak);
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}`);
        shell.stat('left', `${Math.max(0, deck.length - index)}`);
        $('[data-count]').textContent = trust <= 0 ? 'Court closed' : index < deck.length ? `Card ${index + 1} of ${deck.length}${index >= half ? ' · close calls' : ''}` : 'Deck cleared';
        const bar = $('[data-trust]');
        bar.style.transform = `scaleX(${trust / TRUST.start})`;
        bar.style.backgroundColor = trust <= 30 ? PINK : trust <= 60 ? '#ffd24a' : '';
        $('[data-trust-num]').textContent = `${trust}`;
        const chip = $('[data-multi]');
        chip.innerHTML = `&times;${multiplier}`;
        chip.className = `rounded-lg px-2 py-0.5 font-mono text-sm font-bold ${multiplier > 1 ? 'bg-neon-gold/20 text-neon-gold' : 'bg-white/10 text-slate-300'}`;
    }

    // The verdict: the top card leaves in the direction of the answer, with whatever speed it had.
    function verdict(answer) {
        const card = stack[0];
        if (!card || !started || lockFor > 0 || ending || shell.paused || shell.over) return;
        drag = null;
        stack.shift();
        const direction = answer ? 1 : -1;
        card.vx = direction * Math.max(1100, Math.abs(card.vx));
        card.vy = Math.min(card.vy, 0) - 120;
        card.spin = direction * (160 + Math.random() * 120) * card.grab;
        card.life = 0;
        (answer ? card.yes : card.no).style.opacity = 1;
        (answer ? card.no : card.yes).style.opacity = 0;
        card.wash.style.background = answer ? LIME : PINK;
        card.wash.style.opacity = 0.16;
        card.el.style.borderColor = answer ? LIME : PINK;
        card.el.style.pointerEvents = 'none';
        flying.push(card);
        sfx.whoosh();

        const { item } = card;
        const hit = answer === item.truth;
        const center = fx.center(deckEl);
        const multiplier = multiplierOf(streak + 1);
        const panel = $('[data-panel]');
        if (hit) {
            streak++;
            correct++;
            trust = Math.min(TRUST.start, trust + TRUST.right);
            bestStreak = Math.max(bestStreak, streak);
            const gained = Math.round((100 + 60 * Math.max(0, bonus) / BONUS_TIME) * multiplier);
            score += gained;
            sfx.hit(streak);
            fx.burst(center.x + direction * 90, center.y, { count: 30, colors: [answer ? LIME : PINK, '#ffffff', '#ffd24a'] });
            fx.text(center.x, center.y - deckEl.clientHeight / 2 - 14, `+${gained}`, LIME, 30);
            if (multiplierOf(streak) > multiplierOf(streak - 1)) {
                fx.text(center.x, center.y, `STREAK ×${multiplierOf(streak)}`, '#ffd24a', 36, 1.2);
                sfx.perfect();
            }
            shell.bump('score');
            shell.bump('streak');
            pips[index].className = 'h-1.5 flex-1 rounded-full bg-neon-lime shadow-[0_0_8px_rgba(182,255,74,0.8)]';
        } else {
            streak = 0;
            const cost = TRUST.wrong[index < half ? 0 : 1];
            trust = Math.max(0, trust - cost);
            fx.text(center.x, center.y - deckEl.clientHeight / 2 - 14, `-${cost} trust`, PINK, 26);
            sfx.hurt();
            fx.shake(table, 10);
            fx.shake(panel, 6);
            lockFor = 1.3; // a beat to read why, before the next card can be thrown
            review.push({ q: item.claim.replace(/`/g, ''), a: item.fix, note: `${item.truth ? 'True' : 'False'}. ${item.why}` });
            pips[index].className = 'h-1.5 flex-1 rounded-full bg-neon-pink';
        }
        panel.style.borderColor = hit ? 'rgba(182,255,74,0.55)' : 'rgba(255,79,216,0.7)';
        $('[data-verdict]').innerHTML = `<span class="${hit ? 'text-neon-lime' : 'text-neon-pink'}">${hit ? '&#10003; Correct' : '&#10007; Wrong'} &middot; it is ${item.truth ? 'true' : 'false'}${trust <= 0 ? ' &middot; out of trust' : ''}</span>`;
        $('[data-about]').textContent = `“${item.claim.replace(/`/g, '')}”`;
        $('[data-why]').innerHTML = rich(item.why, 'text-neon-cyan');
        panel.animate([{ transform: 'translateY(6px)', opacity: 0.5 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' });

        index++;
        bonus = BONUS_TIME;
        fill();
        updateStats();
        if (index === half && trust > 0 && index < deck.length) fx.text(center.x, center.y + deckEl.clientHeight / 2 - 6, `Close calls: a miss now costs ${TRUST.wrong[1]}`, '#ffd24a', 18, 1.6);
        if (index >= deck.length || trust <= 0) {
            ending = true;
            endTimer = setTimeout(finish, trust <= 0 ? 3000 : hit ? 1100 : 2400);
        }
    }
    // ---- the finger
    const onDown = event => {
        const card = stack[0];
        if (!card || !started || !card.el.contains(event.target) || lockFor > 0 || ending || shell.paused || shell.over) return;
        const rect = deckEl.getBoundingClientRect();
        // Grabbed in the lower half, the card tilts the other way, as a real card would.
        card.grab = event.clientY > rect.top + rect.height * 0.6 ? -1 : 1;
        drag = { id: event.pointerId, startX: event.clientX - card.x, startY: event.clientY - card.y, lastX: event.clientX, lastY: event.clientY, lastT: performance.now() };
        card.vx = card.vy = 0;
        card.el.style.cursor = 'grabbing';
        table.setPointerCapture?.(event.pointerId);
    };
    const onMove = event => {
        const card = stack[0];
        if (!drag || event.pointerId !== drag.id || !card) return;
        event.preventDefault();
        const now = performance.now();
        const dt = Math.max(1, now - drag.lastT) / 1000;
        // Smoothed speed of the finger, kept for the throw.
        card.vx = card.vx * 0.5 + (event.clientX - drag.lastX) / dt * 0.5;
        card.vy = card.vy * 0.5 + (event.clientY - drag.lastY) / dt * 0.5;
        drag.lastX = event.clientX;
        drag.lastY = event.clientY;
        drag.lastT = now;
        card.x = event.clientX - drag.startX;
        card.y = (event.clientY - drag.startY) * 0.6;
        card.rot = Math.max(-18, Math.min(18, card.x * 0.07)) * card.grab;
        paint();
    };
    const onUp = event => {
        const card = stack[0];
        if (!drag || event.pointerId !== drag.id) return;
        const stale = performance.now() - drag.lastT > 120;
        drag = null;
        if (!card) return;
        card.el.style.cursor = '';
        if (stale) card.vx = card.vy = 0;
        const flick = Math.abs(card.vx) > 650 && Math.sign(card.vx) === Math.sign(card.x || card.vx);
        if (Math.abs(card.x) > threshold() || flick) verdict((Math.abs(card.x) > threshold() ? card.x : card.vx) > 0);
    };
    table.addEventListener('pointerdown', onDown);
    table.addEventListener('pointermove', onMove);
    table.addEventListener('pointerup', onUp);
    table.addEventListener('pointercancel', onUp);

    const press = answer => {
        const card = stack[0];
        if (card && !drag) {
            card.vx = 0;
            card.vy = 0;
        }
        verdict(answer);
    };
    buttons.true.addEventListener('click', () => press(true));
    buttons.false.addEventListener('click', () => press(false));
    const onKey = event => {
        const answer = { ArrowRight: true, ArrowLeft: false, t: true, f: false, d: true, a: false }[event.key];
        if (answer === undefined || event.repeat) return;
        event.preventDefault();
        press(answer);
    };
    document.addEventListener('keydown', onKey);

    api.test?.({ current: () => (stack[0] && started && lockFor <= 0 && !ending ? { truth: stack[0].item.truth } : null), verdict: press });

    const done = new Promise(resolve => {
        finished = resolve;
    });
    const cleanup = () => {
        document.removeEventListener('keydown', onKey);
        clearTimeout(endTimer);
    };
    shell.onCleanup = cleanup;

    function finish() {
        if (shell.over) return;
        shell.over = true;
        cleanup();
        const stars = trust <= 0 ? 0 : correct >= 18 ? 3 : correct >= 15 ? 2 : correct >= 12 ? 1 : 0;
        finished({ won: stars > 0, score, stars, lines: [['Right verdicts', `${correct} / ${deck.length}`], ['Trust left', trust <= 0 ? `0: court closed at card ${index}` : `${trust} / ${TRUST.start}`], ['Best streak', `${bestStreak}`], ['Star targets', '12 / 15 / 18 right'], ['A miss costs', `${TRUST.wrong[0]} trust, later ${TRUST.wrong[1]}`], ['Deck', `${CLAIMS.length} claims, ${deck.length} per run`]], review });
    }

    fill();
    paint();
    updateStats();
    $('[data-verdict]').textContent = 'True or false?';
    $('[data-why]').innerHTML = first ? 'Swipe the card <b class="text-neon-lime">right if the claim is true</b>, <b class="text-neon-pink">left if it is false</b>. Or tap the buttons. Wrong verdicts cost trust.' : 'Right for true, left for false. A wrong verdict costs trust: at zero the court closes.';
    await shell.countdown();
    started = true;

    api.loop(dt => {
        lockFor = Math.max(0, lockFor - dt);
        if (!ending) bonus -= dt;
        const top = stack[0];
        if (top && !drag && (top.x || top.y || top.vx || top.vy)) {
            // Let go without a verdict: a spring pulls the card home, with a little wobble.
            top.vx += (-260 * top.x - 20 * top.vx) * dt;
            top.vy += (-260 * top.y - 20 * top.vy) * dt;
            top.x += top.vx * dt;
            top.y += top.vy * dt;
            top.rot = Math.max(-18, Math.min(18, top.x * 0.07)) * top.grab;
            if (Math.abs(top.x) < 0.4 && Math.abs(top.y) < 0.4 && Math.abs(top.vx) < 6 && Math.abs(top.vy) < 6) top.x = top.y = top.vx = top.vy = top.rot = 0;
        }
        for (let n = flying.length - 1; n >= 0; n--) {
            const card = flying[n];
            card.life += dt;
            card.vy += 900 * dt;
            card.x += card.vx * dt;
            card.y += card.vy * dt;
            card.rot += card.spin * dt;
            card.el.style.transform = `translate(${card.x}px, ${card.y}px) rotate(${card.rot}deg)`;
            card.el.style.opacity = Math.max(0, 1 - card.life * 1.4);
            if (card.life > 0.75) {
                card.el.remove();
                flying.splice(n, 1);
            }
        }
        paint();
    });

    return done;
}

export async function bot(hooks) {
    const now = hooks.current();
    if (now) hooks.verdict(now.truth);
}
