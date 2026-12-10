// The library: long-form illustrated articles about Tailwind CSS v4, with narration. The content is in
// data/articles.js; this file draws the index and the reader and brings the figures to life.
//   openLibrary(root, { article }) resolves when the library closes.
// Figures are plain HTML from the data file. Behaviour is attached by attribute:
//   data-fig="switch"  chips ([data-group] > button[data-set]) put classes on [data-target] elements
//   data-fig="tabs"    buttons [data-tab] show one [data-panel]
//   data-fig="range"   input[data-range] sets the width of [data-range-target]
//   data-live="..."    a figure with its own script (see LIVE below)
//   [data-out="..."]   a live measurement (see measure())
//   [data-code]        a code block: highlighted, with a copy button
//   [data-toggle-aria] a button that flips one of its own aria attributes
import { h, esc, toast } from './core/ui.js';
import { sfx } from './core/sfx.js';
import { narratorVoice } from './core/voice.js';
import { state, save } from './core/state.js';
import { compiled, ruleText, tokensOf } from './core/tw.js';
import { ARTICLES, PARTS, readingMinutes } from '../data/articles.js';

const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const readMap = () => {
    if (!state.articles || typeof state.articles !== 'object') state.articles = {};
    return state.articles;
};
const isRead = id => !!readMap()[id];
const CHIP = 'min-h-11 rounded-lg border border-white/10 bg-black/30 px-3 font-mono text-sm text-slate-300 transition hover:border-white/40 aria-pressed:border-(--accent) aria-pressed:bg-(--accent)/10 aria-pressed:text-(--accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)';
const ICON_BTN = 'grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan';
const PLAY_SVG = '<svg viewBox="0 0 24 24" class="size-5 fill-current" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
const PAUSE_SVG = '<svg viewBox="0 0 24 24" class="size-5 fill-current" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
const TICK_SVG = '<svg viewBox="0 0 24 24" class="size-4 fill-none stroke-current stroke-3" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// The body text of a section: comfortable measure, serif, inline code in the article's accent.
const PROSE = 'font-serif text-[1.0625rem] leading-[1.75] text-slate-300 sm:text-lg [&>p]:my-5 [&>p]:max-w-[65ch] [&>p]:text-pretty [&>ul]:my-5 [&>ul]:max-w-[65ch] [&>ul]:list-disc [&>ul]:space-y-2 [&>ul]:pl-6 [&_li]:marker:text-(--accent) [&_strong]:font-semibold [&_strong]:text-white [&_em]:text-slate-100 [&_code]:rounded-md [&_code]:bg-white/8 [&_code]:px-1.5 [&_code]:py-px [&_code]:font-mono [&_code]:text-[0.86em] [&_code]:text-(--accent) [&_code]:[overflow-wrap:break-word]';

// ---------------------------------------------------------------- code blocks

