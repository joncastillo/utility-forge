// Utility Forge: title screen, the 3D course map, lessons, and the game runner.
import { CHAPTERS } from '../data/course.js';
import { state, save, reset, record, rank, chapterOpen, chapterCleared } from './core/state.js';
import { h, esc, ticker, starsHtml, toast, createShell } from './core/ui.js';
import { sfx } from './core/sfx.js';
import { fx } from './core/fx.js';
import { cameo } from './core/cameo.js';
import { runLesson } from './lesson.js';
import { BUILDS } from '../data/build.js';
import { GAME_TYPES } from './games/registry.js';
import { account, resume as resumeAccount, openAccount, onAccountChange } from './core/account.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);

// iPhone keyboards do not shrink the page: Safari slides it up instead, hiding the top of the game. Keep the game
// inside the part of the screen that is really visible, so the playfield and the input both stay above the keyboard.
if (window.visualViewport) {
    const view = window.visualViewport;
    // The tallest visible area seen at this width is the screen without a keyboard. (innerHeight cannot be trusted
    // here: on iPhone it can shrink together with the visible area.)
    let full = view.height;
    let width = view.width;
    const fit = () => {
        if (Math.abs(view.width - width) > 1) {
            width = view.width;
            full = view.height;
        }
        full = Math.max(full, view.height);
        const keyboard = full - view.height > 120 && view.scale < 1.05;
        // Undo Safari's slide, then size the game to what is left above the keyboard.
        if (keyboard && (scrollY || view.offsetTop)) scrollTo(0, 0);
        root.style.height = keyboard ? `${view.height}px` : '';
        root.style.transform = keyboard && view.offsetTop > 1 ? `translateY(${view.offsetTop}px)` : '';
        document.documentElement.classList.toggle('keyboard-open', keyboard);
    };
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    // The keyboard animates in after focus; measure again once it has settled.
    document.addEventListener('focusin', () => [50, 300, 600].forEach(ms => setTimeout(fit, ms)));
    document.addEventListener('focusout', () => [50, 300].forEach(ms => setTimeout(fit, ms)));
}
window.__autotest = params.has('autotest');
if (params.has('unlock') || window.__autotest) state.unlockAll = true;

// The secret code: hold U, N, L, O, C and K down together. On a phone, tap Daruma-san (title screen) or the
// D badge (map) eight times. Every chapter and every game opens, lessons unread or not. The same code closes
// them again, and so does reloading the page: nothing about it is saved.
let secretTaps = 0;
let secretTimer = 0;
function toggleSecret() {
    state.unlockAll = !state.unlockAll;
    sfx.perfect();
    fx.confetti(state.unlockAll ? 120 : 0);
    cameo.show(state.unlockAll ? 'secret' : 'secretOff', { where: 'corner', force: true });
    toast(state.unlockAll ? '<b>Secret code:</b> every chapter and game is open.' : '<b>Secret code off:</b> doors are locked again.', 'gold');
    if (hud) {
        hub.refresh();
        renderHud();
    }
}
function secretTap() {
    clearTimeout(secretTimer);
    secretTimer = setTimeout(() => (secretTaps = 0), 1500);
    if (++secretTaps < 8) return sfx.click();
    secretTaps = 0;
    toggleSecret();
}
const CHORD = ['u', 'n', 'l', 'o', 'c', 'k'];
const held = new Set();
let chordAt = -1e9;
document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (!CHORD.includes(key) || ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    held.add(key);
    if (held.size === CHORD.length) {
        held.clear();
        chordAt = performance.now();
        toggleSecret();
    }
}, true);
document.addEventListener('keyup', event => held.delete(event.key.toLowerCase()), true);
window.addEventListener('blur', () => held.clear());
sfx.setMuted(!!state.muted || window.__autotest);

export { GAME_TYPES };

const chapterStars = index => {
    const games = CHAPTERS[index].games;
    return { stars: games.reduce((sum, game) => sum + (state.stars[game.id] || 0), 0), max: games.length * 3 };
};
const isOpen = index => chapterOpen(CHAPTERS, index);

// ---------------------------------------------------------------- the map

let hub = null;
let hubLayer = null;
let hud = null;
let busy = false;

