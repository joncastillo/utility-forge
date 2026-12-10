// Spot the Diff: the DESIGN of a sign on top, YOUR BUILD of it below. A few lines of the build carry a near-miss
// class (font-bold for font-black, tracking-wide for tracking-widest). Three steps per bug, each a decision:
// tap the line that looks off, tap the class that is wrong, tap the class it should be. The fix goes on the real
// element, so a wrong fix is visibly still wrong. A line that was fine, a class that was fine or a wrong fix
// costs a life.
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile, tokensOf } from '../core/tw.js';
import { POSTERS, FAMILIES, CSS, QUIPS } from '../../data/diff.js';

export const meta = { stats: [{ id: 'score', label: 'Score' }, { id: 'fixed', label: 'Fixed' }, { id: 'lives', label: 'Lives' }] };

const LIVES = 4;
const pick = list => list[Math.floor(Math.random() * list.length)];
const shuffle = list => {
    const out = [...list];
    for (let index = out.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [out[index], out[other]] = [out[other], out[index]];
    }
    return out;
};
const familyOf = token => FAMILIES.find(family => family.includes(token)) || [token];

// The choices for a fix: the right class and its nearest neighbours in the family, never the class already there.
function choices(right, current) {
    const family = familyOf(right);
    const at = family.indexOf(right);
    const others = family.filter(token => token !== right && token !== current).sort((a, b) => Math.abs(family.indexOf(a) - at) - Math.abs(family.indexOf(b) - at)).slice(0, 3);
    return [right, ...others].sort((a, b) => family.indexOf(a) - family.indexOf(b));
}

// One bug per line, `find` of them.
function plant(poster) {
    const taken = new Set();
    const bugs = [];
    for (const [line, right, wrong] of shuffle(poster.bugs)) {
        if (taken.has(line) || bugs.length >= poster.find) continue;
        taken.add(line);
        bugs.push({ line, right, wrong, fixed: false });
    }
    return bugs;
}

