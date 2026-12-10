// Corner cameos: a toy leans into the screen, says one line and leaves. They turn up on streaks, on a lost
// life, on the results card and now and then on the map. Tap one before it goes and it counts as caught.
// Who they are and what they say is in data/cameos.js; the art is rendered by tools/blender/cameos.py.
import { CAST, LINES } from '../../data/cameos.js';
import { sfx } from './sfx.js';
import { fx } from './fx.js';
import { state, save } from './state.js';

const STREAKS = [3, 5, 8, 12];
const GAP = 7000;             // quiet time between two cameos, ms
let current = null;
let quietUntil = 0;
let pending = 0;
let voices = null;
let voicesAsked = false;
let talking = null;
let lastStreak = 0;
const lastLine = {};
const off = () => !!window.__autotest;
const esc = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function choose(event) {
    const lines = LINES[event];
    let index = Math.floor(Math.random() * lines.length);
    if (lines.length > 1 && index === lastLine[event]) index = (index + 1) % lines.length;
    lastLine[event] = index;
    return { who: lines[index][0], text: lines[index][1], id: `cameo-${event}-${index + 1}` };
}

function speak(id) {
    if (!voicesAsked) {
        voicesAsked = true;
        fetch('/audio/voice/index.json').then(response => (response.ok ? response.json() : null)).then(list => {
            voices = list;
        }).catch(() => {});
    }
    talking?.pause();
    talking = null;
    const file = voices?.[id];
    if (!file || sfx.muted) return;
    talking = new Audio(`/audio/voice/${file}`);
    talking.volume = 0.9;
    talking.play()?.catch(() => {});
}

function clear() {
    clearTimeout(pending);
    current?.remove();
    current = null;
}

// where: 'side' leans in from the right edge over the score bar (during play), so it never covers the question;
//        'corner' rises out of the bottom right corner (results, map).
function show(event, { where = 'side', force = false, delay = 0 } = {}) {
    if (off() || !LINES[event]) return;
    const now = performance.now();
    if (!force && (current || now < quietUntil)) return;
    quietUntil = now + delay + GAP;
    clearTimeout(pending);
    pending = setTimeout(() => enter(event, where), delay);
}

function enter(event, where) {
    clear();
    const line = choose(event);
    const cast = CAST[line.who];
    const corner = where === 'corner';
    const node = document.createElement('div');
    node.dataset.cameo = line.who;
    node.style.cssText = `position:fixed;z-index:65;pointer-events:none;display:flex;align-items:${corner ? 'flex-end' : 'flex-start'};gap:2px;right:0;${corner ? 'bottom:0' : 'top:env(safe-area-inset-top, 0px)'};transform-origin:100% 100%;will-change:transform`;
    node.innerHTML = `
<p data-say class="rounded-2xl rounded-br-sm px-3 py-2 text-sm leading-tight font-black shadow-xl shadow-black/50 sm:text-base" style="max-width:min(15rem,56vw);background:#fff;color:#0b0b1a;border:3px solid ${cast.color};transform:rotate(-3deg);margin:${corner ? '0 -0.5rem 4.75rem 0.5rem' : '0.25rem -0.5rem 0 0.5rem'}"><span class="block text-xs font-bold tracking-wider uppercase" style="color:#6b5cff">${esc(cast.name)}</span>${esc(line.text)}</p>
<button data-catch aria-label="Catch ${esc(cast.name)}" class="${corner ? 'size-24 sm:size-36' : 'size-20 sm:size-28'} shrink-0" style="pointer-events:auto;background:none;border:0;padding:0;outline:0;cursor:pointer;-webkit-tap-highlight-color:transparent"><img src="${cast.art}" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 14px rgba(0,0,0,0.6))"></button>`;
    document.body.append(node);
    current = node;
    // The toy tilts; the speech bubble stays level so it reads.
    const out = corner ? 'translate(60%, 115%)' : 'translate(115%, 0)';
    const rest = corner ? 'translate(1.25rem, 1rem)' : 'translate(1.25rem, 0)';
    const lean = corner ? 'translate(0.75rem, 0.5rem)' : 'translate(0.75rem, 0)';
    node.querySelector('img').animate([{ transform: 'rotate(-10deg)' }, { transform: 'rotate(-19deg)' }], { duration: 700, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    const hold = 2300 + line.text.length * 32;
    const total = hold + 520;
    const at = ms => ms / total;
    const run = node.animate([
        { transform: out, offset: 0 },
        { transform: lean, offset: at(190), easing: 'ease-out' },
        { transform: rest, offset: at(320) },
        { transform: lean, offset: at(320 + hold * 0.5), easing: 'ease-in-out' },
        { transform: rest, offset: at(260 + hold), easing: 'ease-in' },
        { transform: out, offset: 1 }
    ], { duration: total, fill: 'both' });
    run.onfinish = () => {
        if (current === node) clear();
    };
    sfx.cameo();
    speak(line.id);
    quietUntil = performance.now() + total + GAP;

    node.querySelector('[data-catch]').addEventListener('pointerdown', event => {
        event.preventDefault();
        event.stopPropagation();
        if (node.dataset.caught) return;
        node.dataset.caught = '1';
        state.caught = (state.caught || 0) + 1;
        save();
        const reply = choose('caught');
        const image = node.querySelector('img');
        const { x, y } = fx.center(image);
        fx.burst(x, y, { count: 34, colors: [cast.color, '#ffffff', '#ffd24a'] });
        fx.text(x - 20, y - 50, `Caught! x${state.caught}`, '#ffd24a', 22, 1.2);
        sfx.perfect();
        // The one who was caught answers for it, whatever line the dice picked.
        const own = LINES.caught.findIndex(([who]) => who === line.who);
        const said = own === -1 ? reply : { text: LINES.caught[own][1], id: `cameo-caught-${own + 1}` };
        node.querySelector('[data-say]').lastChild.textContent = said.text;
        speak(said.id);
        run.cancel();
        node.style.transform = rest;
        node.querySelector('[data-catch]').animate([{ transform: 'none' }, { transform: 'scale(1.3)', offset: 0.3 }, { transform: 'none' }], { duration: 450 });
        node.animate([{ transform: rest, offset: 0 }, { transform: rest, offset: 0.8 }, { transform: out, offset: 1 }], { duration: 2000, fill: 'both' }).onfinish = () => {
            if (current === node) clear();
        };
    });
}

export const cameo = {
    show,
    clear,
    // A new game starts: forget the last streak.
    reset() {
        lastStreak = 0;
        clear();
    },
    // Called with every value a game writes to its streak or combo counter.
    streak(value) {
        const n = parseInt(String(value).replace(/<[^>]*>/g, '').replace(/\D/g, ''), 10) || 0;
        const reached = STREAKS.filter(step => n >= step && lastStreak < step).pop();
        lastStreak = n;
        if (reached) show(`streak${reached}`, { force: reached >= 5 });
    },
    // A life is gone. Not every time: a heckler who never shuts up stops being funny.
    hurt() {
        if (Math.random() < 0.45) show('hurt');
    }
};
sfx.listen(name => name === 'hurt' && cameo.hurt());