async function buildHub() {
    hubLayer = h('<div class="absolute inset-0"></div>');
    root.append(hubLayer);
    let createHub = null;
    try {
        ({ createHub } = await import('./city.js'));
    } catch (error) {
        console.warn('3D map unavailable', error);
    }
    hub = createHub?.(hubLayer, {
        chapters: CHAPTERS, isOpen, starsFor: chapterStars, selected: Math.min(state.chapter || 0, CHAPTERS.length - 1),
        onPick: index => selectChapter(index, true)
    }) || flatHub();
    hud = h(`
<div class="pointer-events-none absolute inset-0 z-10">
  <div class="pointer-events-auto absolute inset-x-0 top-0 flex items-center gap-2 bg-linear-to-b from-void-950/80 to-transparent px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-6 sm:gap-3 sm:bg-none sm:px-5 sm:pt-4">
    <button data-act="secret" aria-label="Daruma Dojo" class="grid size-10 shrink-0 place-items-center rounded-2xl bg-linear-to-br from-neon-cyan to-neon-violet text-xl font-black text-void-950 shadow-[0_0_24px_rgba(94,242,255,0.5)] outline-0 active:scale-90 sm:size-11">D</button>
    <div class="min-w-0 flex-1">
      <p class="truncate text-base leading-tight font-black tracking-wide sm:text-lg">DARUMA DOJO</p>
      <p data-rank class="truncate text-xs text-slate-400"></p>
    </div>
    <div class="flex h-11 items-center rounded-xl border border-white/10 bg-void-900/80 px-3 font-mono text-sm whitespace-nowrap backdrop-blur"><span class="text-neon-gold">&#9733;</span>&nbsp;<span data-total></span></div>
    <button data-act="library" aria-label="Library: illustrated articles" class="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-void-900/80 px-3 text-sm backdrop-blur hover:bg-white/10" title="Library: illustrated articles"><span aria-hidden="true">&#128214;</span><span class="hidden sm:inline">Library</span></button>
    <button data-act="account" class="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-void-900/80 px-3 text-sm backdrop-blur hover:bg-white/10" title="Account: save your progress across devices"></button>
    <button data-act="mute" class="grid h-11 min-w-11 place-items-center rounded-xl border border-white/10 bg-void-900/80 px-3 text-sm backdrop-blur hover:bg-white/10" title="Sound (M)"></button>
    <button data-act="reset" aria-label="Reset progress" class="grid h-11 min-w-11 place-items-center rounded-xl border border-white/10 bg-void-900/80 px-3 text-sm text-slate-400 backdrop-blur hover:bg-white/10"><span class="sm:hidden">&#8634;</span><span class="hidden sm:inline">Reset</span></button>
  </div>
  <aside data-card class="pointer-events-auto absolute inset-x-0 bottom-0 flex max-h-[56dvh] flex-col sm:inset-x-auto sm:top-20 sm:right-5 sm:bottom-16 sm:max-h-none sm:w-[25rem] sm:max-w-[calc(100%-2.5rem)]"></aside>
  <p class="keys-only absolute bottom-4 left-5 hidden text-sm text-slate-400 sm:block"><kbd class="rounded bg-white/10 px-1.5">&larr;</kbd> <kbd class="rounded bg-white/10 px-1.5">&rarr;</kbd> choose a district &middot; <kbd class="rounded bg-white/10 px-1.5">Enter</kbd> play next &middot; <kbd class="rounded bg-white/10 px-1.5">L</kbd> lesson &middot; <kbd class="rounded bg-white/10 px-1.5">1</kbd>-<kbd class="rounded bg-white/10 px-1.5">3</kbd> a game</p>
</div>`);
    hubLayer.append(hud);
    hud.addEventListener('click', onHudClick);
    renderHud();
}

