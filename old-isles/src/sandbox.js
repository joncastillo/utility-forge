// Each altar scene runs in its own iframe with Tailwind's in-browser compiler, so typed classes and
// forged CSS turn into real CSS, and nothing leaks into the game around it.
window.UF = window.UF || {};

UF.wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// The same tokens as the login page of the ayahuasca app, so the altars can use them.
UF.THEME_CSS = `@theme {
  --color-backdrop: #f9f7f8;
  --color-backdrop-dark: #080605;
  --color-accent-300: #f0a385;
  --color-accent-500: #c25733;
  --color-accent-600: #b2432a;
  --color-accent-700: #96351f;
  --color-accent-800: #7a2a18;
  --color-primary-800: #3a1c1d;
  --color-primary-900: #241112;
}`;

UF.sandboxHtml = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script src="${location.origin}/vendor/tailwindcss-browser.js"><\/script>
<style type="text/tailwindcss">${UF.THEME_CSS}</style>
<style>
  html, body { height: 100%; }
  body { margin: 0; background: #f7f3ec; color: #292524; }
  #scene { height: 100%; }
  #__probes { position: absolute; left: -10000px; top: 0; width: 640px; visibility: hidden; pointer-events: none; }
</style>
</head>
<body><div id="scene"></div><div id="__probes"><div id="__ready" class="hidden"></div></div></body>
</html>`;

UF.createSandbox = function (host, size) {
    const iframe = document.createElement('iframe');
    iframe.className = 'sandbox';
    iframe.title = 'Altar scene';
    iframe.style.width = `${size.w}px`;
    iframe.style.height = `${size.h}px`;
    const sandbox = { iframe, probes: new Map(), compiledCache: new Set(), cssText: '' };
    sandbox.ready = new Promise(resolve => {
        const onLoad = async () => {
            const ready = iframe.contentDocument?.getElementById('__ready');
            // An iframe can first report the empty about:blank page; wait for the real one.
            if (!ready) return;
            iframe.removeEventListener('load', onLoad);
            sandbox.win = iframe.contentWindow;
            sandbox.doc = iframe.contentDocument;
            // Tailwind builds right after loading; wait until its first stylesheet is in.
            for (let tries = 0; tries < 400 && sandbox.win.getComputedStyle(ready).display !== 'none'; tries++) {
                await UF.wait(25);
            }
            resolve(sandbox);
        };
        iframe.addEventListener('load', onLoad);
    });
    iframe.srcdoc = UF.sandboxHtml();
    host.append(iframe);
    return sandbox;
};

UF.setScene = function (sandbox, puzzle) {
    const scene = sandbox.doc.getElementById('scene');
    scene.innerHTML = puzzle.scene;
    for (const element of scene.querySelectorAll('[data-t]')) {
        element.dataset.base = element.getAttribute('class') || '';
    }
    sandbox.probes.clear();
    sandbox.compiledCache.clear();
};

UF.targetElements = function (sandbox, target) {
    if (target === 'html') return [sandbox.doc.documentElement];
    return [...sandbox.doc.querySelectorAll(`[data-t="${target}"]`)];
};

UF.applyValues = function (sandbox, puzzle, values) {
    for (const target of Object.keys(puzzle.targets)) {
        for (const element of UF.targetElements(sandbox, target)) {
            const next = `${element.dataset.base || ''} ${values[target] || ''}`.trim().replace(/\s+/g, ' ');
            if ((element.getAttribute('class') || '') !== next) element.setAttribute('class', next);
        }
    }
};

UF.setCss = function (sandbox, text) {
    if (sandbox.cssText === text && sandbox.doc.getElementById('user-css')) return;
    sandbox.cssText = text;
    sandbox.compiledCache.clear();
    sandbox.doc.getElementById('user-css')?.remove();
    const style = sandbox.doc.createElement('style');
    style.type = 'text/tailwindcss';
    style.id = 'user-css';
    style.textContent = text;
    sandbox.doc.head.append(style);
};

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

// Finds the rule Tailwind generated for one class, or null when it made none.
UF.findRule = function (sandbox, token) {
    if (!token || !sandbox.doc) return null;
    let escaped;
    try {
        escaped = CSS.escape(token);
    } catch {
        return null;
    }
    const pattern = new RegExp(`(^|[\\s,>+~(])\\.${escapeRegExp(escaped)}(?![\\w-]|\\\\)`);
    const walk = rules => {
        for (const rule of rules) {
            if (rule.selectorText !== undefined && pattern.test(rule.selectorText)) return rule;
            if (rule.cssRules?.length) {
                const found = walk(rule.cssRules);
                if (found) return found;
            }
        }
        return null;
    };
    for (const sheet of sandbox.doc.styleSheets) {
        let rules;
        try {
            rules = sheet.cssRules;
        } catch {
            continue;
        }
        const found = walk(rules);
        if (found) return found;
    }
    return null;
};

UF.prettyCss = function (text) {
    let depth = 0;
    let out = '';
    const pad = () => '  '.repeat(depth);
    for (const char of text) {
        if (char === '{') {
            depth++;
            out = `${out.trimEnd()} {\n${pad()}`;
        } else if (char === '}') {
            depth = Math.max(0, depth - 1);
            out = `${out.trimEnd()}\n${pad()}}\n${pad()}`;
        } else if (char === ';') {
            out += `;\n${pad()}`;
        } else {
            out += char;
        }
    }
    return out.split('\n').filter(line => line.trim()).join('\n');
};

// The toolbox every goal test receives.
UF.makeContext = function (sandbox, memo) {
    const { doc, win } = sandbox;
    const els = target => (typeof target === 'string' ? UF.targetElements(sandbox, target) : [target]);
    const el = target => els(target)[0];
    const style = target => win.getComputedStyle(el(target));
    const number = value => Math.round((parseFloat(value) || 0) * 100) / 100;
    const sides = (target, kind) => {
        const computed = style(target);
        const name = side => (kind === 'border' ? `border-${side}-width` : `${kind}-${side}`);
        return ['top', 'right', 'bottom', 'left'].map(side => number(computed.getPropertyValue(name(side))));
    };
    const ctx = {
        doc, win, mem: memo.mem, flags: memo.flags,
        el, els,
        all: selector => [...doc.querySelectorAll(selector)],
        kids: target => [...el(target).children],
        css: (target, property) => style(target).getPropertyValue(property),
        px: (target, property) => number(style(target).getPropertyValue(property)),
        fs: target => number(style(target).fontSize),
        r: target => el(target).getBoundingClientRect(),
        near: (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance,
        is: (target, selector) => el(target).matches(selector),
        pad: (target, kind = 'padding') => sides(target, kind),
        sides: (target, vertical, horizontal) => {
            const [top, right, bottom, left] = sides(target, 'padding');
            return top === vertical && bottom === vertical && left === horizontal && right === horizontal;
        },
        inner: (target, kind = 'content') => {
            const rect = el(target).getBoundingClientRect();
            const [bt, br, bb, bl] = sides(target, 'border');
            const [pt, pr, pb, pl] = kind === 'content' ? sides(target, 'padding') : [0, 0, 0, 0];
            const left = rect.left + bl + pl;
            const top = rect.top + bt + pt;
            const right = rect.right - br - pr;
            const bottom = rect.bottom - bb - pb;
            return { left, top, right, bottom, width: right - left, height: bottom - top };
        },
        gaps: (elements, axis) => {
            const rects = elements.map(element => element.getBoundingClientRect())
                .sort((a, b) => (axis === 'y' ? a.top - b.top : a.left - b.left));
            return rects.slice(1).map((rect, index) => (axis === 'y' ? rect.top - rects[index].bottom : rect.left - rects[index].right));
        },
        rows: elements => {
            const rows = new Map();
            for (const element of elements) {
                const key = Math.round(element.getBoundingClientRect().top);
                if (!rows.has(key)) rows.set(key, []);
                rows.get(key).push(element);
            }
            return [...rows.values()].map(row => row.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left));
        },
        compiled: token => {
            if (sandbox.compiledCache.has(token)) return true;
            const found = !!UF.findRule(sandbox, token);
            if (found) sandbox.compiledCache.add(token);
            return found;
        },
        // Compares the element with a hidden probe that wears the reference classes.
        like: (target, classes, properties) => {
            const element = el(target);
            const tag = element.tagName.toLowerCase();
            const key = `${tag}|${classes}`;
            let probe = sandbox.probes.get(key);
            if (!probe) {
                probe = doc.createElement(tag);
                probe.className = classes;
                doc.getElementById('__probes').append(probe);
                sandbox.probes.set(key, probe);
                return false;
            }
            if (!classes.split(/\s+/).every(token => ctx.compiled(token))) return false;
            const actual = win.getComputedStyle(element);
            const expected = win.getComputedStyle(probe);
            return properties.every(property => actual.getPropertyValue(property) === expected.getPropertyValue(property));
        },
        rule: token => !!UF.findRule(sandbox, token),
        cssText: () => sandbox.cssText
    };
    return ctx;
};
