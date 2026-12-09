// Accounts: sign in with a username and password and your progress follows you to any device.
// The server (worker/index.js) keeps one saved progress per account. Signing in merges it with what this device
// has (the best of both: every lesson read, the higher stars and scores), so nothing is ever lost.
import { h, esc, toast } from './ui.js';
import { state, save, onSave } from './state.js';
import { sfx } from './sfx.js';

export const account = { username: null, available: true };
const listeners = new Set();
export const onAccountChange = fn => listeners.add(fn);
const changed = () => listeners.forEach(fn => fn(account));

async function call(path, method = 'GET', data) {
    let response;
    try {
        response = await fetch(path, { method, headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined, credentials: 'same-origin' });
    } catch {
        return { ok: false, status: 0, error: 'No connection. Your progress is still saved on this device.' };
    }
    const type = response.headers.get('Content-Type') || '';
    if (!type.includes('json')) return { ok: false, status: response.status, error: 'Accounts are not available here.', missing: true };
    const body = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, ...body };
}

const progress = () => ({ lessons: state.lessons, stars: state.stars, best: state.best, chapter: state.chapter, muted: state.muted });

// The best of both: nothing a player earned on either device is dropped.
export function mergeProgress(remote) {
    if (!remote || typeof remote !== 'object') return;
    for (const key of Object.keys(remote.lessons || {})) if (remote.lessons[key]) state.lessons[key] = true;
    for (const [key, value] of Object.entries(remote.stars || {})) state.stars[key] = Math.max(state.stars[key] || 0, Number(value) || 0);
    for (const [key, value] of Object.entries(remote.best || {})) state.best[key] = Math.max(state.best[key] || 0, Number(value) || 0);
    if (Number.isInteger(remote.chapter)) state.chapter = Math.max(state.chapter || 0, remote.chapter);
}

