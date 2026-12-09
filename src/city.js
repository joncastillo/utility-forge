// The map: a rain-soaked night city, one district per chapter. Each district is a photographic plate brought to
// life by the rain renderer. Swipe, use the arrows or tap the route at the top to travel between districts.
// Same interface as before: select, refresh, selected, pause, resume, destroy, backdrop.
import { createRain, preloadPlate } from './core/rain.js';
import { esc } from './core/ui.js';

// Portrait screens get the tall plate, painted for that shape.
export const plateFor = chapter => `/art/ch-${chapter.id}${innerWidth / innerHeight < 0.9 ? '-tall' : ''}.webp`;

export function createHub(container, options) {
    const { chapters } = options;
    let selected = options.selected || 0;
    const scene = createRain(container, { url: plateFor(chapters[selected]), drops: 0.3, rain: 1 });

    const ui = document.createElement('div');
    ui.className = 'pointer-events-none absolute inset-0';
    ui.innerHTML = `
<div class="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,4,12,0.55)_0%,transparent_22%,transparent_45%,rgba(4,4,12,0.85)_100%)] sm:bg-[linear-gradient(90deg,rgba(4,4,12,0.75)_0%,transparent_45%),linear-gradient(180deg,rgba(4,4,12,0.5)_0%,transparent_25%)]"></div>
<nav data-route class="pointer-events-auto absolute inset-x-0 top-[calc(max(0.875rem,env(safe-area-inset-top))+3.25rem)] overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] sm:top-20 sm:right-[27.5rem] sm:left-5 sm:px-0">
  <ol class="relative flex w-max items-center gap-0 py-2"></ol>
</nav>
<div data-district class="absolute inset-x-5 bottom-[calc(56dvh+1rem)] sm:right-[28rem] sm:bottom-24 sm:left-8"></div>
<button data-step="-1" aria-label="Previous district" class="pointer-events-auto absolute top-1/2 left-3 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-void-950/50 text-2xl text-white/80 backdrop-blur transition hover:scale-110 hover:bg-void-950/80 sm:grid">&lsaquo;</button>
<button data-step="1" aria-label="Next district" class="pointer-events-auto absolute top-1/2 right-[27.5rem] hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-void-950/50 text-2xl text-white/80 backdrop-blur transition hover:scale-110 hover:bg-void-950/80 sm:grid">&rsaquo;</button>`;
    container.append(ui);
    const route = ui.querySelector('[data-route] ol');
    const title = ui.querySelector('[data-district]');

    function refresh() {
        route.innerHTML = chapters.map((chapter, index) => {
            const open = options.isOpen(index);
            const { stars, max } = options.starsFor(index);
            const done = open && stars === max && max > 0;
            const on = index === selected;
            return `
<li class="flex items-center">
  ${index ? `<span class="h-px w-4 sm:w-6 ${open ? 'bg-white/40' : 'bg-white/10'}"></span>` : ''}
  <button data-pick="${index}" aria-label="Chapter ${index + 1}: ${esc(chapter.title)}${open ? '' : ' (locked)'}" class="relative grid size-11 shrink-0 place-items-center rounded-full border font-mono text-sm font-bold backdrop-blur transition ${on ? 'scale-110 border-white text-void-950 shadow-[0_0_24px_var(--c)]' : open ? 'border-white/30 bg-void-950/60 text-white hover:border-white/70' : 'border-white/10 bg-void-950/60 text-white/30'}" style="--c:${chapter.color};${on ? `background:${chapter.color}` : ''}">
    ${open ? index + 1 : '&#128274;'}
    ${done ? '<span class="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-neon-gold text-[0.6rem] text-void-950">&#9733;</span>' : ''}
  </button>
</li>`;
        }).join('');
        const chapter = chapters[selected];
        const open = options.isOpen(selected);
        const { stars, max } = options.starsFor(selected);
        title.innerHTML = `
<div class="animate-rise" style="--c:${chapter.color}">
  <p class="text-xs font-bold tracking-[0.35em] uppercase drop-shadow" style="color:${chapter.color}">District ${String(selected + 1).padStart(2, '0')} &middot; ${open ? `&#9733; ${stars}/${max}` : 'Locked'}</p>
  <h2 class="mt-1 text-4xl leading-[0.95] font-black tracking-tight text-balance text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)] sm:text-6xl">${esc(chapter.title)}</h2>
</div>`;
        route.querySelector(`[data-pick="${selected}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }

    function select(index) {
        const next = Math.max(0, Math.min(chapters.length - 1, index));
        selected = next;
        scene.show(plateFor(chapters[next]));
        // Warm the neighbors, so the next swipe crossfades at once.
        [next - 1, next + 1].filter(i => i >= 0 && i < chapters.length).forEach(i => preloadPlate(plateFor(chapters[i])));
        refresh();
    }

    ui.addEventListener('click', event => {
        const pick = event.target.closest('[data-pick]');
        if (pick) options.onPick?.(Number(pick.dataset.pick));
        const step = event.target.closest('[data-step]');
        if (step) options.onPick?.(selected + Number(step.dataset.step));
    });

    // Swipes on the scene itself.
    let start = null;
    const onDown = event => {
        if (event.target.closest('button, aside, nav')) return;
        start = { x: event.clientX, y: event.clientY, t: performance.now() };
    };
    const onUp = event => {
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        const quick = performance.now() - start.t < 700;
        start = null;
        if (quick && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) options.onPick?.(selected + (dx < 0 ? 1 : -1));
    };
    container.addEventListener('pointerdown', onDown);
    container.addEventListener('pointerup', onUp);

    refresh();
    select(selected);

    return {
        select, refresh,
        get selected() {
            return selected;
        },
        backdrop(url) {
            scene.show(url || plateFor(chapters[selected]));
        },
        setChrome(visible) {
            ui.classList.toggle('hidden', !visible);
        },
        pause() {
            scene.pause();
        },
        resume() {
            scene.resume();
        },
        destroy() {
            scene.destroy();
            ui.remove();
            container.removeEventListener('pointerdown', onDown);
            container.removeEventListener('pointerup', onUp);
        }
    };
}
