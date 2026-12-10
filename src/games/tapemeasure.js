// Tape Measure: the round names a sizing class; drag the glowing box along the rem ruler to the size the class
// computes to, then lock. The ruler is always there, so nothing is guessed by eye: the round is won by knowing that
// w-36 is 9rem, what two thirds of the frame comes to, or which of a width and its cap wins.
// The true size is then drawn by the real class (a dashed ghost) and closeness scores.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';
import { ROUNDS, BANDS, POINTS, STARS } from '../../data/tapemeasure.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'round', label: 'Round' }, { id: 'best', label: 'Closest' }] };

const pick = list => list[Math.floor(Math.random() * list.length)];
const rem = px => `${+(px / 16).toFixed(2)}rem`;
// Where the box (and its ghost) sits for each kind of round.
const ANCHOR = {
    x: 'top-1/2 left-0 h-24 -translate-y-1/2',
    y: 'top-0 left-1/2 w-24 -translate-x-1/2',
    xy: 'top-0 left-0'
};
const GRIP = {
    x: 'top-1/2 right-0 h-14 w-2 translate-x-1/2 -translate-y-1/2',
    y: 'bottom-0 left-1/2 h-2 w-14 -translate-x-1/2 translate-y-1/2',
    xy: 'right-0 bottom-0 size-5 translate-x-1/2 translate-y-1/2'
};