// A plain fallback when WebGL is not available: the islands as a row of tiles.
function flatHub() {
    const box = h('<div class="absolute inset-x-5 top-24 bottom-16 grid grid-cols-3 content-start gap-3 overflow-y-auto pr-[27rem] lg:grid-cols-4"></div>');
    hubLayer.append(box);
    let selected = Math.min(state.chapter || 0, CHAPTERS.length - 1);
    const api = {
        get selected() {
            return selected;
        },
        select(index) {
            selected = index;
            api.refresh();
        },
        refresh() {
            box.innerHTML = CHAPTERS.map((chapter, index) => `
<button data-flat="${index}" class="rounded-2xl border bg-void-900 p-4 text-left transition hover:-translate-y-1 ${index === selected ? 'border-white/60' : 'border-white/10'} ${isOpen(index) ? '' : 'opacity-40'}">
  <p class="text-3xl font-black" style="color:${chapter.color}">${index + 1}</p><p class="font-semibold">${esc(chapter.title)}</p>
</button>`).join('');
        },
        pause() {},
        resume() {}
    };
    box.addEventListener('click', event => {
        const tile = event.target.closest('[data-flat]');
        if (tile) selectChapter(Number(tile.dataset.flat), true);
    });
    api.refresh();
    return api;
}

function renderHud() {
    if (!hud) return;
    const current = rank();
    hud.querySelector('[data-rank]').innerHTML = `${esc(current.title)}${current.next ? ` &middot; ${current.next.at - current.stars} &#9733; to ${esc(current.next.title)}` : ''}`;
    hud.querySelector('[data-total]').textContent = `${current.stars} / ${CHAPTERS.reduce((sum, chapter) => sum + chapter.games.length * 3, 0)}`;
    hud.querySelector('[data-act="mute"]').innerHTML = `${sfx.muted ? '&#128263;' : '&#128266;'}<span class="sr-only sm:not-sr-only sm:ml-1">${sfx.muted ? 'Off' : 'On'}</span>`;
    const who = hud.querySelector('[data-act="account"]');
    who.innerHTML = account.username ? `<span class="grid size-6 place-items-center rounded-full bg-neon-lime text-xs font-black text-void-950">${esc(account.username[0].toUpperCase())}</span><span class="hidden max-w-24 truncate sm:inline">${esc(account.username)}</span>` : '<span aria-hidden="true">&#128100;</span><span class="hidden sm:inline">Sign in</span>';
    who.setAttribute('aria-label', account.username ? `Account: ${account.username}` : 'Sign in to save your progress');
    hud.querySelector('[data-act="mute"]').setAttribute('aria-label', sfx.muted ? 'Sound off' : 'Sound on');
    renderCard();
}

function nextGameIndex(chapter) {
    if (!state.lessons[chapter.id]) return -1;
    const index = chapter.games.findIndex(game => !(state.stars[game.id] >= 1));
    if (index !== -1) return index;
    const short = chapter.games.findIndex(game => (state.stars[game.id] || 0) < 3);
    return short === -1 ? 0 : short;
}

