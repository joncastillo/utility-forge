// Class Invaders: enemies carry CSS or a request in words. Type a class that does the same and press
// Enter to fire. Speed and accuracy both score.
import { PACKS } from '../../data/invaders.js';
import { h, esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { createRain } from '../core/rain.js';
import { sameEffect, measure, describe, propsInCss, tokensOf, PROPS } from '../core/tw.js';

// Each wave lists the kinds it sends, in order (after the first, the order is shuffled).
const WAVES = [
    { kinds: ['drone', 'drone', 'scout', 'drone', 'scout', 'drone'], fall: 17, every: 3.3, alive: 3 },
    { kinds: ['drone', 'weaver', 'scout', 'heavy', 'drone', 'weaver', 'scout'], fall: 14, every: 2.8, alive: 4 },
    { kinds: ['weaver', 'heavy', 'scout', 'drone', 'weaver', 'heavy', 'scout', 'drone'], fall: 11.5, every: 2.3, alive: 4 }
];
// fall multiplies the time to cross the arena (on top of the wave and the phone pace); points multiplies the score.
// pick: which cards it carries (short answers for the fast scout, long ones for the heavy). boom: explosion scale.
const KINDS = {
    scout: { fall: 0.74, points: 1.5, lines: 1, pick: 'short', boom: 0.8, color: '#ffb547', sprite: 'h-[4.2rem] w-[5.25rem]', tag: 'fast' },
    drone: { fall: 1, points: 1, lines: 1, pick: null, boom: 1, color: '#ff4fd8', sprite: 'h-[5.65rem] w-32', tag: '' },
    heavy: { fall: 1.5, points: 1.3, lines: 2, pick: 'long', boom: 1.45, color: '#a48bff', sprite: 'h-[6.43rem] w-48', tag: 'armoured &middot; 2 shots' },
    weaver: { fall: 1, points: 1.25, lines: 1, pick: null, boom: 1, color: '#b6ff4a', sprite: 'h-[5.8rem] w-28', tag: 'weaves' }
};
// Rendered explosions (tools/blender/explosion.py): sprite sheets in a grid, played by a small frame stepper.
// anchor is where the blast's origin sits in the frame (0..1): the ground impact rises from its base.
const BOOMS = {
    drone: { url: '/art/fx-explosion.webp', cols: 5, rows: 4, frames: 20, fps: 24, anchor: 0.5 },
    boss: { url: '/art/fx-explosion-boss.webp', cols: 7, rows: 4, frames: 28, fps: 24, anchor: 0.5 },
    hit: { url: '/art/fx-hit.webp', cols: 5, rows: 2, frames: 10, fps: 30, anchor: 0.5 },
    ground: { url: '/art/fx-impact.webp', cols: 6, rows: 3, frames: 18, fps: 24, anchor: 0.86 }
};
// Rendered rain (tools/blender/rain.py): tileable motion-blurred streaks at three depths. speed is in tile heights
// per second (what matches the streak length the shutter left), drift in tile widths per second.
const RAIN = [
    { url: '/art/rain-far.webp', speed: 0.132, drift: 0.028, alpha: 0.75, front: false },
    { url: '/art/rain-mid.webp', speed: 0.423, drift: 0.09, alpha: 0.8, front: false },
    { url: '/art/rain-near.webp', speed: 2.087, drift: 0.442, alpha: 0.7, front: true }
];
// Splashes on the wet roof (tools/blender/splash.py): a strip of frames, spawned at random on the floor.
const SPLASH = { url: '/art/rain-splash.webp', frames: 10, fps: 30, perSecond: 16 };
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
<div data-sky class="isolate absolute inset-0 overflow-hidden bg-void-950">
  <div class="pointer-events-none absolute inset-0 bg-linear-to-b from-void-950/50 via-transparent to-void-950/60"></div>
  <canvas data-rain-back aria-hidden="true" class="pointer-events-none absolute inset-0 size-full"></canvas>
  <div data-arena class="absolute inset-x-0 top-0 bottom-36"></div>
  <div data-shield class="absolute inset-x-0 bottom-36 h-px bg-linear-to-r from-transparent via-neon-pink to-transparent opacity-70 shadow-[0_0_12px_2px_rgba(255,79,216,0.5)]"></div>
  <p class="absolute bottom-37 left-4 text-xs font-bold tracking-[0.3em] text-neon-pink/80 uppercase">Shield line</p>
  <div data-cannon class="absolute bottom-20 left-1/2 -translate-x-1/2">
    <img src="/art/sprite-turret.webp" alt="" draggable="false" class="invader-sprite h-32 w-32 max-w-none drop-shadow-[0_0_18px_rgba(94,242,255,0.6)]">
  </div>
  <div data-booms class="pointer-events-none absolute inset-0 z-[5] overflow-hidden"></div>
  <canvas data-rain-front aria-hidden="true" class="pointer-events-none absolute inset-0 z-[3] size-full"></canvas>
  <div data-wave class="pointer-events-none absolute inset-x-0 top-1/3 z-[6] text-center"></div>
  <div data-bar class="absolute inset-x-0 bottom-0 z-[7] flex items-center gap-4 border-t border-white/10 bg-void-900/90 px-5 py-4 backdrop-blur">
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
    const skyEl = shell.body.querySelector('[data-sky]');
    const arena = shell.body.querySelector('[data-arena]');
    const input = shell.body.querySelector('[data-input]');
    const cannon = shell.body.querySelector('[data-cannon]');
    const shieldLine = shell.body.querySelector('[data-shield]');
    const boomLayer = shell.body.querySelector('[data-booms]');
    // The sky over the district: the storm plate (the shader's own rain is off), with rendered rain layered over it.
    const sky = createRain(skyEl, { url: `/art/game-invaders${innerWidth / innerHeight < 0.9 ? '-tall' : ''}.webp`, drops: 0, rain: 0 });
    const rain = rainLayers(shell.body.querySelector('[data-rain-back]'), shell.body.querySelector('[data-rain-front]'), () => shell.paused && !shell.over,
        () => [shell.body.querySelector('[data-shield]').offsetTop - 56, shell.body.querySelector('[data-bar]').offsetTop - 4]);
    // The enemies are 8-frame Blender sprite sheets shown as CSS backgrounds; fetch them, and the explosions, before the first spawn.
    for (const name of ['drone', 'boss', 'scout', 'heavy', 'weaver']) new Image().src = `/art/sprite-${name}-sheet.webp`;
    for (const boom of Object.values(BOOMS)) new Image().src = boom.url;
    const lastShot = shell.body.querySelector('[data-last]');
    const banner = shell.body.querySelector('[data-wave]');

    // ---- explosions: absolutely placed sheet players, stepped by their own clock so the last one finishes after the game ends
    const booms = [];
    let boomFrame = 0;
    let boomLast = 0;
    const boomTick = now => {
        const dt = Math.min(0.05, (now - boomLast) / 1000);
        boomLast = now;
        for (let index = booms.length - 1; index >= 0; index--) {
            const boom = booms[index];
            if (shell.paused && !shell.over) continue;
            boom.age += dt;
            const frame = Math.floor(boom.age * boom.spec.fps);
            if (frame >= boom.spec.frames) {
                boom.el.remove();
                booms.splice(index, 1);
                continue;
            }
            if (frame !== boom.frame) {
                boom.frame = frame;
                const { cols, rows } = boom.spec;
                boom.el.style.backgroundPosition = `${((frame % cols) / (cols - 1)) * 100}% ${(Math.floor(frame / cols) / (rows - 1)) * 100}%`;
            }
        }
        boomFrame = booms.length ? requestAnimationFrame(boomTick) : 0;
    };
    // x, y in viewport pixels; size is the frame's width in CSS pixels.
    function explode(kind, x, y, size, delay = 0) {
        if (delay) return void setTimeout(() => !shell.destroyed && explode(kind, x, y, size), delay);
        const spec = BOOMS[kind];
        const rect = skyEl.getBoundingClientRect();
        // A craft shot as it comes over the top edge still blows up where it can be seen.
        if (kind === 'drone' || kind === 'boss') y = Math.max(y, rect.top + size * 0.3);
        const el = document.createElement('div');
        el.className = 'invader-boom';
        el.style.cssText = `left:${x - rect.left - size / 2}px;top:${y - rect.top - size * spec.anchor}px;width:${size}px;height:${size}px;background-image:url(${spec.url});background-size:${spec.cols * 100}% ${spec.rows * 100}%`;
        boomLayer.append(el);
        booms.push({ el, spec, age: 0, frame: -1 });
        if (!boomFrame) {
            boomLast = performance.now();
            boomFrame = requestAnimationFrame(boomTick);
        }
    }
    // A short warm wash of light from a blast over everything near it.
    function flash(x, y, radius, color = '255,150,60', strength = 0.55) {
        const rect = skyEl.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'invader-flash';
        el.style.background = `radial-gradient(circle ${radius}px at ${x - rect.left}px ${y - rect.top}px, rgba(${color},${strength}), rgba(${color},${strength * 0.25}) 45%, transparent)`;
        boomLayer.append(el);
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => el.remove();
    }
    function muzzle() {
        const rect = cannon.getBoundingClientRect();
        explode('hit', rect.left + rect.width / 2, rect.top + rect.height * 0.14, 84);
    }
    shell.onCleanup = () => {
        sky.destroy();
        rain.destroy();
        cancelAnimationFrame(boomFrame);
        booms.length = 0;
    };

    const deck = shuffle(pack.entries);
    let deckIndex = 0;
    const draw = () => deck[deckIndex++ % deck.length];
    // Looks a few cards ahead and takes the one that suits the kind (shortest answer for a scout, longest for a heavy).
    function drawFor(pick, avoid = []) {
        const length = entry => entry[1].length;
        let best = -1;
        for (let index = deckIndex; index < deckIndex + 6; index++) {
            const entry = deck[index % deck.length];
            if (avoid.includes(entry[1])) continue;
            const current = best < 0 ? null : deck[best % deck.length];
            if (!current || (pick === 'short' ? length(entry) < length(current) : pick === 'long' ? length(entry) > length(current) : false)) best = index;
        }
        if (best < 0) return draw();
        const a = deckIndex % deck.length;
        const b = best % deck.length;
        [deck[a], deck[b]] = [deck[b], deck[a]];
        return draw();
    }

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
    let ending = false;

    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('combo', `x${(1 + Math.min(combo, 20) * 0.1).toFixed(1)}`);
        shell.stat('shields', '<span class="text-neon-cyan">' + '&#9670;'.repeat(shields) + '</span><span class="text-white/15">' + '&#9670;'.repeat(3 - shields) + '</span>');
    };
    updateStats();

    function spawn(kindName, fall) {
        const kind = KINDS[kindName];
        const entries = [];
        while (entries.length < kind.lines) entries.push(drawFor(kind.pick, entries.map(entry => entry[1])));
        const el = h(`
<div class="enemy absolute" style="width:min(16rem,68vw);margin-left:calc(min(16rem,68vw) / -2)">
  <div data-sprite class="invader-sprite invader-sheet invader-${kindName} relative z-[2] mx-auto -mb-3 ${kind.sprite}"></div>
  <div class="relative z-[4] rounded-xl border bg-void-900/90 px-3 py-2 font-mono text-sm leading-snug" style="border-color:${kind.color}80;box-shadow:0 0 20px ${kind.color}40">
    ${kind.tag ? `<p class="mb-0.5 text-[10px] font-bold tracking-widest uppercase" style="color:${kind.color}">${kind.tag}</p>` : ''}
    ${entries.map((entry, index) => `<p data-line="${index}" class="rounded transition">${promptHtml(entry[0])}</p>`).join('')}
  </div>
  <p data-hint class="relative z-[4] mt-1 text-center font-mono text-xs text-neon-gold opacity-0 transition-opacity"></p>
</div>`);
        arena.append(el);
        // Keep the whole enemy, bubble included, inside the arena on narrow screens (a weaver also keeps room to sway).
        const half = el.offsetWidth / 2 + 8;
        const room = Math.max(0, arena.clientWidth - half * 2);
        const sway = kindName === 'weaver' ? Math.min(70, room / 2) : 0;
        const x = half + sway + Math.random() * (room - sway * 2);
        el.style.left = `${x}px`;
        const enemy = {
            el, kind: kindName, x, sway, phase: Math.random() * 6.28, sprite: el.querySelector('[data-sprite]'),
            lines: entries.map(entry => ({ q: entry[0], answer: entry[1], props: props(entry), dead: false })),
            y: -40, age: 0, fall: fall * kind.fall, hinted: false, dead: false, height: el.offsetHeight
        };
        enemies.push(enemy);
        total += entries.length;
        return enemy;
    }
    const liveLine = enemy => enemy.lines.find(line => !line.dead);

    function spawnBoss() {
        const lines = [];
        while (lines.length < BOSS_LINES) {
            const entry = draw();
            if (!lines.some(line => line[1] === entry[1])) lines.push(entry);
        }
        const el = h(`
<div class="absolute left-1/2 w-[min(30rem,94vw)]" style="margin-left:calc(min(30rem,94vw) / -2)">
  <div class="invader-sprite invader-sheet invader-boss relative z-[2] mx-auto -mb-4 h-[8.25rem] w-64"></div>
  <div class="relative z-[4] rounded-2xl border-2 border-neon-violet bg-void-900/95 p-4 font-mono text-sm shadow-[0_0_40px_rgba(164,139,255,0.45)]">
    <p class="mb-2 text-xs font-bold tracking-widest text-neon-violet uppercase">Boss &middot; .mothership {</p>
    ${lines.map((line, index) => `<p data-line="${index}" class="rounded px-2 py-0.5 transition">${promptHtml(line[0])}</p>`).join('')}
    <p class="text-neon-violet">}</p>
  </div>
</div>`);
        arena.append(el);
        boss = { el, y: -260, fall: 46 * pace, lines: lines.map(entry => ({ q: entry[0], answer: entry[1], props: props(entry), dead: false })) };
        total += lines.length;
    }

    function reward(progress, target, points = 1) {
        const gained = Math.round((100 + 150 * (1 - progress)) * (1 + Math.min(combo, 20) * 0.1) * points);
        score += gained;
        combo++;
        hits++;
        bestCombo = Math.max(bestCombo, combo);
        sfx.hit(Math.min(combo, 7));
        const from = fx.center(cannon);
        const to = fx.center(target);
        fx.beam(from.x, from.y - 20, to.x, to.y, combo > 5 ? '#ffd24a' : '#5ef2ff');
        muzzle();
        fx.text(to.x, to.y - 10, `+${gained}`, combo > 5 ? '#ffd24a' : '#5ef2ff', 24 + Math.min(combo, 10));
        if (combo > 1 && combo % 5 === 0) fx.text(window.innerWidth / 2, window.innerHeight * 0.4, `${combo} COMBO!`, '#ff4fd8', 48, 1.2);
        sfx.boom();
        shell.bump('score');
        updateStats();
    }

    function strike(node) {
        node.classList.add('line-through', 'opacity-30', 'bg-neon-lime/10');
    }

    async function fire(text) {
        const typed = tokensOf(text)[0];
        if (!typed || firing || ending) return;
        firing = true;
        shots++;
        const targets = [
            ...(boss ? boss.lines.filter(line => !line.dead).map(line => ({ line, kind: 'boss' })) : []),
            ...enemies.filter(enemy => !enemy.dead).sort((a, b) => b.y - a.y).flatMap(enemy => enemy.lines.filter(line => !line.dead).map(line => ({ enemy, line, kind: 'enemy' })))
        ];
        let matched = null;
        for (const target of targets) {
            const verdict = await sameEffect(typed, target.line.answer, target.line.props);
            if (verdict.ok) {
                matched = target;
                break;
            }
        }
        firing = false;
        if (shell.over) return;
        const what = describe(typed.split(':').pop());
        lastShot.innerHTML = `<span class="text-neon-cyan">${esc(typed)}</span> ${what ? `<span class="text-slate-500">&rarr; ${esc(what)}</span>` : '<span class="text-neon-pink">Tailwind wrote no CSS for this</span>'}`;
        // It may have crashed or been hit while the shot was being judged.
        if (matched && (matched.line.dead || matched.enemy?.dead)) return;
        if (!matched) {
            combo = 0;
            sfx.miss();
            fx.shake(input.parentElement, 6);
            updateStats();
            return;
        }
        if (matched.kind === 'enemy') {
            const { enemy, line } = matched;
            const kind = KINDS[enemy.kind];
            line.dead = true;
            const node = enemy.el.querySelector(`[data-line="${enemy.lines.indexOf(line)}"]`);
            const progress = Math.max(0, enemy.y) / arena.clientHeight;
            if (enemy.lines.every(item => item.dead)) {
                enemy.dead = true;
                reward(progress, enemy.sprite, kind.points);
                const { x, y } = fx.center(enemy.sprite);
                const size = Math.max(170, enemy.sprite.offsetWidth * 1.6) * kind.boom;
                explode('drone', x, y, size);
                if (enemy.kind === 'heavy') explode('drone', x + size * 0.18, y - size * 0.06, size * 0.55, 110);
                flash(x, y, 260 * kind.boom);
                fx.shake(arena, enemy.kind === 'heavy' ? 7 : 4);
                // The craft vanishes under the fireball; its prompt bubble fades out.
                enemy.sprite.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, delay: 40, fill: 'forwards' });
                enemy.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => enemy.el.remove();
            } else {
                // Armour hit: sparks off the hull, the line is struck, the next one takes over the hint.
                reward(progress, node, kind.points);
                strike(node);
                const { x, y } = fx.center(enemy.sprite);
                explode('hit', x + (Math.random() - 0.5) * 40, y, 130);
                flash(x, y, 140, '255,170,90', 0.35);
                fx.shake(enemy.sprite, 6);
                const hint = enemy.el.querySelector('[data-hint]');
                if (enemy.hinted) hint.textContent = masked(liveLine(enemy).answer);
                enemy.height = enemy.el.offsetHeight;
            }
        } else {
            const line = matched.line;
            line.dead = true;
            const node = boss.el.querySelector(`[data-line="${boss.lines.indexOf(line)}"]`);
            strike(node);
            reward(Math.max(0, boss.y) / arena.clientHeight, node);
            const sprite = fx.center(boss.el.firstElementChild);
            explode('hit', sprite.x + (Math.random() - 0.5) * 140, sprite.y + (Math.random() - 0.3) * 40, 150);
            flash(sprite.x, sprite.y, 200, '255,170,90', 0.35);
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
            const enemy = enemies.filter(item => !item.dead).sort((a, b) => b.y - a.y)[0];
            const nearest = boss?.lines.find(line => !line.dead) || (enemy && liveLine(enemy));
            if (!nearest) return;
            combo = 0;
            updateStats();
            if (!boss && enemy) {
                const hint = enemy.el.querySelector('[data-hint]');
                hint.textContent = nearest.answer;
                hint.classList.remove('opacity-0');
                enemy.height = enemy.el.offsetHeight;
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

    function damage(items) {
        shields--;
        combo = 0;
        sfx.hurt();
        fx.shake(shell.body, 14);
        for (const item of items) review.push({ q: item.q, a: item.answer, note: describe(item.answer.split(':').pop()) });
        updateStats();
    }

    api.test?.({
        targets: () => [...(boss ? boss.lines.filter(line => !line.dead) : []), ...enemies.filter(enemy => !enemy.dead).flatMap(enemy => enemy.lines.filter(line => !line.dead))].map(item => item.answer),
        fire
    });

    await shell.countdown();
    input.focus();

    let waveIndex = 0;
    let spawned = 0;
    let timer = 1;
    let phase = 'wave';
    let finished = null;
    let order = WAVES[0].kinds;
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
            if (spawned < wave.kinds.length && timer <= 0 && alive < (pace > 1 ? Math.max(2, wave.alive - 1) : wave.alive)) {
                spawn(order[spawned], wave.fall * pace * (learning ? 1.15 : 1));
                spawned++;
                timer = wave.every * pace;
            }
            // Count again after this tick's spawn: the wave's last enemy must be gone too, not just the ones before it.
            if (spawned >= wave.kinds.length && enemies.every(enemy => enemy.dead)) {
                waveIndex++;
                spawned = 0;
                timer = 2;
                if (waveIndex < WAVES.length) {
                    order = [WAVES[waveIndex].kinds[0], ...shuffle(WAVES[waveIndex].kinds.slice(1))];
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
            enemy.age += dt;
            enemy.y += (height / enemy.fall) * dt;
            enemy.el.style.top = `${enemy.y}px`;
            if (enemy.sway) {
                const swing = Math.sin(enemy.phase + enemy.age * 1.7);
                enemy.el.style.left = `${enemy.x + swing * enemy.sway}px`;
                enemy.sprite.style.rotate = `${Math.cos(enemy.phase + enemy.age * 1.7) * 9}deg`;
            }
            const progress = enemy.y / height;
            if (!enemy.hinted && progress > (pace > 1 ? (learning ? 0.12 : 0.25) : learning ? 0.4 : 0.6)) {
                enemy.hinted = true;
                const hint = enemy.el.querySelector('[data-hint]');
                if (!hint.textContent) hint.textContent = masked(liveLine(enemy).answer);
                hint.classList.remove('opacity-0');
                enemy.height = enemy.el.offsetHeight;
            }
            if (enemy.y + enemy.height >= height) {
                enemy.dead = true;
                // It crashes into the shield line: a ground blast where it hit.
                const rect = shieldLine.getBoundingClientRect();
                const { x } = fx.center(enemy.sprite);
                explode('ground', x, rect.top, 300 * KINDS[enemy.kind].boom);
                flash(x, rect.top, 320, '255,90,140', 0.5);
                enemy.el.remove();
                damage(enemy.lines.filter(line => !line.dead));
            }
        }

        if (boss) {
            boss.y += (height / boss.fall) * dt;
            boss.el.style.top = `${boss.y}px`;
            if (boss.lines.every(line => line.dead)) {
                const sprite = boss.el.firstElementChild;
                const { x, y } = fx.center(sprite);
                const width = sprite.offsetWidth;
                explode('boss', x, y, width * 2.1);
                explode('drone', x - width * 0.4, y + 10, width * 1.1, 160);
                explode('drone', x + width * 0.45, y - 20, width * 1.2, 330);
                flash(x, y, 520, '255,150,60', 0.7);
                fx.shake(shell.body, 16);
                sprite.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay: 60, fill: 'forwards' });
                const el = boss.el;
                el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-in' }).onfinish = () => el.remove();
                boss = null;
                // Let the mothership's explosion play out before the results cover it.
                ending = true;
                setTimeout(() => finish(true), 1300);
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

// Scrolls the rain tiles on two canvases (far and mid behind the enemies, near in front) and splashes rain on the roof
// between floorBand()'s two heights. Canvases at no more than 2x keep memory small on phones; reduced motion slows the
// fall to a drift and thins the splashes.
function rainLayers(back, front, paused, floorBand) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const layers = RAIN.map(spec => {
        const image = new Image();
        image.decoding = 'async';
        image.src = spec.url;
        return { ...spec, image, y: Math.random(), x: Math.random() };
    });
    const contexts = [back, front].map(canvas => canvas.getContext('2d'));
    const splashSheet = new Image();
    splashSheet.src = SPLASH.url;
    const splashes = [];
    let splashDue = 0;
    let band = [0, 0];
    let width = 0;
    let height = 0;
    const resize = () => {
        band = floorBand();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = back.clientWidth;
        height = back.clientHeight;
        for (const [index, canvas] of [back, front].entries()) {
            canvas.width = Math.round(width * ratio);
            canvas.height = Math.round(height * ratio);
            contexts[index].setTransform(ratio, 0, 0, ratio, 0, 0);
        }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(back);
    resize();
    let frame = 0;
    let last = performance.now();
    const tick = now => {
        frame = requestAnimationFrame(tick);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        if (paused() || document.hidden) return;
        const tileW = Math.min(Math.max(width, 360), 560);
        const tileH = tileW * 2;
        for (const context of contexts) context.clearRect(0, 0, width, height);
        for (const layer of layers) {
            if (!layer.image.complete || !layer.image.naturalWidth) continue;
            const slow = reduced ? 0.08 : 1;
            layer.y = (layer.y + layer.speed * dt * slow) % 1;
            layer.x = (layer.x + layer.drift * dt * slow) % 1;
            const context = contexts[layer.front ? 1 : 0];
            context.globalAlpha = layer.alpha;
            for (let y = layer.y * tileH - tileH; y < height; y += tileH) {
                for (let x = layer.x * tileW - tileW; x < width; x += tileW) context.drawImage(layer.image, x, y, tileW, tileH);
            }
        }
        if (!splashSheet.naturalWidth || band[1] <= band[0]) return;
        // New splashes: more on wider screens; nearer the bottom they are bigger (the floor comes towards us).
        splashDue += dt * SPLASH.perSecond * (width / 400) * (reduced ? 0.15 : 1);
        for (; splashDue >= 1; splashDue--) {
            const depth = Math.random();
            splashes.push({ x: Math.random() * width, y: band[0] + depth * depth * (band[1] - band[0]), size: 12 + 22 * depth * depth, age: 0 });
        }
        const context = contexts[0];
        context.globalAlpha = 0.45;
        const fw = splashSheet.naturalWidth / SPLASH.frames;
        const fh = splashSheet.naturalHeight;
        for (let index = splashes.length - 1; index >= 0; index--) {
            const splash = splashes[index];
            splash.age += dt;
            const f = Math.floor(splash.age * SPLASH.fps);
            if (f >= SPLASH.frames) {
                splashes.splice(index, 1);
                continue;
            }
            const h = (splash.size * fh) / fw;
            context.drawImage(splashSheet, f * fw, 0, fw, fh, splash.x - splash.size / 2, splash.y - h * 0.6, splash.size, h);
        }
    };
    frame = requestAnimationFrame(tick);
    return {
        destroy() {
            cancelAnimationFrame(frame);
            observer.disconnect();
        }
    };
}

function dedupe(items) {
    const seen = new Set();
    return items.filter(item => !seen.has(item.a) && seen.add(item.a));
}
