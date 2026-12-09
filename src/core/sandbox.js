// A scene in its own iframe with its own Tailwind compiler, so a level's CSS (an @theme, a breakpoint
// at the iframe's width) never touches the arcade around it.
import { wait, findRule, tokensOf } from './tw.js';

const html = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script src="${location.origin}/vendor/tailwindcss-browser.js"><\/script>
<style>
  html, body { height: 100%; }
  body { margin: 0; background: #f8fafc; color: #0f172a; font-family: ui-sans-serif, system-ui, "Segoe UI", sans-serif; }
  #scene { min-height: 100%; }
</style>
</head>
<body><div id="scene"></div><div id="__ready" class="hidden"></div></body>
</html>`;

export function createSandbox(host, size, className = '') {
    const iframe = document.createElement('iframe');
    iframe.className = `block border-0 ${className}`;
    iframe.style.width = `${size.w}px`;
    iframe.style.height = `${size.h}px`;
    iframe.setAttribute('tabindex', '-1');
    const sandbox = { iframe, css: null };
    sandbox.ready = new Promise(resolve => {
        const onLoad = async () => {
            const ready = iframe.contentDocument?.getElementById('__ready');
            // An iframe can first report the empty about:blank page; wait for the real one.
            if (!ready) return;
            iframe.removeEventListener('load', onLoad);
            sandbox.win = iframe.contentWindow;
            sandbox.doc = iframe.contentDocument;
            for (let tries = 0; tries < 400 && sandbox.win.getComputedStyle(ready).display !== 'none'; tries++) await wait(25);
            resolve(sandbox);
        };
        iframe.addEventListener('load', onLoad);
    });
    iframe.srcdoc = html();
    host.append(iframe);
    return sandbox;
}

export function setScene(sandbox, scene) {
    const root = sandbox.doc.getElementById('scene');
    root.innerHTML = scene;
    for (const element of root.querySelectorAll('[data-t]')) element.dataset.base = element.getAttribute('class') || '';
    // Links and buttons in a mockup do nothing.
    root.addEventListener('click', event => event.preventDefault());
}

export function elements(sandbox, target) {
    return [...sandbox.doc.querySelectorAll(`[data-t="${target}"]`)];
}

export function applyValues(sandbox, values) {
    for (const [target, classes] of Object.entries(values)) {
        for (const element of elements(sandbox, target)) {
            const next = `${element.dataset.base || ''} ${classes || ''}`.trim().replace(/\s+/g, ' ');
            if ((element.getAttribute('class') || '') !== next) element.setAttribute('class', next);
        }
    }
}

export function setCss(sandbox, text) {
    if (sandbox.css === text) return;
    sandbox.css = text;
    sandbox.doc.getElementById('user-css')?.remove();
    const style = sandbox.doc.createElement('style');
    style.type = 'text/tailwindcss';
    style.id = 'user-css';
    style.textContent = text;
    sandbox.doc.head.append(style);
}

export function resize(sandbox, size) {
    sandbox.iframe.style.width = `${size.w}px`;
    sandbox.iframe.style.height = `${size.h}px`;
    void sandbox.iframe.offsetWidth;
}

export async function settled(sandbox, classes, timeout = 500) {
    const started = performance.now();
    const tokens = tokensOf(classes);
    while (performance.now() - started < timeout && tokens.some(token => !findRule(token, sandbox.doc))) await wait(25);
    await wait(20);
}
