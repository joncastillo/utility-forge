// The judge: plays and inspects Utility Forge in headless Chrome, at phone and desktop size, and scores it.
//   node tools/judge.mjs                 judge the working tree, compare with tools/judge-out/baseline.json
//   node tools/judge.mjs --save-baseline also make this run the new baseline
//   node tools/judge.mjs --quick         skip the full bot play-through (layout and errors only)
// Writes tools/judge-out/latest/: report.json, report.md and screenshots for the rubric review (tools/RUBRIC.md).
// Exits 1 when a hard gate regresses against the baseline: more bot failures, more errors, or a lower score.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outRoot = path.join(here, 'judge-out');
const out = path.join(outRoot, 'latest');
const args = new Set(process.argv.slice(2));
const port = 4949 + Math.floor(Math.random() * 500);
const base = `http://127.0.0.1:${port}`;

const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const server = spawn(process.execPath, [path.join(root, 'server.js')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const report = { when: new Date().toISOString(), errors: [], views: [], bots: [], fps: null, penalties: [], score: 0 };

async function page(device, label) {
    const context = await browser.newContext(device);
    const p = await context.newPage();
    p.on('pageerror', error => report.errors.push(`${label}: pageerror ${error.message}`));
    p.on('console', message => {
        if (message.type() === 'error') report.errors.push(`${label}: console ${message.text().slice(0, 300)} ${(message.location()?.url || '').replace(base, '')}`.trim());
    });
    p.on('response', response => {
        if (response.status() >= 400) report.errors.push(`${label}: HTTP ${response.status()} ${response.url().replace(base, '')}`);
    });
    p.on('requestfailed', request => {
        if (!request.url().startsWith(base)) return;
        report.errors.push(`${label}: request failed ${request.url().replace(base, '')}`);
    });
    await waitForServer(p);
    return { p, close: () => context.close() };
}

async function waitForServer(p) {
    for (let tries = 0; tries < 40; tries++) {
        try {
            await p.request.get(`${base}/index.html`);
            return;
        } catch {
            await wait(150);
        }
    }
    throw new Error('server did not start');
}

// Runs inside the page: what a phone player would trip over on this screen.
function audit(phone) {
    const vw = innerWidth;
    const vh = innerHeight;
    const visible = el => {
        const style = getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < vh;
    };
    const clipped = el => {
        // True when an ancestor that clips keeps this element inside the screen on purpose. An ancestor that
        // scrolls sideways does not count: the player would have to swipe sideways to read it.
        for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (/(hidden|auto|scroll|clip)/.test(style.overflowX)) {
                const rect = node.getBoundingClientRect();
                if (rect.left >= -1 && rect.right <= vw + 1) return !/(auto|scroll)/.test(style.overflowX) || node.tagName === 'PRE';
            }
        }
        return false;
    };
    const describe = el => {
        const text = (el.innerText || el.getAttribute('placeholder') || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        return `${el.tagName.toLowerCase()}${el.dataset.act ? `[data-act=${el.dataset.act}]` : ''}${text ? ` "${text}"` : ''}`;
    };
    const all = [...document.querySelectorAll('body *')].filter(el => !['SCRIPT', 'STYLE', 'CANVAS'].includes(el.tagName) && !el.closest('#tw-probes, iframe'));
    const interactive = all.filter(el => el.matches('button:not([disabled]), a[href], input, select, textarea, [role=button], [data-act], [data-rune], [data-flat]') && visible(el));
    const hasText = el => [...el.childNodes].some(node => node.nodeType === 3 && node.textContent.trim());

    const offscreen = all.filter(el => (hasText(el) || interactive.includes(el)) && visible(el)).filter(el => {
        const rect = el.getBoundingClientRect();
        return (rect.right > vw + 1 || rect.left < -1) && !clipped(el);
    }).map(describe);
    const smallTargets = interactive.filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.width < 40 || rect.height < 40;
    }).map(el => {
        const rect = el.getBoundingClientRect();
        return `${describe(el)} ${Math.round(rect.width)}x${Math.round(rect.height)}`;
    });
    const tinyText = all.filter(el => hasText(el) && visible(el) && parseFloat(getComputedStyle(el).fontSize) < 12).map(describe);
    const kbdHints = phone ? [...document.querySelectorAll('kbd')].filter(visible).map(el => el.textContent.trim()) : [];
    const overlaps = [];
    for (let i = 0; i < interactive.length; i++) {
        for (let j = i + 1; j < interactive.length; j++) {
            const a = interactive[i].getBoundingClientRect();
            const b = interactive[j].getBoundingClientRect();
            if (interactive[i].contains(interactive[j]) || interactive[j].contains(interactive[i])) continue;
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (w > 0 && h > 0 && w * h > 0.2 * Math.min(a.width * a.height, b.width * b.height)) overlaps.push(`${describe(interactive[i])} / ${describe(interactive[j])}`);
        }
    }
    // Panels wider than their box that scroll sideways (code blocks may).
    const sideways = all.filter(el => visible(el) && el.tagName !== 'PRE' && /(auto|scroll)/.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth + 4).map(describe);
    offscreen.push(...sideways.map(text => `scrolls sideways: ${text}`));
    const gameBody = document.querySelector('[data-body]');
    const touchControls = gameBody ? interactive.filter(el => gameBody.contains(el)).length : null;
    return {
        pageOverflowX: document.documentElement.scrollWidth > vw + 1,
        offscreen: offscreen.slice(0, 30), offscreenCount: offscreen.length,
        smallTargets: smallTargets.slice(0, 30), smallTargetCount: smallTargets.length,
        tinyText: tinyText.slice(0, 30), tinyTextCount: tinyText.length,
        kbdHints: kbdHints.slice(0, 30), kbdHintCount: kbdHints.length,
        overlaps: overlaps.slice(0, 20), overlapCount: overlaps.length,
        touchControls
    };
}