function renderCard() {
    const index = hub.selected;
    const chapter = CHAPTERS[index];
    const open = isOpen(index);
    const card = hud.querySelector('[data-card]');
    const lessonDone = !!state.lessons[chapter.id];
    const next = nextGameIndex(chapter);
    card.innerHTML = `
<div class="animate-rise flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-3xl border border-b-0 border-white/10 bg-void-900/90 shadow-2xl backdrop-blur-md sm:rounded-3xl sm:border-b sm:bg-void-900/85">
  <div class="mx-auto mt-2 h-1 w-10 rounded-full bg-white/20 sm:hidden"></div>
  <div class="relative overflow-hidden px-5 pt-3 pb-3 sm:px-6 sm:pt-5 sm:pb-4">
    <div class="absolute -top-16 -right-10 size-48 rounded-full opacity-25 blur-3xl" style="background:${chapter.color}"></div>
    <p class="text-xs font-bold tracking-[0.25em] uppercase" style="color:${chapter.color}">Chapter ${index + 1} of ${CHAPTERS.length}</p>
    <p class="mt-1 text-sm text-slate-300 sm:mt-1.5 sm:text-base">${esc(chapter.blurb)}</p>
    ${chapterCleared(chapter) ? '<p class="mt-2 inline-block rounded-full bg-neon-lime/15 px-2.5 py-0.5 text-xs font-bold text-neon-lime">Cleared</p>' : ''}
  </div>
  ${open ? `
  <div class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
    <button data-lesson class="group flex items-center gap-3 rounded-2xl border p-3 text-left transition hover:bg-white/5 ${lessonDone ? 'border-white/10' : 'border-white/40 animate-glow'}">
      <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-2xl">&#128214;</span>
      <span class="min-w-0 flex-1"><span class="block font-bold">Lesson <kbd class="ml-1 rounded bg-white/10 px-1.5 text-xs font-normal">L</kbd></span><span class="block text-sm text-slate-400">${chapter.lesson.length} interactive cards</span></span>
      <span class="text-sm font-bold ${lessonDone ? 'text-neon-lime' : 'text-neon-gold'}">${lessonDone ? '&#10003; Read' : 'Start here'}</span>
    </button>
    ${BUILDS[chapter.id] ? `
    <button data-build ${lessonDone || state.unlockAll ? '' : 'disabled'} class="flex items-center gap-3 rounded-2xl border border-white/10 p-3 text-left transition enabled:hover:bg-white/5 disabled:opacity-40">
      <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-2xl">&#128296;</span>
      <span class="min-w-0 flex-1"><span class="block font-bold">Workshop <kbd class="ml-1 rounded bg-white/10 px-1.5 text-xs font-normal">B</kbd></span><span class="block text-sm text-slate-400">Build Maneki Ramen&rsquo;s site: ${esc(BUILDS[chapter.id].title.toLowerCase())}</span></span>
      <span class="text-sm font-bold ${state.built?.[chapter.id] ? 'text-neon-lime' : 'text-slate-400'}">${state.built?.[chapter.id] ? '&#10003; Built' : `${BUILDS[chapter.id].steps.length} steps`}</span>
    </button>` : ''}
    ${chapter.games.map((game, g) => {
        const type = GAME_TYPES[game.type];
        const stars = state.stars[game.id] || 0;
        const locked = !lessonDone && !state.unlockAll;
        return `
    <button data-game="${g}" ${locked ? 'disabled' : ''} class="flex items-start gap-3 rounded-2xl border p-3 text-left transition enabled:hover:bg-white/5 disabled:opacity-40 ${g === next ? 'border-white/40' : 'border-white/10'}">
      <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-2xl">${type.icon}</span>
      <span class="min-w-0 flex-1">
        <span class="flex items-center gap-2"><span class="truncate font-bold">${esc(game.title)}</span>${locked ? '' : `<kbd class="rounded bg-white/10 px-1.5 text-xs">${g + 1}</kbd>`}</span>
        <span class="mt-0.5 line-clamp-2 text-xs leading-snug text-slate-400 sm:line-clamp-none">${esc(type.how)}</span>
        <span class="mt-1 flex items-center gap-2">${starsHtml(stars, 3, 'text-base')}${state.best[game.id] ? `<span class="font-mono text-xs text-slate-500">best ${state.best[game.id].toLocaleString()}</span>` : ''}</span>
      </span>
    </button>`;
    }).join('')}
    ${lessonDone || state.unlockAll ? '' : '<p class="px-2 text-center text-xs text-slate-500">Read the lesson to unlock the game.</p>'}
  </div>` : `
  <div class="grid flex-1 place-items-center p-6 text-center">
    <div><p class="text-5xl">&#128274;</p><p class="mt-3 font-bold">Locked</p><p class="mt-1 text-sm text-slate-400">Clear chapter ${index}, <b>${esc(CHAPTERS[index - 1].title)}</b>: read its lesson and earn at least one star in each of its games.</p></div>
  </div>`}
</div>`;
}

function onHudClick(event) {
    if (busy) return;
    const act = event.target.closest('[data-act]')?.dataset.act;
    if (act === 'mute') toggleMute();
    if (act === 'secret') return secretTap();
    if (act === 'library') return openLibrary();
    if (act === 'account') {
        busy = true;
        sfx.open();
        openAccount(root).then(() => {
            busy = false;
            hub.refresh();
            renderHud();
        });
        return;
    }
    if (act === 'reset' && confirm('Erase all your stars and progress?')) {
        reset();
        hub.select(0);
        renderHud();
    }
    if (event.target.closest('[data-lesson]')) openLesson(hub.selected);
    const buildButton = event.target.closest('[data-build]');
    if (buildButton && !buildButton.disabled) openBuild(hub.selected);
    const game = event.target.closest('[data-game]');
    if (game && !game.disabled) play(hub.selected, Number(game.dataset.game));
}

function toggleMute() {
    state.muted = !sfx.muted;
    sfx.setMuted(state.muted);
    save();
    renderHud();
    sfx.click();
}

