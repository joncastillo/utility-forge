// Mockup Rush: rebuild a target design against the clock. A live meter shows how close your build is,
// G lays the target over your build, and the pouch offers the right classes among decoys.
// Every build has a deadline of twice its par time. Miss it and the build is lost: the answer is shown and the
// next build starts. Two builds in three have to be finished to win; the stars are for speed.
import { LEVELS } from '../../data/mockups.js';
import { esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { PROPS, tokensOf, ruleText } from '../core/tw.js';
import { createSandbox, setScene, applyValues, setCss, resize, settled, elements } from '../core/sandbox.js';
import { decoysFor } from '../core/decoys.js';

const DEFAULT_SIZE = { w: 520, h: 380 };
const DEADLINE = 2;    // times par: when a build is lost
const FAST = 0.5;      // times par, over the whole run: the third star
const NEED = 2 / 3;    // share of the builds that has to be finished

function shuffle(list) {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
}

export default async function mockup(shell, game, api) {
    const levels = game.levels.map(id => ({ id, ...LEVELS[id] }));
    const review = [];
    let totalSeconds = 0;
    let hintsUsed = 0;
    let lost = 0;
    let finished = null;
    const done = new Promise(resolve => {
        finished = resolve;
    });
    let testHooks = {};
    api.test?.({ get: () => testHooks });

    shell.stat('level', `1/${levels.length}`);
    shell.stat('time', '0:00');
    shell.stat('match', '0%');
    await shell.countdown();

    for (const [index, level] of levels.entries()) {
        if (shell.destroyed) return done;
        shell.stat('level', `${index + 1}/${levels.length}`);
        const result = await playLevel(level, index);
        if (!result) return done;
        totalSeconds += result.seconds;
        hintsUsed += result.hints;
        if (result.failed) lost++;
    }

    const par = levels.reduce((sum, level) => sum + level.par, 0);
    const built = levels.length - lost;
    // Lost too many builds: no star. One lost: one star. All built: under par is two, half of par with no reveals is three.
    const stars = built < Math.ceil(levels.length * NEED) ? 0 : lost ? 1 : totalSeconds <= par * FAST && !hintsUsed ? 3 : totalSeconds <= par ? 2 : 1;
    const score = Math.max(stars ? 100 : 0, Math.round(built * 1000 + (par - totalSeconds) * 10 - hintsUsed * 150));
    shell.over = true;
    finished({
        won: stars > 0, score, stars,
        lines: [['Builds', `${built} / ${levels.length}`], ['Total time', clock(totalSeconds)], ['3 stars', `under ${clock(par * FAST)}, no reveals`], ['2 stars', `under ${clock(par)}`], ['Reveals', `${hintsUsed}`]],
        review
    });
    return done;

    function clock(seconds) {
        const s = Math.floor(seconds);
        return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }

    async function playLevel(level, levelIndex) {
        const sizes = level.widths || [DEFAULT_SIZE];
        let sizeIndex = 0;
        const forge = level.css !== undefined;
        const slots = Object.entries(level.targets);
        const compare = level.compare || slots.map(([name]) => name);
        const values = Object.fromEntries(slots.map(([name]) => [name, '']));
        let css = level.css || '';
        let focus = slots[0]?.[0] || null;
        let preview = null;
        let caret = css.indexOf('{\n  ') === -1 ? css.length : css.indexOf('{\n  ') + 4;

        const answers = forge ? [] : [...new Set(Object.values(level.solution).flatMap(tokensOf))];
        const baseTokens = [...level.scene.matchAll(/class="([^"]*)"/g)].flatMap(match => tokensOf(match[1]));
        const pouch = forge
            ? (level.palette || []).map(item => (typeof item === 'string' ? { text: item, insert: item.includes(':') && !item.startsWith('@') ? `${item}\n  ` : `${item} ` } : item))
            : shuffle([...answers, ...decoysFor(answers, baseTokens)]).map(token => ({ text: token, token }));

        shell.body.innerHTML = `
<div class="flex h-full flex-col bg-void-950/60">
  <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/5 px-4 py-2 sm:px-5 sm:py-3">
    <div class="min-w-0 basis-full sm:flex-1 sm:basis-0">
      <p class="text-xs font-bold tracking-[0.25em] text-neon-gold uppercase">Build ${levelIndex + 1} &middot; ${esc(level.title)}</p>
      <p class="mt-0.5 line-clamp-2 text-sm text-slate-300 sm:line-clamp-none">${esc(level.brief)}</p>
    </div>
    ${level.widths ? `<div class="flex gap-1.5" data-widths>${sizes.map((size, i) => `<button data-width="${i}" class="min-h-10 rounded-lg border border-white/10 px-2.5 py-1.5 font-mono text-xs">${size.w}px <span data-wmark="${i}" class="text-slate-500">?</span></button>`).join('')}</div>` : ''}
    <button data-ghost-toggle class="min-h-10 rounded-lg border border-white/15 px-3 py-1.5 text-sm hover:bg-white/10">Ghost <kbd class="ml-1 rounded bg-white/10 px-1.5 text-xs">G</kbd></button>
    <div class="min-w-28 flex-1 sm:w-44 sm:flex-none">
      <div class="flex items-baseline justify-between"><span class="text-xs font-bold tracking-widest text-slate-400 uppercase">Match</span><span data-pct class="font-mono text-2xl font-black tabular-nums">0%</span></div>
      <div class="h-2.5 overflow-hidden rounded-full bg-white/10"><div data-bar class="h-full w-0 rounded-full bg-linear-to-r from-neon-pink via-neon-gold to-neon-lime transition-[width] duration-300"></div></div>
    </div>
  </div>
  <div class="grid min-h-0 flex-1 grid-cols-2 gap-2 p-2 sm:gap-4 sm:p-4">
    <div class="flex min-h-0 flex-col"><p class="mb-1.5 text-xs font-bold tracking-widest text-slate-400 uppercase">Target</p><div data-pane="target" class="mock-pane"></div></div>
    <div class="flex min-h-0 flex-col"><p class="mb-1.5 text-xs font-bold tracking-widest text-neon-cyan uppercase">Your build <span data-preview class="ml-2 hidden rounded bg-neon-gold px-1.5 text-void-950 normal-case tracking-normal">preview</span></p><div data-pane="yours" class="mock-pane"></div></div>
  </div>
  <div class="grid max-h-[52%] min-h-0 grid-cols-[minmax(0,1fr)] gap-3 overflow-y-auto overscroll-contain border-t border-white/10 bg-void-900/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:max-h-[42%] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:gap-4 sm:px-5 sm:py-4">
    <div>
      ${forge
        ? '<p class="mb-1 text-xs font-bold tracking-widest text-neon-gold uppercase">Your CSS</p><textarea data-css spellcheck="false" class="h-40 w-full resize-none rounded-xl border-2 border-neon-gold/30 bg-black/50 p-3 font-mono text-sm text-amber-100 outline-none focus:border-neon-gold"></textarea>'
        : `<div class="flex flex-col gap-2">${slots.map(([name, label]) => `
        <label class="block"><span class="mb-0.5 block text-xs font-bold tracking-widest text-slate-400 uppercase">${esc(label)}</span>
          <input data-slot="${name}" enterkeyhint="done" class="h-11 w-full rounded-xl border-2 border-white/10 bg-black/50 px-3 font-mono text-sm sm:h-auto sm:py-2 text-white outline-none focus:border-neon-cyan" placeholder="tap runes, or type classes" spellcheck="false" autocomplete="off" autocapitalize="off"></label>`).join('')}</div>`}
      <div class="mt-3 flex gap-2">
        <button data-hint class="min-h-10 rounded-lg border border-neon-gold/40 px-3 py-1.5 text-sm text-neon-gold hover:bg-neon-gold/10">Reveal one (&minus;20s)</button>
        <button data-clear class="min-h-10 rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-400 hover:bg-white/10">Clear</button>
      </div>
    </div>
    <div>
      <p class="mb-1 text-xs font-bold tracking-widest text-neon-gold uppercase">Rune pouch <span class="font-normal tracking-normal text-slate-400 normal-case">${forge ? 'click to insert at the cursor' : '&middot; <span class="keys-only">hover to preview &middot; click</span><span class="touch-only">tap</span> to cast into <b data-into class="text-neon-cyan"></b>'}</span></p>
      <div data-pouch class="flex flex-wrap gap-1.5">${pouch.map((item, i) => `<button data-chip="${i}" class="min-h-10 rounded-lg border border-white/10 bg-black/40 px-3 py-1 font-mono text-sm sm:min-h-0 sm:px-2.5 text-slate-200 transition hover:-translate-y-0.5 hover:border-neon-gold">${esc(item.text)}</button>`).join('')}</div>
      <pre data-wrote class="mt-3 max-h-28 overflow-auto rounded-lg bg-black/40 p-2 font-mono text-xs text-indigo-200"></pre>
    </div>
  </div>
</div>`;
        // Each build gets its own root, so listeners from the build before cannot reach this one.
        const view = shell.body.firstElementChild;
        const $ = selector => view.querySelector(selector);
        const size = () => sizes[sizeIndex];

        // Four frames: the target, your build, the ghost of the target over it, and an untouched copy to compare against.
        const target = createSandbox($('[data-pane="target"]'), size(), 'mock-frame');
        const yours = createSandbox($('[data-pane="yours"]'), size(), 'mock-frame');
        const ghost = createSandbox($('[data-pane="yours"]'), size(), 'mock-frame mock-ghost');
        const base = createSandbox(document.getElementById('tw-probes'), size());
        await Promise.all([target.ready, yours.ready, ghost.ready, base.ready]);
        if (shell.destroyed) return null;
        for (const sandbox of [target, yours, ghost, base]) setScene(sandbox, level.scene);
        const solutionValues = Object.fromEntries(Object.entries(level.solution).filter(([name]) => name !== 'css'));
        for (const sandbox of [target, ghost]) {
            applyValues(sandbox, solutionValues);
            if (forge) setCss(sandbox, level.solution.css);
        }
        if (forge) {
            setCss(yours, css);
            setCss(base, level.css || '');
        }
        // The untouched copy also compiles every pouch class, so the pouch can show what each one does.
        if (!forge) base.doc.body.append(Object.assign(base.doc.createElement('div'), { className: 'hidden', innerHTML: pouch.map(item => `<i class="${esc(item.text)}"></i>`).join('') }));

        const fit = () => {
            for (const pane of view.querySelectorAll('.mock-pane')) {
                const scale = Math.min(1, pane.clientWidth / size().w, pane.clientHeight / size().h);
                pane.style.setProperty('--scale', scale.toFixed(3));
                pane.style.setProperty('--w', `${size().w}px`);
                pane.style.setProperty('--h', `${size().h}px`);
            }
        };
        fit();
        const resizer = new ResizeObserver(fit);
        resizer.observe($('[data-pane="yours"]'));

        let dirty = true;
        let pct = 0;
        const widthResults = sizes.map(() => null);
        let seconds = 0;
        let hints = 0;
        let won = false;
        const limit = level.par * DEADLINE;
        const showTime = () => {
            const left = Math.max(0, limit - seconds);
            shell.stat('time', `<span class="${left <= 20 ? 'text-neon-pink' : ''}">${clock(Math.ceil(left))}</span>`);
        };

        function setWidth(index) {
            sizeIndex = index;
            for (const sandbox of [target, yours, ghost, base]) resize(sandbox, size());
            fit();
            for (const button of view.querySelectorAll('[data-width]')) {
                const active = Number(button.dataset.width) === index;
                button.classList.toggle('border-neon-cyan', active);
                button.classList.toggle('text-neon-cyan', active);
            }
            dirty = true;
        }
        if (level.widths) setWidth(0);

        function render() {
            applyValues(yours, preview ? { ...values, [focus]: preview } : values);
            dirty = true;
        }

        async function measureMatch() {
            await Promise.all([settled(yours, Object.values(values).join(' ')), settled(target, '')]);
            let same = 0;
            let total = 0;
            for (const name of compare) {
                const t = elements(target, name);
                const y = elements(yours, name);
                const b = elements(base, name);
                t.forEach((element, i) => {
                    const ts = target.win.getComputedStyle(element);
                    const ys = yours.win.getComputedStyle(y[i]);
                    const bs = base.win.getComputedStyle(b[i]);
                    for (const prop of PROPS) {
                        const tv = ts.getPropertyValue(prop);
                        const yv = ys.getPropertyValue(prop);
                        const bv = bs.getPropertyValue(prop);
                        if (tv !== bv || yv !== bv) {
                            total++;
                            if (tv === yv) same++;
                        }
                    }
                });
            }
            return total ? same / total : 1;
        }

        function showMatch(value) {
            pct = value;
            const percent = Math.floor(value * 100);
            $('[data-pct]').textContent = `${percent}%`;
            $('[data-bar]').style.width = `${percent}%`;
            shell.stat('match', `${percent}%`);
            if (!preview && level.widths) {
                widthResults[sizeIndex] = value;
                for (const [i, result] of widthResults.entries()) {
                    const mark = $(`[data-wmark="${i}"]`);
                    mark.textContent = result === null ? '?' : result >= 0.999 ? '✓' : `${Math.floor(result * 100)}%`;
                    mark.className = result >= 0.999 ? 'text-neon-lime' : 'text-slate-500';
                }
            }
        }

        function refreshPouch() {
            const current = new Set(tokensOf(values[focus]));
            for (const chip of view.querySelectorAll('[data-chip]')) {
                const item = pouch[Number(chip.dataset.chip)];
                const on = !forge && current.has(item.token);
                chip.classList.toggle('border-neon-lime', on);
                chip.classList.toggle('text-neon-lime', on);
            }
            const into = $('[data-into]');
            if (into) into.textContent = level.targets[focus] || '';
        }

        function setSlot(name, text) {
            values[name] = text;
            const input = $(`[data-slot="${name}"]`);
            if (input && input.value !== text) input.value = text;
            for (const i in widthResults) widthResults[i] = null;
            render();
            refreshPouch();
        }

        function toggled(token) {
            const list = tokensOf(values[focus]);
            return (list.includes(token) ? list.filter(other => other !== token) : [...list, token]).join(' ');
        }

        function setCssText(text) {
            css = text;
            $('[data-css]').value = text;
            setCss(yours, text);
            for (const i in widthResults) widthResults[i] = null;
            dirty = true;
        }

        function insertCss(item) {
            const area = $('[data-css]');
            const raw = item.insert ?? `${item.text} `;
            const at = Math.min(caret, area.value.length);
            const cursor = raw.indexOf('|');
            const text = raw.replace('|', '');
            setCssText(area.value.slice(0, at) + text + area.value.slice(at));
            caret = at + (cursor === -1 ? text.length : cursor);
            area.focus();
            area.setSelectionRange(caret, caret);
        }

        if (forge) {
            const area = $('[data-css]');
            area.value = css;
            let timer = 0;
            area.addEventListener('input', () => {
                caret = area.selectionStart;
                clearTimeout(timer);
                timer = setTimeout(() => setCssText(area.value), 300);
            });
            for (const name of ['keyup', 'click']) area.addEventListener(name, () => {
                caret = area.selectionStart;
            });
            area.addEventListener('keydown', event => {
                if (event.key === 'Tab') {
                    event.preventDefault();
                    area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end');
                    area.dispatchEvent(new Event('input'));
                }
            });
        }

        view.addEventListener('input', event => {
            const slot = event.target.dataset?.slot;
            if (slot) {
                sfx.key();
                setSlot(slot, event.target.value);
            }
        });
        view.addEventListener('focusin', event => {
            const slot = event.target.dataset?.slot;
            if (slot) {
                focus = slot;
                refreshPouch();
            }
        });
        const pouchBox = $('[data-pouch]');
        let justCast = -1;
        pouchBox.addEventListener('mousedown', event => event.preventDefault());
        pouchBox.addEventListener('click', event => {
            const chip = event.target.closest('[data-chip]');
            if (!chip) return;
            const item = pouch[Number(chip.dataset.chip)];
            justCast = Number(chip.dataset.chip);
            sfx.click();
            if (forge) return insertCss(item);
            preview = null;
            $('[data-preview]').classList.add('hidden');
            setSlot(focus, toggled(item.token));
        });
        pouchBox.addEventListener('mouseover', event => {
            const chip = event.target.closest('[data-chip]');
            const index = chip ? Number(chip.dataset.chip) : -1;
            const item = pouch[index];
            if (item?.token) {
                const rule = findRule(item.token, base.doc);
                $('[data-wrote]').textContent = rule ? prettyCss(rule.cssText) : '';
            }
            if (forge || index === justCast) return;
            justCast = -1;
            if (!item || !focus) return;
            preview = toggled(item.token);
            $('[data-preview]').classList.remove('hidden');
            sfx.hover();
            render();
        });
        pouchBox.addEventListener('mouseleave', () => {
            justCast = -1;
            if (!preview) return;
            preview = null;
            $('[data-preview]').classList.add('hidden');
            render();
        });

        let ghostOn = false;
        const toggleGhost = () => {
            ghostOn = !ghostOn;
            ghost.iframe.classList.toggle('mock-ghost-on', ghostOn);
            $('[data-ghost-toggle]').classList.toggle('bg-neon-cyan/20', ghostOn);
        };
        $('[data-ghost-toggle]').addEventListener('click', toggleGhost);
        const onKey = event => {
            const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
            if (!typing && (event.key === 'g' || event.key === 'G')) toggleGhost();
        };
        document.addEventListener('keydown', onKey);
        view.querySelectorAll('[data-width]').forEach(button => button.addEventListener('click', () => setWidth(Number(button.dataset.width))));

        $('[data-clear]').addEventListener('click', () => {
            if (forge) setCssText(level.css || '');
            else slots.forEach(([name]) => setSlot(name, ''));
        });
        $('[data-hint]').addEventListener('click', reveal);
        function reveal() {
            if (won) return;
            hints++;
            seconds += 20;
            sfx.open();
            if (forge) {
                setCssText(level.solution.css);
                review.push({ q: level.title, a: level.solution.css.replace(/\s+/g, ' ').trim(), note: 'Revealed' });
                return;
            }
            for (const [name, classes] of Object.entries(solutionValues)) {
                const have = new Set(tokensOf(values[name]));
                const missing = tokensOf(classes).find(token => !have.has(token));
                if (missing) {
                    setSlot(name, [...have, missing].join(' '));
                    review.push({ q: `${level.title}: ${level.targets[name]}`, a: missing, note: 'Revealed' });
                    return;
                }
            }
        }

        if (!forge) $('[data-slot]')?.focus();
        refreshPouch();

        testHooks = {
            level: level.id,
            solve() {
                if (forge) return setCssText(level.solution.css);
                for (const [name, classes] of Object.entries(solutionValues)) setSlot(name, classes);
            },
            setWidth,
            widths: sizes.length,
            pct: () => pct,
            results: () => [...widthResults]
        };

        return new Promise(resolve => {
            let busy = false;
            const stop = api.loop(dt => {
                if (won) return;
                seconds += dt;
                showTime();
                if (seconds >= limit) {
                    // Out of time: the build is lost. The answer goes onto the build, so it can be read before moving on.
                    won = true;
                    stop();
                    seconds = limit;
                    sfx.hurt();
                    fx.shake($('[data-pane="yours"]'), 10);
                    const { x, y } = fx.center($('[data-pane="yours"]'));
                    fx.text(x, y, 'OUT OF TIME', '#ff4fd8', 34, 1.6);
                    if (forge) {
                        review.push({ q: level.title, a: level.solution.css.replace(/\s+/g, ' ').trim(), note: 'Out of time.' });
                        setCssText(level.solution.css);
                    } else {
                        for (const [name, classes] of Object.entries(solutionValues)) {
                            const have = new Set(tokensOf(values[name]));
                            const missing = tokensOf(classes).filter(token => !have.has(token));
                            if (missing.length || have.size !== tokensOf(classes).length) review.push({ q: `${level.title}: ${level.targets[name]}`, a: classes, note: missing.length ? `Out of time. Still missing: ${missing.join(' ')}` : 'Out of time. It had classes that do not belong.' });
                            setSlot(name, classes);
                        }
                    }
                    showMatch(1);
                    setTimeout(() => {
                        document.removeEventListener('keydown', onKey);
                        resizer.disconnect();
                        base.iframe.remove();
                        resolve({ seconds, hints, failed: true });
                    }, 3200);
                    return;
                }
                if (busy || !dirty) return;
                dirty = false;
                busy = true;
                measureMatch().then(value => {
                    busy = false;
                    if (shell.destroyed || won) return;
                    showMatch(value);
                    const complete = !preview && (level.widths ? widthResults.every(result => result >= 0.999) : value >= 0.999);
                    if (complete) {
                        won = true;
                        stop();
                        sfx.win();
                        const { x, y } = fx.center($('[data-pane="yours"]'));
                        fx.burst(x, y, { count: 90, speed: 520 });
                        fx.text(x, y, `BUILT in ${clock(seconds)}`, '#b6ff4a', 40, 1.4);
                        setTimeout(() => {
                            document.removeEventListener('keydown', onKey);
                            resizer.disconnect();
                            base.iframe.remove();
                            resolve({ seconds, hints });
                        }, 1600);
                    }
                });
            });
            shell.onCleanup = () => {
                document.removeEventListener('keydown', onKey);
                resizer.disconnect();
                base.iframe.remove();
                stop();
            };
        });
    }
}

