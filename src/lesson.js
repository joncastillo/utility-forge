// A chapter's lesson: a few cards, each with a live demo. Click the chips to put classes on the demo
// and see the CSS Tailwind writes for them.
import { h, esc } from './core/ui.js';
import { sfx } from './core/sfx.js';
import { narratorVoice } from './core/voice.js';
import { tokensOf, ruleText, compiled } from './core/tw.js';

export function runLesson(root, chapter, number) {
    const steps = chapter.lesson;
    let index = 0;
    const el = h(`
<section class="absolute inset-0 z-30 grid grid-cols-[minmax(0,1fr)] justify-items-center overflow-y-auto overscroll-contain bg-void-950/85 backdrop-blur-md sm:place-items-center sm:p-6">
  <div class="animate-pop flex min-h-full w-full max-w-5xl flex-col bg-void-900 shadow-2xl sm:min-h-0 sm:rounded-3xl sm:border sm:border-white/10" style="--accent:${chapter.color}">
    <header class="sticky top-0 z-10 flex items-center gap-3 border-b border-white/10 bg-void-900/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur sm:static sm:gap-4 sm:rounded-t-3xl sm:px-6 sm:py-4">
      <div class="grid size-10 shrink-0 place-items-center rounded-xl font-display text-lg font-black text-void-950 sm:size-11" style="background:${chapter.color}">${number}</div>
      <div class="min-w-0 flex-1">
        <p class="text-xs font-bold tracking-[0.25em] text-slate-400 uppercase">Lesson</p>
        <h2 class="truncate text-lg font-bold sm:text-xl">${esc(chapter.title)}</h2>
      </div>
      <div data-dots class="hidden gap-1.5 sm:flex"></div>
      <button data-act="narrator" class="hidden size-11 shrink-0 place-items-center rounded-xl border border-white/15 font-display text-sm font-black hover:bg-white/10"></button>
      <button data-act="voice" class="hidden size-11 shrink-0 place-items-center rounded-xl border border-white/15 text-lg hover:bg-white/10"></button>
      <button data-act="close" aria-label="Close lesson" class="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 text-slate-300 hover:bg-white/10 sm:ml-3 sm:flex sm:h-auto sm:w-auto sm:gap-1 sm:rounded-lg sm:px-3 sm:py-1.5 sm:text-sm"><span class="text-xl leading-none sm:hidden">&times;</span><span class="hidden sm:inline">Close</span><kbd class="hidden rounded bg-white/10 px-1.5 text-xs sm:inline">Esc</kbd></button>
    </header>
    <div data-step class="grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-5 p-4 sm:p-6 lg:min-h-[26rem] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-[auto_1fr] lg:gap-6"></div>
    <footer class="sticky bottom-0 z-10 flex items-center gap-3 border-t border-white/10 bg-void-900/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:rounded-b-3xl sm:px-6 sm:py-4">
      <button data-act="prev" aria-label="Previous card" class="h-12 rounded-xl border border-white/15 px-4 font-semibold hover:bg-white/10 disabled:opacity-30 sm:h-auto sm:py-2.5">&larr;<span class="hidden sm:inline"> Back</span></button>
      <p class="flex-1 text-center text-sm text-slate-500"><span data-progress class="font-mono sm:hidden"></span><span class="hidden sm:inline"><span class="touch-only">Tap the chips to try classes.</span><span class="keys-only">Click the chips to try classes. <kbd class="rounded bg-white/10 px-1.5 text-xs">&larr;</kbd> <kbd class="rounded bg-white/10 px-1.5 text-xs">&rarr;</kbd> to move between cards.</span></span></p>
      <button data-act="next" class="h-12 rounded-xl px-5 font-bold text-void-950 hover:brightness-110 sm:h-auto sm:py-2.5" style="background:${chapter.color}">Next &rarr;</button>
    </footer>
  </div>
</section>`);
    root.append(el);
    const $ = selector => el.querySelector(selector);
    let resizeObserver = null;

    return new Promise(resolve => {
        function close(result) {
            narration?.pause();
            document.removeEventListener('keydown', onKey, true);
            resizeObserver?.disconnect();
            el.remove();
            resolve(result);
        }

        // Narration: a recorded voice reads each card. Recordings are listed in audio/voice/index.json; a card
        // without one is simply silent. The speaker button turns narration off and on.
        let narration = null;
        let voiceIndex = null;
        let voiceOn = true;
        try {
            voiceOn = localStorage.getItem('utility-forge-narration') !== 'off';
        } catch {
            // Keep the default.
        }
        const quiet = new URLSearchParams(location.search).has('autotest');
        function narrate() {
            narration?.pause();
            narration = null;
            const button = $('[data-act="voice"]');
            const file = narratorVoice.file(voiceIndex, `lesson-${chapter.id}-${index + 1}`);
            const who = $('[data-act="narrator"]');
            who.classList.toggle('hidden', !voiceIndex || !voiceOn);
            who.classList.toggle('grid', !!voiceIndex && voiceOn);
            who.innerHTML = `<span aria-hidden="true">${narratorVoice.male ? '&#9794;' : '&#9792;'} ${narratorVoice.label}</span>`;
            who.setAttribute('aria-label', narratorVoice.aria);
            button.classList.toggle('hidden', !voiceIndex);
            button.classList.toggle('grid', !!voiceIndex);
            button.innerHTML = voiceOn ? '&#128266;' : '&#128263;';
            button.setAttribute('aria-label', voiceOn ? 'Turn narration off' : 'Turn narration on');
            button.classList.toggle('opacity-50', !voiceOn);
            if (!file || !voiceOn || sfx.muted || quiet) return;
            narration = new Audio(`/audio/voice/${file}`);
            narration.play()?.catch(() => {});
        }
        if (!quiet) fetch('/audio/voice/index.json').then(response => (response.ok ? response.json() : null)).then(list => {
            if (!list || !el.isConnected) return;
            voiceIndex = list;
            narrate();
        }).catch(() => {});

        function render() {
            resizeObserver?.disconnect();
            const step = steps[index];
            const demo = step.demo;
            $('[data-dots]').innerHTML = steps.map((_, i) => `<span class="h-2 rounded-full transition-all ${i === index ? 'w-6' : 'w-2 bg-white/20'}" style="${i === index ? `background:${chapter.color}` : ''}"></span>`).join('');
            $('[data-step]').innerHTML = `
<div class="lg:col-start-1 lg:row-start-1">
  <p class="text-xs font-bold tracking-widest text-slate-500 uppercase">Card ${index + 1} of ${steps.length}</p>
  <h3 class="mt-1 mb-2 text-2xl leading-tight font-black sm:mb-3 sm:text-3xl">${esc(step.title)}</h3>
  <p class="lesson-text text-base leading-relaxed text-slate-300 sm:text-lg">${step.text}</p>
</div>
<div class="flex min-w-0 flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
  <div class="rounded-2xl border border-white/10 bg-black/30 p-2">
    <div data-resize class="${demo.resizable ? 'lesson-resize' : ''} lesson-stage overflow-hidden rounded-xl p-4 sm:p-5" style="${demo.resizable ? 'width: 100%' : ''}">${demo.html}</div>
    ${demo.resizable ? '<p class="mt-1 text-center text-xs text-slate-400">Drag the bottom-right corner to resize: <b data-width class="font-mono text-neon-cyan"></b></p>' : ''}
  </div>
  <p class="font-mono text-sm break-words text-slate-400">class="<span data-classes class="text-white"></span>"</p>
  <div class="flex flex-col gap-2">${demo.groups.map((group, g) => `
    <div class="flex flex-wrap gap-1.5">${group.map((option, o) => `<button data-g="${g}" data-o="${o}" class="min-h-10 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 font-mono text-sm text-slate-300 transition hover:border-white/40 sm:min-h-0 sm:px-2.5 sm:py-1">${option ? esc(option) : '<span class="text-slate-500">none</span>'}</button>`).join('')}</div>`).join('')}
    <div class="flex flex-wrap items-center gap-1.5">
      <button data-own-toggle aria-label="Add your own classes" aria-expanded="false" class="grid size-10 shrink-0 place-items-center rounded-lg border border-dashed border-white/30 bg-black/30 font-mono text-xl text-slate-300 transition hover:border-white/60">+</button>
      <input data-own type="text" placeholder="your own classes, e.g. rotate-3 underline" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Your own classes for the example" class="hidden h-10 min-w-0 flex-1 rounded-lg border border-white/20 bg-black/40 px-3 font-mono text-sm text-white outline-0 placeholder:text-slate-600 focus:border-white/60">
      <span data-own-label class="text-sm text-slate-500">your own classes</span>
    </div>
  </div>
</div>
<div class="min-w-0 lg:col-start-1 lg:row-start-2 lg:self-end">
  <p class="mb-1 text-xs font-bold tracking-widest text-slate-500 uppercase">CSS that Tailwind wrote</p>
  <pre data-css class="max-h-56 min-h-24 overflow-auto rounded-xl border border-white/5 bg-black/40 p-3 font-mono text-sm leading-relaxed text-indigo-200"></pre>
</div>`;
            const target = $('[data-step] [data-demo]');
            const base = target.getAttribute('class') || '';
            const picks = demo.groups.map(() => 0);
            const apply = async () => {
                const chosen = demo.groups.map((group, g) => group[picks[g]]).filter(Boolean);
                // Whatever the learner typed in the + box goes on last, after the chips.
                const own = tokensOf($('[data-own]').value);
                target.setAttribute('class', `${base} ${chosen.join(' ')} ${own.join(' ')}`.trim());
                $('[data-classes]').innerHTML = `<span class="text-slate-500">${esc(base)}</span> ${chosen.map(c => `<b style="color:${chapter.color}">${esc(c)}</b>`).join(' ')} ${own.map(c => `<b class="text-neon-gold">${esc(c)}</b>`).join(' ')}`;
                for (const button of el.querySelectorAll('[data-g]')) {
                    const on = picks[Number(button.dataset.g)] === Number(button.dataset.o);
                    button.style.borderColor = on ? chapter.color : '';
                    button.style.color = on ? chapter.color : '';
                }
                const tokens = [...chosen.flatMap(tokensOf), ...own];
                const box = $('[data-css]');
                if (!tokens.length) {
                    box.textContent = '/* pick a class to see its CSS */';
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
            const ownInput = $('[data-own]');
            const ownToggle = $('[data-own-toggle]');
            let ownTimer = 0;
            ownToggle.addEventListener('click', () => {
                const open = ownInput.classList.toggle('hidden') === false;
                $('[data-own-label]').classList.toggle('hidden', open);
                ownToggle.setAttribute('aria-expanded', String(open));
                ownToggle.textContent = open ? '\u00d7' : '+';
                if (open) ownInput.focus();
                else {
                    ownInput.value = '';
                    apply();
                }
                sfx.click();
            });
            ownInput.addEventListener('input', () => {
                clearTimeout(ownTimer);
                ownTimer = setTimeout(apply, 150);
            });
            // Typing here must not turn the card or close the lesson.
            ownInput.addEventListener('keydown', event => event.key !== 'Escape' && event.stopPropagation());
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
            $('[data-progress]').textContent = `${index + 1} / ${steps.length}`;
            el.scrollTop = 0;
            narrate();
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
            if (act === 'voice') {
                voiceOn = !voiceOn;
                try {
                    localStorage.setItem('utility-forge-narration', voiceOn ? 'on' : 'off');
                } catch {
                    // Storage can be refused; the choice then lasts for this lesson.
                }
                narrate();
            }
            if (act === 'narrator') {
                narratorVoice.toggle();
                narrate();
            }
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
