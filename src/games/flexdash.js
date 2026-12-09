// Flex Dash: walls with holes rush toward your crew. Rearrange the crew with flexbox classes, by
// hotkey or click, so every block fits its own colored hole before the wall arrives.
// The run is GOAL walls long. Early walls differ from your layout in one property, then two, then anything goes,
// and each wall arrives sooner than the last. Three crashes end the run.
import { h, esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { precompile } from '../core/tw.js';

const W = 560;
const H = 240;
const PAD = 40;
const COLORS = ['#5ef2ff', '#ff4fd8', '#ffd24a'];
const GOAL = 20;      // walls to pass; the run ends there
const RAMP = 0.22;    // seconds less for every wall passed
const MIN_TIME = 2.8; // the fastest a wall gets
const TOUCH_TIME = 1.2; // taps are slower than hotkeys: touch screens get a fifth more time

export const GROUPS = {
    justify: { css: 'justify-content', keys: ['1', '2', '3', '4', '5', '6'], options: ['justify-start', 'justify-center', 'justify-end', 'justify-between', 'justify-around', 'justify-evenly'] },
    items: { css: 'align-items', keys: ['q', 'w', 'e'], options: ['items-start', 'items-center', 'items-end'] },
    direction: { css: 'flex-direction', keys: ['a', 's', 'd', 'f'], options: ['flex-row', 'flex-col', 'flex-row-reverse', 'flex-col-reverse'] },
    gap: { css: 'gap', keys: ['z', 'x', 'c'], options: ['gap-0', 'gap-3', 'gap-6'] }
};

const pick = list => list[Math.floor(Math.random() * list.length)];

export default async function flexdash(shell, game, api) {
    const groups = Object.entries(game.groups).map(([name, allowed]) => ({ name, ...GROUPS[name], options: allowed.map(index => GROUPS[name].options[index]), keys: allowed.map(index => GROUPS[name].keys[index]) }));
    const base = game.base || '';
    const learning = !api.stars(game.id);
    const touch = matchMedia('(pointer: coarse)').matches;
    const goal = game.goal || GOAL;
    const choice = Object.fromEntries(groups.map(group => [group.name, group.options[0]]));

    shell.body.innerHTML = `
<div class="relative flex h-full flex-col overflow-hidden bg-linear-to-b from-void-900 via-[#160a35] to-void-950">
  <div data-stage class="dash-stage relative min-h-0 flex-1">
    <div class="dash-sun"></div>
    <div data-floor class="dash-floor"></div>
    <div data-track class="dash-track">
      <div data-ghost class="dash-crew invisible border-2 ${base}"></div>
      <div data-walls class="dash-walls"></div>
      <div data-crew class="dash-crew flex rounded-2xl border-2 border-dashed border-white/25 ${base}"></div>
    </div>
    <div data-callout class="pointer-events-none absolute inset-x-0 top-6 text-center"></div>
  </div>
  <div class="relative z-10 border-t border-white/10 bg-void-900/95 px-5 py-3 backdrop-blur">
    <p class="mb-2 font-mono text-sm text-slate-400">&lt;div class="<span data-classes class="text-neon-cyan"></span>"&gt;</p>
    <div class="grid gap-2" style="grid-template-columns: repeat(${groups.length}, minmax(0, auto));">
      ${groups.map(group => `
      <div>
        <p class="mb-1 text-xs font-bold whitespace-nowrap text-slate-400 uppercase">${esc(group.css)}</p>
        <div class="flex flex-wrap gap-1.5">${group.options.map((option, index) => `
          <button data-group="${group.name}" data-option="${option}" class="flex min-h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 font-mono text-sm leading-tight text-slate-300 transition hover:border-white/30">
            <kbd class="rounded bg-white/10 px-1.5 text-xs uppercase">${group.keys[index]}</kbd>${option}
          </button>`).join('')}
        </div>
      </div>`).join('')}
    </div>
  </div>
</div>`;
    const crew = shell.body.querySelector('[data-crew]');
    const ghost = shell.body.querySelector('[data-ghost]');
    const wallsBox = shell.body.querySelector('[data-walls]');
    const floor = shell.body.querySelector('[data-floor]');
    const callout = shell.body.querySelector('[data-callout]');
    const classesOut = shell.body.querySelector('[data-classes]');
    const track = shell.body.querySelector('[data-track]');

    for (const [index, color] of COLORS.entries()) {
        crew.append(h(`<div class="dash-block size-14 shrink-0 rounded-xl" style="--c:${color}"><span>${index + 1}</span></div>`));
        ghost.append(h('<div class="size-14 shrink-0"></div>'));
    }

    // Tailwind writes the CSS for every option now, so a keypress changes the layout instantly.
    const { holder } = await precompile([base, ...groups.flatMap(group => group.options)].filter(Boolean));

    function classesFor(values) {
        return ['flex', base, ...groups.map(group => values[group.name])].filter(Boolean).join(' ');
    }

    function boxesOf(container) {
        return [...container.children].map(child => ({ x: child.offsetLeft, y: child.offsetTop, w: child.offsetWidth, h: child.offsetHeight }));
    }

    function applyChoice(animate = true) {
        const before = [...crew.children].map(child => child.getBoundingClientRect());
        crew.className = `dash-crew flex rounded-2xl border-2 border-dashed border-white/25 ${classesFor(choice).replace('flex ', '')}`;
        classesOut.textContent = classesFor(choice);
        for (const button of shell.body.querySelectorAll('[data-option]')) {
            const active = choice[button.dataset.group] === button.dataset.option;
            button.classList.toggle('border-neon-cyan', active);
            button.classList.toggle('text-neon-cyan', active);
            button.classList.toggle('bg-neon-cyan/10', active);
        }
        if (!animate) return;
        // Layout jumps instantly; animate each block from where it was, so the move is visible.
        [...crew.children].forEach((child, index) => {
            const after = child.getBoundingClientRect();
            const dx = before[index].left - after.left;
            const dy = before[index].top - after.top;
            if (dx || dy) child.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 160, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
        });
    }
    applyChoice(false);

    function set(groupName, option) {
        if (choice[groupName] === option || shell.paused || shell.over) return;
        choice[groupName] = option;
        sfx.click();
        applyChoice();
    }

    const keyMap = new Map(groups.flatMap(group => group.keys.map((key, index) => [key, [group.name, group.options[index]]])));
    const onKey = event => {
        const entry = keyMap.get(event.key.toLowerCase());
        if (entry) {
            event.preventDefault();
            set(...entry);
        }
    };
    document.addEventListener('keydown', onKey);
    shell.body.addEventListener('click', event => {
        const button = event.target.closest('[data-option]');
        if (button) set(button.dataset.group, button.dataset.option);
    });

    function fitTrack() {
        const stage = track.parentElement;
        const scale = Math.min(1, (stage.clientWidth - 40) / (W + PAD * 2), (stage.clientHeight - 60) / (H + PAD * 2 + 80));
        track.style.setProperty('--fit', scale.toFixed(3));
    }
    fitTrack();
    const resizer = new ResizeObserver(fitTrack);
    resizer.observe(track.parentElement);

    // A target layout that differs from the current one and from the last wall. The first walls change one property
    // of the layout you have, the next ones two, and after that every property is drawn fresh.
    let lastTarget = '';
    function makeTarget() {
        const changes = passed < 4 ? 1 : passed < 10 ? 2 : groups.length;
        for (let attempt = 0; attempt < 16; attempt++) {
            const values = Object.fromEntries(groups.map(group => [group.name, pick(group.options)]));
            if (changes < groups.length) {
                const changed = [...groups].sort(() => Math.random() - 0.5).slice(0, changes);
                for (const group of groups) values[group.name] = changed.includes(group) ? pick(group.options.filter(option => option !== choice[group.name])) : choice[group.name];
            }
            ghost.className = `dash-crew invisible border-2 ${classesFor(values)}`;
            const holes = boxesOf(ghost);
            const signature = JSON.stringify(holes);
            if (signature === lastTarget || signature === JSON.stringify(boxesOf(crew))) continue;
            lastTarget = signature;
            return { values, holes };
        }
        const values = Object.fromEntries(groups.map(group => [group.name, pick(group.options)]));
        ghost.className = `dash-crew invisible border-2 ${classesFor(values)}`;
        return { values, holes: boxesOf(ghost) };
    }

    function wallSvg(holes) {
        const outer = `M0 0H${W + PAD * 2}V${H + PAD * 2}H0Z`;
        const cut = holes.map(hole => {
            const x = hole.x + PAD - 6;
            const y = hole.y + PAD - 6;
            return `M${x} ${y}h${hole.w + 12}v${hole.h + 12}h${-(hole.w + 12)}Z`;
        }).join(' ');
        const rims = holes.map((hole, index) => `<rect x="${hole.x + PAD - 6}" y="${hole.y + PAD - 6}" width="${hole.w + 12}" height="${hole.h + 12}" rx="10" fill="none" stroke="${COLORS[index]}" stroke-width="4" filter="url(#glow)"/>`).join('');
        return `<svg viewBox="0 0 ${W + PAD * 2} ${H + PAD * 2}" width="${W + PAD * 2}" height="${H + PAD * 2}">
<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="wallfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1660"/><stop offset="1" stop-color="#120a30"/></linearGradient>
<pattern id="hex" width="28" height="24" patternUnits="userSpaceOnUse"><path d="M7 0h14l7 12-7 12H7L0 12Z" fill="none" stroke="rgba(164,139,255,0.18)" stroke-width="1"/></pattern></defs>
<path d="${outer} ${cut}" fill="url(#wallfill)" fill-rule="evenodd"/>
<path d="${outer} ${cut}" fill="url(#hex)" fill-rule="evenodd"/>
<rect x="2" y="2" width="${W + PAD * 2 - 4}" height="${H + PAD * 2 - 4}" rx="8" fill="none" stroke="#a48bff" stroke-width="3" opacity="0.8"/>
${rims}</svg>`;
    }

    let score = 0;
    let lives = 3;
    let passed = 0;
    let streak = 0;
    const review = [];
    let wall = null;
    let travel = 0;
    const updateStats = () => {
        shell.stat('score', score.toLocaleString());
        shell.stat('walls', `${passed}<span class="text-xs text-slate-400">/${goal}</span>`);
        shell.stat('lives', '<span class="text-neon-pink">' + '&#9829;'.repeat(lives) + '</span><span class="text-white/15">' + '&#9829;'.repeat(3 - lives) + '</span>');
    };
    updateStats();

    function launch() {
        const target = makeTarget();
        // A replay starts quicker; the pace then tightens with every wall passed.
        const duration = Math.max(game.minTime || MIN_TIME, (game.startTime || 6.5) - (learning ? 0 : 1.5) - passed * RAMP) * (touch ? TOUCH_TIME : 1);
        const el = h(`<div class="dash-wall">${wallSvg(target.holes)}${learning && passed < 4 ? `<p class="dash-wall-hint">${esc(groups.map(group => target.values[group.name]).join(' '))}</p>` : ''}</div>`);
        wallsBox.append(el);
        wall = { el, target, z: -2600, speed: 2600 / duration, judged: false };
    }

    function judge() {
        const blocks = boxesOf(crew);
        return wall.target.holes.every((hole, index) => Math.abs(hole.x - blocks[index].x) <= 4 && Math.abs(hole.y - blocks[index].y) <= 4);
    }

    let finished = null;
    const done = new Promise(resolve => {
        finished = resolve;
    });

    api.test?.({ target: () => wall && !wall.judged ? wall.target.values : null, set });

    await shell.countdown();
    launch();

    api.loop(dt => {
        travel += dt * (wall ? wall.speed : 600);
        floor.style.backgroundPosition = `0 ${travel % 80}px`;
        if (!wall) return;
        wall.z += wall.speed * dt * (wall.cleared ? 2.5 : 1); // a wall you passed gets out of the way quickly
        wall.el.style.transform = `translate(-50%, -50%) translateZ(${wall.z}px)`;
        if (!wall.judged && wall.z >= 0) {
            wall.judged = true;
            if (judge()) {
                wall.cleared = true;
                passed++;
                streak++;
                const gained = Math.round(100 * (1 + Math.min(streak, 15) * 0.15) + wall.speed * 0.05);
                score += gained;
                sfx.whoosh();
                sfx.hit(Math.min(streak, 7));
                const { x, y } = fx.center(crew);
                fx.text(x, y - 80, `+${gained}`, '#b6ff4a', 30);
                for (const block of crew.children) {
                    const point = fx.center(block);
                    fx.burst(point.x, point.y, { count: 10, colors: [block.style.getPropertyValue('--c')], speed: 200 });
                }
                shell.bump('score');
            } else {
                lives--;
                streak = 0;
                sfx.hurt();
                fx.shake(shell.body, 16);
                const { x, y } = fx.center(crew);
                fx.burst(x, y, { count: 60, colors: ['#a48bff', '#ff4fd8', '#ffffff'], speed: 520 });
                const needed = groups.map(group => wall.target.values[group.name]).join(' ');
                review.push({ q: 'A wall needed', a: needed, note: `You had: ${groups.map(group => choice[group.name]).join(' ')}` });
                callout.innerHTML = `<p class="animate-pop inline-block rounded-2xl border border-neon-pink/60 bg-void-900/90 px-5 py-3 font-mono text-lg">Needed <span class="font-bold text-neon-pink">${esc(needed)}</span></p>`;
                setTimeout(() => {
                    callout.innerHTML = '';
                }, 2200);
                wall.el.classList.add('dash-wall-broken');
            }
            updateStats();
        }
        if (wall.z > 700) {
            wall.el.remove();
            wall = null;
            if (lives <= 0 || passed >= goal) return finish();
            setTimeout(() => !shell.over && launch(), 350);
        }
    });

    function finish() {
        if (shell.over) return;
        shell.over = true;
        document.removeEventListener('keydown', onKey);
        resizer.disconnect();
        holder.remove();
        const [one, two, three] = game.stars;
        // The third star also needs a nearly clean run: one crash at most.
        const stars = passed >= three && lives >= 2 ? 3 : passed >= two ? 2 : passed >= one ? 1 : 0;
        finished({
            won: stars > 0, score, stars,
            lines: [['Walls passed', `${passed} / ${goal}`], ['Lives left', `${Math.max(0, lives)} / 3`], ['Star targets', `${one} / ${two} / ${three} walls`], ['3 stars also needs', 'one crash at most'], ['Groups', groups.map(group => group.css).join(', ')]],
            review
        });
    }

    shell.onCleanup = () => {
        document.removeEventListener('keydown', onKey);
        resizer.disconnect();
        holder.remove();
    };
    return done;
}
