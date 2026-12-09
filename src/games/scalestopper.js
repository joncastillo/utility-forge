// Scale Stopper: a shape cycles through one of Tailwind's scales. Press Space when it hits the target.
// Rounds switch between reading units, matching a sample by eye, and knowing a class by name.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';

const SPACING = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 56, 64, 72, 80, 96];
const SMALL = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16];
const rem = value => `${+value.toFixed(4)}rem <span class="text-slate-500">(${+(value * 16).toFixed(2)}px)</span>`;

const KINDS = {
    width: {
        title: 'width', steps: SPACING.map(n => [`w-${n}`, n / 4]), fmt: rem, ruler: 'x',
        stage: '<div class="flex h-full flex-col justify-center"><div data-subject class="h-12 rounded-lg bg-linear-to-r from-neon-cyan to-neon-violet shadow-[0_0_24px_rgba(94,242,255,0.5)]"></div></div>'
    },
    height: {
        title: 'height', steps: SPACING.filter(n => n <= 64).map(n => [`h-${n}`, n / 4]), fmt: rem, ruler: 'y',
        stage: '<div class="flex h-full items-end justify-center"><div data-subject class="w-16 rounded-t-lg bg-linear-to-t from-neon-violet to-neon-pink shadow-[0_0_24px_rgba(255,79,216,0.5)]"></div></div>'
    },
    padding: {
        title: 'padding', steps: SMALL.map(n => [`p-${n}`, n / 4]), fmt: rem, ruler: 'x',
        stage: '<div class="flex h-full items-center"><div data-subject class="rounded-xl bg-[repeating-linear-gradient(45deg,rgba(182,255,74,0.25)_0_6px,rgba(182,255,74,0.08)_6px_12px)] outline-2 outline-neon-lime/60"><div class="size-12 rounded-lg bg-neon-lime"></div></div></div>'
    },
    gap: {
        title: 'gap', steps: SMALL.map(n => [`gap-${n}`, n / 4]), fmt: rem, ruler: 'x',
        stage: '<div class="flex h-full items-center"><div data-subject class="flex"><div class="size-12 rounded-full bg-neon-cyan"></div><div class="size-12 rounded-full bg-neon-pink"></div></div></div>'
    },
    margin: {
        title: 'margin-left', steps: SPACING.filter(n => n <= 80).map(n => [`ml-${n}`, n / 4]), fmt: rem, ruler: 'x',
        stage: '<div class="flex h-full items-center border-l-4 border-neon-gold"><div data-subject class="size-12 rounded-lg bg-neon-gold shadow-[0_0_20px_rgba(255,210,74,0.6)]"></div></div>'
    },
    text: {
        title: 'font-size',
        steps: [['text-xs', 0.75], ['text-sm', 0.875], ['text-base', 1], ['text-lg', 1.125], ['text-xl', 1.25], ['text-2xl', 1.5], ['text-3xl', 1.875], ['text-4xl', 2.25], ['text-5xl', 3], ['text-6xl', 3.75], ['text-7xl', 4.5], ['text-8xl', 6]],
        fmt: rem, stage: '<div class="flex h-full items-center"><span data-subject class="font-black leading-none text-white">Aa</span></div>'
    },
    weight: {
        title: 'font-weight',
        steps: [['font-thin', 100], ['font-extralight', 200], ['font-light', 300], ['font-normal', 400], ['font-medium', 500], ['font-semibold', 600], ['font-bold', 700], ['font-extrabold', 800], ['font-black', 900]],
        fmt: value => `${value}`, stage: '<div class="flex h-full items-center"><span data-subject class="text-6xl text-white">Weight</span></div>'
    },
    tracking: {
        title: 'letter-spacing',
        steps: [['tracking-tighter', -0.05], ['tracking-tight', -0.025], ['tracking-normal', 0], ['tracking-wide', 0.025], ['tracking-wider', 0.05], ['tracking-widest', 0.1]],
        fmt: value => `${value}em`, stage: '<div class="flex h-full items-center"><span data-subject class="text-5xl font-bold text-white uppercase">Spacing</span></div>'
    },
    leading: {
        title: 'line-height',
        steps: [['leading-none', 1], ['leading-tight', 1.25], ['leading-snug', 1.375], ['leading-normal', 1.5], ['leading-relaxed', 1.625], ['leading-loose', 2]],
        fmt: value => `${value}`, stage: '<div class="flex h-full items-center"><p data-subject class="w-72 bg-[linear-gradient(transparent_calc(100%-1px),rgba(94,242,255,0.4)_0)] bg-[length:100%_1lh] text-xl text-white">Lines of text share out the space between them.</p></div>'
    },
    radius: {
        title: 'border-radius',
        steps: [['rounded-none', 0], ['rounded-xs', 0.125], ['rounded-sm', 0.25], ['rounded-md', 0.375], ['rounded-lg', 0.5], ['rounded-xl', 0.75], ['rounded-2xl', 1], ['rounded-3xl', 1.5], ['rounded-4xl', 2], ['rounded-full', Infinity]],
        fmt: value => (value === Infinity ? 'fully round' : rem(value)),
        stage: '<div class="flex h-full items-center"><div data-subject class="size-36 bg-linear-to-br from-neon-pink to-neon-violet shadow-[0_0_30px_rgba(255,79,216,0.4)]"></div></div>'
    },
    opacity: {
        title: 'opacity', steps: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].map(n => [`opacity-${n}`, n / 100]), fmt: value => `${value}`,
        stage: '<div class="flex h-full items-center"><div data-subject class="size-36 rounded-3xl bg-neon-cyan shadow-[0_0_40px_rgba(94,242,255,0.6)]"></div></div>'
    },
    blur: {
        title: 'filter: blur', steps: [['blur-none', 0], ['blur-xs', 4], ['blur-sm', 8], ['blur-md', 12], ['blur-lg', 16], ['blur-xl', 24], ['blur-2xl', 40]], fmt: value => `blur(${value}px)`,
        stage: '<div class="flex h-full items-center"><div data-subject class="grid size-36 place-items-center rounded-full bg-neon-gold text-6xl font-black text-void-950">&#9733;</div></div>'
    },
    rotate: {
        title: 'rotate', steps: [0, 1, 2, 3, 6, 12, 45, 90, 180].map(n => [`rotate-${n}`, n]), fmt: value => `${value}deg`,
        stage: '<div class="flex h-full items-center"><div data-subject class="flex h-10 w-40 items-center justify-end rounded-full bg-linear-to-r from-transparent to-neon-lime pr-2 text-2xl font-black text-void-950">&#10148;</div></div>'
    },
    scale: {
        title: 'scale', steps: [0, 50, 75, 90, 95, 100, 105, 110, 125, 150].map(n => [`scale-${n}`, n]), fmt: value => `${value}%`,
        stage: '<div class="flex h-full items-center"><div data-subject class="size-24 rounded-2xl bg-neon-violet shadow-[0_0_30px_rgba(164,139,255,0.6)]"></div></div>'
    }
};

