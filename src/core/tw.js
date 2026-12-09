// Helpers around the in-browser Tailwind compiler: wait for classes to compile, find the CSS a class
// produced, and measure what a class really does to an element.

export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export const tokensOf = text => (text || '').split(/\s+/).filter(Boolean);

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

// The rule Tailwind generated for one class, or null when it made none.
export function findRule(token, doc = document) {
    if (!token) return null;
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
    for (const sheet of doc.styleSheets) {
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
}

// The rule plus the at-rules around it (media queries, @supports), as readable CSS.
export function ruleText(token, doc = document) {
    const rule = findRule(token, doc);
    if (!rule) return '';
    let text = rule.cssText;
    for (let parent = rule.parentRule; parent; parent = parent.parentRule) {
        if (parent.conditionText !== undefined) text = `@${parent.constructor.name.replace(/^CSS|Rule$/g, '').toLowerCase()} ${parent.conditionText} { ${text} }`;
    }
    return prettyCss(text);
}

export function prettyCss(text) {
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
}

// Waits until Tailwind has written a rule for every token, or gives up. Returns the tokens it never wrote.
export async function compiled(tokens, doc = document, timeout = 700) {
    const list = [...new Set(tokens)];
    const started = performance.now();
    let missing = list.filter(token => !findRule(token, doc));
    while (missing.length && performance.now() - started < timeout) {
        await wait(25);
        missing = missing.filter(token => !findRule(token, doc));
    }
    return missing;
}

// Properties compared when judging whether two sets of classes do the same thing.
export const PROPS = [
    'display', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'box-sizing',
    'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height', 'aspect-ratio',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
    'border-top-style', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'background-color', 'background-image', 'color', 'opacity', 'visibility',
    'font-size', 'font-weight', 'font-style', 'font-family', 'line-height', 'letter-spacing', 'text-align',
    'text-transform', 'text-decoration-line', 'white-space', 'text-overflow', 'overflow-x', 'overflow-y', 'text-wrap',
    'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'align-self', 'align-content',
    'row-gap', 'column-gap', 'flex-grow', 'flex-shrink', 'flex-basis', 'order',
    'grid-template-columns', 'grid-template-rows', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end',
    'box-shadow', 'filter', 'backdrop-filter', 'translate', 'rotate', 'scale', 'transform',
    'transition-property', 'transition-duration', 'transition-timing-function', 'transition-delay',
    'animation-name', 'cursor', 'pointer-events', 'user-select', 'object-fit', 'object-position',
    'outline-style', 'outline-width', 'outline-color', 'outline-offset', 'mix-blend-mode', 'content-visibility', 'tab-size'
];

// Shorthands in prompts, expanded to the longhands the browser reports.
const EXPAND = {
    padding: ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
    'padding-inline': ['padding-left', 'padding-right'],
    'padding-block': ['padding-top', 'padding-bottom'],
    margin: ['margin-top', 'margin-right', 'margin-bottom', 'margin-left'],
    'margin-inline': ['margin-left', 'margin-right'],
    'margin-block': ['margin-top', 'margin-bottom'],
    gap: ['row-gap', 'column-gap'],
    'border-width': ['border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width'],
    'border-color': ['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'],
    'border-style': ['border-top-style'],
    'border-radius': ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'],
    inset: ['top', 'right', 'bottom', 'left'],
    'grid-column': ['grid-column-start', 'grid-column-end'],
    'grid-row': ['grid-row-start', 'grid-row-end'],
    'text-decoration': ['text-decoration-line'],
    'background': ['background-color'],
    'overflow': ['overflow-x', 'overflow-y']
};

// The properties a CSS prompt like "margin-top: 0.5rem; color: red" talks about.
export function propsInCss(text) {
    const names = [...text.matchAll(/([a-z-]+)\s*:/g)].map(match => match[1]);
    return [...new Set(names.flatMap(name => EXPAND[name] || [name]))];
}

let host = null;
const cache = new Map();

function probeHost() {
    host ||= document.getElementById('tw-probes');
    return host;
}

// What a set of classes computes to on a plain element. Cached, since games ask about the same classes often.
export async function measure(classes) {
    const key = tokensOf(classes).sort().join(' ');
    if (cache.has(key)) return cache.get(key);
    const element = document.createElement('div');
    element.className = key;
    element.textContent = 'Aa';
    probeHost().append(element);
    const missing = await compiled(tokensOf(key));
    const style = getComputedStyle(element);
    const values = Object.fromEntries(PROPS.map(prop => [prop, style.getPropertyValue(prop)]));
    element.remove();
    const result = { values, missing };
    if (!missing.length) cache.set(key, result);
    return result;
}

// Which properties differ between two measured results.
export function differences(a, b) {
    return PROPS.filter(prop => a.values[prop] !== b.values[prop]);
}

// Splits "md:hover:bg-white" into its variants and the utility.
export function splitVariants(token) {
    const parts = token.split(':');
    const base = parts.pop();
    return { variants: parts.sort(), base };
}

// Does the typed class do what the answer class does? Variants must match exactly; the utility is
// compared by what it computes to, on the given properties or on whatever the answer changes.
export async function sameEffect(typed, answer, props) {
    const a = splitVariants(answer);
    const t = splitVariants(typed);
    if (a.variants.join(':') !== t.variants.join(':')) return { ok: false, reason: 'variant' };
    const [mine, theirs, plain] = await Promise.all([measure(t.base), measure(a.base), measure('')]);
    if (mine.missing.length) return { ok: false, reason: 'unknown' };
    const compare = props?.length ? props : differences(theirs, plain);
    if (!compare.length) return { ok: t.base === a.base, reason: 'exact' };
    return { ok: compare.every(prop => mine.values[prop] === theirs.values[prop]), reason: 'compare' };
}

// A short description of what a class does, from the CSS Tailwind wrote for it.
export function describe(token) {
    const rule = findRule(token);
    if (!rule) return '';
    const declarations = [];
    const collect = node => {
        if (node.style) {
            for (const name of node.style) {
                if (!name.startsWith('--tw')) declarations.push(`${name}: ${node.style.getPropertyValue(name).trim()}`);
            }
        }
        for (const child of node.cssRules || []) collect(child);
    };
    collect(rule);
    return declarations.slice(0, 4).join('; ');
}

// Makes Tailwind write CSS for classes ahead of time, so switching to them later is instant.
export async function precompile(classList) {
    const holder = document.createElement('div');
    holder.className = 'hidden';
    holder.innerHTML = classList.map(classes => `<i class="${classes}"></i>`).join('');
    probeHost().append(holder);
    const missing = await compiled(classList.flatMap(tokensOf), document, 1500);
    return { holder, missing };
}
