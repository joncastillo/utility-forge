// Class Invaders: enemies carry CSS or a request in words. Type a class that does the same and press
// Enter to fire. Speed and accuracy both score.
import { PACKS } from '../../data/invaders.js';
import { h, esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { createRain } from '../core/rain.js';
import { sameEffect, measure, describe, propsInCss, tokensOf, PROPS } from '../core/tw.js';

const WAVES = [
    { count: 6, fall: 17, every: 3.3, alive: 3 },
    { count: 7, fall: 14, every: 2.8, alive: 4 },
    { count: 8, fall: 11.5, every: 2.3, alive: 4 }
];
const BOSS_LINES = 4;
const isCss = prompt => /^[a-z-]+\s*:/.test(prompt);

function shuffle(list) {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
}

function masked(answer) {
    return answer.split('').map((char, index) => (index === 0 || /[-:/[\]().]/.test(char) || index % 3 === 0 ? char : '_')).join('');
}

function promptHtml(q) {
    if (!isCss(q)) return `<span class="text-slate-100">&ldquo;${esc(q)}&rdquo;</span>`;
    return q.split(';').map(part => part.trim()).filter(Boolean).map(part => {
        const [name, ...rest] = part.split(':');
        return `<span class="text-neon-pink">${esc(name.trim())}</span><span class="text-slate-500">:</span> <span class="text-neon-lime">${esc(rest.join(':').trim())}</span><span class="text-slate-500">;</span>`;
    }).join('<br>');
}

export default async function invaders(shell, game, api) {
    const pack = PACKS[game.pack];
    const learning = !api.stars(game.id);
    // Typing on a phone keyboard is much slower than on real keys: everything falls slower and arrives further apart.
    const pace = matchMedia('(pointer: coarse)').matches ? 1.8 : 1;
    const props = ([q, , explicit]) => (explicit || (isCss(q) ? propsInCss(q).filter(prop => PROPS.includes(prop)) : null));

    shell.body.innerHTML = `
<div data-sky class="absolute inset-0 overflow-hidden bg-void-950">
  <div class="pointer-events-none absolute inset-0 bg-linear-to-b from-void-950/50 via-transparent to-void-950/60"></div>
  <div data-arena class="absolute inset-x-0 top-0 bottom-36"></div>
  <div class="absolute inset-x-0 bottom-36 h-px bg-linear-to-r from-transparent via-neon-pink to-transparent opacity-70 shadow-[0_0_12px_2px_rgba(255,79,216,0.5)]"></div>
  <p class="absolute bottom-37 left-4 text-xs font-bold tracking-[0.3em] text-neon-pink/80 uppercase">Shield line</p>
  <div data-cannon class="absolute bottom-20 left-1/2 -translate-x-1/2">
    <img src="/art/sprite-turret.webp" alt="" draggable="false" class="invader-sprite h-32 w-32 max-w-none drop-shadow-[0_0_18px_rgba(94,242,255,0.6)]">
  </div>
  <div data-wave class="pointer-events-none absolute inset-x-0 top-1/3 text-center"></div>
  <div class="absolute inset-x-0 bottom-0 flex items-center gap-4 border-t border-white/10 bg-void-900/90 px-5 py-4 backdrop-blur">
    <label class="flex flex-1 items-center gap-3 rounded-2xl border-2 border-neon-cyan/40 bg-black/50 px-4 py-2 focus-within:border-neon-cyan focus-within:shadow-[0_0_24px_rgba(94,242,255,0.25)]">
      <span class="font-mono text-2xl font-black text-neon-cyan">&gt;</span>
      <input data-input class="w-full bg-transparent font-mono text-2xl text-white outline-none placeholder:text-slate-600" placeholder="type a class, press Enter to fire" spellcheck="false" autocomplete="off" autocapitalize="off">
    </label>
    <div class="hidden w-96 lg:block">
      <p class="text-[10px] font-bold tracking-widest text-slate-500 uppercase">Last shot <span class="normal-case tracking-normal">&middot; Tab reveals the nearest answer</span></p>
      <p data-last class="truncate font-mono text-sm text-slate-300">&nbsp;</p>
    </div>
  </div>
</div>`;
    const arena = shell.body.querySelector('[data-arena]');
    const input = shell.body.querySelector('[data-input]');
    const cannon = shell.body.querySelector('[data-cannon]');
    // The sky over the district: a storm plate with live rain.
    const sky = createRain(shell.body.querySelector('[data-sky]'), { url: `/art/game-invaders${innerWidth / innerHeight < 0.9 ? '-tall' : ''}.webp`, drops: 0.2, rain: 1.2 });
    shell.onCleanup = () => sky.destroy();
    // The enemies are 8-frame Blender sprite sheets shown as CSS backgrounds; fetch them before the first spawn.
    for (const name of ['drone', 'boss']) new Image().src = `/art/sprite-${name}-sheet.webp`;
    const lastShot = shell.body.querySelector('[data-last]');
    const banner = shell.body.querySelector('[data-wave]');

    const deck = shuffle(pack.entries);
    let deckIndex = 0;
    const draw = () => deck[deckIndex++ % deck.length];

    // Warm the measurement cache so the first shots are instant.
    measure('');
    deck.forEach(([, answer]) => measure(answer.split(':').pop()));

    let score = 0;
    let combo = 0;
    let bestCombo = 0;
    let shields = 3;
    let shots = 0;
    let hits = 0;
    let total = 0;
    const review = [];
    const enemies = [];
    let boss = null;
    let firing = false;

    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('combo', `x${(1 + Math.min(combo, 20) * 0.1).toFixed(1)}`);
        shell.stat('shields', '<span class="text-neon-cyan">' + '&#9670;'.repeat(shields) + '</span><span class="text-white/15">' + '&#9670;'.repeat(3 - shields) + '</span>');
    };
    updateStats();

    function spawn(entry, fall) {
        const [q, answer] = entry;
        const el = h(`
<div class="enemy absolute -translate-x-1/2" style="width:min(16rem,68vw)">
  <div class="invader-sprite invader-sheet invader-drone mx-auto -mb-3 h-[5.65rem] w-32"></div>
  <div class="rounded-xl border border-neon-pink/50 bg-void-900/90 px-3 py-2 font-mono text-sm leading-snug shadow-[0_0_20px_rgba(255,79,216,0.25)]">${promptHtml(q)}</div>
  <p data-hint class="mt-1 text-center font-mono text-xs text-neon-gold opacity-0 transition-opacity"></p>
</div>`);
        arena.append(el);
        // Keep the whole enemy, bubble included, inside the arena on narrow screens.
        const half = el.offsetWidth / 2 + 8;
        const room = Math.max(0, arena.clientWidth - half * 2);
        el.style.left = `${half + Math.random() * room}px`;
        const enemy = { el, q, answer, props: props(entry), y: -40, fall, hinted: false, dead: false };
        enemies.push(enemy);
        total++;
        return enemy;
    }

    function spawnBoss() {
        const lines = [];
        while (lines.length < BOSS_LINES) {
            const entry = draw();
            if (!lines.some(line => line[1] === entry[1])) lines.push(entry);
        }
        const el = h(`
<div class="absolute left-1/2 w-[min(30rem,94vw)] -translate-x-1/2">
  <div class="invader-sprite invader-sheet invader-boss mx-auto -mb-4 h-[8.25rem] w-64"></div>
  <div class="rounded-2xl border-2 border-neon-violet bg-void-900/95 p-4 font-mono text-sm shadow-[0_0_40px_rgba(164,139,255,0.45)]">
    <p class="mb-2 text-xs font-bold tracking-widest text-neon-violet uppercase">Boss &middot; .mothership {</p>
    ${lines.map((line, index) => `<p data-line="${index}" class="rounded px-2 py-0.5 transition">${promptHtml(line[0])}</p>`).join('')}
    <p class="text-neon-violet">}</p>
  </div>
</div>`);
        arena.append(el);
        boss = { el, y: -260, fall: 46 * pace, lines: lines.map(entry => ({ q: entry[0], answer: entry[1], props: props(entry), dead: false })) };
        total += lines.length;
    }

    function reward(progress, target) {
        const gained = Math.round((100 + 150 * (1 - progress)) * (1 + Math.min(combo, 20) * 0.1));
        score += gained;
        combo++;
        hits++;
        bestCombo = Math.max(bestCombo, combo);
        sfx.hit(Math.min(combo, 7));
        const from = fx.center(cannon);
        const to = fx.center(target);
        fx.beam(from.x, from.y - 20, to.x, to.y, combo > 5 ? '#ffd24a' : '#5ef2ff');
        fx.burst(to.x, to.y, { count: 30 });
        fx.text(to.x, to.y - 10, `+${gained}`, combo > 5 ? '#ffd24a' : '#5ef2ff', 24 + Math.min(combo, 10));
        if (combo > 1 && combo % 5 === 0) fx.text(window.innerWidth / 2, window.innerHeight * 0.4, `${combo} COMBO!`, '#ff4fd8', 48, 1.2);
        sfx.boom();
        shell.bump('score');
        updateStats();
    }

    async function fire(text) {
        const typed = tokensOf(text)[0];
        if (!typed || firing) return;
        firing = true;
        shots++;
        const targets = [
            ...(boss ? boss.lines.filter(line => !line.dead).map(line => ({ line, kind: 'boss' })) : []),
            ...enemies.filter(enemy => !enemy.dead).sort((a, b) => b.y - a.y).map(enemy => ({ enemy, kind: 'enemy' }))
        ];
        let matched = null;
        for (const target of targets) {
            const item = target.enemy || target.line;
            const verdict = await sameEffect(typed, item.answer, item.props);
            if (verdict.ok) {
                matched = target;
                break;
            }
        }
        firing = false;
        if (shell.over) return;
        const what = describe(typed.split(':').pop());
        lastShot.innerHTML = `<span class="text-neon-cyan">${esc(typed)}</span> ${what ? `<span class="text-slate-500">&rarr; ${esc(what)}</span>` : '<span class="text-neon-pink">Tailwind wrote no CSS for this</span>'}`;
        if (!matched) {
            combo = 0;
            sfx.miss();
            fx.shake(input.parentElement, 6);
            updateStats();
            return;
        }
        if (matched.kind === 'enemy') {
            const enemy = matched.enemy;
            enemy.dead = true;
            reward(Math.max(0, enemy.y) / arena.clientHeight, enemy.el);
            enemy.el.animate([{ transform: 'translateX(-50%) scale(1)', opacity: 1 }, { transform: 'translateX(-50%) scale(1.4)', opacity: 0 }], { duration: 220 }).onfinish = () => enemy.el.remove();
        } else {
            const line = matched.line;
            line.dead = true;
            const node = boss.el.querySelector(`[data-line="${boss.lines.indexOf(line)}"]`);
            node.classList.add('line-through', 'opacity-30', 'bg-neon-lime/10');
            reward(Math.max(0, boss.y) / arena.clientHeight, node);
            fx.shake(boss.el, 8);
        }
    }

    input.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            const value = input.value;
            input.value = '';
            fire(value);
        } else if (event.key === 'Tab') {
            event.preventDefault();
            const nearest = boss?.lines.find(line => !line.dead) || enemies.filter(enemy => !enemy.dead).sort((a, b) => b.y - a.y)[0];
            if (!nearest) return;
            combo = 0;
            updateStats();
            if (nearest.el) {
                nearest.el.querySelector('[data-hint]').textContent = nearest.answer;
                nearest.el.querySelector('[data-hint]').classList.remove('opacity-0');
            } else {
                lastShot.innerHTML = `<span class="text-neon-gold">Hint:</span> <code>${esc(nearest.answer)}</code> for ${esc(nearest.q)}`;
            }
            review.push({ q: nearest.q, a: nearest.answer, note: 'You asked for this one.' });
        } else if (event.key.length === 1) {
            sfx.key();
        }
    });
    shell.onPauseChange = paused => {
        if (paused) sky.pause();
        else sky.resume();
        if (!paused) input.focus();
    };
    shell.body.addEventListener('pointerdown', () => setTimeout(() => input.focus(), 0));

    function damage(item) {
        shields--;
        combo = 0;
        sfx.hurt();
        fx.shake(shell.body, 14);
        review.push({ q: item.q, a: item.answer, note: describe(item.answer.split(':').pop()) });
        updateStats();
    }

    api.test?.({
        targets: () => [...(boss ? boss.lines.filter(line => !line.dead) : []), ...enemies.filter(enemy => !enemy.dead)].map(item => item.answer),
        fire
    });

    await shell.countdown();
    input.focus();

    let waveIndex = 0;
    let spawned = 0;
    let timer = 1;
    let phase = 'wave';
    let finished = null;
    const done = new Promise(resolve => {
        finished = resolve;
    });

    const showBanner = text => {
        banner.innerHTML = `<p class="animate-pop text-5xl font-black tracking-wide text-white drop-shadow-[0_0_24px_rgba(94,242,255,0.7)]">${text}</p>`;
        setTimeout(() => {
            banner.innerHTML = '';
        }, 1600);
    };
    showBanner(`Wave 1 of ${WAVES.length}`);

    api.loop(dt => {
        const height = arena.clientHeight;
        if (phase === 'wave') {
            const wave = WAVES[waveIndex];
            timer -= dt;
            const alive = enemies.filter(enemy => !enemy.dead).length;
            if (spawned < wave.count && timer <= 0 && alive < (pace > 1 ? Math.max(2, wave.alive - 1) : wave.alive)) {
                spawn(draw(), wave.fall * pace * (learning ? 1.15 : 1));
                spawned++;
                timer = wave.every * pace;
            }
            if (spawned >= wave.count && alive === 0) {
                waveIndex++;
                spawned = 0;
                timer = 2;
                if (waveIndex < WAVES.length) {
                    showBanner(`Wave ${waveIndex + 1} of ${WAVES.length}`);
                } else {
                    phase = 'boss';
                    showBanner('<span class="text-neon-violet">Boss incoming</span>');
                    setTimeout(spawnBoss, 1200);
                }
            }
        }

        for (const enemy of enemies) {
            if (enemy.dead) continue;
            enemy.y += (height / enemy.fall) * dt;
            enemy.el.style.top = `${enemy.y}px`;
            const progress = enemy.y / height;
            if (!enemy.hinted && progress > (pace > 1 ? (learning ? 0.12 : 0.25) : learning ? 0.4 : 0.6)) {
                enemy.hinted = true;
                const hint = enemy.el.querySelector('[data-hint]');
                if (!hint.textContent) hint.textContent = masked(enemy.answer);
                hint.classList.remove('opacity-0');
            }
            if (enemy.y + enemy.el.offsetHeight >= height) {
                enemy.dead = true;
                fx.burst(fx.center(enemy.el).x, fx.center(enemy.el).y, { colors: ['#ff4fd8', '#ff8a4a'], count: 34 });
                enemy.el.remove();
                damage(enemy);
            }
        }

        if (boss) {
            boss.y += (height / boss.fall) * dt;
            boss.el.style.top = `${boss.y}px`;
            if (boss.lines.every(line => line.dead)) {
                const { x, y } = fx.center(boss.el);
                for (let index = 0; index < 5; index++) setTimeout(() => fx.burst(x + (Math.random() - 0.5) * 300, y + (Math.random() - 0.5) * 100, { count: 40 }), index * 120);
                boss.el.remove();
                boss = null;
                finish(true);
            } else if (boss.y + boss.el.offsetHeight >= height) {
                for (const line of boss.lines.filter(item => !item.dead)) review.push({ q: line.q, a: line.answer, note: describe(line.answer.split(':').pop()) });
                shields = 0;
                updateStats();
                finish(false);
            }
        }
        if (shields <= 0 && !shell.over) finish(false);
    });

    function finish(won) {
        if (shell.over) return;
        shell.over = true;
        input.blur();
        const ratio = hits / Math.max(1, total);
        const accuracy = hits / Math.max(1, shots);
        const stars = !won ? 0 : shields === 3 && ratio >= 0.999 ? 3 : ratio >= 0.85 ? 2 : 1;
        finished({
            won, score, stars,
            lines: [['Destroyed', `${hits} / ${total}`], ['Accuracy', `${Math.round(accuracy * 100)}%`], ['Best combo', `${bestCombo}`], ['Shields left', `${shields}`]],
            review: dedupe(review)
        });
    }

    return done;
}

function dedupe(items) {
    const seen = new Set();
    return items.filter(item => !seen.has(item.a) && seen.add(item.a));
}