function selectChapter(index, fromClick = false) {
    if (index < 0 || index >= CHAPTERS.length) return;
    if (index !== hub.selected) sfx.whoosh();
    else if (fromClick && isOpen(index)) return startNext();
    hub.select(index);
    state.chapter = index;
    save();
    renderCard();
}

function startNext() {
    const index = hub.selected;
    if (!isOpen(index)) return sfx.miss();
    const chapter = CHAPTERS[index];
    const next = nextGameIndex(chapter);
    if (next === -1) openLesson(index);
    else play(index, next);
}

document.addEventListener('keydown', event => {
    if (busy || !hud || document.querySelector('[data-title]')) return;
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    const key = event.key;
    if (key === 'ArrowRight' || key === 'd') selectChapter(hub.selected + 1);
    else if (key === 'ArrowLeft' || key === 'a') selectChapter(hub.selected - 1);
    else if (key === 'Enter') startNext();
    else if (key === 'l' || key === 'L') setTimeout(() => held.size <= 1 && performance.now() - chordAt > 600 && !busy && isOpen(hub.selected) && openLesson(hub.selected), 180);   // L is in the secret chord: wait for the other keys
    else if (key === 'b' || key === 'B') isOpen(hub.selected) && (state.lessons[CHAPTERS[hub.selected].id] || state.unlockAll) && openBuild(hub.selected);
    else if (key === 'm' || key === 'M') toggleMute();
    else if (/^[1-9]$/.test(key)) {
        const g = Number(key) - 1;
        const chapter = CHAPTERS[hub.selected];
        if (isOpen(hub.selected) && (state.lessons[chapter.id] || state.unlockAll) && chapter.games[g]) play(hub.selected, g);
    } else return;
    event.preventDefault();
});

// Now and then one of the corner toys looks in on the map.
setInterval(() => {
    if (busy || !hud || hud.classList.contains('hidden') || document.querySelector('[data-title]') || document.visibilityState !== 'visible') return;
    if (Math.random() < 0.35) cameo.show('idle', { where: 'corner' });
}, 20000);

// ---------------------------------------------------------------- lessons

async function openLesson(index) {
    if (busy) return;
    busy = true;
    sfx.open();
    const chapter = CHAPTERS[index];
    const result = await runLesson(root, chapter, index + 1);
    busy = false;
    if (result === 'done' && !state.lessons[chapter.id]) {
        state.lessons[chapter.id] = true;
        save();
        toast(`<b>Lesson complete.</b> <b>${esc(chapter.games[0]?.title || chapter.title)}</b> is open.`, 'gold');
    }
    hub.refresh();
    renderHud();
}

// The workshop: the chapter's steps of the page the learner builds across the course (src/build.js).
async function openBuild(index) {
    if (busy || !BUILDS[CHAPTERS[index].id]) return;
    busy = true;
    sfx.open();
    try {
        const module = await import('./build.js');
        await module.runBuild(root, CHAPTERS, index);
    } catch (error) {
        console.error(error);
        toast('The workshop could not be opened. Check your connection and try again.', 'pink');
    }
    busy = false;
    hub.refresh();
    renderHud();
}

// ---------------------------------------------------------------- games

let current = null;