function lineHtml([text, classes]) {
    if (text.startsWith('•')) return `<ul data-text class="w-full pl-5 ${classes}">${text.slice(1).split('|').map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
    return `<p data-text class="w-full ${classes}">${esc(text)}</p>`;
}

export default async function diff(shell, game, api) {
    const firstPlay = !api.stars(game.id);
    const rounds = POSTERS.map(poster => ({ poster, bugs: plant(poster) }));
    const total = rounds.reduce((sum, round) => sum + round.bugs.length, 0);

    const signHtml = (name, label) => `
<div data-sign="${name}" class="relative flex min-h-0 flex-col overflow-hidden rounded-2xl ring-1 ring-white/15">
  <span data-label class="absolute top-1.5 right-2 z-10 rounded-md bg-black/60 px-2 py-0.5 text-xs font-bold tracking-wide text-white/90">${label}</span>
  <div data-lines class="flex min-h-0 flex-1 flex-col justify-center px-3 py-1.5"></div>
</div>`;
    shell.body.innerHTML = `
<div data-root class="mx-auto flex h-full max-w-3xl flex-col gap-2.5 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] select-none sm:gap-3 sm:p-6">
  <div class="shrink-0 rounded-2xl border border-white/10 bg-void-900/80 px-4 pt-2.5 pb-3 backdrop-blur">
    <div class="flex items-center justify-between gap-2 text-xs font-bold">
      <span data-round class="font-mono text-slate-400"></span>
      <span data-left class="rounded-full bg-neon-cyan/15 px-2.5 py-0.5 text-neon-cyan"></span>
    </div>
    <p data-info class="mt-1.5 flex min-h-10 items-center text-sm leading-snug text-slate-100 sm:text-base"></p>
    <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"><div data-light class="h-full w-full origin-left rounded-full bg-neon-cyan shadow-[0_0_14px_rgba(94,242,255,0.9)]"></div></div>
  </div>
  <div class="grid min-h-0 flex-1 grid-rows-2 gap-2.5 sm:gap-3">
    ${signHtml('design', 'DESIGN')}
    ${signHtml('build', 'YOUR BUILD · tap a line')}
  </div>
  <div class="flex h-36 shrink-0 flex-col justify-center rounded-2xl border border-white/10 bg-void-900/80 p-3 backdrop-blur">
    <p data-ask class="text-center text-xs font-semibold tracking-wide text-slate-400 uppercase"></p>
    <div data-tray class="mt-2 flex flex-wrap items-center justify-center gap-2"></div>
  </div>
</div>`;
    const $ = selector => shell.body.querySelector(selector);
    const infoEl = $('[data-info]');
    const light = $('[data-light]');
    const askEl = $('[data-ask]');
    const tray = $('[data-tray]');
    const designEl = $('[data-sign="design"]');
    const buildEl = $('[data-sign="build"]');
    const every = POSTERS.flatMap(poster => [...tokensOf(poster.look), ...poster.lines.flatMap(line => tokensOf(line[1])), ...poster.bugs.flatMap(bug => [bug[1], bug[2], ...familyOf(bug[1])])]);
    const { holder } = await precompile([...new Set(every)]);

    let score = 0;
    let lives = LIVES;
    let fixed = 0;
    let slips = 0;
    let streak = 0;
    let roundIndex = -1;
    let round = null;
    let open = null;      // the bug whose line is open in the tray
    let named = false;    // its wrong class has been tapped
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
        shell.stat('fixed', `${fixed}<span class="text-xs text-slate-400">/${total}</span>`);
        shell.stat('lives', Array.from({ length: LIVES }, (_, index) => `<span class="${index < lives ? 'text-neon-pink' : 'text-white/15'}">&#9829;</span>`).join(''));
        if (round) {
            const left = round.bugs.filter(bug => !bug.fixed).length;
            $('[data-left]').textContent = left ? `${left} to find` : 'all found';
        }
    }

    // The classes a line of the build has right now.
    const buildTokens = line => tokensOf(round.poster.lines[line][1]).map(token => {
        const bug = round.bugs.find(item => item.line === line && item.right === token);
        return bug && !bug.fixed ? bug.shown || bug.wrong : token;
    });
    const lineEl = line => buildEl.querySelector(`[data-line="${line}"]`);
    function paintLine(line) {
        const text = lineEl(line).querySelector('[data-text]');
        const list = text.tagName === 'UL';
        text.className = `w-full ${list ? 'pl-5 ' : ''}${buildTokens(line).join(' ')}`;
    }

    function drawTray() {
        if (round.done) return;
        buildEl.querySelectorAll('[data-line]').forEach(row => row.classList.toggle('bg-white/10', open !== null && Number(row.dataset.line) === open.line));
        if (!open) {
            askEl.textContent = 'Compare the two signs';
            tray.innerHTML = '<p class="px-4 text-center text-sm text-slate-300">Tap the line of <b class="text-white">your build</b> that does not match the design.</p>';
            return;
        }
        if (!named) {
            askEl.textContent = 'Which class is wrong?';
            tray.innerHTML = buildTokens(open.line).map(token => `<button data-chip="${esc(token)}" class="h-11 rounded-xl border border-white/20 bg-black/40 px-3 font-mono text-sm font-bold text-slate-100 outline-0 active:scale-95">${esc(token)}</button>`).join('');
            return;
        }
        askEl.innerHTML = `Swap <code class="font-mono text-neon-pink normal-case">${esc(open.shown || open.wrong)}</code> for`;
        tray.innerHTML = choices(open.right, open.shown || open.wrong).map(token => `<button data-fix="${esc(token)}" class="h-11 rounded-xl border border-neon-cyan/50 bg-neon-cyan/10 px-3 font-mono text-sm font-bold text-neon-cyan outline-0 active:scale-95">${esc(token)}</button>`).join('');
    }

    function slip(element, q, a, note) {
        lives--;
        slips++;
        streak = 0;
        sfx.hurt();
        fx.shake(element, 8);
        shell.bump('lives');
        review.push({ q, a, note });
        updateStats();
        if (lives <= 0) {
            round.done = true;
            reveal();
            after(3.4, finish);
        }
    }

    // Shows what is still wrong on the build: the line lights up and the tray names the class.
    function reveal() {
        const left = round.bugs.filter(bug => !bug.fixed);
        left.forEach(bug => lineEl(bug.line).classList.add('ring-2', 'ring-neon-pink'));
        buildEl.querySelectorAll('[data-line]').forEach(row => row.classList.remove('bg-white/10'));
        askEl.textContent = left.length ? 'What was still wrong' : 'All fixed';
        tray.innerHTML = left.map(bug => `<p class="rounded-lg bg-black/40 px-2.5 py-1.5 font-mono text-xs text-slate-200"><span class="text-neon-pink line-through">${esc(bug.wrong)}</span> &rarr; <b class="text-neon-lime">${esc(bug.right)}</b></p>`).join('');
    }

    // ---- the three taps: a line, the wrong class, the right class
    function tapLine(line) {
        if (!live()) return;
        const row = lineEl(line);
        const bug = round.bugs.find(item => item.line === line);
        if (bug?.fixed) return;
        if (!bug) {
            info(`<b class="text-neon-pink">That line matches.</b> <span class="text-slate-300">${esc(pick(QUIPS.alarm))}</span>`);
            return slip(row, `${round.poster.name}: which line is off?`, round.bugs.filter(item => !item.fixed).map(item => item.right).join(', '), `You flagged "${round.poster.lines[line][0].replace(/^•/, '').split('|')[0]}", which matched the design.`);
        }
        open = bug;
        named = false;
        sfx.click();
        info('<b class="text-neon-lime">Good eye.</b> <span class="text-slate-300">Now name the class that causes it.</span>');
        drawTray();
    }

    function tapChip(token) {
        if (!live() || !open || named) return;
        const current = open.shown || open.wrong;
        if (token !== current) {
            const chip = [...tray.children].find(item => item.dataset.chip === token);
            chip?.classList.add('opacity-30', 'pointer-events-none');
            info(`<b class="text-neon-pink">${esc(token)} is in the design too.</b> <span class="text-slate-300">It sets ${esc(CSS[token] || 'something else')}. Look at what differs.</span>`);
            return slip(chip || tray, `${round.poster.name}: which class on the line is wrong?`, current, `You picked ${token} (${CSS[token] || ''}); the design has it too. The build had ${current} where the design has ${open.right}.`);
        }
        named = true;
        sfx.lock();
        info(`<b class="text-neon-lime">${esc(current)}</b> <span class="text-slate-300">is ${esc(CSS[current] || '')}. What does the design use?</span>`);
        drawTray();
    }

    function tapFix(token) {
        if (!live() || !open || !named) return;
        const bug = open;
        if (token !== bug.right) {
            // The wrong fix goes on for real: the line changes and still does not match.
            const before = bug.shown || bug.wrong;
            bug.shown = token;
            paintLine(bug.line);
            info(`<b class="text-neon-pink">${esc(token)}</b> <span class="text-slate-300">is ${esc(CSS[token] || '')}. Still not the design: compare again.</span>`);
            slip(lineEl(bug.line), `${round.poster.name}: the build had ${bug.wrong}. What does the design use?`, bug.right, `You swapped ${before} for ${token} (${CSS[token] || ''}). The design is ${bug.right}: ${CSS[bug.right] || ''}.`);
            if (!round.done) drawTray();
            return;
        }
        bug.fixed = true;
        paintLine(bug.line);
        fixed++;
        streak++;
        const gained = Math.round(120 + 80 * Math.max(0, round.left / round.total)) + Math.min(streak - 1, 6) * 20;
        score += gained;
        const row = lineEl(bug.line);
        row.classList.add('ring-2', 'ring-neon-lime');
        const { x, y } = fx.center(row);
        fx.burst(x, y, { count: 28, colors: ['#b6ff4a', '#5ef2ff', '#ffffff'] });
        fx.text(x, y - 24, `+${gained}`, '#b6ff4a', 26, 0.9);
        sfx.hit(Math.min(streak, 7));
        shell.bump('score');
        shell.bump('fixed');
        info(`<b class="text-neon-lime">Fixed.</b> <code class="font-mono font-bold text-neon-cyan">${esc(bug.right)}</code> <span class="text-slate-300">is ${esc(CSS[bug.right] || '')}; the build had ${esc(bug.wrong)} (${esc(CSS[bug.wrong] || '')}).</span>`);
        open = null;
        named = false;
        updateStats();
        if (round.bugs.every(item => item.fixed)) {
            round.done = true;
            sfx.perfect();
            const bonus = Math.round(round.left) * 5;
            score += bonus;
            askEl.textContent = 'Sign approved';
            tray.innerHTML = `<p class="px-4 text-center text-sm text-slate-200">${esc(pick(QUIPS.clear))}${bonus ? ` <b class="text-neon-gold">+${bonus} time bonus</b>` : ''}</p>`;
            buildEl.querySelectorAll('[data-line]').forEach(item => item.classList.remove('bg-white/10'));
            updateStats();
            after(2.4, nextRound);
        } else drawTray();
    }

    function timeUp() {
        if (!live()) return;
        round.done = true;
        const left = round.bugs.filter(bug => !bug.fixed);
        lives--;
        slips++;
        streak = 0;
        sfx.hurt();
        fx.shake(buildEl, 9);
        shell.bump('lives');
        left.forEach(bug => review.push({ q: `${round.poster.name}: the build had ${bug.wrong}. What does the design use?`, a: bug.right, note: `Not found before the clock ran out. ${bug.right} is ${CSS[bug.right] || ''}; ${bug.wrong} is ${CSS[bug.wrong] || ''}.` }));
        info(`<b class="text-neon-pink">Out of time.</b> <span class="text-slate-300">${esc(pick(QUIPS.slow))}</span>`);
        reveal();
        updateStats();
        after(4, lives > 0 ? nextRound : finish);
    }

    function nextRound() {
        if (ended) return;
        roundIndex++;
        if (roundIndex >= rounds.length || lives <= 0) return finish();
        round = { ...rounds[roundIndex], done: false };
        round.total = round.poster.time + (firstPlay ? 15 : 0);
        round.left = round.total;
        round.tick = 0;
        open = null;
        named = false;
        const poster = round.poster;
        $('[data-round]').textContent = `Sign ${roundIndex + 1}/${rounds.length} · ${poster.name}`;
        for (const sign of [designEl, buildEl]) {
            sign.className = `relative flex min-h-0 flex-col overflow-hidden rounded-2xl ring-1 ring-white/15 ${poster.look}`;
            const tappable = sign === buildEl;
            sign.querySelector('[data-lines]').innerHTML = poster.lines.map((line, index) => `<${tappable ? 'button' : 'div'} data-line="${index}" class="flex min-h-10 w-full min-w-0 flex-1 items-center rounded-lg px-1.5 text-left outline-0">${lineHtml(line)}</${tappable ? 'button' : 'div'}>`).join('');
        }
        poster.lines.forEach((_, index) => paintLine(index));
        const count = round.bugs.length;
        info(`<b class="text-neon-cyan">${count} ${count === 1 ? 'line' : 'lines'}</b> of the build ${count === 1 ? 'does' : 'do'} not match the design. Find ${count === 1 ? 'it' : 'them'}.`);
        drawTray();
        buildEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
        designEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
        drawLight();
        updateStats();
        sfx.whoosh();
    }

    function drawLight() {
        const part = Math.max(0, round.left / round.total);
        light.style.transform = `scaleX(${part})`;
        const low = part < 0.25;
        light.style.backgroundColor = low ? '#ff4fd8' : '';
        light.style.boxShadow = low ? '0 0 14px rgba(255,79,216,0.9)' : '';
    }

    const onBuild = event => {
        const row = event.target.closest('[data-line]');
        if (row) tapLine(Number(row.dataset.line));
    };
    const onTray = event => {
        const chip = event.target.closest('[data-chip]');
        if (chip) return tapChip(chip.dataset.chip);
        const fix = event.target.closest('[data-fix]');
        if (fix) tapFix(fix.dataset.fix);
    };
    // Keys: 1-9 tap the lines, then the classes in the tray.
    const onKey = event => {
        if (!live() || !/^[1-9]$/.test(event.key)) return;
        const index = Number(event.key) - 1;
        if (!open) {
            if (index < round.poster.lines.length) tapLine(index);
        } else tray.children[index]?.click();
        event.preventDefault();
    };
    buildEl.addEventListener('click', onBuild);
    tray.addEventListener('click', onTray);
    document.addEventListener('keydown', onKey);

    api.test?.({
        state: () => (live() ? { open: open ? { ...open } : null, named, bugs: round.bugs.filter(bug => !bug.fixed).map(bug => ({ ...bug })) } : null),
        tapLine, tapChip, tapFix
    });

    function finish() {
        if (ended) return;
        ended = true;
        const survived = lives > 0;
        const stars = survived && slips <= 1 ? 3 : survived ? 2 : fixed >= Math.ceil(total * 0.6) ? 1 : 0;
        const seen = new Set();
        finished({
            won: stars > 0, score, stars,
            lines: [['Bugs fixed', `${fixed} / ${total}`], ['Slips', `${slips}`], ['Lives left', `${Math.max(0, lives)} / ${LIVES}`], ['Stars', 'finish: 2 · at most 1 slip: 3']],
            review: review.filter(item => !seen.has(item.q + item.a) && seen.add(item.q + item.a)).slice(0, 10)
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
        if (round.left < 5) {
            round.tick -= dt;
            if (round.tick <= 0) {
                round.tick = 0.5;
                sfx.step();
            }
        }
        drawLight();
        if (round.left <= 0) timeUp();
    });
    return done;
}

// Knows where the bugs are (from the game's own state) and makes the same three taps a player does.
export async function bot(hooks) {
    const state = hooks.state();
    if (!state) return;
    if (!state.open) return hooks.tapLine(state.bugs[0].line);
    if (!state.named) return hooks.tapChip(state.open.shown || state.open.wrong);
    hooks.tapFix(state.open.right);
}
