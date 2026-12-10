// Pin the Daruma: a WANTED poster of Boss Duck on a wall, and a Daruma-san sticker about to go on with position
// classes. Four dashed outlines, A to D, show where it might land; tap the letter of the real one.
// Every outline is measured from a real element with those classes, so the near misses are true near misses:
// the same classes without the translate, or with the poster's `relative` taken away.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, tokensOf } from '../core/tw.js';
import { ROUNDS, QUIPS } from '../../data/pin.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const LETTERS = ['A', 'B', 'C', 'D'];
const STICKER = 'size-10';
const TAPE = 'min-h-10 min-w-10';
const pick = list => list[Math.floor(Math.random() * list.length)];
const shuffle = list => list.map(item => [Math.random(), item]).sort((a, b) => a[0] - b[0]).map(pair => pair[1]);

export default async function pin(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-2.5 pb-3 backdrop-blur">
    <div class="flex items-center justify-between gap-2 text-xs font-bold"><span data-round class="font-mono text-slate-400"></span><span class="text-neon-pink">where does the sticker land?</span></div>
    <pre data-code class="mt-2 overflow-hidden rounded-xl bg-black/50 p-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-300 sm:text-sm"></pre>
    <div class="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div data-light class="h-full w-full origin-left rounded-full bg-neon-pink shadow-[0_0_14px_rgba(255,79,216,0.9)]"></div></div>
  </div>
  <div class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-black/55 ring-1 ring-white/15">
    <div class="grid min-h-0 flex-1 place-items-center p-3">
      <div data-wall class="relative grid h-64 w-full max-w-sm place-items-center rounded-xl bg-[repeating-linear-gradient(0deg,#3a2a24_0_22px,#33241f_22px_24px)] shadow-[inset_0_0_30px_rgba(0,0,0,0.7)]">
        <span class="absolute bottom-1 left-2 font-mono text-xs font-bold text-white/50">the wall</span>
        <div data-poster class="h-32 w-36 rounded-md bg-amber-100 text-center shadow-[0_6px_16px_rgba(0,0,0,0.6)]">
          <p class="pt-1 font-display text-sm leading-none font-black tracking-widest text-red-800">WANTED</p>
          <img src="/art/cameo-duck.webp" alt="" draggable="false" class="mx-auto size-20 object-contain">
          <p class="text-xs leading-none font-bold text-amber-900">for inline styles</p>
        </div>
        <div data-ghosts class="pointer-events-none absolute inset-0"></div>
      </div>
    </div>
    <p data-info class="flex min-h-20 items-center border-t border-white/10 bg-void-900/70 px-4 py-2 text-sm leading-snug text-slate-200"></p>
  </div>
  <div data-keys class="grid shrink-0 grid-cols-4 gap-2">
    ${LETTERS.map((letter, index) => `<button data-pick="${index}" class="h-14 rounded-2xl bg-neon-pink font-display text-2xl font-black text-void-950 outline-0 transition-transform duration-100 active:scale-95 disabled:opacity-40">${letter}</button>`).join('')}
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const wall = $('[data-wall]');
    const poster = $('[data-poster]');
    const ghosts = $('[data-ghosts]');
    const infoEl = $('[data-info]');
    const light = $('[data-light]');
    const buttons = [...shell.body.querySelectorAll('[data-pick]')];
    const { holder } = await precompile([...new Set(['absolute', 'relative', ...tokensOf(STICKER), ...tokensOf(TAPE), ...ROUNDS.flatMap(spec => [spec.cls, ...spec.wrong.map(option => option.cls)].flatMap(tokensOf))])]);

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let right = 0;
    let roundIndex = -1;
    let round = null;
    let ended = false;
    let finished = null;
    const review = [];
    const timers = [];
    const after = (seconds, fn) => timers.push({ left: seconds, fn });
    const live = () => round && !round.done && !ended && !shell.paused && !shell.over;
    const info = html => {
        infoEl.innerHTML = `<span>${html}</span>`;
    };

    function updateStats() {
        shell.stat('score', score.toLocaleString());
        shell.stat('streak', `${streak}`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
    }

    // Where a sticker with these classes really lands, as a box inside the wall.
    function land(option, spec) {
        const rel = option.rel ?? spec.rel ?? true;
        poster.classList.toggle('relative', rel);
        const probe = document.createElement('div');
        probe.className = `absolute ${spec.tape ? TAPE : STICKER} ${option.cls}`;
        poster.append(probe);
        const box = probe.getBoundingClientRect();
        const frame = wall.getBoundingClientRect();
        probe.remove();
        return { x: box.left - frame.left, y: box.top - frame.top, w: box.width, h: box.height };
    }

    function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= ROUNDS.length || lives <= 0) return finish();
        const spec = ROUNDS[roundIndex];
        const options = shuffle([{ cls: spec.cls, rel: spec.rel, real: true }, ...spec.wrong]);
        round = { spec, done: false, options, truth: options.findIndex(option => option.real), total: spec.time + (firstPlay ? 8 : 0) };
        round.left = round.total;
        const boxes = options.map(option => land(option, spec));
        poster.classList.toggle('relative', spec.rel ?? true);
        ghosts.innerHTML = boxes.map((box, index) => `<div data-ghost="${index}" class="absolute grid place-items-center rounded-md border-2 border-dashed border-white bg-black/45 font-display text-lg font-black text-white" style="left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px">${LETTERS[index]}</div>`).join('');
        const rel = spec.rel ?? true;
        $('[data-round]').textContent = `Sticker ${roundIndex + 1}/${ROUNDS.length}`;
        $('[data-code]').innerHTML = `&lt;div class="wall relative"&gt;\n  &lt;div class="poster${rel ? ' <b class="text-neon-cyan">relative</b>' : ''}"&gt;${rel ? '' : '   <span class="text-neon-pink">&larr; no relative</span>'}\n    &lt;${spec.tape ? 'tape' : 'sticker'} class="absolute <b class="text-neon-gold">${esc(spec.cls)}</b>" /&gt;`;
        info(roundIndex === 0 ? 'Four outlines, one real. Read the classes and tap the letter where the sticker will land.' : spec.tape ? 'This one is a strip of tape: it has no width or height of its own.' : 'Which outline is the real one?');
        buttons.forEach(button => {
            button.disabled = false;
            button.className = button.className.replace(/bg-neon-lime|bg-white\/15/, 'bg-neon-pink');
        });
        updateStats();
        sfx.whoosh();
    }

    function answer(index, late = false) {
        if (!round || round.done || ended || (shell.paused && !late)) return;
        round.done = true;
        const { spec, truth } = round;
        const ok = !late && index === truth;
        const real = ghosts.children[truth];
        // The sticker goes on for real, where the browser puts it.
        const box = land(round.options[truth], spec);
        poster.classList.toggle('relative', spec.rel ?? true);
        [...ghosts.children].forEach((ghost, at) => {
            ghost.style.opacity = at === truth ? '1' : at === index ? '0.9' : '0.25';
            if (at === index && !ok) ghost.style.borderColor = '#ff4fd8';
        });
        real.style.borderColor = '#b6ff4a';
        real.style.borderStyle = 'solid';
        real.style.background = spec.tape ? 'repeating-linear-gradient(135deg,#ffd24a 0 10px,#1b1b3a 10px 20px)' : 'transparent';
        real.innerHTML = spec.tape ? '' : `<img src="/art/cameo-daruma.webp" alt="" class="size-full object-contain" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.7))">`;
        real.animate([{ transform: 'scale(2.2) rotate(-25deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,1.5,.4,1)' });
        buttons.forEach((button, at) => {
            button.disabled = true;
            if (at === truth) button.className = button.className.replace('bg-neon-pink', 'bg-neon-lime');
            else button.className = button.className.replace('bg-neon-pink', 'bg-white/15');
        });
        const frame = wall.getBoundingClientRect();
        const x = frame.left + box.x + box.w / 2;
        const y = frame.top + box.y + box.h / 2;
        if (ok) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            right++;
            const gained = Math.round(120 + 80 * Math.max(0, round.left / round.total)) + Math.min(streak - 1, 6) * 20;
            score += gained;
            fx.burst(x, y, { count: 28, colors: ['#ff4fd8', '#ffd24a', '#ffffff'] });
            fx.text(x, y - 34, `+${gained}`, '#b6ff4a', 26, 0.9);
            sfx.hit(Math.min(streak, 7));
            shell.bump('score');
            info(`<b class="text-neon-lime">Right.</b> ${esc(spec.why)} <span class="text-slate-500">${esc(pick(QUIPS.right))}</span>`);
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(wall, 9);
            shell.bump('lives');
            review.push({ q: `absolute ${spec.cls}${(spec.rel ?? true) ? '' : ' (poster has no relative)'}: where does it land?`, a: spec.cls, note: `${late ? 'No answer in time.' : `You picked the outline for ${round.options[index].cls}${round.options[index].rel ? ' with a relative poster' : ''}.`} ${spec.why}` });
            info(`<b class="text-neon-pink">${late ? 'Too slow.' : `Not ${LETTERS[index]}.`}</b> It was ${LETTERS[truth]}. ${esc(spec.why)}`);
        }
        updateStats();
        after(ok ? 2.8 : 5.5, nextRound);
    }

    const onClick = event => {
        const button = event.target.closest('[data-pick]');
        if (button && live()) answer(Number(button.dataset.pick));
    };
    const onKey = event => {
        const index = LETTERS.indexOf(event.key.toUpperCase());
        const number = '1234'.indexOf(event.key);
        if (!live() || (index === -1 && number === -1) || event.key === '') return;
        event.preventDefault();
        answer(index !== -1 ? index : number);
    };
    shell.body.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);

    api.test?.({ state: () => (live() ? { truth: round.truth } : null), pick: index => answer(index) });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && right >= ROUNDS.length - 1 ? 3 : survived ? 2 : right >= Math.ceil(ROUNDS.length * 0.5) ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Stickers placed', `${right} / ${ROUNDS.length}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Rule', 'absolute looks for the nearest positioned parent'], ['Stars', `finish: 2 · ${ROUNDS.length - 1} right: 3`]],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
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
        const part = Math.max(0, round.left / round.total);
        light.style.transform = `scaleX(${part})`;
        if (round.left <= 0) answer(-1, true);
    });
    return done;
}

// Picks the outline that was measured from the real classes.
export async function bot(hooks) {
    const state = hooks.state();
    if (state) hooks.pick(state.truth);
}
