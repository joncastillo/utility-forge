// Neon Noir: a voiced point-and-click adventure. Five rainy scenes, one story. Tap the glowing rings to talk,
// look around and restore what the Blackout took, by casting Tailwind classes onto the broken thing.
// The story (cast, scenes, hotspots, puzzles) lives in data/adventures.js.
//
// Debugging: add &advdebug=<part>,<part> to the game URL. Parts: ep:3 (start in scene 3), skip (no title card or
// intro), puzzle:<hotspot id> (open that puzzle straight away), solved (the scene's puzzles count as restored).
// Example: /?view=game&id=neon-noir&advdebug=ep:2,puzzle:bridge
import { CAST, EPISODES } from '../../data/adventures.js';
import { h, esc } from '../core/ui.js';
import { fx } from '../core/fx.js';
import { sfx } from '../core/sfx.js';
import { measure, compiled, precompile, tokensOf, describe } from '../core/tw.js';
import { createRain, preloadPlate } from '../core/rain.js';

export const meta = { stats: [{ id: 'scene', label: 'Scene' }, { id: 'fixed', label: 'Fixed' }, { id: 'score', label: 'Score' }] };

const PUZZLE_POINTS = 1000;
const HINT_COST = 150;
const TIME_BONUS = 300;

const icon = paths => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ICONS = {
    talk: icon('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'),
    look: icon('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>'),
    puzzle: icon('<path d="M12 2.5l2.3 7.2 7.2 2.3-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3z"/>'),
    exit: icon('<path d="M4 12h15M13 6l6 6-6 6"/>'),
    done: icon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    locked: icon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
};
// Where each face is in its picture (% of the square), and how far to push in: for the round portrait, and for
// the wide still a phone shows above the line.
const FACES = {
    tilly: { x: 54, y: 42, zoom: 2.7, wide: 1.5 },
    kaito: { x: 50, y: 37, zoom: 2.4, wide: 1.45 },
    mori: { x: 15, y: 43, zoom: 4, wide: 2.2 }
};
const COLORS = { look: '#5ef2ff', puzzle: '#ffd24a', exit: '#a48bff', done: '#b6ff4a', locked: '#94a3b8' };

function shuffle(list) {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
}

