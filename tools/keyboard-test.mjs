// Simulates a phone keyboard by shrinking the visual viewport, and checks the game shrinks with it.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
const port = '8134';
const server = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: port }, stdio: 'ignore' });
await new Promise(resolve => setTimeout(resolve, 800));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await page.addInitScript(() => {
    // A stand-in visual viewport the test can shrink, as iOS does when the keyboard opens.
    const fake = new EventTarget();
    Object.assign(fake, { width: 390, height: 844, offsetTop: 0, scale: 1 });
    Object.defineProperty(window, 'visualViewport', { value: fake });
    window.__keyboard = (height, offsetTop = 0) => {
        fake.height = height;
        fake.offsetTop = offsetTop;
        fake.dispatchEvent(new Event('resize'));
    };
});
await page.goto(`http://127.0.0.1:${port}/?view=game&id=inv-basics`);
await page.waitForSelector('input', { timeout: 15000 });
const measure = () => page.evaluate(() => {
    const input = document.querySelector('#app input').getBoundingClientRect();
    const app = document.getElementById('app').getBoundingClientRect();
    return { appTop: Math.round(app.top), appBottom: Math.round(app.bottom), inputBottom: Math.round(input.bottom) };
});
console.log('no keyboard ', await measure());
await page.evaluate(() => window.__keyboard(480, 0));
console.log('keyboard    ', await measure(), '(visible area 0..480)');
await page.evaluate(() => window.__keyboard(480, 200));
console.log('slid by 200 ', await measure(), '(visible area 200..680)');
await page.evaluate(() => window.__keyboard(844, 0));
console.log('closed      ', await measure());
await page.screenshot({ path: process.argv[2] || 'keyboard.png', clip: { x: 0, y: 0, width: 390, height: 844 } });
await browser.close();
server.kill();