const SYNTAX = {
    html: [['c', /<!--[\s\S]*?-->/], ['s', /"[^"]*"/], ['t', /<\/?[A-Za-z][\w-]*|\/?>/], ['a', /[\w:@-]+(?==)/]],
    css: [['c', /\/\*[\s\S]*?\*\//], ['s', /"[^"]*"|'[^']*'/], ['k', /@[\w-]+/], ['v', /--[\w-]+\*?/], ['p', /[a-z-]+(?=\s*:\s)/], ['n', /-?\b\d*\.?\d+(?:%|[a-z]+)?\b/]],
    js: [['c', /\/\/.*|\/\*[\s\S]*?\*\//], ['s', /`(?:\\.|[^`])*`|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'/], ['k', /\b(?:const|let|var|function|return|if|else|for|of|new|import|export|from|await|async|true|false|null|String)\b/], ['n', /\b\d+(?:\.\d+)?\b/]]
};
const TOKEN_CLASS = { c: 'text-slate-500 italic', s: 'text-neon-lime', t: 'text-neon-pink', a: 'text-neon-gold', k: 'text-neon-violet', v: 'text-neon-cyan', p: 'text-sky-300', n: 'text-orange-300' };

export function highlight(text, lang) {
    const rules = SYNTAX[lang];
    if (!rules) return esc(text);
    const pattern = new RegExp(rules.map(([, re]) => `(${re.source})`).join('|'), 'g');
    let out = '';
    let last = 0;
    for (const match of text.matchAll(pattern)) {
        const index = match.slice(1).findIndex(group => group !== undefined);
        out += esc(text.slice(last, match.index)) + `<span class="${TOKEN_CLASS[rules[index][0]]}">${esc(match[0])}</span>`;
        last = match.index + match[0].length;
    }
    return out + esc(text.slice(last));
}

function decorateCode(block) {
    const pre = block.querySelector('pre');
    const text = pre.textContent;
    const lang = block.dataset.lang || '';
    const title = block.dataset.title || { html: 'HTML', css: 'CSS', js: 'JavaScript' }[lang] || '';
    block.className = `${block.dataset.tight !== undefined ? 'my-3' : 'my-6'} overflow-hidden rounded-2xl border border-white/10 bg-black/50`;
    block.innerHTML = `
<div class="flex items-center gap-2 border-b border-white/10 py-1 pr-1 pl-4">
  <span class="flex-1 truncate font-mono text-xs font-semibold tracking-wider text-slate-400 uppercase">${esc(title)}</span>
  <button type="button" data-copy class="min-h-11 rounded-lg px-3 font-display text-sm font-semibold text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-neon-cyan">Copy</button>
</div>
<pre tabindex="0" class="overflow-x-auto p-4 font-mono text-[0.8125rem] leading-relaxed text-slate-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neon-cyan sm:text-sm">${highlight(text, lang)}</pre>`;
    block.copyText = text;
}

async function copy(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        const area = h('<textarea class="fixed -left-[9999px] top-0" aria-hidden="true"></textarea>');
        area.value = text;
        document.body.append(area);
        area.select();
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch {
            ok = false;
        }
        area.remove();
        return ok;
    }
}

// ---------------------------------------------------------------- measurements

function px(value) {
    return `${Math.round(parseFloat(value) * 10) / 10}px`;
}

// How many characters fit on the first line of an element's text.
function charsPerLine(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let top = null;
    let count = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (let i = 0; i < node.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const rect = range.getClientRects()[0];
            if (!rect) continue;
            if (top === null) top = rect.top;
            else if (rect.top > top + rect.height / 2) return count;
            count++;
        }
    }
    return count;
}

const CONTAINER_SIZES = [['@3xs', 16], ['@2xs', 18], ['@xs', 20], ['@sm', 24], ['@md', 28], ['@lg', 32], ['@xl', 36]];

function measure(fig, expr) {
    const [kind, a, b] = expr.split(':');
    const el = a ? fig.querySelector(`[data-m="${a}"]`) : null;
    if (a && !el) return '';
    const style = el ? getComputedStyle(el) : null;
    const rect = el?.getBoundingClientRect();
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    switch (kind) {
        case 'w': return `${Math.round(rect.width)}px`;
        case 'h': return `${Math.round(rect.height)}px`;
        case 'pad': return px(style.paddingTop);
        case 'padl': return px(style.paddingLeft);
        case 'border': return px(style.borderTopWidth);
        case 'margin': return px(style.marginTop);
        case 'fs': return px(style.fontSize);
        case 'lh': return (parseFloat(style.lineHeight) / parseFloat(style.fontSize) || 0).toFixed(2);
        case 'gap': {
            const other = fig.querySelector(`[data-m="${b}"]`);
            return other ? `${Math.round(other.getBoundingClientRect().top - rect.bottom)}px` : '';
        }
        case 'chars': {
            const n = charsPerLine(el);
            const verdict = n < 45 ? ['text-neon-gold', 'short'] : n > 75 ? ['text-neon-pink', 'long'] : ['text-neon-lime', 'comfortable'];
            return `<b class="${verdict[0]}">${n} characters</b> per line: ${verdict[1]}`;
        }
        case 'cq': return CONTAINER_SIZES.map(([name, size]) => `<span class="rounded-md px-1.5 py-0.5 ${rect.width >= size * rem ? 'bg-neon-cyan text-void-950' : 'bg-white/5 text-slate-500'}">${name}</span>`).join(' ');
        case 'vw': return `${window.innerWidth}px`;
        default: return '';
    }
}

function refresh(fig) {
    for (const out of fig.querySelectorAll('[data-out]')) {
        const value = measure(fig, out.dataset.out);
        if (out.innerHTML !== value) out.innerHTML = value;
    }
    fig.liveRefresh?.();
    for (const live of fig.querySelectorAll('[data-live]')) live.liveRefresh?.();
}

// ---------------------------------------------------------------- figure behaviours

function wireSwitch(fig, accentize) {
    for (const target of fig.querySelectorAll('[data-target]')) target.dataset.base = target.getAttribute('class') || '';
    const groups = [...fig.querySelectorAll('[data-group]')];
    const apply = async () => {
        const chosen = new Map();
        const rootAttrs = {};
        const targetAttrs = new Map();
        for (const group of groups) {
            const options = [...group.querySelectorAll('button[data-set]')];
            const on = options.find(button => button.getAttribute('aria-pressed') === 'true') || options[0];
            const targets = [...fig.querySelectorAll(group.dataset.for ? `[data-target="${group.dataset.for}"]` : '[data-target]')];
            // data-sets: one option sets classes on several named targets at once ({ name: classes }).
            const sets = on.dataset.sets ? JSON.parse(on.dataset.sets) : null;
            for (const target of targets) chosen.set(target, [...(chosen.get(target) || []), sets ? sets[target.dataset.target] || '' : on.dataset.set]);
            for (const option of options) {
                for (const pair of (option.dataset.attr || '').split(';').filter(Boolean)) rootAttrs[pair.split('=')[0]] ??= null;
                for (const pair of (option.dataset.tattr || '').split(';').filter(Boolean)) for (const target of targets) targetAttrs.set(target, { ...targetAttrs.get(target), [pair.split('=')[0]]: targetAttrs.get(target)?.[pair.split('=')[0]] ?? null });
            }
            for (const pair of (on.dataset.attr || '').split(';').filter(Boolean)) rootAttrs[pair.split('=')[0]] = pair.split('=')[1] ?? '';
            for (const pair of (on.dataset.tattr || '').split(';').filter(Boolean)) for (const target of targets) targetAttrs.get(target)[pair.split('=')[0]] = pair.split('=')[1] ?? '';
            const caption = fig.querySelector('[data-caption-out]');
            if (caption && on.dataset.caption) caption.innerHTML = on.dataset.caption;
        }
        const tokens = [];
        for (const [target, sets] of chosen) {
            const extra = sets.filter(Boolean).join(' ');
            tokens.push(...tokensOf(extra));
            target.setAttribute('class', `${target.dataset.base} ${extra}`.trim());
            const name = target.dataset.target;
            const readout = fig.querySelector(name ? `[data-classes="${name}"]` : '[data-classes]');
            const base = (target.dataset.show ?? target.dataset.base).trim();
            if (readout) readout.innerHTML = `${name && readout.dataset.classes ? `<span class="text-slate-500">${esc(name)}:</span> ` : ''}class="<span class="text-slate-500">${esc(base)}</span>${extra ? `${base ? ' ' : ''}<b class="text-(--accent)">${esc(extra)}</b>` : ''}"`;
        }
        for (const [name, value] of Object.entries(rootAttrs)) value === null ? fig.removeAttribute(name) : fig.setAttribute(name, value);
        for (const [target, attrs] of targetAttrs) for (const [name, value] of Object.entries(attrs)) value === null ? target.removeAttribute(name) : target.setAttribute(name, value);
        await compiled(tokens);
        requestAnimationFrame(() => refresh(fig));
    };
    for (const group of groups) {
        const options = [...group.querySelectorAll('button[data-set]')];
        if (!options.some(button => button.getAttribute('aria-pressed') === 'true')) options[0]?.setAttribute('aria-pressed', 'true');
        for (const button of options) {
            button.type = 'button';
            if (!button.className) button.className = CHIP;
            button.addEventListener('click', () => {
                options.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
                sfx.click();
                apply();
            });
        }
    }
    accentize?.(fig);
    apply();
}

function wireTabs(fig) {
    const tabs = [...fig.querySelectorAll('[data-tab]')];
    const show = name => {
        for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.tab === name));
        for (const panel of fig.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== name;
        refresh(fig);
    };
    for (const tab of tabs) {
        tab.type = 'button';
        if (!tab.className) tab.className = CHIP.replace('font-mono', 'font-display font-semibold');
        tab.addEventListener('click', () => {
            sfx.click();
            show(tab.dataset.tab);
        });
    }
    show(tabs.find(tab => tab.getAttribute('aria-pressed') === 'true')?.dataset.tab || tabs[0]?.dataset.tab);
}

function wireRange(fig) {
    const input = fig.querySelector('input[data-range]');
    const target = fig.querySelector('[data-range-target]');
    const out = fig.querySelector('[data-range-out]');
    const stage = target.parentElement;
    const min = Number(input.min || 160);
    const update = () => {
        target.style.width = `${input.value}px`;
        if (out) out.textContent = `${input.value}px`;
        input.setAttribute('aria-valuetext', `${input.value} pixels`);
        refresh(fig);
    };
    const fit = () => {
        const max = Math.max(min + 10, Math.floor(stage.clientWidth));
        const wasMax = !input.dataset.fitted || Number(input.value) >= Number(input.max) || Number(input.value) > max;
        input.max = String(max);
        if (wasMax) input.value = String(Math.round(min + (max - min) * Number(input.dataset.start ?? 1)));
        input.dataset.fitted = '1';
        update();
    };
    input.addEventListener('input', update);
    fig.fit = fit;
    fit();
}

// Colour helpers: let the browser parse any CSS colour by painting one pixel.
let paint = null;
function rgbOf(color) {
    paint ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    paint.clearRect(0, 0, 1, 1);
    paint.fillStyle = '#000';
    paint.fillStyle = color;
    paint.fillRect(0, 0, 1, 1);
    const [r, g, b] = paint.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
}
const luminance = ([r, g, b]) => {
    const channel = c => {
        const v = c / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
export const contrastRatio = (a, b) => {
    const [l1, l2] = [luminance(rgbOf(a)), luminance(rgbOf(b))].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
};

const BREAKPOINTS = [['sm', 40], ['md', 48], ['lg', 64], ['xl', 80], ['2xl', 96]];

// Figures that need their own script.
const LIVE = {
    // A ruler of the default breakpoints with this screen marked on it.
    breakpoints(fig) {
        const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const max = 1700;
        fig.querySelector('[data-ruler]').innerHTML = `
<div class="relative h-14">
  <div class="absolute inset-x-0 top-6 h-2 rounded-full bg-linear-to-r from-white/10 to-white/5"></div>
  ${BREAKPOINTS.map(([name, size]) => `<div class="absolute top-4 h-6 w-px bg-white/40" style="left:${(size * 16 / max) * 100}%"></div><span class="absolute top-0 -translate-x-1/2 font-mono text-xs text-slate-400" style="left:${(size * 16 / max) * 100}%">${name === 'md' || name === 'xl' ? '' : name}</span><span class="absolute top-10 -translate-x-1/2 font-mono text-xs text-slate-400" style="left:${(size * 16 / max) * 100}%">${name === 'md' || name === 'xl' ? name : ''}</span>`).join('')}
  <div data-you class="absolute top-3 h-8 w-1 -translate-x-1/2 rounded-full bg-(--accent) shadow-[0_0_12px_var(--accent)]"></div>
</div>`;
        fig.liveRefresh = () => {
            const width = window.innerWidth;
            fig.querySelector('[data-you]').style.left = `${Math.min(100, (width / max) * 100)}%`;
            fig.querySelector('[data-width]').textContent = `${width}px`;
            fig.querySelector('[data-active]').innerHTML = BREAKPOINTS.map(([name, size]) => {
                const on = width >= size * rem();
                return `<li class="flex items-center justify-between gap-2 rounded-lg px-3 py-2 ${on ? 'bg-(--accent)/15 text-white' : 'bg-white/5 text-slate-500'}"><span class="font-mono font-bold">${name}:</span><span class="font-mono text-xs">${size}rem = ${size * 16}px</span><span class="text-xs font-bold tracking-wider uppercase">${on ? 'on' : 'off'}</span></li>`;
            }).join('');
        };
    },
    // Rows marked with data-min/data-max light up when the window is in their range.
    bprange(fig) {
        fig.liveRefresh = () => {
            const width = window.innerWidth;
            for (const row of fig.querySelectorAll('[data-min]')) {
                const on = width >= Number(row.dataset.min) && width < Number(row.dataset.max || Infinity);
                row.toggleAttribute('data-on', on);
            }
        };
    },
    // Three sliders for an OKLCH colour, plus a row of hues at the same lightness, and the same in HSL.
    oklch(fig) {
        const [l, c, hue] = ['l', 'c', 'h'].map(name => fig.querySelector(`[data-k="${name}"]`));
        const update = () => {
            const color = `oklch(${l.value}% ${c.value} ${hue.value})`;
            fig.querySelector('[data-swatch]').style.background = color;
            fig.querySelector('[data-swatch]').style.color = Number(l.value) > 62 ? '#04040c' : '#fff';
            fig.querySelector('[data-code-out]').textContent = `bg-[oklch(${l.value}%_${c.value}_${hue.value})]`;
            for (const [name, input] of [['l', l], ['c', c], ['h', hue]]) fig.querySelector(`[data-v="${name}"]`).textContent = name === 'l' ? `${input.value}%` : input.value;
            const hues = [25, 85, 145, 205, 265, 325];
            fig.querySelector('[data-row="ok"]').innerHTML = hues.map(value => `<div class="h-10 flex-1 rounded-md" style="background:oklch(${l.value}% ${Math.min(Number(c.value), 0.13)} ${value})"></div>`).join('');
            fig.querySelector('[data-row="hsl"]').innerHTML = hues.map(value => `<div class="h-10 flex-1 rounded-md" style="background:hsl(${value} 80% 55%)"></div>`).join('');
        };
        for (const input of [l, c, hue]) input.addEventListener('input', update);
        update();
    },
    // A palette family read from the live theme: each shade's OKLCH lightness and chroma, drawn as bars.
    async scale(fig) {
        const family = fig.dataset.family || 'violet';
        const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
        // Draw the swatches first: the compiler only writes (and emits the variables for) classes on the page.
        fig.querySelector('[data-bars]').innerHTML = shades.map(shade => `
<div class="flex min-w-0 flex-1 flex-col items-center gap-1">
  <div class="flex h-28 w-full items-end gap-px">
    <div data-l="${shade}" class="w-1/2 rounded-t-sm bg-slate-300"></div>
    <div data-c="${shade}" class="w-1/2 rounded-t-sm bg-(--accent)"></div>
  </div>
  <div class="aspect-square w-full rounded-md bg-${family}-${shade} ring-1 ring-white/10"></div>
  <span class="font-mono text-xs text-slate-400 max-sm:[writing-mode:vertical-rl]">${shade}</span>
</div>`).join('');
        await compiled(shades.map(shade => `bg-${family}-${shade}`), document, 1500);
        const root = getComputedStyle(document.documentElement);
        const values = shades.map(shade => {
            const raw = root.getPropertyValue(`--color-${family}-${shade}`).trim();
            const match = raw.match(/oklch\(\s*([\d.]+)%?\s+([\d.]+)\s+([\d.]+)/);
            return { shade, raw, l: match ? Number(match[1]) : 0, c: match ? Number(match[2]) : 0 };
        });
        const maxC = Math.max(...values.map(v => v.c), 0.01);
        for (const v of values) {
            const l = fig.querySelector(`[data-l="${v.shade}"]`);
            const c = fig.querySelector(`[data-c="${v.shade}"]`);
            if (!l) return;
            l.style.height = `${v.l}%`;
            l.title = `Lightness ${v.l}%`;
            c.style.height = `${(v.c / maxC) * 100}%`;
            c.title = `Chroma ${v.c}`;
        }
        const mid = values[5];
        fig.querySelector('[data-mid]').textContent = mid.raw ? `--color-${family}-500: ${mid.raw}` : '';
    },
    // Pick a text colour and a background; the ratio is measured from the colours the browser draws.
    contrast(fig) {
        fig.liveRefresh = () => {
            const sample = fig.querySelector('[data-target]');
            if (!sample) return;
            const style = getComputedStyle(sample);
            const ratio = contrastRatio(style.color, style.backgroundColor);
            const verdict = (pass, label) => `<li class="flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${pass ? 'bg-neon-lime/10 text-neon-lime' : 'bg-neon-pink/10 text-neon-pink'}"><span class="text-slate-200">${label}</span><b>${pass ? 'Pass' : 'Fail'}</b></li>`;
            fig.querySelector('[data-ratio]').textContent = `${ratio.toFixed(2)} : 1`;
            fig.querySelector('[data-verdicts]').innerHTML = verdict(ratio >= 4.5, 'Body text (4.5 : 1)') + verdict(ratio >= 3, 'Large text, icons, control edges (3 : 1)') + verdict(ratio >= 7, 'Enhanced, level AAA (7 : 1)');
        };
    },
    // What this device says about reduced motion, live.
    motion(fig) {
        const query = matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => {
            fig.querySelector('[data-motion]').innerHTML = query.matches
                ? '<b class="text-neon-gold">Reduce motion is on.</b> The motion-safe square stays still.'
                : '<b class="text-neon-lime">Reduce motion is off.</b> Both squares move.';
        };
        query.addEventListener?.('change', update);
        fig.cleanup = () => query.removeEventListener?.('change', update);
        update();
    },
    // The CSS Tailwind wrote for a class, read from the page's own stylesheet.
    css(fig) {
        const out = fig.querySelector('[data-css-out]');
        const buttons = [...fig.querySelectorAll('button[data-class]')];
        const show = async button => {
            buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
            const token = button.dataset.class;
            out.textContent = '/* compiling... */';
            await compiled([token]);
            if (!out.isConnected) return;
            out.innerHTML = highlight(ruleText(token) || `/* ${token}: no CSS */`, 'css');
        };
        for (const button of buttons) {
            button.type = 'button';
            button.className = CHIP;
            button.addEventListener('click', () => {
                sfx.click();
                show(button);
            });
        }
        show(buttons[0]);
    },
    // This page's own theme: the variables index.html adds with @theme.
    themevars(fig) {
        // The browser build only emits a theme variable once a class uses it, so read after compiling.
        fig.liveRefresh = () => {
            const root = getComputedStyle(document.documentElement);
            for (const cell of fig.querySelectorAll('[data-var]')) cell.textContent = root.getPropertyValue(cell.dataset.var).trim() || '…';
        };
        fig.liveRefresh();
    }
};

function wireFigures(container, cleanups) {
    for (const fig of container.querySelectorAll('[data-fig="switch"]')) wireSwitch(fig);
    for (const fig of container.querySelectorAll('[data-fig="tabs"]')) wireTabs(fig);
    for (const fig of container.querySelectorAll('[data-fig="range"]')) wireRange(fig);
    for (const fig of container.querySelectorAll('[data-live]')) {
        try {
            LIVE[fig.dataset.live]?.(fig);
        } catch (error) {
            console.warn('figure', fig.dataset.live, error);
        }
        if (fig.cleanup) cleanups.push(fig.cleanup);
    }
    for (const block of container.querySelectorAll('[data-code]')) decorateCode(block);
    const figures = [...container.querySelectorAll('[data-out], [data-live], [data-fig]')].map(node => node.closest('figure') || node);
    const all = [...new Set(figures)];
    const onResize = () => all.forEach(fig => {
        fig.querySelector('[data-fig="range"]')?.fit?.();
        if (fig.dataset.fig === 'range') fig.fit?.();
        refresh(fig);
    });
    window.addEventListener('resize', onResize);
    cleanups.push(() => window.removeEventListener('resize', onResize));
    // Measurements need layout and compiled classes: take them once things settle.
    const tokens = [...container.querySelectorAll('[class]')].flatMap(node => tokensOf(node.getAttribute('class')));
    // Range figures are refitted too: their stage may have been full width before the layout classes compiled.
    compiled(tokens.slice(0, 400), document, 900).then(() => requestAnimationFrame(onResize));
}

// ---------------------------------------------------------------- the library

export function openLibrary(root, { article } = {}) {
    const el = h(`
<section class="absolute inset-0 z-30 bg-void-950 text-slate-100" role="dialog" aria-modal="true" aria-label="Library">
  <div data-scroller class="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain"></div>
  <div data-warm hidden></div>
</section>`);
    root.append(el);
    const scroller = el.querySelector('[data-scroller]');
    const quiet = new URLSearchParams(location.search).has('autotest');
    let cleanups = [];
    let current = null; // the article being read, or null on the index
    let cameFromIndex = !article;
    let voiceIndex = null;
    let resolveDone;
    const done = new Promise(resolve => {
        resolveDone = resolve;
    });

    // ------------------------------------------------ narration
    const narration = { audio: null, index: -1, playing: false, files: [] };
    function setVoiceButton() {
        const button = el.querySelector('[data-act="listen"]');
        if (!button) return;
        const any = narration.files.some(Boolean);
        button.hidden = !any;
        const who = el.querySelector('[data-act="narrator"]');
        if (who) {
            who.hidden = !any;
            who.innerHTML = `<span aria-hidden="true">${narratorVoice.male ? '&#9794;' : '&#9792;'} ${narratorVoice.label}</span>`;
            who.setAttribute('aria-label', narratorVoice.aria);
        }
        button.setAttribute('aria-pressed', String(narration.playing));
        button.setAttribute('aria-label', narration.playing ? 'Pause narration' : 'Listen to this article');
        button.innerHTML = `${narration.playing ? PAUSE_SVG : PLAY_SVG}<span class="hidden sm:inline">${narration.playing ? 'Pause' : 'Listen'}</span>`;
        for (const section of el.querySelectorAll('[data-sec]')) {
            const i = Number(section.dataset.sec);
            section.toggleAttribute('data-reading', narration.index === i && !!narration.audio);
            const from = section.querySelector('[data-listen]');
            if (from) {
                from.hidden = !narration.files[i];
                from.setAttribute('aria-label', narration.playing && narration.index === i ? `Pause narration` : `Listen from section ${i + 1}`);
                from.innerHTML = narration.playing && narration.index === i ? PAUSE_SVG : PLAY_SVG;
            }
        }
    }
    function stopNarration() {
        if (narration.audio) {
            narration.audio.onended = null;
            narration.audio.pause();
        }
        narration.audio = null;
        narration.index = -1;
        narration.playing = false;
        setVoiceButton();
    }
    function scrollToSection(i) {
        const section = el.querySelector(`[data-sec="${i}"]`);
        if (!section) return;
        const header = el.querySelector('[data-bar]')?.offsetHeight || 64;
        const top = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - header - 12;
        scroller.scrollTo({ top, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
    function playFrom(start) {
        stopNarration();
        if (sfx.muted) {
            toast('Sound is off. Turn it on with the speaker button on the map to hear narration.', 'gold');
            return;
        }
        const i = narration.files.findIndex((file, index) => index >= start && file);
        if (i < 0) return setVoiceButton();
        const audio = new Audio(`/audio/voice/${narration.files[i]}`);
        narration.audio = audio;
        narration.index = i;
        narration.playing = true;
        audio.onended = () => {
            if (narration.audio !== audio) return;
            const next = narration.files.findIndex((file, index) => index > i && file);
            if (next < 0) {
                stopNarration();
                return;
            }
            playFrom(next);
        };
        audio.ontimeupdate = () => {
            if (sfx.muted && narration.audio === audio) pauseNarration();
        };
        audio.onerror = () => {
            if (narration.audio === audio) audio.onended();
        };
        audio.play()?.catch(() => {
            if (narration.audio === audio) {
                narration.playing = false;
                setVoiceButton();
            }
        });
        scrollToSection(i);
        setVoiceButton();
    }
    function pauseNarration() {
        narration.audio?.pause();
        narration.playing = false;
        setVoiceButton();
    }
    function resumeNarration() {
        if (sfx.muted) {
            toast('Sound is off. Turn it on with the speaker button on the map to hear narration.', 'gold');
            return;
        }
        narration.playing = true;
        narration.audio.play()?.catch(() => {});
        setVoiceButton();
    }
    // The section nearest the top of the screen, where "Listen" starts.
    function sectionInView() {
        const header = el.querySelector('[data-bar]')?.offsetHeight || 64;
        const sections = [...el.querySelectorAll('[data-sec]')];
        let index = 0;
        for (const section of sections) {
            if (section.getBoundingClientRect().top - header < scroller.clientHeight * 0.4) index = Number(section.dataset.sec);
        }
        return scroller.scrollTop < 40 ? 0 : index;
    }
    function toggleNarration(from = null) {
        if (from !== null && from !== narration.index) return playFrom(from);
        if (narration.audio && narration.playing) return pauseNarration();
        if (narration.audio) return resumeNarration();
        playFrom(from ?? sectionInView());
    }
    if (!quiet) fetch('/audio/voice/index.json').then(response => (response.ok ? response.json() : null)).then(list => {
        if (!list || !el.isConnected) return;
        voiceIndex = list;
        if (current) {
            narration.files = current.sections.map((_, i) => narratorVoice.file(voiceIndex, `article-${current.id}-${i + 1}`) || null);
            setVoiceButton();
        }
    }).catch(() => {});

    // ------------------------------------------------ views
    function teardown() {
        stopNarration();
        cleanups.forEach(fn => fn());
        cleanups = [];
    }

    function showIndex(focusId = null) {
        teardown();
        current = null;
        const read = ARTICLES.filter(item => isRead(item.id)).length;
        scroller.scrollTop = 0;
        scroller.innerHTML = `
<header data-bar class="sticky top-0 z-20 border-b border-white/10 bg-void-950/85 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-md">
  <div class="mx-auto flex max-w-6xl items-center gap-3 pr-[max(1rem,env(safe-area-inset-right))] pb-2 pl-[max(1rem,env(safe-area-inset-left))] sm:px-6">
    <div class="grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-neon-cyan to-neon-violet text-xl text-void-950" aria-hidden="true">&#128214;</div>
    <div class="min-w-0 flex-1">
      <p class="text-xs font-bold tracking-[0.25em] text-slate-400 uppercase">Daruma-san&rsquo;s Tailwind Dojo</p>
      <h1 class="truncate font-display text-lg leading-tight font-black sm:text-xl">The Library</h1>
    </div>
    <button type="button" data-act="close" aria-label="Close the library" class="${ICON_BTN} sm:flex sm:w-auto sm:gap-2 sm:px-3 sm:text-sm"><span class="text-2xl leading-none sm:hidden" aria-hidden="true">&times;</span><span class="hidden sm:inline">Close</span><kbd class="hidden rounded bg-white/10 px-1.5 text-xs sm:inline">Esc</kbd></button>
  </div>
</header>
<main class="mx-auto max-w-6xl pr-[max(1rem,env(safe-area-inset-right))] pb-[max(2.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:px-6">
  <div class="py-8 sm:py-12">
    <p class="text-xs font-bold tracking-[0.3em] text-neon-cyan uppercase">Long reads</p>
    <h2 class="mt-2 max-w-3xl font-display text-4xl leading-[1.05] font-black tracking-tight text-balance sm:text-6xl">How Tailwind really works, <span class="bg-linear-to-r from-neon-cyan via-neon-violet to-neon-pink bg-clip-text text-transparent">in depth</span></h2>
    <p class="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-pretty text-slate-300">The lessons teach the classes. These articles explain the ideas behind them: why the design works, how the engine thinks, and how to make good decisions with it. Every one is illustrated with live demos, and a voice can read them to you.</p>
    <div class="mt-6 flex max-w-md items-center gap-3" aria-label="${read} of ${ARTICLES.length} articles read">
      <div class="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div class="h-full rounded-full bg-linear-to-r from-neon-lime to-neon-cyan" style="width:${(read / ARTICLES.length) * 100}%"></div></div>
      <p class="shrink-0 font-mono text-sm text-slate-400"><b class="text-white">${read}</b> / ${ARTICLES.length} read</p>
    </div>
  </div>
  ${PARTS.map(part => {
        const items = ARTICLES.filter(item => item.part === part.id);
        return `
  <section class="mb-12" aria-labelledby="part-${part.id}">
    <div class="mb-4 flex items-baseline gap-3 border-b border-white/10 pb-2">
      <h3 id="part-${part.id}" class="font-display text-xl font-black sm:text-2xl">${esc(part.title)}</h3>
      <p class="hidden truncate text-sm text-slate-400 sm:block">${esc(part.blurb)}</p>
    </div>
    <ul class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">${items.map(item => card(item)).join('')}</ul>
  </section>`;
    }).join('')}
</main>`;
        for (const img of scroller.querySelectorAll('img[data-hero]')) watchImage(img);
        const focus = focusId ? scroller.querySelector(`[data-open="${focusId}"]`) : null;
        if (focus) {
            focus.focus({ preventScroll: true });
            focus.scrollIntoView({ block: 'center' });
        }
    }

    function card(item) {
        const done = isRead(item.id);
        const number = ARTICLES.indexOf(item) + 1;
        return `
<li>
  <button type="button" data-open="${item.id}" style="--accent:${item.color}" class="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-void-900 text-left transition hover:-translate-y-0.5 hover:border-(--accent)/60 hover:shadow-xl hover:shadow-(--accent)/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--accent) motion-reduce:transition-none motion-reduce:hover:translate-y-0">
    <div class="relative aspect-[16/9] w-full overflow-hidden bg-void-800 bg-cover bg-center" style="background-image:url('/art/article-${item.id}.lq.webp')">
      <img data-hero src="/art/article-${item.id}.webp" alt="" loading="lazy" decoding="async" class="absolute inset-0 size-full object-cover opacity-0 transition duration-500 group-hover:scale-105 motion-reduce:transition-none">
      <div class="absolute inset-0 bg-linear-to-t from-void-900 via-void-900/10 to-transparent"></div>
      <span class="absolute top-3 left-3 rounded-full bg-void-950/80 px-2.5 py-1 font-mono text-xs font-bold text-(--accent) backdrop-blur">No. ${String(number).padStart(2, '0')}</span>
      ${done ? `<span class="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-neon-lime px-2.5 py-1 text-xs font-bold text-void-950">${TICK_SVG}Read</span>` : ''}
    </div>
    <div class="flex flex-1 flex-col gap-2 p-4 sm:p-5">
      <h4 class="font-display text-xl leading-tight font-black text-balance text-white">${esc(item.title)}</h4>
      <p class="flex-1 font-serif text-base leading-snug text-slate-300">${esc(item.summary)}</p>
      <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tracking-wider text-slate-400 uppercase"><span>${readingMinutes(item)} min read</span><span aria-hidden="true">&middot;</span><span>${item.sections.length} sections</span><span class="ml-auto text-(--accent) transition group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true">Read &rarr;</span></p>
    </div>
  </button>
</li>`;
    }

    function watchImage(img) {
        const show = () => img.classList.replace('opacity-0', 'opacity-100');
        if (img.complete && img.naturalWidth) show();
        else {
            img.addEventListener('load', show, { once: true });
            img.addEventListener('error', () => img.remove(), { once: true });
        }
    }

    function showArticle(id) {
        const item = ARTICLES.find(entry => entry.id === id);
        if (!item) return showIndex();
        teardown();
        current = item;
        narration.files = item.sections.map((_, i) => narratorVoice.file(voiceIndex, `article-${item.id}-${i + 1}`) || null);
        const index = ARTICLES.indexOf(item);
        const next = ARTICLES[index + 1] || null;
        const part = PARTS.find(entry => entry.id === item.part);
        scroller.scrollTop = 0;
        scroller.innerHTML = `
<div style="--accent:${item.color}">
  <header data-bar class="sticky top-0 z-20 border-b border-white/10 bg-void-950/85 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-md">
    <div class="mx-auto flex max-w-6xl items-center gap-2 pr-[max(0.75rem,env(safe-area-inset-right))] pb-2 pl-[max(0.75rem,env(safe-area-inset-left))] sm:gap-3 sm:px-6">
      <button type="button" data-act="back" aria-label="Back to the library" class="${ICON_BTN} sm:flex sm:w-auto sm:gap-2 sm:px-3 sm:text-sm"><span aria-hidden="true" class="text-lg">&larr;</span><span class="hidden sm:inline">Library</span></button>
      <p class="min-w-0 flex-1 truncate font-display text-sm font-bold text-slate-200 sm:text-base"><span class="text-(--accent)">No. ${String(index + 1).padStart(2, '0')}</span> ${esc(item.title)}</p>
      <button type="button" data-act="narrator" hidden class="${ICON_BTN} font-display text-sm font-black"></button>
      <button type="button" data-act="listen" hidden class="flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-(--accent) px-3 font-display text-sm font-bold text-void-950 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"></button>
      <button type="button" data-act="close" aria-label="Close the library" class="${ICON_BTN}"><span class="text-2xl leading-none" aria-hidden="true">&times;</span></button>
    </div>
    <div class="absolute inset-x-0 -bottom-px h-0.5 bg-white/5"><div data-progress class="h-full origin-left scale-x-0 bg-(--accent) shadow-[0_0_10px_var(--accent)]"></div></div>
  </header>

  <article aria-labelledby="article-title">
    <div class="relative">
      <div class="relative h-[min(52vh,26rem)] w-full overflow-hidden bg-void-800 bg-cover bg-center sm:h-[min(62vh,36rem)]" style="background-image:url('/art/article-${item.id}.lq.webp')">
        <img data-hero src="/art/article-${item.id}.webp" alt="" decoding="async" class="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-700 motion-reduce:transition-none">
        <div class="absolute inset-x-0 top-0 -bottom-px bg-linear-to-t from-void-950 via-void-950/40 to-void-950/10"></div>
      </div>
      <div class="relative mx-auto -mt-40 max-w-3xl px-5 sm:-mt-52 sm:px-8">
        <p class="font-display text-xs font-bold tracking-[0.25em] text-(--accent) uppercase">${esc(part?.title || '')} &middot; No. ${String(index + 1).padStart(2, '0')}</p>
        <h1 id="article-title" tabindex="-1" class="mt-3 font-display text-[2.5rem] leading-[1.02] font-black tracking-tight text-balance text-white outline-none sm:text-6xl">${esc(item.title)}</h1>
        <p class="mt-4 max-w-[60ch] font-serif text-lg leading-relaxed text-pretty text-slate-200 sm:text-xl">${esc(item.summary)}</p>
        <p class="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tracking-wider text-slate-400 uppercase"><span>${readingMinutes(item)} min read</span><span aria-hidden="true">&middot;</span><span>${item.sections.length} sections</span><span data-read-badge class="${isRead(item.id) ? 'flex' : 'hidden'} items-center gap-1 text-neon-lime">${TICK_SVG}Read</span></p>
      </div>
    </div>

    <div class="mx-auto max-w-3xl px-5 pt-6 pb-10 sm:px-8 xl:grid xl:max-w-6xl xl:grid-cols-[13rem_minmax(0,48rem)] xl:justify-center xl:gap-14">
      <nav aria-label="Sections" class="hidden xl:block">
        <ol class="sticky top-24 space-y-1 border-l border-white/10 text-sm">${item.sections.map((section, i) => `<li><a href="#s-${i}" data-toc="${i}" class="-ml-px flex min-h-11 items-center border-l-2 border-transparent py-1.5 pl-4 leading-snug text-slate-400 hover:text-white data-on:border-(--accent) data-on:text-white">${esc(section.title)}</a></li>`).join('')}</ol>
      </nav>
      <div>
        ${item.sections.map((section, i) => `
        <section id="s-${i}" data-sec="${i}" aria-labelledby="h-${i}" class="relative pt-8 before:absolute before:top-8 before:bottom-0 before:-left-3.5 before:w-1 before:rounded-full before:bg-(--accent) before:opacity-0 before:transition-opacity data-reading:before:opacity-100 sm:before:-left-5">
          <div class="flex items-start gap-3">
            <h2 id="h-${i}" class="flex-1 font-display text-[1.75rem] leading-tight font-black tracking-tight text-balance text-white sm:text-3xl"><span class="mr-2 align-middle font-mono text-base font-bold text-(--accent)">${String(i + 1).padStart(2, '0')}</span>${esc(section.title)}</h2>
            <button type="button" data-listen="${i}" hidden class="${ICON_BTN} text-(--accent)"></button>
          </div>
          <div class="${PROSE}">${section.html}</div>
        </section>`).join('')}
        <div data-end class="mt-14 rounded-3xl border border-white/10 bg-linear-to-br from-(--accent)/10 to-transparent p-5 sm:p-7">
          <p data-end-note class="flex items-center gap-2 font-display text-sm font-bold tracking-wider text-neon-lime uppercase">${TICK_SVG}<span>${isRead(item.id) ? 'You have read this one' : 'End of the article'}</span></p>
          ${next ? `
          <p class="mt-4 text-xs font-bold tracking-[0.25em] text-slate-400 uppercase">Next article</p>
          <button type="button" data-open="${next.id}" style="--accent:${next.color}" class="group mt-2 flex w-full items-center gap-4 rounded-2xl border border-white/10 bg-void-900 p-3 text-left hover:border-(--accent)/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)">
            <img src="/art/article-${next.id}.webp" alt="" loading="lazy" class="size-16 shrink-0 rounded-xl bg-void-800 bg-cover bg-center object-cover sm:size-24" style="background-image:url('/art/article-${next.id}.lq.webp')">
            <span class="min-w-0 flex-1"><span class="block font-display text-lg leading-tight font-black text-balance text-white">${esc(next.title)}</span><span class="mt-1 line-clamp-2 font-serif text-base leading-snug text-slate-300">${esc(next.summary)}</span></span>
            <span class="text-2xl text-(--accent) transition group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true">&rarr;</span>
          </button>` : '<p class="mt-3 font-serif text-lg text-slate-300">That was the last article. Thanks for reading all the way through.</p>'}
          <button type="button" data-act="back" class="mt-4 min-h-11 rounded-xl border border-white/15 px-4 font-display font-semibold text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-cyan">&larr; All articles</button>
        </div>
      </div>
    </div>
  </article>
</div>
<div class="h-[env(safe-area-inset-bottom)]"></div>`;
        watchImage(scroller.querySelector('img[data-hero]'));
        // Compile every class a chip can set before anyone taps it, so nothing flashes unstyled.
        const warm = [...scroller.querySelectorAll('[data-set]')].flatMap(button => tokensOf(button.dataset.set))
            .concat([...scroller.querySelectorAll('[data-sets]')].flatMap(button => Object.values(JSON.parse(button.dataset.sets)).flatMap(tokensOf)))
            .concat([...scroller.querySelectorAll('[data-class]')].map(button => button.dataset.class));
        el.querySelector('[data-warm]').className = [...new Set(warm)].join(' ');
        wireFigures(scroller, cleanups);
        setVoiceButton();

        // Progress bar, the table of contents, and "read" when the end comes into view.
        const bar = scroller.querySelector('[data-progress]');
        const tocLinks = [...scroller.querySelectorAll('[data-toc]')];
        const sections = [...scroller.querySelectorAll('[data-sec]')];
        let ticking = false;
        const onScroll = () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                ticking = false;
                const articleEl = scroller.querySelector('article');
                const total = articleEl.offsetHeight - scroller.clientHeight;
                const fraction = total > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / total)) : 1;
                bar.style.transform = `scaleX(${fraction})`;
                if (tocLinks.length && getComputedStyle(tocLinks[0]).display !== 'none') {
                    let active = 0;
                    for (const section of sections) if (section.getBoundingClientRect().top < scroller.clientHeight * 0.35) active = Number(section.dataset.sec);
                    tocLinks.forEach(link => link.toggleAttribute('data-on', Number(link.dataset.toc) === active));
                }
            });
        };
        scroller.addEventListener('scroll', onScroll, { passive: true });
        cleanups.push(() => scroller.removeEventListener('scroll', onScroll));
        onScroll();
        const observer = new IntersectionObserver(entries => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            if (!isRead(item.id)) {
                readMap()[item.id] = Date.now();
                save();
                sfx.star(2);
                scroller.querySelector('[data-read-badge]')?.classList.replace('hidden', 'flex');
            }
            observer.disconnect();
        }, { root: scroller, threshold: 0.4 });
        observer.observe(scroller.querySelector('[data-end]'));
        cleanups.push(() => observer.disconnect());
        scroller.querySelector('#article-title').focus({ preventScroll: true });
    }

    function close() {
        teardown();
        document.removeEventListener('keydown', onKey, true);
        el.remove();
        resolveDone();
    }

    function onKey(event) {
        if (event.key !== 'Escape') return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && document.activeElement.type !== 'range') return;
        event.preventDefault();
        event.stopPropagation();
        if (current && cameFromIndex) {
            sfx.step();
            showIndex(current.id);
        } else {
            close();
        }
    }
    document.addEventListener('keydown', onKey, true);

    el.addEventListener('click', async event => {
        const target = event.target;
        const act = target.closest('[data-act]')?.dataset.act;
        if (act === 'close') return close();
        if (act === 'back') {
            sfx.step();
            cameFromIndex = true;
            const from = current?.id;
            return showIndex(from);
        }
        if (act === 'listen') return toggleNarration();
        if (act === 'narrator') {
            // Swap the voice and carry on from the section that was being read.
            const at = narration.index;
            const playing = narration.playing;
            narratorVoice.toggle();
            stopNarration();
            if (current) narration.files = current.sections.map((_, i) => narratorVoice.file(voiceIndex, `article-${current.id}-${i + 1}`) || null);
            setVoiceButton();
            if (playing && at >= 0) playFrom(at);
            return;
        }
        const listen = target.closest('[data-listen]');
        if (listen) return toggleNarration(Number(listen.dataset.listen));
        const open = target.closest('[data-open]');
        if (open) {
            sfx.step();
            if (!current) cameFromIndex = true;
            return showArticle(open.dataset.open);
        }
        const copyButton = target.closest('[data-copy]');
        if (copyButton) {
            const ok = await copy(copyButton.closest('[data-code]').copyText);
            copyButton.textContent = ok ? 'Copied' : 'Copy failed';
            setTimeout(() => {
                if (copyButton.isConnected) copyButton.textContent = 'Copy';
            }, 1600);
            return;
        }
        const flip = target.closest('[data-toggle-aria]');
        if (flip) {
            const name = flip.dataset.toggleAria;
            flip.setAttribute(name, String(flip.getAttribute(name) !== 'true'));
            sfx.click();
        }
        const tocLink = target.closest('[data-toc]');
        if (tocLink) {
            event.preventDefault();
            scrollToSection(Number(tocLink.dataset.toc));
        }
    });

    // Tests and the console can reach the narration state.
    el.narration = narration;
    el.toggleNarration = toggleNarration;

    if (article && ARTICLES.some(entry => entry.id === article)) showArticle(article);
    else showIndex();
    return done;
}
