// The Boss Walks In: a lineup in a back room, and one class with a variant (odd:, peer-checked:, has-checked:, *:)
// that is about to be applied. Tap everyone the class will actually reach, then make the call. The class then goes
// on the real elements and the browser decides who turns: each person's background is read before and after.
// A variant is a selector, and this is the one skill the variants need: knowing which elements it selects.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, compiled } from '../core/tw.js';
import { POOLS, QUIPS } from '../../data/bows.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'streak', label: 'Streak' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 3;
const pick = list => list[Math.floor(Math.random() * list.length)];

export default async function bows(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const rounds = POOLS.map(pick);

    shell.body.innerHTML = `
<div class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-2.5 pb-3 text-center backdrop-blur">
    <p data-round class="text-left font-mono text-xs font-bold text-slate-400"></p>
    <code data-cls class="mt-1 block font-mono text-xl font-black text-white drop-shadow-[0_0_16px_rgba(255,79,216,0.5)] sm:text-3xl"></code>
    <p data-say class="mt-1.5 flex min-h-10 items-center justify-center text-sm leading-snug text-slate-200"></p>
    <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"><div data-light class="h-full w-full origin-left rounded-full bg-neon-pink shadow-[0_0_14px_rgba(255,79,216,0.9)]"></div></div>
  </div>
  <div class="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-black/55 ring-1 ring-white/15">
    <span class="absolute top-2 left-2 z-10 rounded-md bg-black/70 px-2 py-0.5 text-xs font-bold tracking-wide text-white/90">BOSS DUCK&rsquo;S BACK ROOM · tap who turns red</span>
    <div data-stage class="grid min-h-0 flex-1 place-items-center p-3 pt-10"></div>
    <p data-info class="flex min-h-20 items-center border-t border-white/10 bg-void-900/70 px-4 py-2 text-sm leading-snug text-slate-200"></p>
  </div>
  <button data-call class="flex h-14 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-neon-pink font-display text-lg font-black tracking-wide text-void-950 outline-0 transition-transform duration-100 active:scale-[0.97] disabled:opacity-40"><span data-call-text></span> <kbd class="rounded bg-black/20 px-1.5 text-xs">Enter</kbd></button>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const stage = $('[data-stage]');
    const infoEl = $('[data-info]');
    const light = $('[data-light]');
    const callButton = $('[data-call]');
    const { holder } = await precompile([...new Set(POOLS.flat().flatMap(spec => [spec.cls, ...[...spec.html.matchAll(/class="([^"]*)"/g)].flatMap(found => found[1].split(/\s+/).filter(token => token && token !== '{c}'))]))]);

    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let lives = LIVES;
    let right = 0;
    let roundIndex = -1;
    let round = null;
    let people = [];
    let chosen = new Set();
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
    function draw() {
        people.forEach((person, index) => {
            person.style.outline = chosen.has(index) ? '3px solid #5ef2ff' : '';
            person.style.outlineOffset = chosen.has(index) ? '2px' : '';
        });
        $('[data-call-text]').textContent = chosen.size ? `CALL IT: ${chosen.size} ${chosen.size === 1 ? 'TURNS' : 'TURN'}` : 'CALL IT: NOBODY TURNS';
    }

    // Who the class reaches, decided by the browser: the stage is drawn once more, unseen, with the class on.
    async function truth() {
        const probe = document.createElement('div');
        probe.className = 'pointer-events-none invisible absolute inset-0 grid place-items-center p-3 pt-10';
        probe.innerHTML = round.html.replaceAll('{c}', round.cls);
        stage.append(probe);
        await compiled([round.cls]);
        const colors = node => getComputedStyle(node).backgroundColor;
        const before = people.map(colors);
        const hit = [...probe.querySelectorAll('[data-m]')].map((node, index) => colors(node) !== before[index]);
        probe.remove();
        return hit;
    }

    async function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= rounds.length || lives <= 0) return finish();
        const spec = rounds[roundIndex];
        round = { ...spec, done: true };
        chosen = new Set();
        $('[data-round]').textContent = `House rule ${roundIndex + 1}/${rounds.length}`;
        $('[data-cls]').textContent = spec.cls;
        $('[data-say]').textContent = spec.say;
        stage.innerHTML = spec.html.replaceAll('{c}', '');
        people = [...stage.querySelectorAll('[data-m]')];
        round.hit = await truth();
        if (ended || shell.destroyed) return;
        round.total = spec.time + (firstPlay ? 8 : 0);
        round.left = round.total;
        round.done = false;
        callButton.disabled = false;
        info('Tap everyone this class will turn red. It may be nobody.');
        draw();
        updateStats();
        sfx.whoosh();
    }

    function toggle(index) {
        if (!live() || !people[index]) return;
        if (chosen.has(index)) chosen.delete(index);
        else chosen.add(index);
        sfx.click();
        draw();
    }

    function call(late = false) {
        if (!round || round.done || ended || (shell.paused && !late)) return;
        round.done = true;
        callButton.disabled = true;
        // The class goes on for real.
        const selected = new Set(chosen);
        stage.innerHTML = round.html.replaceAll('{c}', round.cls);
        people = [...stage.querySelectorAll('[data-m]')];
        const ok = !late && round.hit.every((hit, index) => hit === selected.has(index));
        people.forEach((person, index) => {
            const hit = round.hit[index];
            const picked = selected.has(index);
            if (hit) person.animate([{ transform: 'none' }, { transform: 'rotate(14deg) translateY(4px)' }, { transform: 'none' }], { duration: 700, delay: index * 60, easing: 'ease-in-out' });
            if (hit !== picked) {
                person.style.outline = '3px dashed #ffd24a';
                person.style.outlineOffset = '2px';
            }
        });
        const count = round.hit.filter(Boolean).length;
        if (ok) {
            streak++;
            bestStreak = Math.max(bestStreak, streak);
            right++;
            const gained = Math.round(150 + 100 * Math.max(0, round.left / round.total)) + Math.min(streak - 1, 5) * 30;
            score += gained;
            const { x, y } = fx.center(stage);
            fx.burst(x, y, { count: 34, colors: ['#ff4fd8', '#ffd24a', '#ffffff'] });
            fx.text(x, y - 40, `+${gained}`, '#b6ff4a', 28, 0.9);
            sfx.hit(Math.min(streak, 7));
            shell.bump('score');
            info(`<b class="text-neon-lime">Right: ${count} turned.</b> ${esc(round.why)} <span class="text-slate-500">${esc(pick(QUIPS.right))}</span>`);
        } else {
            streak = 0;
            lives--;
            sfx.hurt();
            fx.shake(stage, 9);
            shell.bump('lives');
            const spots = list => list.map((hit, index) => (hit ? index + 1 : 0)).filter(Boolean).join(', ') || 'nobody';
            review.push({ q: `Who does ${round.cls} reach? ${round.say}`, a: `person ${spots(round.hit)}`.replace('person nobody', 'nobody'), note: `You called ${spots(people.map((_, index) => selected.has(index)))}. ${round.why}` });
            info(`<b class="text-neon-pink">${late ? 'Too slow.' : 'Wrong call.'}</b> ${esc(round.why)} <span class="text-neon-gold">Dashed: where you were off.</span>`);
        }
        updateStats();
        after(ok ? 2.8 : 5, nextRound);
    }

    const onStage = event => {
        // The innermost person under the finger: a bodyguard inside the booth is his own tap.
        const person = event.target.closest('[data-m]');
        if (person) toggle(people.indexOf(person));
    };
    const onCall = event => {
        event.preventDefault();
        call();
    };
    const onKey = event => {
        if (!live()) return;
        if (/^[1-9]$/.test(event.key)) toggle(Number(event.key) - 1);
        else if (event.key === 'Enter') call();
        else return;
        event.preventDefault();
    };
    stage.addEventListener('click', onStage);
    callButton.addEventListener('click', onCall);
    document.addEventListener('keydown', onKey);

    api.test?.({ state: () => (live() ? { hit: round.hit, chosen: [...chosen] } : null), toggle, call: () => call() });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && right >= rounds.length - 1 ? 3 : survived ? 2 : right >= 4 ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Right calls', `${right} / ${rounds.length}`], ['Best streak', `${bestStreak}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Stars', `finish: 2 · ${rounds.length - 1} right: 3`]],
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
    draw();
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
        if (round.left <= 0) call(true);
    });
    return done;
}

// Taps exactly the people the browser says the class reaches, then calls it.
export async function bot(hooks) {
    const state = hooks.state();
    if (!state) return;
    state.hit.forEach((hit, index) => {
        if (hit !== state.chosen.includes(index)) hooks.toggle(index);
    });
    hooks.call();
}