let timer = null;
let dirty = false;
async function push() {
    if (!account.username) return;
    dirty = false;
    const result = await call('/api/progress', 'PUT', { progress: progress() });
    if (result.status === 401) {
        account.username = null;
        changed();
    } else if (!result.ok) dirty = true;
}
// Every local save is sent a moment later; leaving the page sends what is pending.
onSave(() => {
    if (!account.username) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(push, 1500);
});
addEventListener('pagehide', () => {
    if (dirty && account.username) fetch('/api/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ progress: progress() }), keepalive: true, credentials: 'same-origin' }).catch(() => {});
});
addEventListener('online', () => dirty && push());

function signedIn(result) {
    account.username = result.username;
    mergeProgress(result.progress);
    save();
    push();
    changed();
}

// Called once at start: picks up an existing session quietly.
export async function resume() {
    const result = await call('/api/me');
    if (result.missing || result.local) account.available = false;
    if (result.ok && result.username) signedIn(result);
    else changed();
    return account;
}

export async function signOut() {
    await push();
    await call('/api/logout', 'POST');
    account.username = null;
    changed();
}

// The dialog. Resolves when it closes.
export function openAccount(root) {
    return new Promise(resolve => {
        let mode = 'login';
        const el = h('<section class="absolute inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-void-950/80 p-4 backdrop-blur-md"></section>');
        root.append(el);
        const close = () => {
            document.removeEventListener('keydown', onKey, true);
            el.remove();
            resolve();
        };
        const onKey = event => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close();
            } else event.stopPropagation();
        };
        document.addEventListener('keydown', onKey, true);

        function render(error = '') {
            const stars = Object.values(state.stars).reduce((sum, value) => sum + value, 0);
            el.innerHTML = account.username ? `
<div class="animate-pop w-full max-w-sm rounded-3xl border border-white/10 bg-void-900 p-6 shadow-2xl">
  <p class="text-xs font-bold tracking-[0.3em] text-neon-lime uppercase">Signed in</p>
  <h2 class="mt-1 truncate text-3xl font-black">${esc(account.username)}</h2>
  <p class="mt-2 text-sm text-slate-300">Your progress (${stars} &#9733;) is saved to your account. Sign in on any phone or computer to carry on where you left off.</p>
  <div class="mt-6 flex flex-col gap-2">
    <button data-act="close" class="min-h-12 rounded-xl bg-neon-cyan px-4 font-bold text-void-950 hover:brightness-110">Keep playing</button>
    <button data-act="signout" class="min-h-12 rounded-xl border border-white/15 px-4 font-semibold hover:bg-white/10">Sign out</button>
  </div>
</div>` : !account.available ? `
<div class="animate-pop w-full max-w-sm rounded-3xl border border-white/10 bg-void-900 p-6 text-center shadow-2xl">
  <h2 class="text-2xl font-black">Accounts</h2>
  <p class="mt-2 text-sm text-slate-300">Accounts work on the live site. Here your progress is saved in this browser.</p>
  <button data-act="close" class="mt-6 min-h-12 w-full rounded-xl bg-neon-cyan px-4 font-bold text-void-950">OK</button>
</div>` : `
<form class="animate-pop w-full max-w-sm rounded-3xl border border-white/10 bg-void-900 p-6 shadow-2xl" novalidate>
  <div class="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-black/40 p-1">
    <button type="button" data-mode="login" class="min-h-11 rounded-xl text-sm font-bold ${mode === 'login' ? 'bg-white/15 text-white' : 'text-slate-400'}">Sign in</button>
    <button type="button" data-mode="signup" class="min-h-11 rounded-xl text-sm font-bold ${mode === 'signup' ? 'bg-white/15 text-white' : 'text-slate-400'}">Create account</button>
  </div>
  <h2 class="text-2xl font-black">${mode === 'login' ? 'Welcome back' : 'Save your progress'}</h2>
  <p class="mt-1 text-sm text-slate-300">${mode === 'login' ? 'Sign in to pick up your stars on this device.' : 'Pick a username and a password. No email needed. Your progress on this device comes with you.'}</p>
  <label class="mt-5 block text-sm font-semibold text-slate-300">Username
    <input name="username" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="20" class="mt-1 h-12 w-full rounded-xl border-2 border-white/10 bg-black/50 px-3 text-base text-white outline-hidden focus:border-neon-cyan" required>
  </label>
  <label class="mt-3 block text-sm font-semibold text-slate-300">Password
    <input name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" maxlength="200" class="mt-1 h-12 w-full rounded-xl border-2 border-white/10 bg-black/50 px-3 text-base text-white outline-hidden focus:border-neon-cyan" required>
  </label>
  ${mode === 'signup' ? '<p class="mt-2 text-xs text-slate-400">At least 8 characters. There is no email on the account, so a forgotten password cannot be reset: write it down or use a password manager.</p>' : ''}
  <p data-error role="alert" class="mt-3 min-h-5 text-sm font-semibold text-neon-pink">${esc(error)}</p>
  <div class="mt-3 flex gap-2">
    <button type="button" data-act="close" class="min-h-12 flex-1 rounded-xl border border-white/15 px-4 font-semibold hover:bg-white/10">Not now</button>
    <button type="submit" class="min-h-12 flex-1 rounded-xl bg-neon-cyan px-4 font-bold text-void-950 hover:brightness-110 disabled:opacity-50">${mode === 'login' ? 'Sign in' : 'Create'}</button>
  </div>
</form>`;
            el.querySelector('input')?.focus({ preventScroll: true });
        }

        el.addEventListener('click', async event => {
            const act = event.target.closest('[data-act]')?.dataset.act;
            const nextMode = event.target.closest('[data-mode]')?.dataset.mode;
            if (event.target === el || act === 'close') return close();
            if (nextMode) {
                mode = nextMode;
                sfx.click();
                render();
            }
            if (act === 'signout') {
                await signOut();
                toast('Signed out. Your progress stays on this device too.');
                close();
            }
        });
        el.addEventListener('submit', async event => {
            event.preventDefault();
            const form = event.target;
            const username = form.username.value.trim();
            const password = form.password.value;
            if (!/^[A-Za-z0-9_-]{3,20}$/.test(username)) return render('Username: 3 to 20 letters, digits, - or _.');
            if (password.length < 8) return render('The password needs at least 8 characters.');
            form.querySelector('[type=submit]').disabled = true;
            const result = await call(mode === 'login' ? '/api/login' : '/api/signup', 'POST', { username, password });
            if (!result.ok) {
                render(result.error || 'That did not work. Try again.');
                el.querySelector('[name=username]').value = username;
                return;
            }
            signedIn(result);
            sfx.win();
            toast(`<b>${mode === 'login' ? 'Welcome back' : 'Account created'}, ${esc(result.username)}.</b> Your progress is saved to your account.`, 'gold');
            close();
        });
        render();
    });
}