async function play(chapterIndex, gameIndex, { bot = false } = {}) {
    if (busy && !bot) return null;
    busy = true;
    const chapter = CHAPTERS[chapterIndex];
    const game = chapter.games[gameIndex];
    const type = GAME_TYPES[game.type];
    hub.pause();
    hubLayer.classList.add('hidden');
    const wasOpen = CHAPTERS.map((_, index) => isOpen(index));

    let module;
    try {
        module = await type.load();
    } catch (error) {
        console.warn('game failed to load', error);
        toast('This game could not be loaded. Check your connection and try again.', 'pink');
        hubLayer.classList.remove('hidden');
        hub.resume();
        busy = false;
        return null;
    }
    const shell = createShell(root, { title: game.title, subtitle: `Chapter ${chapterIndex + 1} · ${chapter.title}`, accent: type.accent, stats: module.meta?.stats || type.stats });
    // The chapter's district, dimmed, behind every game.
    shell.el.style.backgroundImage = `linear-gradient(rgba(4,4,12,0.78), rgba(4,4,12,0.9)), url(/art/ch-${chapter.id}${innerWidth / innerHeight < 0.9 ? '-tall' : ''}.webp)`;
    shell.el.style.backgroundSize = 'cover';
    shell.el.style.backgroundPosition = 'center';
    shell.destroyed = false;
    if (!bot) cameo.show(`brief-${game.type}`, { force: true, delay: 250 });
    const stops = [];
    let hooks = null;
    const api = {
        loop(fn) {
            const stop = ticker(dt => {
                if (shell.destroyed || shell.over) return stop();
                if (!shell.paused) fn(dt);
            });
            stops.push(stop);
            return stop;
        },
        stars: id => state.stars[id] || 0,
        test: value => {
            hooks = value;
        }
    };
    current = { shell, hooks: () => hooks };
    const interrupted = new Promise(resolve => {
        shell.onQuit = () => resolve({ interrupt: 'map' });
        shell.onRetry = () => resolve({ interrupt: 'retry' });
    });
    const cleanup = () => {
        shell.destroyed = true;
        shell.over = true;
        stops.forEach(stop => stop());
        shell.onCleanup?.();
        fx.clear();
        shell.destroy();
        current = null;
    };

    let botStop = null;
    const running = module.default(shell, game, api);
    if (bot) botStop = startBot(game, shell, () => hooks, module.bot);
    const result = await Promise.race([running, interrupted]);
    botStop?.();

    let choice;
    if (result.interrupt) {
        choice = result.interrupt;
    } else {
        const improved = record(game.id, result);
        const last = chapterIndex === CHAPTERS.length - 1 && gameIndex === chapter.games.length - 1;
        const shown = shell.results({ ...result, title: game.title, best: state.best[game.id], improved, hasNext: !last });
        choice = bot ? (await new Promise(resolve => setTimeout(resolve, 300)), 'map') : await shown;
        const unlocked = CHAPTERS.findIndex((_, index) => isOpen(index) && !wasOpen[index]);
        if (unlocked !== -1) setTimeout(() => toast(`<b>Chapter ${unlocked + 1} unlocked:</b> ${esc(CHAPTERS[unlocked].title)}`, 'gold'), 400);
        if (bot) {
            cleanup();
            busy = false;
            hubLayer.classList.remove('hidden');
            hub.resume();
            return result;
        }
    }
    cleanup();
    busy = false;
    if (choice === 'retry') return play(chapterIndex, gameIndex);
    if (choice === 'next') {
        if (gameIndex + 1 < chapter.games.length) return play(chapterIndex, gameIndex + 1);
        if (chapterIndex + 1 < CHAPTERS.length && isOpen(chapterIndex + 1)) {
            backToMap(chapterIndex + 1);
            return openLesson(chapterIndex + 1);
        }
    }
    backToMap(chapterIndex);
    return result;
}

function backToMap(index) {
    hubLayer.classList.remove('hidden');
    hub.resume();
    hub.select(index);
    state.chapter = index;
    save();
    hub.refresh();
    renderHud();
}

// ---------------------------------------------------------------- title

// In a browser tab on a phone the address bar takes room. From the home screen the game opens full screen.
// The library: illustrated, narrated articles (src/articles.js). Resolves when it closes.
async function openLibrary(articleId) {
    if (busy) return;
    busy = true;
    sfx.open();
    try {
        const module = await import('./articles.js');
        await module.openLibrary(root, { article: articleId || null });
    } catch (error) {
        console.error(error);
        toast('The library could not be opened. Check your connection and try again.');
    }
    busy = false;
    renderHud();
}

function installHint() {
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    if (standalone || !matchMedia('(pointer: coarse)').matches) return '';
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const steps = ios
        ? 'tap <b class="text-white">Share</b> <span aria-hidden="true" class="inline-block rounded border border-white/40 px-1 text-xs leading-4">&#8593;</span>, then <b class="text-white">Add to Home Screen</b>'
        : 'open the browser menu <b class="text-white">&#8942;</b>, then <b class="text-white">Add to Home screen</b>';
    return `<p class="mx-auto mt-6 max-w-xs rounded-2xl border border-white/15 bg-void-950/70 px-4 py-3 text-sm text-slate-200 backdrop-blur"><b class="text-neon-cyan">Play full screen:</b> ${steps}. It opens like an app, with no address bar.</p>`;
}

