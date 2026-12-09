// Runs the built-in bot self-test for one filter and prints the result: node tools/autotest-one.mjs invaders [port]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const filter = process.argv[2] || '1';
const port = process.argv[3] || '8123';
const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: port }, stdio: 'ignore' });
await new Promise(resolve => setTimeout(resolve, 800));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
await page.goto(`http://127.0.0.1:${port}/?autotest=${filter}`);
await page.waitForFunction(() => /^AUTOTEST \d+\/\d+$/.test(document.title), null, { timeout: 10 * 60 * 1000, polling: 1000 }).catch(() => errors.push('timed out'));
console.log(await page.title());
console.log(await page.evaluate(() => document.getElementById('autotest')?.textContent || ''));
if (errors.length) console.log('ERRORS:', errors.join('\n'));
await browser.close();
server.kill();