const MODES = ['read', 'read', 'match', 'read', 'name', 'match', 'read', 'name', 'match', 'name'];
const MODE_TEXT = {
    read: 'The class shows on the shape. Stop when it is the one with this value.',
    match: 'Labels hidden. Stop when it looks like the sample.',
    name: 'Labels hidden. Stop when it is this class.'
};

export default async function scalestopper(shell, game, api) {
    const kinds = game.kinds.map(name => ({ name, ...KINDS[name] }));
    shell.body.innerHTML = `
<div class="relative flex h-full flex-col bg-[radial-gradient(ellipse_at_bottom,#1b1a52,#04040c_70%)]">
  <div class="px-6 pt-5 text-center">
    <p data-round class="text-xs font-bold tracking-[0.3em] text-slate-400 uppercase"></p>
    <h3 data-target class="mt-1 text-3xl font-black"></h3>
    <p data-mode class="mt-1 text-sm text-slate-400"></p>
  </div>
  <div class="grid min-h-0 flex-1 grid-cols-[1fr_auto] items-center gap-8 px-10 py-6">
    <div class="relative h-full min-h-64 rounded-3xl border border-white/10 bg-black/30 p-8">
      <div data-stage class="relative h-full"></div>
      <div data-ruler class="pointer-events-none absolute inset-8"></div>
      <p data-label class="absolute top-4 right-5 rounded-lg bg-white/10 px-3 py-1 font-mono text-xl font-bold text-neon-cyan"></p>
    </div>
    <div data-sample-box class="hidden w-72 self-stretch rounded-3xl border border-neon-gold/40 bg-black/30 p-6">
      <p class="mb-2 text-xs font-bold tracking-widest text-neon-gold uppercase">Sample</p>
      <div data-sample class="relative h-[calc(100%-1.5rem)]"></div>
    </div>
  </div>
  <div class="border-t border-white/10 bg-void-900/95 px-5 py-4 text-center">
    <button data-stop class="rounded-2xl bg-neon-pink px-10 py-3 text-xl font-black text-void-950 shadow-[0_0_30px_rgba(255,79,216,0.5)] hover:brightness-110 active:scale-95">STOP <kbd class="ml-2 rounded bg-black/20 px-2 text-sm">Space</kbd></button>
    <p data-result class="mt-2 h-6 font-mono text-sm"></p>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const { holder } = await precompile(kinds.flatMap(kind => kind.steps.map(step => step[0])));

    let score = 0;
    let perfects = 0;
    let streak = 0;
    let roundIndex = 0;
    let round = null;
    const review = [];
    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('round', `${Math.min(roundIndex + 1, MODES.length)}/${MODES.length}`);
        shell.stat('perfect', `${perfects}`);
    };
    updateStats();

    function drawRuler(kind) {
        const ruler = $('[data-ruler]');
        if (!kind.ruler) {
            ruler.innerHTML = '';
            return;
        }
        const size = kind.ruler === 'x' ? ruler.clientWidth : ruler.clientHeight;
        const ticks = [];
        for (let px = 0, n = 0; px <= size; px += 16, n++) {
            const major = n % 4 === 0;
            ticks.push(kind.ruler === 'x'
                ? `<div class="absolute bottom-0 w-px ${major ? 'h-4 bg-white/50' : 'h-2 bg-white/20'}" style="left:${px}px">${major ? `<span class="absolute top-5 -translate-x-1/2 font-mono text-xs text-slate-400">${n}rem</span>` : ''}</div>`
                : `<div class="absolute right-0 h-px ${major ? 'w-4 bg-white/50' : 'w-2 bg-white/20'}" style="bottom:${px}px">${major ? `<span class="absolute -top-2 right-5 font-mono text-xs text-slate-400">${n}rem</span>` : ''}</div>`);
        }
        ruler.innerHTML = ticks.join('');
    }

    function startRound() {
        const mode = MODES[roundIndex];
        const kind = kinds[roundIndex % kinds.length];
        const usable = kind.steps.length;
        let targetIndex = Math.floor(Math.random() * (usable - 2)) + 1;
        if (kind.steps[targetIndex][0] === round?.target) targetIndex = (targetIndex + 3) % usable;
        const [targetClass, targetValue] = kind.steps[targetIndex];
        $('[data-stage]').innerHTML = kind.stage;
        const subject = $('[data-subject]');
        subject.dataset.base = subject.className;
        $('[data-round]').textContent = `Round ${roundIndex + 1} · ${kind.title}`;
        $('[data-target]').innerHTML = mode === 'read'
            ? `Stop at <span class="text-neon-cyan">${kind.title}: ${kind.fmt(targetValue)}</span>`
            : mode === 'name' ? `Stop at <code class="text-neon-cyan">${targetClass}</code>` : 'Match the <span class="text-neon-gold">sample</span>';
        $('[data-mode]').textContent = MODE_TEXT[mode];
        $('[data-sample-box]').classList.toggle('hidden', mode !== 'match');
        if (mode === 'match') {
            $('[data-sample]').innerHTML = kind.stage;
            const sample = $('[data-sample] [data-subject]');
            sample.className = `${sample.className} ${targetClass}`;
        }
        $('[data-label]').classList.toggle('hidden', mode !== 'read');
        $('[data-result]').innerHTML = '';
        drawRuler(kind);
        // Steps per second: every round is quicker. A tap on glass lands later than a key press, so touch runs 15% slower.
        const speed = ((game.speed || 3.2) + roundIndex * 0.45) * (matchMedia('(pointer: coarse)').matches ? 0.85 : 1);
        round = { kind, mode, target: targetClass, targetIndex, subject, position: 0, direction: 1, speed, index: -1, stopped: false };
        render();
        updateStats();
    }

    function render() {
        const index = Math.round(round.position);
        if (index === round.index) return;
        round.index = index;
        const [className] = round.kind.steps[index];
        round.subject.className = `${round.subject.dataset.base} ${className}`;
        $('[data-label]').textContent = className;
        if (round.mode === 'read') sfx.step();
    }

    function stop() {
        if (!round || round.stopped || shell.paused || shell.over) return;
        round.stopped = true;
        const off = Math.abs(round.index - round.targetIndex);
        const [stoppedClass, stoppedValue] = round.kind.steps[round.index];
        const [, targetValue] = round.kind.steps[round.targetIndex];
        let gained = 0;
        let verdict;
        if (off === 0) {
            streak++;
            perfects++;
            gained = 300 + streak * 40;
            verdict = '<span class="font-black text-neon-lime">PERFECT</span>';
            sfx.perfect();
            const { x, y } = fx.center(round.subject);
            fx.burst(x, y, { count: 50, colors: ['#b6ff4a', '#5ef2ff', '#ffffff'] });
            fx.text(x, y - 40, 'PERFECT', '#b6ff4a', 40, 1.1);
        } else if (off === 1) {
            streak = 0;
            gained = 120;
            verdict = '<span class="font-black text-neon-gold">CLOSE</span>';
            sfx.hit(2);
        } else {
            streak = 0;
            gained = off === 2 ? 40 : 0;
            verdict = '<span class="font-black text-neon-pink">MISS</span>';
            sfx.miss();
            fx.shake($('[data-stage]').parentElement, 8);
        }
        if (off > 0) review.push({ q: `${round.kind.title}: ${round.kind.fmt(targetValue).replace(/<[^>]+>/g, '')}`, a: round.target, note: `You stopped at ${stoppedClass} (${round.kind.fmt(stoppedValue).replace(/<[^>]+>/g, '')})` });
        score += gained;
        $('[data-label]').classList.remove('hidden');
        $('[data-label]').textContent = stoppedClass;
        $('[data-result]').innerHTML = `${verdict} &nbsp; <span class="text-slate-400">you: <b class="text-white">${esc(stoppedClass)}</b> &middot; target: <b class="text-neon-cyan">${esc(round.target)}</b></span> &nbsp; +${gained}`;
        shell.bump('score');
        updateStats();
        setTimeout(() => {
            if (shell.over) return;
            roundIndex++;
            if (roundIndex >= MODES.length) finish();
            else startRound();
        }, 1500);
    }

    const onKey = event => {
        if (event.code === 'Space' || event.key === 'Enter') {
            event.preventDefault();
            stop();
        }
    };
    document.addEventListener('keydown', onKey);
    $('[data-stop]').addEventListener('click', stop);

    api.test?.({ round: () => round && !round.stopped ? { index: round.index, target: round.targetIndex } : null, stop });

    let finished = null;
    const done = new Promise(resolve => {
        finished = resolve;
    });

    await shell.countdown();
    startRound();

    api.loop(dt => {
        if (!round || round.stopped) return;
        const last = round.kind.steps.length - 1;
        round.position += round.direction * round.speed * dt;
        if (round.position >= last) {
            round.position = last;
            round.direction = -1;
        } else if (round.position <= 0) {
            round.position = 0;
            round.direction = 1;
        }
        render();
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        document.removeEventListener('keydown', onKey);
        holder.remove();
        const [one, two, three] = game.stars;
        const stars = score >= three ? 3 : score >= two ? 2 : score >= one ? 1 : 0;
        finished({ won: stars > 0, score, stars, lines: [['Perfect stops', `${perfects} / ${MODES.length}`], ['Star targets', `${one} / ${two} / ${three}`], ['Scales', kinds.map(kind => kind.title).join(', ')], ['Rounds', `${MODES.length}`]], review });
    }
    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
        holder.remove();
    };
    return done;
}