// The player's classes go on with "!" so they always beat the broken element's own classes, whatever order
// Tailwind happened to write the two rules in.
const strong = token => (token.endsWith('!') || token.startsWith('!') ? token : `${token}!`);
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export default async function adventure(shell, game, api) {
    const episodes = game.episodes.map(id => ({ id, ...EPISODES[id] }));
    const params = new URLSearchParams(location.search);
    const debug = Object.fromEntries((params.get('advdebug') || '').split(',').filter(Boolean).map(part => {
        const [key, ...rest] = part.split(':');
        return [key, rest.join(':') || true];
    }));
    // The self-test must be quick: no typewriter, no voices, short pauses.
    const fast = !!window.__autotest || params.has('bot');
    const puzzleCount = episodes.reduce((sum, episode) => sum + episode.hotspots.filter(spot => spot.kind === 'puzzle').length, 0);

    const solved = new Set();
    const review = [];
    let hints = 0;
    let score = 0;
    let earned = 0;
    let seconds = 0;
    let streak = 0;
    let epIndex = 0;
    let episode = null;
    let mode = 'busy';
    let dialogue = null;
    let puzzle = null;
    let sel = 0;
    let finish = null;
    const done = new Promise(resolve => {
        finish = resolve;
    });

    shell.body.innerHTML = `
<div class="adv">
  <div data-ambient class="adv-ambient"></div>
  <div class="adv-frame">
    <div data-cam class="adv-cam">
      <div data-rain class="absolute inset-0"></div>
      <div class="adv-shade"></div>
      <div data-spots class="adv-spots is-off"></div>
    </div>
    <div data-closeup class="adv-closeup"></div>
    <div data-card class="pointer-events-none absolute inset-0 grid place-items-center bg-void-950/65 px-4 text-center opacity-0">
      <div>
        <p data-card-top class="text-xs font-bold tracking-[0.4em] text-neon-gold uppercase sm:text-sm"></p>
        <h2 data-card-title class="adv-title mt-2 text-3xl leading-none font-black text-white sm:text-6xl"></h2>
        <div class="adv-rule"></div>
      </div>
    </div>
  </div>
  <div class="adv-ui">
    <div data-journal class="adv-journal adv-port hidden"></div>
    <div data-objectives class="adv-objectives adv-land hidden"></div>
    <p data-keys class="adv-keys adv-land keys-only hidden text-sm text-slate-300 drop-shadow"><kbd class="rounded bg-black/60 px-1.5">&larr;</kbd> <kbd class="rounded bg-black/60 px-1.5">&rarr;</kbd> choose &middot; <kbd class="rounded bg-black/60 px-1.5">Enter</kbd> interact</p>
    <div data-dialogue class="adv-dialogue hidden">
      <div class="adv-talk rounded-3xl border border-white/10 bg-void-950/85 p-4 shadow-2xl shadow-black/60 backdrop-blur-md sm:p-5">
        <div data-face class="adv-face"></div>
        <div class="min-w-0 flex-1">
          <p data-who class="flex flex-wrap items-baseline gap-x-3"><span data-name class="text-xl font-black"></span><span data-role class="text-xs font-semibold tracking-[0.25em] text-slate-400 uppercase"></span></p>
          <p data-text class="mt-1 text-base leading-relaxed text-slate-100 sm:text-xl sm:leading-relaxed"></p>
        </div>
      </div>
      <div class="mt-2 flex items-center gap-3 px-1">
        <span data-count class="font-mono text-xs text-slate-400"></span>
        <span class="flex-1 text-center text-sm text-slate-300"><span class="touch-only">Tap to continue</span><span class="keys-only"><kbd class="rounded bg-black/60 px-1.5">Space</kbd> continue</span> <span class="adv-caret text-neon-gold">&#9662;</span></span>
        <button data-skip class="min-h-11 rounded-xl border border-white/15 bg-void-950/70 px-4 text-sm font-semibold text-slate-200 hover:bg-white/10">Skip &raquo;</button>
      </div>
    </div>
    <div data-panel class="adv-panel hidden"></div>
  </div>
</div>`;
    const root = shell.body.firstElementChild;
    const $ = selector => root.querySelector(selector);
    const cam = $('[data-cam]');
    const spotsBox = $('[data-spots]');
    const closeup = $('[data-closeup]');
    const journal = $('[data-journal]');
    const objectives = $('[data-objectives]');
    const dialogueBox = $('[data-dialogue]');
    const panel = $('[data-panel]');

    const art = entry => `/art/${entry.art}.webp`;
    const startAt = Math.max(0, Math.min(episodes.length - 1, Number(debug.ep || 1) - 1));
    const rain = createRain($('[data-rain]'), { url: art(episodes[startAt]), still: true, rain: 1, drops: 0.7 });

    // Voices: line id -> mp3. Missing files, a missing index or blocked autoplay are all fine: the text carries on.
    let voiceIndex = {};
    let voice = null;
    const voicesReady = fast ? Promise.resolve() : fetch('/audio/voice/index.json').then(response => (response.ok ? response.json() : {})).then(index => {
        voiceIndex = index || {};
    }).catch(() => {});
    function stopVoice() {
        try {
            voice?.pause();
        } catch { /* nothing to stop */ }
        voice = null;
    }
    function playVoice(id) {
        stopVoice();
        try {
            const file = voiceIndex[id];
            if (!file || fast || sfx.muted) return false;
            voice = new Audio(`/audio/voice/${file}`);
            voice.play()?.catch(() => {});
            return true;
        } catch {
            return false;
        }
    }

    // Pauses that stop while the game is paused.
    const timers = [];
    const delay = time => new Promise(resolve => timers.push({ time: fast ? time * 0.12 : time, resolve }));
    api.loop(dt => {
        seconds += dt;
        for (let index = timers.length - 1; index >= 0; index--) {
            timers[index].time -= dt;
            if (timers[index].time <= 0) timers.splice(index, 1)[0].resolve();
        }
        if (dialogue?.typing) typeOn(dt);
        if (puzzle && !puzzle.won) puzzle.seconds += dt;
    });

    const keyOf = spot => `${episode.id}/${spot.id}`;
    const isSolved = spot => solved.has(keyOf(spot));
    const spotById = id => episode?.hotspots.find(spot => spot.id === id);
    const puzzles = () => episode.hotspots.filter(spot => spot.kind === 'puzzle');
    const allSolved = () => !!episode && puzzles().every(isSolved);
    const isLocked = spot => spot.kind === 'puzzle' && !isSolved(spot) && !!spot.needs && !isSolved(spotById(spot.needs));

    function look(spot) {
        if (spot.kind === 'puzzle') {
            if (isSolved(spot)) return { state: 'done', icon: ICONS.done, color: COLORS.done, note: 'Restored' };
            if (isLocked(spot)) return { state: 'locked', icon: ICONS.locked, color: COLORS.locked, note: `After ${spotById(spot.needs).label.toLowerCase()}` };
            return { state: '', icon: ICONS.puzzle, color: COLORS.puzzle, note: 'Restore' };
        }
        if (spot.kind === 'talk') return { state: '', icon: ICONS.talk, color: CAST[spot.who]?.color || COLORS.look, note: 'Talk' };
        if (spot.kind === 'exit') return allSolved() ? { state: 'open', icon: ICONS.exit, color: COLORS.done, note: 'The way is open' } : { state: '', icon: ICONS.exit, color: COLORS.exit, note: 'Leave' };
        return { state: '', icon: ICONS.look, color: COLORS.look, note: 'Look' };
    }

    function renderSpots() {
        spotsBox.innerHTML = episode.hotspots.map((spot, index) => {
            const view = look(spot);
            return `<button data-spot="${esc(spot.id)}" aria-label="${esc(`${spot.label}: ${view.note}`)}" class="adv-spot ${view.state ? `is-${view.state}` : ''} ${index === sel ? 'is-sel' : ''}" style="left:${spot.x}%;top:${spot.y}%;--c:${view.color}">${view.icon}<b>${esc(spot.label)}</b></button>`;
        }).join('');
    }

    function renderJournal() {
        const open = allSolved();
        journal.innerHTML = `
<div>
  <p class="text-xs font-bold tracking-[0.3em] text-neon-gold uppercase">Scene ${episode.number} &middot; ${esc(episode.place)}</p>
  <h3 class="mt-0.5 text-2xl leading-tight font-black">${esc(episode.title)}</h3>
  <p class="mt-1 text-sm text-slate-300">${open ? 'Everything here is restored. Time to move on.' : 'Tap a glowing ring in the scene, or pick from the list.'}</p>
</div>
<div class="flex flex-col gap-2">${episode.hotspots.map(spot => {
        const view = look(spot);
        return `<button data-go="${esc(spot.id)}" class="flex min-h-14 items-center gap-3 rounded-2xl border bg-void-950/60 px-3 text-left backdrop-blur transition active:scale-[0.98] ${view.state === 'open' ? 'animate-glow border-neon-lime/70' : 'border-white/10'}">
  <span class="grid size-10 shrink-0 place-items-center rounded-full border-2 bg-black/40" style="color:${view.color};border-color:${view.color};box-shadow:0 0 12px ${view.color}66">${view.icon}</span>
  <span class="min-w-0 flex-1 truncate text-base font-semibold ${view.state === 'locked' ? 'text-slate-400' : 'text-white'}">${esc(spot.label)}</span>
  <span class="shrink-0 text-xs font-semibold tracking-wider uppercase" style="color:${view.color}">${esc(view.note)}</span>
</button>`;
    }).join('')}</div>`;
        objectives.innerHTML = `
<div class="rounded-2xl border border-white/10 bg-void-950/75 px-4 py-3 shadow-xl shadow-black/50 backdrop-blur">
  <p class="text-xs font-bold tracking-[0.3em] text-neon-gold uppercase">Scene ${episode.number} &middot; ${esc(episode.place)}</p>
  <ul class="mt-1.5 space-y-1">${puzzles().map(spot => `<li class="flex items-center gap-2 text-sm ${isSolved(spot) ? 'text-neon-lime' : 'text-slate-200'}"><span class="grid size-5 place-items-center rounded-full border ${isSolved(spot) ? 'border-neon-lime' : 'border-white/30'}">${isSolved(spot) ? '&#10003;' : ''}</span>${esc(spot.label)}</li>`).join('')}</ul>
  ${open ? `<p class="animate-glow mt-2 text-sm font-semibold text-neon-lime">The way is open: ${esc(episode.hotspots.find(spot => spot.kind === 'exit')?.label || 'onward')}</p>` : ''}
</div>`;
    }

    function setMode(next) {
        mode = next;
        spotsBox.classList.toggle('is-off', next !== 'explore');
        journal.classList.toggle('hidden', next !== 'explore');
        objectives.classList.toggle('hidden', next !== 'explore');
        $('[data-keys]').classList.toggle('hidden', next !== 'explore');
        dialogueBox.classList.toggle('hidden', next !== 'dialogue');
        panel.classList.toggle('hidden', next !== 'puzzle');
    }

    function refresh() {
        renderSpots();
        renderJournal();
        shell.stat('scene', `${epIndex + 1}/${episodes.length}`);
        shell.stat('fixed', `${solved.size}/${puzzleCount}`);
        shell.stat('score', score.toLocaleString());
    }

    function select(index, focus = true) {
        const count = episode.hotspots.length;
        sel = ((index % count) + count) % count;
        for (const [i, node] of [...spotsBox.children].entries()) node.classList.toggle('is-sel', i === sel);
        if (focus) spotsBox.children[sel]?.focus({ preventScroll: true });
    }

    // ------------------------------------------------------------ dialogue

    function say(lines, key) {
        if (!lines?.length) return Promise.resolve();
        return new Promise(resolve => {
            dialogue = { lines, key, index: -1, resolve, text: '', chars: 0, typing: false, voiced: false };
            setMode('dialogue');
            nextLine();
        });
    }

    function showText() {
        const node = $('[data-text]');
        const shown = dialogue.text.slice(0, Math.floor(dialogue.chars));
        // The rest of the line is there but invisible, so the box keeps its size while the text types on.
        node.innerHTML = `${esc(shown)}<span class="opacity-0">${esc(dialogue.text.slice(shown.length))}</span>`;
    }

    function nextLine() {
        const d = dialogue;
        d.index++;
        if (d.index >= d.lines.length) return endDialogue();
        const [who, text] = d.lines[d.index];
        const speaker = CAST[who] || CAST.narrator;
        const narrator = !speaker.portrait;
        const face = $('[data-face]');
        face.classList.toggle('hidden', narrator);
        $('[data-who]').classList.toggle('hidden', narrator);
        if (!narrator) {
            face.style.setProperty('--c', speaker.color);
            frameFace(face, who, speaker);
            $('[data-name]').textContent = speaker.name;
            $('[data-name]').style.color = speaker.color;
            $('[data-role]').textContent = speaker.role || '';
            if (d.who !== who) face.animate([{ transform: 'scale(0.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' });
        }
        d.who = who;
        $('[data-text]').className = narrator
            ? 'px-2 py-3 text-center text-lg leading-relaxed text-slate-200 italic sm:text-xl sm:leading-relaxed'
            : 'mt-1 text-base leading-relaxed text-slate-100 sm:text-xl sm:leading-relaxed';
        $('[data-count]').textContent = `${d.index + 1}/${d.lines.length}`;
        d.text = text;
        d.chars = fast ? text.length : 0;
        d.typing = !fast;
        d.voiced = d.key ? playVoice(`adv-${episode.id}-${d.key}-${d.index + 1}`) : (stopVoice(), false);
        showText();
    }

    // Pushes in on the speaker's face: a round portrait beside the line, or a wide still above it on a phone.
    function frameFace(face, who, speaker) {
        const focus = FACES[who] || { x: 50, y: 40, zoom: 2, wide: 1.4 };
        const width = face.clientWidth || 1;
        const height = face.clientHeight || 1;
        const zoom = width / height > 1.3 ? focus.wide : focus.zoom;
        const zoomY = zoom * width / height;
        const at = (point, z) => Math.max(0, Math.min(100, ((point / 100) * z - 0.5) / (z - 1) * 100));
        face.style.backgroundImage = `url(/art/${speaker.portrait}.webp)`;
        face.style.backgroundSize = `${zoom * 100}% auto`;
        face.style.backgroundPosition = `${at(focus.x, zoom)}% ${at(focus.y, zoomY)}%`;
    }

    function typeOn(dt) {
        const d = dialogue;
        const before = Math.floor(d.chars);
        d.chars = Math.min(d.text.length, d.chars + dt * 42);
        if (Math.floor(d.chars) === before) return;
        if (!d.voiced && Math.floor(d.chars) % 3 === 0) sfx.key();
        if (d.chars >= d.text.length) d.typing = false;
        showText();
    }

    // One tap finishes the line that is typing; the next tap moves on.
    function advance() {
        const d = dialogue;
        if (!d || shell.paused) return;
        if (d.typing) {
            d.chars = d.text.length;
            d.typing = false;
            return showText();
        }
        sfx.click();
        nextLine();
    }

    function endDialogue() {
        const d = dialogue;
        if (!d) return;
        dialogue = null;
        stopVoice();
        setMode('explore');
        d.resolve();
    }

    // ------------------------------------------------------------ scenes

    async function titleCard() {
        const card = $('[data-card]');
        $('[data-card-top]').textContent = `Scene ${episode.number} · ${episode.place}`;
        $('[data-card-title]').textContent = episode.title;
        if (fast) return;
        sfx.whoosh();
        card.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.78 }, { opacity: 0 }], { duration: 3000, easing: 'ease-in-out' });
        card.firstElementChild.animate([{ transform: 'translateY(14px) scale(0.97)', letterSpacing: '0.04em' }, { transform: 'none', letterSpacing: '0em' }], { duration: 3000, easing: 'cubic-bezier(.2,.8,.2,1)' });
        await delay(2.9);
    }

    async function enterEpisode(index) {
        setMode('busy');
        epIndex = index;
        episode = episodes[index];
        sel = Math.max(0, episode.hotspots.findIndex(spot => spot.kind === 'puzzle'));
        rain.show(art(episode));
        $('[data-ambient]').style.backgroundImage = `url(/art/${episode.art}.lq.webp)`;
        if (episodes[index + 1]) preloadPlate(art(episodes[index + 1]));
        if (debug.solved) for (const spot of puzzles()) solved.add(keyOf(spot));
        refresh();
        const quiet = debug.skip || debug.puzzle || debug.solved;
        if (!quiet || index !== startAt) {
            await titleCard();
            if (shell.destroyed) return;
            await say(episode.intro, 'intro');
            if (shell.destroyed) return;
        }
        setMode('explore');
        if (debug.puzzle && index === startAt && spotById(debug.puzzle)?.puzzle) openPuzzle(spotById(debug.puzzle));
    }

    async function activate(id) {
        if (mode !== 'explore' || shell.paused) return;
        const spot = spotById(id);
        if (!spot) return;
        select(episode.hotspots.indexOf(spot), false);
        sfx.click();
        if (spot.kind === 'talk' || spot.kind === 'look') return say(spot.lines, spot.id);
        if (spot.kind === 'puzzle') {
            if (isSolved(spot)) return say([['narrator', `${spot.label}: restored. It looks the way it should.`]], null);
            if (isLocked(spot)) {
                sfx.miss();
                const node = spotsBox.children[episode.hotspots.indexOf(spot)];
                if (node) fx.shake(node, 6);
                return say([['narrator', `Not yet. ${spotById(spot.needs).label} comes first.`]], null);
            }
            return openPuzzle(spot);
        }
        if (spot.kind === 'exit') {
            if (!allSolved()) return say(spot.lines, spot.id);
            sfx.whoosh();
            await say(episode.outro, 'outro');
            if (shell.destroyed) return;
            if (epIndex + 1 < episodes.length) return enterEpisode(epIndex + 1);
            return end();
        }
    }

    function end() {
        setMode('busy');
        const stars = hints === 0 ? 3 : hints <= 2 ? 2 : 1;
        shell.over = true;
        finish({
            won: true, score, stars,
            lines: [['Scenes restored', `${episodes.length}/${episodes.length}`], ['Things fixed', `${solved.size}/${puzzleCount}`], ['Hints used', `${hints}`], ['Time', clock(seconds)]],
            review
        });
    }

    // ------------------------------------------------------------ puzzles

    const portrait = () => root.clientWidth < root.clientHeight;

    function placeStage() {
        if (!puzzle) return;
        const home = portrait() ? closeup : panel.querySelector('[data-stage-slot]');
        if (home && puzzle.stage.parentElement !== home) home.append(puzzle.stage);
    }

    async function openPuzzle(spot) {
        const data = spot.puzzle;
        const solution = data.solution ? tokensOf(data.solution) : data.runes.slice(0, data.goals.length);
        panel.innerHTML = `
<div class="flex items-center gap-2">
  <div class="min-w-0 flex-1">
    <p class="truncate text-xs font-bold tracking-[0.25em] text-neon-gold uppercase">${esc(spot.label)}</p>
    <h3 class="truncate text-xl leading-tight font-black">${esc(data.title)}</h3>
  </div>
  <button data-hint class="min-h-11 shrink-0 rounded-xl border border-neon-gold/40 px-3 text-sm font-semibold text-neon-gold hover:bg-neon-gold/10">Hint <span class="font-mono text-neon-gold/70">-${HINT_COST}</span></button>
  <button data-close aria-label="Close" title="Close (Esc)" class="grid size-11 shrink-0 place-items-center rounded-xl border border-white/15 text-lg text-slate-300 hover:bg-white/10">&#10005;</button>
</div>
<p class="text-sm leading-snug text-slate-300 lg:text-base lg:leading-snug">${esc(data.brief)}</p>
<div data-stage-slot class="adv-land"></div>
<ul data-goals class="flex flex-col gap-1.5">${data.goals.map((goal, index) => `<li data-goal="${index}" class="flex items-center gap-2.5 text-sm text-slate-200 lg:text-base"><span data-tick class="grid size-6 shrink-0 place-items-center rounded-full border border-white/25 text-sm font-black text-void-950"></span><span>${esc(goal.say)}</span></li>`).join('')}</ul>
<div class="flex gap-2">
  <input data-classes class="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-white/10 bg-black/50 px-3 font-mono text-base text-white outline-hidden placeholder:text-slate-500 focus:border-neon-cyan" placeholder="tap runes, or type classes" aria-label="Classes" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
  <button data-clear class="min-h-11 shrink-0 rounded-xl border border-white/15 px-3 text-sm font-semibold text-slate-300 hover:bg-white/10">Clear</button>
</div>
<div data-chips class="flex flex-wrap gap-1.5">${shuffle(data.runes).map(token => `<button data-chip="${esc(token)}" class="adv-chip min-h-11 rounded-xl border border-white/15 bg-black/45 px-3 font-mono text-sm text-slate-100">${esc(token)}</button>`).join('')}</div>
<p data-wrote class="min-h-5 truncate font-mono text-xs text-indigo-200"></p>`;
        const stage = h(`<div class="adv-stage adv-stage-${esc(data.stage)}"><span>Close-up</span><div data-inner>${data.html}</div></div>`);
        const target = stage.querySelector('[data-t]');
        const p = puzzle = {
            spot, data, solution, stage, target, base: target.className, input: panel.querySelector('[data-classes]'),
            met: data.goals.map(() => false), seq: 0, timer: 0, seconds: 0, hints: 0, won: false, flips: [], holder: null, lastChip: null, purge: null
        };
        setMode('puzzle');
        placeStage();
        cam.style.transformOrigin = `${spot.x}% ${spot.y}%`;
        cam.classList.add('is-zoom');
        closeup.classList.add('is-on');
        sfx.open();
        panel.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: fast ? 1 : 320, easing: 'ease-out' });
        // Every rune compiled ahead of time (so a tap answers at once), and the answers measured.
        precompile([data.runes.join(' '), data.runes.map(strong).join(' ')]).then(result => {
            if (puzzle === p) p.holder = result.holder;
            else result.holder.remove();
        });
        for (const goal of data.goals) if (goal.answer) measure(goal.answer);
        if (matchMedia('(pointer: fine)').matches && !fast) p.input.focus({ preventScroll: true });
        run();
    }

    function closePuzzle() {
        const p = puzzle;
        if (!p) return;
        clearTimeout(p.timer);
        p.holder?.remove();
        p.stage.remove();
        puzzle = null;
        panel.innerHTML = '';
        cam.classList.remove('is-zoom');
        closeup.classList.remove('is-on');
        setMode('explore');
    }

    function schedule(wait = 0) {
        if (!puzzle || puzzle.won) return;
        clearTimeout(puzzle.timer);
        puzzle.timer = setTimeout(run, wait);
    }

    function setTyped(text) {
        if (!puzzle || puzzle.won) return;
        puzzle.input.value = text;
        schedule(0);
    }

    function refreshChips() {
        const have = new Set(tokensOf(puzzle.input.value));
        for (const chip of panel.querySelectorAll('[data-chip]')) {
            const on = have.has(chip.dataset.chip);
            chip.classList.toggle('is-on', on);
            chip.setAttribute('aria-pressed', on);
        }
    }

    const movers = p => [p.target, ...p.target.querySelectorAll('[data-kid]')];

    async function goalsMet(p) {
        const style = getComputedStyle(p.target);
        return Promise.all(p.data.goals.map(async goal => {
            try {
                if (goal.test) return !!goal.test(p.target);
                const want = await measure(goal.answer);
                return goal.props.every(prop => style.getPropertyValue(prop) === want.values[prop]);
            } catch {
                return false;
            }
        }));
    }

    // Puts the typed classes on the broken thing, waits for Tailwind to write them, then ticks the goals.
    async function run() {
        const p = puzzle;
        if (!p || p.won) return;
        const seq = ++p.seq;
        const tokens = tokensOf(p.input.value);
        const chip = p.lastChip;
        p.lastChip = null;
        const before = movers(p).map(node => node.getBoundingClientRect());
        p.target.className = `${p.base} ${tokens.map(strong).join(' ')}`.trim();
        refreshChips();
        const missing = await compiled([...tokensOf(p.base), ...tokens.map(strong)], document, 700);
        if (puzzle !== p || seq !== p.seq || shell.destroyed) return;
        for (const animation of p.flips.splice(0)) animation.cancel();
        const met = await goalsMet(p);
        if (puzzle !== p || seq !== p.seq || shell.destroyed) return;

        if (p.purge !== null) {
            const goal = p.purge;
            p.purge = null;
            const cleaned = tokens.filter(token => !isDecoy(p, token));
            if (!met[goal] && cleaned.length !== tokens.length) {
                p.input.value = cleaned.join(' ');
                return run();
            }
        }

        // Whatever moved glides to its new place.
        if (!fast) {
            movers(p).forEach((node, index) => {
                const now = node.getBoundingClientRect();
                const was = before[index];
                const dx = was.left - now.left;
                const dy = was.top - now.top;
                const sx = index && now.width ? was.width / now.width : 1;
                const sy = index && now.height ? was.height / now.height : 1;
                if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02) return;
                // translate and scale are separate properties here, so a class that rotates the thing still shows.
                p.flips.push(node.animate([{ translate: `${dx}px ${dy}px`, scale: `${sx} ${sy}`, transformOrigin: '0 0' }, { translate: '0px 0px', scale: '1 1', transformOrigin: '0 0' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }));
            });
        }

        let gained = 0;
        met.forEach((ok, index) => {
            const row = panel.querySelector(`[data-goal="${index}"]`);
            const tick = row.querySelector('[data-tick]');
            if (ok && !p.met[index]) {
                gained++;
                streak++;
                sfx.hit(streak);
                const { x, y } = fx.center(tick);
                fx.burst(x, y, { count: 14, colors: ['#b6ff4a', '#ffffff'], speed: 180, life: 0.6 });
                tick.animate([{ transform: 'scale(1.8)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'cubic-bezier(.2,1.5,.4,1)' });
            }
            tick.innerHTML = ok ? '&#10003;' : '';
            tick.classList.toggle('bg-neon-lime', ok);
            tick.classList.toggle('border-neon-lime', ok);
            row.classList.toggle('text-neon-lime', ok);
        });
        p.met = met;

        const unknown = missing.map(token => token.replace(/!$/, '')).filter(token => tokens.includes(token));
        const wrote = panel.querySelector('[data-wrote]');
        if (unknown.length) wrote.innerHTML = `<span class="text-neon-pink">Tailwind wrote nothing for ${esc(unknown.join(', '))}</span>`;
        else if (chip && tokens.includes(chip)) wrote.textContent = `${chip} → ${describe(chip) || describe(strong(chip)) || 'no CSS'}`;
        else if (!tokens.length) wrote.textContent = '';

        if (met.every(Boolean)) return win(p);
        // A rune that was cast and helped nothing: a soft miss, and its CSS stays on show so the player sees why.
        if (chip && tokens.includes(chip) && !gained && !p.solution.includes(chip)) {
            streak = 0;
            sfx.miss();
            const node = panel.querySelector(`[data-chip="${CSS.escape(chip)}"]`);
            if (node) fx.shake(node, 5);
        }
        if (fast && tokens.join(' ') === p.solution.join(' ')) console.error(`adventure: ${keyOf(p.spot)} is not solved by "${tokens.join(' ')}": unmet ${p.data.goals.filter((goal, index) => !met[index]).map(goal => goal.say).join(' | ')}`);
    }

    async function win(p) {
        p.won = true;
        clearTimeout(p.timer);
        solved.add(keyOf(p.spot));
        const bonus = Math.max(0, Math.round(TIME_BONUS - p.seconds * 3));
        const points = PUZZLE_POINTS + bonus;
        earned += points;
        score = Math.max(0, earned - hints * HINT_COST);
        sfx.perfect();
        const { x, y } = fx.center(p.stage);
        fx.burst(x, y, { count: 80, speed: 460, colors: ['#b6ff4a', '#ffd24a', '#5ef2ff', '#ffffff'] });
        fx.text(x, y - 34, 'RESTORED', '#b6ff4a', 26, 1.3);
        fx.text(x, y + 34, `+${points}`, '#ffd24a', 22, 1.3);
        p.stage.classList.add('is-restored');
        panel.querySelector('[data-hint]').disabled = true;
        p.input.disabled = true;
        shell.stat('fixed', `${solved.size}/${puzzleCount}`);
        shell.stat('score', score.toLocaleString());
        shell.bump('fixed');
        shell.bump('score');
        await delay(1.5);
        if (shell.destroyed || puzzle !== p) return;
        closePuzzle();
        refresh();
        await say(p.data.done, `${p.spot.id}-done`);
        if (shell.destroyed) return;
        if (allSolved()) {
            sfx.lock();
            const exit = episode.hotspots.findIndex(spot => spot.kind === 'exit');
            if (exit !== -1) select(exit, false);
        }
    }

    const isDecoy = (p, token) => p.data.runes.includes(token) && !p.solution.includes(token);

    // Reveals the class for the next goal that is not met yet; decoys that block it are taken off.
    function hint() {
        const p = puzzle;
        if (!p || p.won) return;
        const index = p.met.findIndex(ok => !ok);
        if (index === -1) return;
        const goal = p.data.goals[index];
        const have = tokensOf(p.input.value);
        const kept = have.filter(token => !isDecoy(p, token));
        const token = goal.answer && !have.includes(goal.answer) ? goal.answer : p.solution.find(candidate => !have.includes(candidate));
        if (!token && kept.length === have.length) return;
        hints++;
        p.hints++;
        streak = 0;
        score = Math.max(0, earned - hints * HINT_COST);
        shell.stat('score', score.toLocaleString());
        sfx.open();
        if (token) {
            review.push({ q: `${p.data.title}: ${goal.say}`, a: token, note: 'Hint used' });
            const chip = panel.querySelector(`[data-chip="${CSS.escape(token)}"]`);
            if (chip) {
                chip.classList.remove('is-hint');
                void chip.offsetWidth;
                chip.classList.add('is-hint');
            }
            p.lastChip = token;
        }
        // The class goes on; if a decoy still stands in its way, run() takes the decoys off (p.purge).
        p.purge = index;
        setTyped((token ? [...have, token] : kept).join(' '));
    }

    // ------------------------------------------------------------ input

    root.addEventListener('click', event => {
        if (shell.paused || shell.over) return;
        const at = event.target;
        if (mode === 'dialogue') return at.closest('[data-skip]') ? endDialogue() : advance();
        if (mode === 'explore') {
            const go = at.closest('[data-spot], [data-go]');
            if (go) activate(go.dataset.spot || go.dataset.go);
            return;
        }
        if (mode !== 'puzzle' || !puzzle || puzzle.won) return;
        const chip = at.closest('[data-chip]');
        if (chip) {
            const token = chip.dataset.chip;
            const list = tokensOf(puzzle.input.value);
            const on = !list.includes(token);
            sfx.click();
            puzzle.lastChip = on ? token : null;
            setTyped((on ? [...list, token] : list.filter(other => other !== token)).join(' '));
        } else if (at.closest('[data-hint]')) hint();
        else if (at.closest('[data-clear]')) setTyped('');
        else if (at.closest('[data-close]')) {
            sfx.whoosh();
            closePuzzle();
        }
    });
    // Tapping a rune must not take the cursor (or the phone's keyboard) away from where it was.
    root.addEventListener('mousedown', event => {
        if (event.target.closest('[data-chip]')) event.preventDefault();
    });
    root.addEventListener('input', event => {
        if (!puzzle || event.target !== puzzle.input) return;
        sfx.key();
        schedule(220);
    });

    // On window, capturing: this runs before the shell's own Esc handler, so Esc can close the panel instead of pausing.
    const onKey = event => {
        if (shell.over || shell.destroyed) return;
        const key = event.key;
        if (key === 'Escape') {
            if (puzzle && !shell.paused) {
                event.preventDefault();
                event.stopPropagation();
                if (!puzzle.won) closePuzzle();
            }
            return;
        }
        if (shell.paused) return;
        if (mode === 'dialogue') {
            if ((key === ' ' || key === 'Enter') && !event.target.closest?.('[data-skip], [data-act]')) {
                event.preventDefault();
                advance();
            }
            return;
        }
        if (mode === 'puzzle') {
            if (key === 'Enter' && puzzle && event.target === puzzle.input) {
                event.preventDefault();
                if (matchMedia('(pointer: coarse)').matches) puzzle.input.blur();
                schedule(0);
            }
            return;
        }
        if (mode !== 'explore') return;
        const outside = event.target.closest?.('button, a, input') && !root.contains(event.target);
        if (key === 'ArrowRight' || key === 'ArrowDown' || (key === 'Tab' && !event.shiftKey)) {
            event.preventDefault();
            sfx.hover?.();
            select(sel + 1);
        } else if (key === 'ArrowLeft' || key === 'ArrowUp' || (key === 'Tab' && event.shiftKey)) {
            event.preventDefault();
            sfx.hover?.();
            select(sel - 1);
        } else if ((key === 'Enter' || key === ' ') && !outside) {
            event.preventDefault();
            const focused = document.activeElement?.closest?.('[data-spot], [data-go]');
            activate(focused ? focused.dataset.spot || focused.dataset.go : episode.hotspots[sel].id);
        }
    };
    window.addEventListener('keydown', onKey, true);

    const resizer = new ResizeObserver(() => {
        if (!puzzle) return;
        placeStage();
        schedule(60);
    });
    resizer.observe(root);

    shell.onPauseChange = paused => {
        if (paused) {
            rain.pause();
            try {
                voice?.pause();
            } catch { /* no voice */ }
        } else {
            rain.resume();
            try {
                if (voice && !voice.ended) voice.play()?.catch(() => {});
            } catch { /* no voice */ }
        }
    };
    shell.onCleanup = () => {
        window.removeEventListener('keydown', onKey, true);
        resizer.disconnect();
        stopVoice();
        if (puzzle) {
            clearTimeout(puzzle.timer);
            puzzle.holder?.remove();
        }
        rain.destroy();
    };

    // What the self-test bot (and nothing else) drives the game through: the same functions the taps call.
    api.test?.({
        state: () => ({
            mode, scene: epIndex + 1, episode: episode?.id || null,
            puzzle: puzzle?.spot.id || null, typed: puzzle ? puzzle.input.value : '', won: !!puzzle?.won,
            todo: mode === 'explore' ? puzzles().filter(spot => !isSolved(spot) && !isLocked(spot)).map(spot => spot.id) : [],
            canExit: mode === 'explore' && allSolved()
        }),
        advance,
        open: id => activate(id),
        solve() {
            if (!puzzle || puzzle.won) return;
            puzzle.input.value = puzzle.solution.join(' ');
            puzzle.input.dispatchEvent(new Event('input', { bubbles: true }));
        },
        exit: () => activate(episode.hotspots.find(spot => spot.kind === 'exit')?.id)
    });

    await Promise.race([voicesReady, new Promise(resolve => setTimeout(resolve, 1200))]);
    if (shell.destroyed) return done;
    enterEpisode(startAt);
    return done;
}

// Plays the whole story: reads every line, opens each broken thing in order, casts the intended classes, leaves.
export async function bot(hooks) {
    const state = hooks.state();
    if (state.mode === 'dialogue') hooks.advance();
    else if (state.mode === 'puzzle') {
        if (!state.typed && !state.won) hooks.solve();
    } else if (state.mode === 'explore') {
        if (state.todo.length) hooks.open(state.todo[0]);
        else if (state.canExit) hooks.exit();
    }
}
