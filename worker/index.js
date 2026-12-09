// Accounts for Utility Forge: a username and a password, so progress can follow a player to any device.
// Everything under /api/ is answered here; every other request is a static file of the game.
//   POST /api/signup   { username, password }            -> { username, progress }
//   POST /api/login    { username, password }            -> { username, progress }
//   POST /api/logout
//   GET  /api/me                                         -> { username, progress }, or { username: null }
//   PUT  /api/progress { progress }                      -> { ok: true }
//   POST /api/delete   { password }                      -> deletes the account
// Passwords are stored as PBKDF2-SHA256 hashes with a salt per user. A session is a random token in an
// HttpOnly cookie; the database keeps only its SHA-256.

const ITERATIONS = 100000; // the most Workers allows for PBKDF2
const SESSION_DAYS = 90;
const MAX_PROGRESS = 64 * 1024;
const LIMIT = { tries: 12, windowSeconds: 600 };

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });
const fail = (status, error) => json({ error }, status);
const now = () => Math.floor(Date.now() / 1000);
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = text => Uint8Array.from(atob(text), char => char.charCodeAt(0));
const hex = bytes => [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');

async function hashPassword(password, salt) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256);
}

function sameBytes(a, b) {
    const x = new Uint8Array(a);
    const y = new Uint8Array(b);
    if (x.length !== y.length) return false;
    let diff = 0;
    for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
    return diff === 0;
}

const sha256 = async text => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

const cookie = (token, maxAge) => `uf_session=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const readCookie = request => (request.headers.get('Cookie') || '').match(/(?:^|;\s*)uf_session=([A-Za-z0-9_-]+)/)?.[1] || null;

function validName(username) {
    return typeof username === 'string' && /^[A-Za-z0-9_-]{3,20}$/.test(username);
}
function validPassword(password) {
    return typeof password === 'string' && password.length >= 8 && password.length <= 200;
}

// A sliding count of sign-in and sign-up tries per address, to slow password guessing.
async function limited(env, request) {
    const key = `ip:${request.headers.get('CF-Connecting-IP') || 'unknown'}`;
    const start = now() - LIMIT.windowSeconds;
    const row = await env.DB.prepare('SELECT count, window_start FROM attempts WHERE key = ?').bind(key).first();
    if (!row || row.window_start < start) {
        await env.DB.prepare('INSERT INTO attempts (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start').bind(key, now()).run();
        return false;
    }
    if (row.count >= LIMIT.tries) return true;
    await env.DB.prepare('UPDATE attempts SET count = count + 1 WHERE key = ?').bind(key).run();
    return false;
}

async function startSession(env, userId) {
    const token = b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), userId, now() + SESSION_DAYS * 86400).run();
    return cookie(token, SESSION_DAYS * 86400);
}

async function currentUser(env, request) {
    const token = readCookie(request);
    if (!token) return null;
    return env.DB.prepare('SELECT users.id, users.username, users.progress, users.salt, users.hash FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ?').bind(await sha256(token), now()).first();
}

const progressOf = user => {
    try {
        return user.progress ? JSON.parse(user.progress) : null;
    } catch {
        return null;
    }
};

async function body(request) {
    if (Number(request.headers.get('Content-Length') || 0) > MAX_PROGRESS + 2048) return null;
    try {
        return await request.json();
    } catch {
        return null;
    }
}

async function api(request, env, path) {
    const method = request.method;
    // Changes must come from the game's own pages.
    if (method !== 'GET') {
        const origin = request.headers.get('Origin');
        if (origin && origin !== new URL(request.url).origin) return fail(403, 'Wrong origin.');
    }

    if (path === '/api/signup' && method === 'POST') {
        if (await limited(env, request)) return fail(429, 'Too many tries. Wait ten minutes and try again.');
        const data = await body(request);
        if (!data || !validName(data.username)) return fail(400, 'Pick a username of 3 to 20 letters, digits, - or _.');
        if (!validPassword(data.password)) return fail(400, 'The password needs at least 8 characters.');
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const hash = await hashPassword(data.password, salt);
        let result;
        try {
            result = await env.DB.prepare('INSERT INTO users (username, salt, hash, created_at) VALUES (?, ?, ?, ?)').bind(data.username, b64(salt), b64(hash), now()).run();
        } catch {
            return fail(409, 'That username is taken.');
        }
        return json({ username: data.username, progress: null }, 201, { 'Set-Cookie': await startSession(env, result.meta.last_row_id) });
    }

    if (path === '/api/login' && method === 'POST') {
        if (await limited(env, request)) return fail(429, 'Too many tries. Wait ten minutes and try again.');
        const data = await body(request);
        if (!data || !validName(data.username) || typeof data.password !== 'string' || data.password.length > 200) return fail(401, 'Wrong username or password.');
        const user = await env.DB.prepare('SELECT id, username, salt, hash, progress FROM users WHERE username = ?').bind(data.username).first();
        // Hash even when the user does not exist, so both cases take as long.
        const hash = await hashPassword(data.password, user ? unb64(user.salt) : new Uint8Array(16));
        if (!user || !sameBytes(hash, unb64(user.hash))) return fail(401, 'Wrong username or password.');
        return json({ username: user.username, progress: progressOf(user) }, 200, { 'Set-Cookie': await startSession(env, user.id) });
    }

    if (path === '/api/logout' && method === 'POST') {
        const token = readCookie(request);
        if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
        return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
    }

    const user = await currentUser(env, request);
    // Asking who is signed in is not an error when nobody is.
    if (path === '/api/me' && method === 'GET') return json(user ? { username: user.username, progress: progressOf(user) } : { username: null });
    if (!user) return fail(401, 'Not signed in.');

    if (path === '/api/progress' && method === 'PUT') {
        const data = await body(request);
        const text = data && typeof data.progress === 'object' && data.progress ? JSON.stringify(data.progress) : null;
        if (!text || text.length > MAX_PROGRESS) return fail(400, 'Progress is missing or too large.');
        await env.DB.prepare('UPDATE users SET progress = ?, progress_at = ? WHERE id = ?').bind(text, now(), user.id).run();
        return json({ ok: true });
    }

    if (path === '/api/delete' && method === 'POST') {
        const data = await body(request);
        if (!data || typeof data.password !== 'string' || data.password.length > 200) return fail(401, 'Wrong password.');
        if (!sameBytes(await hashPassword(data.password, unb64(user.salt)), unb64(user.hash))) return fail(401, 'Wrong password.');
        await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id), env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id)]);
        return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
    }

    return fail(404, 'No such endpoint.');
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
        try {
            return await api(request, env, url.pathname);
        } catch (error) {
            console.error(error);
            return fail(500, 'Something went wrong on the server.');
        }
    }
};
