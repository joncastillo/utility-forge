// Small DOM helpers and the frame every game runs in: score bar, pause, countdown, results.
import { sfx } from './sfx.js';
import { fx } from './fx.js';
import { cameo } from './cameo.js';
import { BANTER } from '../../data/cameos.js';

const any = list => list[Math.floor(Math.random() * list.length)];

export const esc = text => String(text ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function h(html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
}

// Calls fn(dt) every frame. Falls back to timers where animation frames do not run (hidden tabs, tests).
export function ticker(fn) {
    let stopped = false;
    let last = performance.now();
    let pending = false;
    const step = () => {
        pending = false;
        if (stopped) return;
        const now = performance.now();
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        fn(dt);
        schedule();
    };
    const schedule = () => {
        if (pending || stopped) return;
        pending = true;
        let done = false;
        const once = () => {
            if (done) return;
            done = true;
            step();
        };
        requestAnimationFrame(once);
        setTimeout(once, 34);
    };
    schedule();
    return () => {
        stopped = true;
    };
}

export const starsHtml = (count, max = 3, size = 'text-xl') =>
    Array.from({ length: max }, (_, index) => `<span class="${size} ${index < count ? 'text-neon-gold drop-shadow-[0_0_8px_rgba(255,210,74,0.8)]' : 'text-white/15'}">&#9733;</span>`).join('');

export function toast(html, tone = 'cyan') {
    let box = document.getElementById('toasts');
    if (!box) {
        box = h('<div id="toasts" class="pointer-events-none fixed right-5 bottom-5 z-[70] flex flex-col items-end gap-2"></div>');
        document.body.append(box);
    }
    const colors = { cyan: 'border-neon-cyan/50', gold: 'border-neon-gold/60', pink: 'border-neon-pink/60' };
    const node = h(`<div class="animate-rise rounded-xl border ${colors[tone] || colors.cyan} bg-void-900/95 px-4 py-2.5 text-sm shadow-xl shadow-black/40">${html}</div>`);
    box.append(node);
    setTimeout(() => node.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateX(20px)' }], { duration: 400, fill: 'forwards' }), 3000);
    setTimeout(() => node.remove(), 3450);
}

// The frame around a game. Games put their playfield into shell.body and read shell.paused.
export function createShell(root, { title, subtitle = '', accent = 'neon-cyan', stats = [] }) {
    const el = h(`
<section class="absolute inset-0 flex flex-col bg-void-950">
  <header class="relative z-20 flex items-center gap-2 border-b border-white/10 bg-void-900/80 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur sm:gap-4 sm:px-5 sm:py-3">
    <button data-act="pause" aria-label="Pause" class="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 text-slate-300 hover:bg-white/10 sm:flex sm:h-auto sm:w-auto sm:gap-1 sm:rounded-lg sm:px-3 sm:py-1.5 sm:text-sm" title="Pause (Esc)">&#10074;&#10074;<kbd class="hidden rounded bg-white/10 px-1.5 text-xs sm:inline">Esc</kbd></button>
    <div class="min-w-0 flex-1">
      <p class="hidden truncate text-xs font-semibold tracking-[0.2em] text-${accent} uppercase sm:block">${esc(subtitle)}</p>
      <h2 class="truncate text-sm leading-tight font-bold sm:text-lg">${esc(title)}</h2>
    </div>
    <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
      ${stats.map(stat => `<div class="min-w-15 rounded-xl border border-white/10 bg-black/30 px-2 py-1 text-right sm:min-w-20 sm:px-3"><p class="text-xs font-semibold tracking-wider text-slate-400 uppercase max-sm:tracking-normal">${esc(stat.label)}</p><p data-stat="${stat.id}" class="font-mono text-base leading-tight font-bold tabular-nums sm:text-lg">0</p></div>`).join('')}
    </div>
  </header>
  <div data-body class="relative min-h-0 flex-1"></div>
</section>`);
    root.append(el);
    cameo.reset();
    const body = el.querySelector('[data-body]');
    const shell = {
        el, body, paused: false, over: false,
        onQuit: null, onRetry: null, onPauseChange: null,
        stat(id, value) {
            const node = el.querySelector(`[data-stat="${id}"]`);
            if (node) node.innerHTML = value;
            if (id === 'streak' || id === 'combo') cameo.streak(value);
        },
        bump(id) {
            el.querySelector(`[data-stat="${id}"]`)?.animate([{ transform: 'scale(1.35)', color: '#ffd24a' }, { transform: 'scale(1)' }], { duration: 300 });
        },
        pause() {
            if (shell.paused || shell.over) return;
            shell.paused = true;
            shell.onPauseChange?.(true);
            const overlay = h(`
<div data-overlay="pause" class="absolute inset-0 z-30 grid place-items-center bg-void-950/75 backdrop-blur-sm">
  <div class="animate-pop w-[min(20rem,calc(100vw-2rem))] rounded-3xl border border-white/10 bg-void-900 p-6 text-center shadow-2xl">
    <h3 class="text-2xl font-bold">Paused</h3>
    <p class="mt-1 mb-5 text-sm text-slate-400">${esc(any(BANTER.paused))}</p>
    <div class="flex flex-col gap-2">
      <button data-act="resume" class="rounded-xl bg-neon-cyan px-4 py-2.5 font-bold text-void-950 hover:brightness-110">Resume</button>
      <button data-act="retry" class="rounded-xl border border-white/15 px-4 py-2.5 font-semibold hover:bg-white/10">Restart</button>
      <button data-act="quit" class="rounded-xl border border-white/15 px-4 py-2.5 font-semibold hover:bg-white/10">Back to the map</button>
    </div>
  </div>
</div>`);
            el.append(overlay);
            overlay.querySelector('[data-act="resume"]').focus();
        },
        resume() {
            if (!shell.paused) return;
            el.querySelector('[data-overlay="pause"]')?.remove();
            shell.paused = false;
            shell.onPauseChange?.(false);
        },
        async countdown(seconds = 3) {
            const overlay = h('<div class="pointer-events-none absolute inset-0 z-30 grid place-items-center"></div>');
            el.append(overlay);
            for (let n = seconds; n > 0; n--) {
                overlay.innerHTML = `<p class="animate-pop text-9xl font-black text-white drop-shadow-[0_0_30px_rgba(94,242,255,0.8)]">${n}</p>`;
                sfx.count();
                await new Promise(resolve => setTimeout(resolve, 650));
            }
            overlay.innerHTML = `<p class="animate-pop px-4 text-center text-7xl font-black text-neon-lime drop-shadow-[0_0_30px_rgba(182,255,74,0.8)] sm:text-8xl">${any(BANTER.go)}</p>`;
            sfx.go();
            setTimeout(() => overlay.remove(), 450);
        },
        // Shows the results and resolves with the button the player chose: retry, map or next.
        results({ won, title, score, stars, lines = [], review = [], best, improved, hasNext }) {
            shell.over = true;
            el.querySelector('[data-overlay="pause"]')?.remove();
            const overlay = h(`
<div class="absolute inset-0 z-40 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-void-950/80 p-4 backdrop-blur-sm sm:p-6">
  <div class="animate-pop w-full max-w-xl rounded-3xl border border-white/10 bg-void-900 p-5 shadow-2xl sm:p-7">
    <p class="text-center text-xs font-bold tracking-[0.3em] uppercase ${won ? 'text-neon-lime' : 'text-neon-pink'}">${esc(any(won ? BANTER.won : BANTER.failed))}</p>
    <h3 class="mt-1 text-center text-3xl font-black">${esc(title)}</h3>
    <div data-stars class="my-4 flex justify-center gap-3">${starsHtml(0, 3, 'text-5xl')}</div>
    <p class="text-center font-mono text-5xl font-black tabular-nums">${score.toLocaleString()}</p>
    <p class="mb-5 text-center text-sm text-slate-400">${improved?.score ? '<span class="font-bold text-neon-gold">New best!</span>' : `Best: ${(best || 0).toLocaleString()}`}</p>
    <dl class="mb-5 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">${lines.map(([label, value]) => `<div class="flex justify-between rounded-lg bg-black/30 px-3 py-2"><dt class="text-slate-400">${esc(label)}</dt><dd class="font-mono font-bold">${esc(value)}</dd></div>`).join('')}</dl>
    ${review.length ? `<div class="mb-5"><p class="mb-2 text-xs font-bold tracking-widest text-slate-400 uppercase">Worth another look</p><ul class="max-h-48 space-y-1.5 overflow-y-auto pr-1 text-sm">${review.map(item => `<li class="rounded-lg border border-white/5 bg-black/30 px-3 py-2"><span class="text-slate-300">${esc(item.q)}</span> <span class="text-slate-500">&rarr;</span> <code class="font-bold text-neon-cyan">${esc(item.a)}</code>${item.note ? `<p class="mt-0.5 text-xs text-slate-500">${esc(item.note)}</p>` : ''}</li>`).join('')}</ul></div>` : ''}
    <div class="flex gap-2">
      <button data-act="map" class="flex-1 rounded-xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">Map</button>
      <button data-act="retry" class="flex-1 rounded-xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">Retry <kbd class="ml-1 rounded bg-white/10 px-1.5 text-xs">R</kbd></button>
      ${hasNext && stars > 0 ? '<button data-act="next" class="flex-1 rounded-xl bg-neon-cyan px-4 py-3 font-bold text-void-950 hover:brightness-110">Next</button>' : ''}
    </div>
  </div>
</div>`);
            el.append(overlay);
            cameo.show(won ? (stars === 3 ? 'flawless' : 'win') : 'fail', { where: 'corner', force: true, delay: 700 + stars * 380 });
            const starBox = overlay.querySelector('[data-stars]');
            for (let index = 0; index < stars; index++) {
                setTimeout(() => {
                    starBox.innerHTML = starsHtml(index + 1, 3, 'text-5xl');
                    starBox.children[index].animate([{ transform: 'scale(2.2) rotate(-30deg)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.5,.4,1)' });
                    sfx.star(index);
                    const { x, y } = fx.center(starBox.children[index]);
                    fx.burst(x, y, { count: 18, colors: ['#ffd24a', '#fff3b0'], speed: 220, gravity: 120 });
                }, 450 + index * 380);
            }
            if (won) {
                sfx.win();
                if (stars === 3) setTimeout(() => fx.confetti(), 1500);
            } else {
                sfx.lose();
            }
            return new Promise(resolve => {
                overlay.addEventListener('click', event => {
                    const act = event.target.closest('[data-act]')?.dataset.act;
                    if (act) resolve(act);
                });
                shell.resolveResults = resolve;
                (overlay.querySelector('[data-act="next"]') || overlay.querySelector('[data-act="retry"]')).focus();
            });
        },
        destroy() {
            document.removeEventListener('keydown', onKey, true);
            cameo.clear();
            el.remove();
        }
    };

    function onKey(event) {
        if (event.key === 'Escape') {
            event.preventDefault();
            if (shell.over) return shell.resolveResults?.('map');
            shell.paused ? shell.resume() : shell.pause();
        } else if (shell.over && (event.key === 'r' || event.key === 'R') && document.activeElement?.tagName !== 'INPUT') {
            shell.resolveResults?.('retry');
        }
    }
    document.addEventListener('keydown', onKey, true);
    el.addEventListener('click', event => {
        const act = event.target.closest('[data-act]')?.dataset.act;
        if (act === 'pause') shell.pause();
        if (act === 'resume') shell.resume();
        if (act === 'retry' && !shell.over) shell.onRetry?.();
        if (act === 'quit') shell.onQuit?.();
    });
    window.addEventListener('blur', () => !window.__autotest && shell.pause(), { once: true });
    return shell;
}