export default async function tapemeasure(shell, game, api) {
    const rounds = ROUNDS.map(spec => ({ ...spec, ...pick(spec.pool) }));

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-4 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 py-3 text-center backdrop-blur">
    <p data-kind class="text-xs font-bold tracking-[0.25em] text-neon-gold uppercase"></p>
    <code data-code class="mt-1 block font-mono text-4xl leading-tight font-black text-white drop-shadow-[0_0_18px_rgba(255,210,74,0.45)]"></code>
    <p data-hint class="mt-1 flex min-h-10 items-center justify-center text-sm leading-tight text-slate-300 sm:min-h-0 sm:text-base"></p>
  </div>
  <div data-stage class="relative min-h-0 flex-1 cursor-grab touch-none overflow-hidden rounded-xl border border-white/20 bg-black/45 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[length:16px_16px] shadow-[inset_0_0_40px_rgba(0,0,0,0.6)] backdrop-blur-xs">
    <div data-chip class="pointer-events-none absolute top-2 left-2 z-10 flex items-end gap-1.5 rounded-md bg-black/60 px-2 py-1 font-mono text-xs text-slate-300"><span class="mb-0.5 block h-2 w-4 border-x-2 border-b-2 border-slate-300"></span>1rem<span data-frame class="text-slate-400"></span></div>
    <div data-ruler class="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"></div>
    <div data-guide-x class="pointer-events-none absolute inset-y-0 hidden w-0 border-l-2 border-dashed border-neon-gold/70"><span class="absolute -bottom-px left-0 size-0 -translate-x-1/2 border-x-[7px] border-b-[10px] border-x-transparent border-b-neon-gold" style="margin-left:-1px"></span></div>
    <div data-guide-y class="pointer-events-none absolute inset-x-0 hidden h-0 border-t-2 border-dashed border-neon-gold/70"><span class="absolute top-0 -right-px size-0 -translate-y-1/2 border-y-[7px] border-r-[10px] border-y-transparent border-r-neon-gold" style="margin-top:-1px"></span></div>
    <div data-ghost-box></div>
    <div data-box class="absolute">
      <div data-fill class="absolute inset-0 rounded-xs border-2 border-neon-gold bg-linear-to-br from-neon-gold/45 to-neon-gold/15 shadow-[0_0_26px_rgba(255,210,74,0.45)]"></div>
      <div data-grip class="absolute rounded-full bg-neon-gold shadow-[0_0_14px_rgba(255,210,74,0.95)]"></div>
      <p data-you class="pointer-events-none absolute top-1 left-1 hidden rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-xs font-bold whitespace-nowrap text-neon-gold"></p>
    </div>
    <p data-drag class="pointer-events-none absolute inset-x-0 bottom-10 text-center text-sm font-semibold text-neon-gold/90"><span class="touch-only">Drag anywhere to stretch the box</span><span class="keys-only">Drag to stretch the box &middot; <kbd class="rounded bg-white/10 px-1.5">&larr;</kbd> <kbd class="rounded bg-white/10 px-1.5">&rarr;</kbd> nudge</span></p>
  </div>
  <div class="shrink-0">
    <div class="flex h-14 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-void-900/80 px-3 text-center backdrop-blur">
      <p data-result class="text-sm leading-snug text-slate-300 sm:text-base"></p>
    </div>
    <button data-lock class="mt-2.5 min-h-14 w-full rounded-2xl bg-neon-gold px-6 text-xl font-black text-void-950 shadow-[0_0_30px_rgba(255,210,74,0.45)] transition active:scale-[0.97]">LOCK <kbd class="ml-2 rounded bg-black/20 px-2 text-sm">Enter</kbd></button>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const stage = $('[data-stage]');
    const box = $('[data-box]');
    const ghostBox = $('[data-ghost-box]');
    const ruler = $('[data-ruler]');
    const guideX = $('[data-guide-x]');
    const guideY = $('[data-guide-y]');
    const lockButton = $('[data-lock]');
    const { holder } = await precompile([...new Set(ROUNDS.flatMap(spec => spec.pool.flatMap(item => [item.cls, ...(item.base ? [item.base] : [])])))]);

    let score = 0;
    let closest = null;
    let perfects = 0;
    let perfectRun = 0;
    let roundIndex = -1;
    let round = null;
    let ended = false;
    let finished = null;
    let drag = null;
    const review = [];
    const timers = [];
    const after = (seconds, fn) => timers.push({ left: seconds, fn });

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('round', `${Math.min(roundIndex + 1, rounds.length)}/${rounds.length}`);
        shell.stat('best', closest === null ? '&ndash;' : `${(closest * 100).toFixed(closest < 0.1 ? 1 : 0)}%`);
    }

    const limit = () => (round.axis === 'x' ? stage.clientWidth : round.axis === 'y' ? stage.clientHeight : Math.min(stage.clientWidth, stage.clientHeight));

    // The one way the box changes size: drags, keys and the bot all come through here.
    function setSize(px) {
        if (!round || round.locked) return;
        round.size = Math.max(8, Math.min(limit(), px));
        if (round.axis !== 'y') box.style.width = `${round.size}px`;
        if (round.axis !== 'x') box.style.height = `${round.size}px`;
        // Guide lines from the moving edge to the rulers, so the edge can be read against the ticks.
        guideX.classList.toggle('hidden', round.axis === 'y');
        guideY.classList.toggle('hidden', round.axis === 'x');
        guideX.style.left = `${round.size}px`;
        guideY.style.top = `${round.size}px`;
    }

    function drawRuler(axis) {
        const ticks = [];
        if (axis !== 'y') {
            for (let px = 0, n = 0; px <= stage.clientWidth; px += 16, n++) {
                const major = n % 4 === 0;
                ticks.push(`<div class="absolute bottom-0 w-px ${major ? 'h-4 bg-white/70' : 'h-2 bg-white/30'}" style="left:${px}px">${major && n ? `<span class="absolute bottom-5 -translate-x-1/2 font-mono text-xs text-slate-300">${n}</span>` : ''}</div>`);
            }
            ticks.push('<span class="absolute bottom-5 left-1 font-mono text-xs text-slate-400">rem</span>');
        }
        if (axis !== 'x') {
            for (let px = 0, n = 0; px <= stage.clientHeight; px += 16, n++) {
                const major = n % 4 === 0;
                ticks.push(`<div class="absolute right-0 h-px ${major ? 'w-4 bg-white/70' : 'w-2 bg-white/30'}" style="top:${px}px">${major && n ? `<span class="absolute right-5 -translate-y-1/2 font-mono text-xs text-slate-300">${n}</span>` : ''}</div>`);
            }
            ticks.push('<span class="absolute top-8 right-5 font-mono text-xs text-slate-400">rem</span>');
        }
        ruler.innerHTML = ticks.join('');
    }

    function measureTruth() {
        const ghost = ghostBox.firstElementChild;
        const rect = ghost.getBoundingClientRect();
        return round.axis === 'y' ? rect.height : rect.width;
    }

    function startRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= rounds.length) return finish();
        round = { ...rounds[roundIndex], locked: false, size: 0 };
                $('[data-kind]').textContent = `Round ${roundIndex + 1} of ${rounds.length} · ${round.title}`;
        const code = $('[data-code]');
        code.textContent = round.cls;
        code.animate([{ transform: 'scale(0.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.5,.4,1)' });
        $('[data-hint]').textContent = round.hint;
        $('[data-frame]').textContent = ` · frame ${+(stage.clientWidth / 16).toFixed(1)} × ${+(stage.clientHeight / 16).toFixed(1)}rem`;
        $('[data-result]').innerHTML = roundIndex === 0 ? 'Work out the size in rem, stretch the box to it on the ruler, then lock.' : '<span class="text-slate-500">Stretch, then lock.</span>';
        $('[data-you]').classList.add('hidden');
        $('[data-drag]').classList.toggle('hidden', roundIndex > 0);
        // The truth, drawn by Tailwind itself. Hidden until the lock.
        ghostBox.innerHTML = `<div class="pointer-events-none absolute ${ANCHOR[round.axis]} ${round.base || ''} ${round.cls} rounded-xs bg-neon-cyan/15 opacity-0 outline-2 outline-neon-cyan outline-dashed transition-opacity duration-300"><p class="absolute right-1 bottom-1 rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-xs font-bold whitespace-nowrap text-neon-cyan"></p></div>`;
        box.className = `absolute ${ANCHOR[round.axis]}`;
        box.style.width = '';
        box.style.height = '';
        $('[data-grip]').className = `absolute rounded-full bg-neon-gold shadow-[0_0_14px_rgba(255,210,74,0.95)] ${GRIP[round.axis]}`;
        $('[data-fill]').classList.remove('opacity-60');
        round.truth = measureTruth();
        // Start somewhere that is clearly not the answer.
        const max = limit();
        let start = max * (0.15 + Math.random() * 0.6);
        if (Math.abs(start - round.truth) / round.truth < 0.2) start = round.truth > max / 2 ? round.truth * 0.5 : Math.min(max, round.truth * 1.7);
        setSize(start);
        drawRuler(round.axis);
        ruler.style.opacity = '0.9';
        $('[data-chip]').classList.remove('hidden');
        lockButton.firstChild.textContent = 'LOCK ';
        updateStats();
        sfx.whoosh();
    }

    function lock() {
        if (!round || ended || shell.paused || shell.over) return;
        if (round.locked) {
            // A second press skips the wait.
            if (round.canSkip) {
                round.canSkip = false;
                timers.length = 0;
                startRound();
            }
            return;
        }
        round.truth = measureTruth() || round.truth;
        round.locked = true;
        drag = null;
        const off = Math.abs(round.size - round.truth) / round.truth;
        closest = closest === null ? off : Math.min(closest, off);
        const band = off <= BANDS.perfect ? 'perfect' : off <= BANDS.good ? 'good' : off <= BANDS.near ? 'near' : 'miss';
        const ghost = ghostBox.firstElementChild;
        ghost.classList.replace('opacity-0', 'opacity-100');
        ghost.querySelector('p').textContent = `${round.cls} = ${rem(round.truth)}`;
        ruler.style.opacity = '0.9';
        $('[data-chip]').classList.add('hidden');
        $('[data-drag]').classList.add('hidden');
        $('[data-fill]').classList.add('opacity-60');
        const you = $('[data-you]');
        you.textContent = `you ${rem(round.size)}`;
        you.classList.remove('hidden');
        const signed = `${round.size >= round.truth ? '+' : '−'}${(off * 100).toFixed(off < 0.1 ? 1 : 0)}%`;
        let gained = POINTS[band] || 0;
        let verdict;
        const { x, y } = fx.center(ghost);
        if (band === 'perfect') {
            perfects++;
            perfectRun++;
            gained += Math.min(100, (perfectRun - 1) * 25);
            verdict = '<span class="font-black text-neon-lime">PERFECT</span>';
            sfx.perfect();
            fx.burst(x, y, { count: 46, colors: ['#ffd24a', '#5ef2ff', '#ffffff', '#b6ff4a'] });
            fx.text(x, y - 34, `+${gained}`, '#b6ff4a', 30, 1);
            ghost.animate([{ boxShadow: '0 0 0 0 rgba(182,255,74,0.9)' }, { boxShadow: '0 0 0 22px rgba(182,255,74,0)' }], { duration: 600 });
        } else if (band === 'good') {
            perfectRun = 0;
            verdict = '<span class="font-black text-neon-gold">GOOD</span>';
            sfx.hit(3);
            fx.burst(x, y, { count: 22, colors: ['#ffd24a', '#ffffff'] });
            fx.text(x, y - 34, `+${gained}`, '#ffd24a', 28, 1);
        } else {
            perfectRun = 0;
            verdict = band === 'near' ? '<span class="font-black text-neon-violet">NEAR</span>' : '<span class="font-black text-neon-pink">WAY OFF</span>';
            sfx.miss();
            fx.shake(stage, band === 'near' ? 5 : 10);
        }
        if (band === 'near' || band === 'miss') {
            review.push({ q: `How big is ${round.cls}${round.base ? ` on a ${round.base} box` : ''}?`, a: round.cls, note: `${round.note} (${rem(round.truth)} here). You set ${rem(round.size)}, ${signed}.` });
        }
        score += gained;
        $('[data-result]').innerHTML = `${verdict} <span class="font-mono text-slate-400">${signed}</span> &nbsp;<span class="text-slate-200">${esc(round.note)}</span> <span class="text-slate-500">(${Math.round(round.truth)}px)</span>`;
        if (gained) shell.bump('score');
        shell.bump('best');
        updateStats();
        lockButton.firstChild.textContent = roundIndex + 1 >= rounds.length ? 'FINISH ' : 'NEXT ';
        after(0.5, () => {
            round.canSkip = true;
        });
        after(band === 'perfect' ? 2.2 : 3.2, startRound);
    }

    // ---- input
    const along = event => {
        const rect = stage.getBoundingClientRect();
        const px = event.clientX - rect.left - stage.clientLeft;
        const py = event.clientY - rect.top - stage.clientTop;
        return round.axis === 'x' ? px : round.axis === 'y' ? py : (px + py) / 2;
    };
    const onDown = event => {
        if (!round || round.locked || shell.paused || ended) return;
        event.preventDefault();
        const at = along(event);
        // Grabbing near the edge keeps the edge where it is; a tap elsewhere brings the edge to the finger.
        drag = { id: event.pointerId, offset: Math.abs(at - round.size) < 36 ? at - round.size : 0 };
        try {
            stage.setPointerCapture(event.pointerId);
        } catch { /* synthetic pointers cannot be captured */ }
        stage.classList.replace('cursor-grab', 'cursor-grabbing');
        $('[data-drag]').classList.add('hidden');
        setSize(at - drag.offset);
        sfx.click();
    };
    const onMove = event => {
        if (!drag || drag.id !== event.pointerId || shell.paused) return;
        setSize(along(event) - drag.offset);
    };
    const onUp = event => {
        if (!drag || drag.id !== event.pointerId) return;
        drag = null;
        stage.classList.replace('cursor-grabbing', 'cursor-grab');
    };
    const onKey = event => {
        if (!round || shell.paused || ended) return;
        const step = event.shiftKey ? 16 : 2;
        if (event.key === 'Enter' || event.code === 'Space') {
            event.preventDefault();
            lock();
        } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
            event.preventDefault();
            setSize(round.size + step);
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
            event.preventDefault();
            setSize(round.size - step);
        }
    };
    const onResize = () => {
        if (!round) return;
        drawRuler(round.axis);
        $('[data-frame]').textContent = ` · frame ${+(stage.clientWidth / 16).toFixed(1)} × ${+(stage.clientHeight / 16).toFixed(1)}rem`;
        if (!round.locked) setSize(round.size);
    };
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    lockButton.addEventListener('click', lock);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    api.test?.({
        round: () => (round && !ended ? { truth: round.truth, size: round.size, locked: round.locked, axis: round.axis } : null),
        set: setSize,
        lock
    });

    function finish() {
        if (ended) return;
        ended = true;
        const [one, two, three] = game.stars || STARS;
        const stars = score >= three ? 3 : score >= two ? 2 : score >= one ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Perfect (within 2%)', `${perfects} / ${rounds.length}`], ['Closest', closest === null ? '-' : `${(closest * 100).toFixed(1)}% off`], ['Star targets', `${one} / ${two} / ${three}`], ['Rule', 'n × 0.25rem']],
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
    startRound();
    api.loop(dt => {
        for (let index = timers.length - 1; index >= 0; index--) {
            timers[index].left -= dt;
            if (timers[index].left <= 0) timers.splice(index, 1)[0].fn();
        }
    });
    return done;
}

// Reads the true size, sets the box to it through the same function a drag calls, and locks.
export async function bot(hooks) {
    const round = hooks.round();
    if (!round || round.locked) return;
    if (Math.abs(round.size - round.truth) > 1) hooks.set(round.truth);
    else hooks.lock();
}
