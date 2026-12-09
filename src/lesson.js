// A chapter's lesson: a few cards, each with a live demo. Click the chips to put classes on the demo
// and see the CSS Tailwind writes for them.
import { h, esc } from './core/ui.js';
import { sfx } from './core/sfx.js';
import { tokensOf, ruleText, compiled } from './core/tw.js';

export function runLesson(root, chapter, number) {
    const steps = chapter.lesson;
    let index = 0;
    const el = h(`
<section class="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-void-950/85 p-6 backdrop-blur-md">
  <div class="animate-pop flex w-full max-w-5xl flex-col rounded-3xl border border-white/10 bg-void-900 shadow-2xl" style="--accent:${chapter.color}">
    <header class="flex items-center gap-4 border-b border-white/10 px-6 py-4">
      <div class="grid size-11 place-items-center rounded-xl font-display text-lg font-black text-void-950" style="background:${chapter.color}">${number}</div>
      <div class="min-w-0 flex-1">
        <p class="text-xs font-bold tracking-[0.25em] text-slate-400 uppercase">Lesson</p>
        <h2 class="truncate text-xl font-bold">${esc(chapter.title)}</h2>
      </div>
      <div data-dots class="flex gap-1.5"></div>
      <button data-act="close" class="ml-3 rounded-lg border border-white/15 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10">Close <kbd class="ml-1 rounded bg-white/10 px-1.5 text-xs">Esc</kbd></button>
    </header>
    <div data-step class="grid min-h-[26rem] gap-6 p-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"></div>
    <footer class="flex items-center gap-3 border-t border-white/10 px-6 py-4">
      <button data-act="prev" class="rounded-xl border border-white/15 px-4 py-2.5 font-semibold hover:bg-white/10 disabled:opacity-30">&larr; Back</button>
      <p class="flex-1 text-center text-sm text-slate-500">Click the chips to try classes. <kbd class="rounded bg-white/10 px-1.5 text-xs">&larr;</kbd> <kbd class="rounded bg-white/10 px-1.5 text-xs">&rarr;</kbd> to move between cards.</p>
      <button data-act="next" class="rounded-xl px-5 py-2.5 font-bold text-void-950 hover:brightness-110" style="background:${chapter.color}">Next &rarr;</button>
    </footer>
  </div>
</section>`);
    root.append(el);
    const $ = selector => el.querySelector(selector);
    let resizeObserver = null;

    return new Promise(resolve => {
        function close(result) {
            document.removeEventListener('keydown', onKey, true);
            resizeObserver?.disconnect();
            el.remove();
            resolve(result);
        }

        function render() {
            resizeObserver?.disconnect();
            const step = steps[index];
            const demo = step.demo;
            $('[data-dots]').innerHTML = steps.map((_, i) => `<span class="h-2 rounded-full transition-all ${i === index ? 'w-6' : 'w-2 bg-white/20'}" style="${i === index ? `background:${chapter.color}` : ''}"></span>`).join('');
            $('[data-step]').innerHTML = `
<div class="flex flex-col">
  <p class="text-xs font-bold tracking-widest text-slate-500 uppercase">Card ${index + 1} of ${steps.length}</p>
  <h3 class="mt-1 mb-3 text-3xl font-black">${esc(step.title)}</h3>
  <p class="lesson-text text-lg leading-relaxed text-slate-300">${step.text}</p>
  <div class="mt-auto pt-6">
    <p class="mb-1 text-xs font-bold tracking-widest text-slate-500 uppercase">CSS that Tailwind wrote</p>
    <pre data-css class="max-h-56 min-h-24 overflow-auto rounded-xl border border-white/5 bg-black/40 p-3 font-mono text-sm leading-relaxed text-indigo-200"></pre>
  </div>
</div>
<div class="flex min-w-0 flex-col gap-3">
  <div class="rounded-2xl border border-white/10 bg-black/30 p-2">
    <div data-resize class="${demo.resizable ? 'lesson-resize' : ''} lesson-stage rounded-xl p-5" style="${demo.resizable ? 'width: 100%' : ''}">${demo.html}</div>
    ${demo.resizable ? '<p class="mt-1 text-center text-xs text-slate-400">Drag the bottom-right corner to resize: <b data-width class="font-mono text-neon-cyan"></b></p>' : ''}
  </div>
  <p class="font-mono text-sm text-slate-400">class="<span data-classes class="text-white"></span>"</p>
  <div class="flex flex-col gap-2">${demo.groups.map((group, g) => `
    <div class="flex flex-wrap gap-1.5">${group.map((option, o) => `<button data-g="${g}" data-o="${o}" class="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 font-mono text-sm text-slate-300 transition hover:border-white/40">${option ? esc(option) : '<span class="text-slate-500">none</span>'}</button>`).join('')}</div>`).join('')}
  </div>
</div>`;
            const target = $('[data-step] [data-demo]');
            const base = target.getAttribute('class') || '';
            const picks = demo.groups.map(() => 0);
            const apply = async () => {
                const chosen = demo.groups.map((group, g) => group[picks[g]]).filter(Boolean);
                target.setAttribute('class', `${base} ${chosen.join(' ')}`.trim());
                $('[data-classes]').innerHTML = `<span class="text-slate-500">${esc(base)}</span> ${chosen.map(c => `<b style="color:${chapter.color}">${esc(c)}</b>`).join(' ')}`;
                for (const button of el.querySelectorAll('[data-g]')) {
                    const on = picks[Number(button.dataset.g)] === Number(button.dataset.o);
                    button.style.borderColor = on ? chapter.color : '';
                    button.style.color = on ? chapter.color : '';
                }
                const tokens = chosen.flatMap(tokensOf);
                const box = $('[data-css]');
                if (!tokens.length) {
                    box.textContent = '/* pick a class on the right */';
                    return;
                }
                await compiled(tokens);
                if (!box.isConnected) return;
                box.textContent = tokens.map(token => ruleText(token) || `/* ${token}: no CSS */`).join('\n\n');
            };
            el.querySelectorAll('[data-g]').forEach(button => button.addEventListener('click', () => {
                picks[Number(button.dataset.g)] = Number(button.dataset.o);
                sfx.click();
                apply();
            }));
            apply();
            if (demo.resizable) {
                const stage = $('[data-resize]');
                const label = $('[data-width]');
                resizeObserver = new ResizeObserver(() => {
                    label.textContent = `${Math.round(stage.getBoundingClientRect().width)}px`;
                });
                resizeObserver.observe(stage);
            }
            $('[data-act="prev"]').disabled = index === 0;
            $('[data-act="next"]').innerHTML = index === steps.length - 1 ? 'Finish lesson &check;' : 'Next &rarr;';
        }

        function go(delta) {
            if (index + delta < 0) return;
            if (index + delta >= steps.length) {
                sfx.win();
                return close('done');
            }
            index += delta;
            sfx.step();
            render();
        }

        function onKey(event) {
            if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close('closed');
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                event.stopPropagation();
                go(1);
            } else if (event.key === 'ArrowLeft') {
                event.preventDefault();
                event.stopPropagation();
                go(-1);
            }
        }
        document.addEventListener('keydown', onKey, true);
        el.addEventListener('click', event => {
            const act = event.target.closest('[data-act]')?.dataset.act;
            if (act === 'close') close('closed');
            if (act === 'prev') go(-1);
            if (act === 'next') go(1);
        });
        render();
        el.goto = i => {
            index = i;
            render();
        };
        el.finish = () => close('done');
    });
}