function title() {
    const current = rank();
    const started = Object.keys(state.lessons).length > 0;
    const el = h(`
<div data-title class="absolute inset-0 z-20 grid place-items-center bg-[radial-gradient(ellipse_at_center,rgba(4,4,12,0.15),rgba(4,4,12,0.7)_80%)] px-6 text-center">
  <div class="animate-pop">
    <img data-daruma src="/art/cameo-daruma.webp" alt="" draggable="false" class="mx-auto mb-2 size-28 drop-shadow-[0_10px_30px_rgba(255,60,90,0.55)] sm:size-36" style="animation:daruma-rock 2.6s ease-in-out infinite alternate;transform-origin:50% 90%">
    <style>@keyframes daruma-rock{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}</style>
    <p class="mb-3 text-xs font-bold tracking-[0.3em] text-neon-cyan uppercase drop-shadow sm:text-sm sm:tracking-[0.5em]">Learn Tailwind CSS by playing</p>
    <p class="text-xl font-black tracking-[0.2em] text-neon-pink uppercase drop-shadow sm:text-3xl">Daruma-san&rsquo;s</p>
    <h1 class="bg-linear-to-b from-white via-white to-neon-cyan bg-clip-text text-6xl leading-[0.9] font-black tracking-tight text-transparent drop-shadow-[0_0_40px_rgba(94,242,255,0.45)] sm:text-8xl">TAILWIND<br>DOJO</h1>
    <p class="mx-auto mt-5 max-w-md text-base text-slate-200 drop-shadow sm:max-w-xl sm:text-lg">${CHAPTERS.length} districts of a rain-soaked city, from your very first class to custom variants. Shoot, dash, snipe, measure and build your way through.</p>
    <button data-start class="mt-8 min-h-14 rounded-2xl bg-neon-cyan px-10 py-4 text-xl font-black text-void-950 shadow-[0_0_40px_rgba(94,242,255,0.55)] transition hover:scale-105 active:scale-95">${started ? 'Continue' : 'Start'} <kbd class="ml-2 rounded bg-void-950/20 px-2 text-sm">Enter</kbd></button>
    ${started ? `<p class="mt-4 text-sm text-slate-300">${esc(current.title)} &middot; ${current.stars} &#9733;</p>` : ''}
    ${installHint()}
  </div>
</div>`);
    hubLayer.append(el);
    hud.classList.add('hidden');
    hub.setChrome?.(false);
    hub.backdrop?.(innerWidth / innerHeight < 0.9 ? '/art/title-tall.webp' : '/art/title-wide.webp');
    return new Promise(resolve => {
        const go = () => {
            document.removeEventListener('keydown', onKey);
            sfx.open();
            el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 }).onfinish = () => el.remove();
            hud.classList.remove('hidden');
            hub.setChrome?.(true);
            hub.backdrop?.();
            resolve();
        };
        const onKey = event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                go();
            }
        };
        document.addEventListener('keydown', onKey);
        el.querySelector('[data-start]').addEventListener('click', go);
        el.querySelector('[data-daruma]').addEventListener('click', secretTap);
    });
}

// ---------------------------------------------------------------- self-test bots

function startBot(game, shell, getHooks, moduleBot) {
    let stopped = false;
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    (async () => {
        let lastLevel = null;
        let width = 0;
        while (!stopped && !shell.over && !shell.destroyed) {
            const hooks = getHooks();
            if (!hooks) {
                await wait(100);
                continue;
            }
            if (moduleBot) {
                await moduleBot(hooks);
                await wait(150);
            } else if (game.type === 'invaders') {
                const targets = hooks.targets();
                if (targets.length) await hooks.fire(targets[0]);
                await wait(350);
            } else if (game.type === 'flexdash') {
                const target = hooks.target();
                if (target) for (const [group, option] of Object.entries(target)) hooks.set(group, option);
                await wait(120);
            } else if (game.type === 'gridsniper') {
                const target = hooks.target();
                if (target) await hooks.type(target);
                await wait(400);
            } else if (game.type === 'mockup') {
                const level = hooks.get();
                if (level.level && level.level !== lastLevel) {
                    console.log(`AUTOTEST level ${level.level}`);
                    lastLevel = level.level;
                    width = 0;
                    level.solve();
                } else if (level.pct) {
                    console.log(`AUTOTEST match ${level.level} ${level.pct().toFixed(3)} ${JSON.stringify(level.results())}`);
                }
                if (level.widths > 1) {
                    width = (width + 1) % level.widths;
                    level.setWidth(width);
                }
                await wait(700);
            }
        }
    })();
    return () => {
        stopped = true;
    };
}

async function lessonCheck(chapter, index) {
    // Click every chip of every card and note any class that produced no CSS.
    const missing = [];
    const running = runLesson(root, chapter, index + 1);
    const section = root.lastElementChild;
    for (let card = 0; card < chapter.lesson.length; card++) {
        section.goto(card);
        for (const chip of section.querySelectorAll('[data-g]')) {
            chip.click();
            await new Promise(resolve => setTimeout(resolve, 120));
            const text = section.querySelector('[data-css]').textContent;
            for (const match of text.matchAll(/\/\* (\S+): no CSS \*\//g)) missing.push(match[1]);
        }
    }
    section.finish();
    await running;
    return [...new Set(missing)];
}

async function autotest(filter) {
    const out = document.createElement('pre');
    out.id = 'autotest';
    document.body.append(out);
    const report = [];
    const push = report.push.bind(report);
    report.push = line => {
        push(line);
        out.textContent = report.join('\n');
        console.log(`AUTOTEST ${line}`);
    };
    const wanted = (game, chapter) => !filter || filter === '1' || game.id.includes(filter) || game.type === filter || chapter.id === filter;
    if (!filter || filter === '1' || filter === 'lessons') {
        for (const [index, chapter] of CHAPTERS.entries()) {
            const missing = await lessonCheck(chapter, index);
            report.push(`${missing.length ? 'FAIL' : 'PASS'} lesson:${chapter.id}${missing.length ? ` no-css=[${missing}]` : ''}`);
        }
    }
    if (filter !== 'lessons') {
        for (const [ci, chapter] of CHAPTERS.entries()) {
            for (const [gi, game] of chapter.games.entries()) {
                if (!wanted(game, chapter)) continue;
                const started = performance.now();
                document.title = `AUTOTEST running ${game.id}`;
                console.log(`AUTOTEST start ${game.id}`);
                try {
                    const result = await play(ci, gi, { bot: true });
                    const ok = result && result.won && result.stars > 0;
                    report.push(`${ok ? 'PASS' : 'FAIL'} ${game.id} won=${result?.won} stars=${result?.stars} score=${result?.score} t=${Math.round((performance.now() - started) / 1000)}s${result?.review?.length ? ` review=${result.review.map(item => item.a).join('|')}` : ''}`);
                } catch (error) {
                    report.push(`FAIL ${game.id} error=${error.message}`);
                    busy = false;
                }
            }
        }
    }
    document.title = `AUTOTEST ${report.filter(line => line.startsWith('PASS')).length}/${report.length}`;
}

// ---------------------------------------------------------------- start

onAccountChange(() => {
    if (!hud || busy) return;
    hub.refresh();
    renderHud();
});

(async () => {
    await buildHub();
    resumeAccount();
    const view = params.get('view');
    const chapterParam = Number(params.get('chapter') || 1) - 1;
    if (params.has('autotest')) {
        hud.classList.remove('hidden');
        return autotest(params.get('autotest'));
    }
    if (view === 'hub') {
        selectChapter(chapterParam);
        return;
    }
    if (view === 'library') {
        selectChapter(chapterParam);
        openLibrary(params.get('article'));
        return;
    }
    if (view === 'lesson') {
        selectChapter(chapterParam);
        openLesson(chapterParam);
        const card = Number(params.get('card') || 1) - 1;
        if (card > 0) setTimeout(() => root.lastElementChild.goto?.(card), 50);
        return;
    }
    if (view === 'build') {
        selectChapter(chapterParam);
        openBuild(chapterParam);
        return;
    }
    if (view === 'game') {
        for (const [ci, chapter] of CHAPTERS.entries()) {
            const gi = chapter.games.findIndex(game => game.id === params.get('id'));
            if (gi !== -1) {
                state.lessons[chapter.id] = true;
                selectChapter(ci);
                play(ci, gi, { bot: params.has('bot') });
                return;
            }
        }
    }
    await title();
    if (!state.lessons[CHAPTERS[0].id] && !Object.keys(state.stars).length) openLesson(0);
})();