async function view(device, deviceName, name, url, { settle = 2500, before } = {}) {
    const { p, close } = await page(device, `${deviceName}/${name}`);
    try {
        await p.goto(`${base}${url}`, { waitUntil: 'load' });
        await wait(settle);
        if (before) await before(p);
        const file = `${deviceName}-${name}.png`;
        await p.screenshot({ path: path.join(out, file) });
        const result = await p.evaluate(audit, deviceName === 'phone');
        report.views.push({ device: deviceName, name, url, screenshot: file, ...result });
        return p;
    } finally {
        await close();
    }
}

try {
    // Game ids, straight from the course.
    const { p: probe, close: closeProbe } = await page(DESKTOP, 'probe');
    await probe.goto(`${base}/index.html`);
    const games = await probe.evaluate(async () => (await import('/data/course.js')).CHAPTERS.flatMap(chapter => chapter.games.map(game => ({ id: game.id, type: game.type }))));
    await closeProbe();
    const firstOfType = [...new Map(games.map(game => [game.type, game])).values()];

    for (const [device, deviceName] of [[PHONE, 'phone'], [DESKTOP, 'desktop']]) {
        await view(device, deviceName, 'title', '/');
        await view(device, deviceName, 'hub', '/?view=hub&chapter=1&unlock', { settle: 3000 });
        await view(device, deviceName, 'hub-ch5', '/?view=hub&chapter=5&unlock', { settle: 3000 });
        await view(device, deviceName, 'lesson-1', '/?view=lesson&chapter=1&card=1');
        await view(device, deviceName, 'lesson-1-chip', '/?view=lesson&chapter=1&card=2', {
            before: async p => {
                const chip = p.locator('[data-g]').first();
                if (await chip.count()) await chip.click();
                await wait(500);
            }
        });
        await view(device, deviceName, 'lesson-6', '/?view=lesson&chapter=6&card=2');
        for (const game of firstOfType) await view(device, deviceName, `game-${game.type}`, `/?view=game&id=${game.id}`, { settle: 4200 });
    }

    // Results screen on a phone: let the bot finish one short game.
    const stopper = firstOfType.find(game => game.type === 'stopper') || firstOfType[0];
    await view(PHONE, 'phone', 'results', `/?view=game&id=${stopper.id}&bot`, {
        settle: 1000,
        before: async p => {
            await p.waitForSelector('[data-act="map"]', { timeout: 90000 }).catch(() => {});
            await wait(2200);
        }
    });

    // Frame rate of the 3D map on a phone-sized screen (software GL: compare runs, not absolute numbers).
    {
        const { p, close } = await page(PHONE, 'phone/fps');
        await p.goto(`${base}/?view=hub&chapter=1&unlock`);
        await wait(2500);
        report.fps = await p.evaluate(() => new Promise(resolve => {
            let frames = 0;
            const start = performance.now();
            const tick = () => {
                frames++;
                if (performance.now() - start < 3000) requestAnimationFrame(tick);
                else resolve(Math.round(frames / ((performance.now() - start) / 1000)));
            };
            requestAnimationFrame(tick);
        }));
        await close();
    }

    // The built-in bots play every lesson and game (desktop), the game logic gate.
    if (!args.has('--quick')) {
        const { p, close } = await page(DESKTOP, 'autotest');
        await p.goto(`${base}/?autotest=1`);
        await p.waitForFunction(() => /^AUTOTEST \d+\/\d+$/.test(document.title), null, { timeout: 25 * 60 * 1000, polling: 2000 }).catch(() => report.errors.push('autotest: timed out'));
        const text = await p.evaluate(() => document.getElementById('autotest')?.textContent || '');
        report.bots = text.split('\n').filter(Boolean);
        await close();
    }
} catch (error) {
    report.errors.push(`judge: ${error.stack || error.message}`);
} finally {
    await browser.close();
    server.kill();
}

// ---------------------------------------------------------------- score

const baselineFile = path.join(outRoot, 'baseline.json');
const baseline = fs.existsSync(baselineFile) ? JSON.parse(fs.readFileSync(baselineFile, 'utf8')) : null;
// A quick run did not play the bots: carry the last full result over, so scores stay comparable.
if (args.has('--quick') && baseline) {
    report.bots = baseline.bots;
    report.botsCarriedOver = true;
}

const penalize = (points, why, cap = Infinity) => {
    const value = Math.min(points, cap);
    if (value > 0) report.penalties.push({ points: +value.toFixed(2), why });
};
const botFails = report.bots.filter(line => line.startsWith('FAIL'));
penalize(botFails.length * 5, `${botFails.length} bot play-through failures`);
penalize(report.errors.length * 3, `${report.errors.length} errors (console, page, HTTP)`, 30);
const phoneViews = report.views.filter(v => v.device === 'phone');
const sum = (list, key) => list.reduce((total, v) => total + (v[key] || 0), 0);
penalize(phoneViews.filter(v => v.pageOverflowX).length * 4, 'phone screens that scroll sideways');
penalize(sum(phoneViews, 'offscreenCount') * 0.5, 'phone: elements cut off at the screen edge', 15);
penalize(sum(phoneViews, 'smallTargetCount') * 0.25, 'phone: tap targets under 40px', 15);
penalize(sum(phoneViews, 'tinyTextCount') * 0.1, 'phone: text under 12px', 8);
penalize(sum(phoneViews, 'kbdHintCount') * 0.2, 'phone: keyboard-only hints shown', 8);
penalize(sum(phoneViews, 'overlapCount') * 0.5, 'phone: overlapping tap targets', 8);
const noTouch = phoneViews.filter(v => v.name.startsWith('game-') && v.touchControls === 0);
penalize(noTouch.length * 6, `phone: games with no on-screen controls (${noTouch.map(v => v.name).join(', ')})`);
const desktopViews = report.views.filter(v => v.device === 'desktop');
penalize(sum(desktopViews, 'offscreenCount') * 0.25, 'desktop: elements cut off', 8);
report.score = +Math.max(0, 100 - report.penalties.reduce((total, item) => total + item.points, 0)).toFixed(2);
report.botSummary = { pass: report.bots.filter(line => line.startsWith('PASS')).length, fail: botFails.length, ran: report.bots.length };

// ---------------------------------------------------------------- compare and write

const regressions = [];
if (baseline) {
    const quick = args.has('--quick');
    if (!quick && report.botSummary.fail > baseline.botSummary.fail) regressions.push(`bot failures ${baseline.botSummary.fail} -> ${report.botSummary.fail}`);
    if (!quick && report.botSummary.ran < baseline.botSummary.ran) regressions.push(`bots ran ${baseline.botSummary.ran} -> ${report.botSummary.ran}`);
    if (report.errors.length > baseline.errors.length) regressions.push(`errors ${baseline.errors.length} -> ${report.errors.length}`);
    if (report.score < baseline.score - 0.01) regressions.push(`score ${baseline.score} -> ${report.score}`);
}
report.regressions = regressions;

const md = [
    `# Judge report ${report.when}`,
    '',
    `**Score ${report.score} / 100**${baseline ? ` (baseline ${baseline.score}, ${report.score >= baseline.score ? '+' : ''}${(report.score - baseline.score).toFixed(2)})` : ''}`,
    `Bots: ${report.botSummary.pass}/${report.botSummary.ran} pass${report.botsCarriedOver ? ' (carried over from the baseline: --quick)' : ''} · errors: ${report.errors.length} · phone map fps: ${report.fps}`,
    regressions.length ? `\n**REGRESSIONS:** ${regressions.join('; ')}` : '',
    '',
    '## Penalties',
    ...report.penalties.map(item => `- -${item.points}: ${item.why}`),
    '',
    '## Errors',
    ...report.errors.map(error => `- ${error}`),
    '',
    '## Bot failures',
    ...botFails.map(line => `- ${line}`),
    '',
    '## Screens',
    ...report.views.map(v => `### ${v.device} ${v.name} (${v.screenshot})\n` + [
        v.pageOverflowX && '- page scrolls sideways',
        v.offscreenCount && `- cut off (${v.offscreenCount}): ${v.offscreen.join('; ')}`,
        v.smallTargetCount && `- small targets (${v.smallTargetCount}): ${v.smallTargets.join('; ')}`,
        v.tinyTextCount && `- tiny text (${v.tinyTextCount}): ${v.tinyText.slice(0, 10).join('; ')}`,
        v.kbdHintCount && `- kbd hints (${v.kbdHintCount}): ${v.kbdHints.join(' ')}`,
        v.overlapCount && `- overlaps (${v.overlapCount}): ${v.overlaps.join('; ')}`,
        v.touchControls !== null && `- on-screen controls in playfield: ${v.touchControls}`
    ].filter(Boolean).join('\n'))
].join('\n');

fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(out, 'report.md'), md);
if (args.has('--save-baseline') || !baseline) fs.writeFileSync(baselineFile, JSON.stringify(report, null, 2));

console.log(md.split('\n## Screens')[0]);
console.log(`\nFull report: ${path.join(out, 'report.md')}`);
process.exit(regressions.length ? 1 : 0);
