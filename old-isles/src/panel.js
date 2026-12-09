// The altar panel: a live scene on the left, rune slots and goals on the right.
window.UF = window.UF || {};

UF.Panel = (() => {
    const $ = id => document.getElementById(id);
    const esc = text => UF.ui.escapeHtml(text);
    const SUGGEST_KEYS = UF.CODEX.filter(entry => !entry.m && !entry.k.startsWith('@') && !entry.k.startsWith('--') && entry.k !== 'mobile-first' && entry.k !== 'shades');
    const BREAKPOINTS = [['sm', 640], ['md', 768], ['lg', 1024], ['xl', 1280], ['2xl', 1536]];
    const SHAPES = { wide: { w: 1000, h: 500 }, tall: { w: 420, h: 700 } };

    let puzzle = null;
    let session = 0;
    let main = null;
    let checker = null;
    let values = {};
    let cssText = '';
    let timer = 0;
    let focusTarget = null;
    let results = [];
    let sizeResults = new Map();
    let checking = false;
    let memo = { mem: {}, flags: {} };
    let hintLevel = 0;
    let xrayOn = false;
    let viewSize = { w: 600, h: 400 };
    let saveTimer = 0;
    let cssTimer = 0;
    let solvedThisSession = false;
    let lastXray = '';
    let lastCompiled = '';
    let pouch = [];
    let previewing = null;
    let lastCaret = 0;
    let justCast = -1;

    const frameOf = p => p.frame || { w: 600, h: 400 };
    const tokensOf = text => (text || '').split(/\s+/).filter(Boolean);
    const sizeOf = (at, frame) => (typeof at === 'number' ? { w: at, h: frame.h } : at);

    async function open(id) {
        puzzle = UF.PUZZLE_BY_ID[id];
        const current = ++session;
        const saved = UF.state.inputs[id] || {};
        values = Object.fromEntries(Object.entries(puzzle.targets).map(([target, def]) => [target, saved.targets?.[target] ?? def.value]));
        cssText = saved.css ?? puzzle.css ?? '';
        memo = { mem: {}, flags: {} };
        results = puzzle.goals.map(() => false);
        sizeResults = new Map();
        checking = false;
        hintLevel = 0;
        solvedThisSession = false;
        focusTarget = Object.keys(puzzle.targets)[0] || null;
        lastXray = '';
        lastCompiled = '';

        const island = UF.ISLANDS[puzzle.island];
        $('panel-island').textContent = `${island.name} · ${island.topic}`;
        $('panel-title').textContent = puzzle.title;
        $('panel-glyph').textContent = puzzle.glyph;
        $('panel-story').textContent = puzzle.story;
        $('panel-hint').hidden = true;
        $('btn-hint').disabled = false;
        $('btn-hint').textContent = 'Ask Tilly for a hint';
        $('goals').innerHTML = puzzle.goals.map((goal, index) => `<li data-goal="${index}" class="${goal.interactive ? 'interactive' : ''}"><span class="tick"></span><span>${goal.text}</span></li>`).join('');
        renderTargets();
        renderRunes();
        $('forge').hidden = puzzle.css === undefined;
        $('forge-css').value = cssText;
        lastCaret = startCaret(cssText);
        previewing = null;
        $('scry-frame').classList.remove('previewing');
        pouch = buildPouch();
        renderPouch();
        $('howto').hidden = Object.keys(UF.state.solved).length >= 3 || puzzle.css !== undefined;
        $('solved').hidden = !UF.state.solved[id];
        $('btn-xray').hidden = !Object.keys(puzzle.targets).length;
        $('tide').hidden = puzzle.view !== 'width';
        $('shape').hidden = puzzle.view !== 'shape';

        const frame = frameOf(puzzle);
        viewSize = { ...frame };
        if (puzzle.view === 'width') {
            $('tide-range').value = frame.w;
            updateTideLabel();
        }
        if (puzzle.view === 'shape') viewSize = { ...SHAPES.wide };
        updateShapeButtons();

        $('panel').hidden = false;
        document.body.classList.add('panel-open');
        const host = $('scry-scale');
        host.replaceChildren();
        main = UF.createSandbox(host, viewSize);
        const highlight = document.createElement('div');
        highlight.className = 'scry-highlight';
        highlight.id = 'scry-highlight';
        host.append(highlight);
        fit();
        setXray(xrayOn);

        await main.ready;
        if (current !== session) return;
        UF.setScene(main, puzzle);
        UF.applyValues(main, puzzle, values);
        if (puzzle.css !== undefined) UF.setCss(main, cssText);
        wireScene(main);

        if (puzzle.goals.some(goal => goal.at)) {
            checker = UF.createSandbox($('probe-host'), frame);
            await checker.ready;
            if (current !== session) return;
            UF.setScene(checker, puzzle);
            UF.applyValues(checker, puzzle, values);
            if (puzzle.css !== undefined) UF.setCss(checker, cssText);
        }

        clearInterval(timer);
        timer = setInterval(tick, 160);
        tick();
        const first = $('targets').querySelector('input') || $('forge-css');
        first?.focus();
    }

    function close() {
        if (!puzzle) return;
        const closed = puzzle;
        const newlySolved = solvedThisSession;
        persist();
        session++;
        clearInterval(timer);
        puzzle = null;
        main = null;
        checker = null;
        $('scry-scale').replaceChildren();
        $('probe-host').replaceChildren();
        $('panel').hidden = true;
        document.body.classList.remove('panel-open');
        UF.Game.onPanelClosed(closed.id, newlySolved);
    }

    function wireScene(sandbox) {
        sandbox.doc.addEventListener('click', event => {
            if (event.target.closest('a')) event.preventDefault();
            if (event.target.closest('[data-t="lever"]')) {
                memo.flags.lever = true;
                UF.audio.goal();
            }
        });
        sandbox.doc.addEventListener('keydown', event => {
            if (event.key === 'Escape') close();
        });
    }

    // ----- Rune slots -----
    function renderTargets() {
        $('targets').innerHTML = Object.entries(puzzle.targets).map(([target, def]) => {
            const base = baseClasses(target);
            return `<div class="target" data-target="${target}">
                <label for="rune-${target}">${esc(def.label)}</label>
                <input id="rune-${target}" class="rune-input" data-target="${target}" value="${esc(values[target])}" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="pick runes from the pouch, or type them">
                ${base ? `<p class="wears" title="${esc(base)}">already wears: <span>${esc(base)}</span></p>` : ''}
            </div>`;
        }).join('');
    }

    function baseClasses(target) {
        if (target === 'html') return '';
        const match = puzzle.scene.match(new RegExp(`data-t="${target}"[^>]*?class="([^"]*)"|class="([^"]*)"[^>]*?data-t="${target}"`));
        return match ? (match[1] ?? match[2] ?? '') : '';
    }

    function renderRunes() {
        $('altar-runes').innerHTML = `<span class="label">Runes on this altar</span>${puzzle.runes.map(key => {
            const known = !!UF.state.codex[key];
            return `<button type="button" class="rune-chip ${known ? 'known' : ''}" data-key="${esc(key)}" title="${known ? 'Open in the codex' : 'Not discovered yet'}">${known ? esc(key) : '???'}</button>`;
        }).join('')}`;
    }

    function onTargetInput(input) {
        const target = input.dataset.target;
        values[target] = input.value;
        for (const goal of puzzle.goals) {
            if (goal.resetOn?.includes(target)) {
                memo.mem = {};
                break;
            }
        }
        if (main?.doc) UF.applyValues(main, puzzle, values);
        if (checker?.doc) UF.applyValues(checker, puzzle, values);
        UF.audio.tick();
        persistSoon();
        suggest(input);
        renderPouch();
        lastCompiled = '';
    }

    function onCssInput() {
        cssText = $('forge-css').value;
        clearTimeout(cssTimer);
        cssTimer = setTimeout(() => {
            if (main?.doc) UF.setCss(main, cssText);
            if (checker?.doc) UF.setCss(checker, cssText);
            lastCompiled = '';
        }, 280);
        UF.audio.tick();
        persistSoon();
    }

    // ----- Suggestions -----
    function currentToken(input) {
        const before = input.value.slice(0, input.selectionStart);
        const start = before.search(/\S*$/);
        const rest = input.value.slice(input.selectionStart);
        const end = input.selectionStart + (rest.match(/^\S*/)?.[0].length || 0);
        const token = input.value.slice(start, end);
        const prefix = token.includes(':') ? token.slice(0, token.lastIndexOf(':') + 1) : '';
        return { start, end, token, prefix, base: token.slice(prefix.length) };
    }

    function suggest(input) {
        const box = $('suggest');
        if (!input || input.tagName !== 'INPUT') {
            box.innerHTML = '';
            return;
        }
        const { base, prefix } = currentToken(input);
        if (!base) {
            box.innerHTML = '';
            return;
        }
        const lower = base.toLowerCase();
        const matches = SUGGEST_KEYS
            .filter(entry => entry.k.includes(lower) && entry.k !== lower)
            .sort((a, b) => (b.k.startsWith(lower) - a.k.startsWith(lower)) || a.k.length - b.k.length)
            .slice(0, 8);
        box.innerHTML = matches.map(entry => `<button type="button" class="suggestion" data-insert="${esc(prefix + entry.k)}"><code>${esc(prefix + entry.k)}</code><span>${esc(entry.d.split('. ')[0])}</span></button>`).join('');
    }

    function insertSuggestion(text) {
        const input = document.activeElement?.classList.contains('rune-input') ? document.activeElement : $('targets').querySelector(`input[data-target="${focusTarget}"]`);
        if (!input) return;
        const { start, end } = currentToken(input);
        const spacer = text.endsWith(':') ? '' : ' ';
        input.value = `${input.value.slice(0, start)}${text}${spacer}${input.value.slice(end).replace(/^\s+/, '')}`;
        const caret = start + text.length + spacer.length;
        input.focus();
        input.setSelectionRange(caret, caret);
        onTargetInput(input);
    }

    // ----- Rune pouch: the altar's runes plus decoys, so nobody has to know the names by heart -----
    function seeded(text) {
        let seed = [...text].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261);
        return () => {
            seed = Math.imul(seed ^ (seed >>> 15), 2246822507);
            seed = Math.imul(seed ^ (seed >>> 13), 3266489909);
            return ((seed ^= seed >>> 16) >>> 0) / 4294967296;
        };
    }

    function entryFor(token) {
        const base = token.split(':').pop();
        return UF.CODEX_BY_KEY[base] || UF.CODEX_BY_KEY[UF.codexKeysForToken(token).find(key => !key.endsWith(':'))] || null;
    }

    function buildPouch() {
        if (puzzle.css !== undefined) {
            return (puzzle.palette || []).map(item => (typeof item === 'string' ? { text: item, insert: `${item} ` } : item));
        }
        const rng = seeded(puzzle.id);
        const answers = [...new Set(Object.values(puzzle.solution).flatMap(tokensOf))];
        const taken = new Set([...answers, ...Object.keys(puzzle.targets).flatMap(target => tokensOf(baseClasses(target)))]);
        const want = Math.min(6, Math.max(3, Math.ceil(answers.length * 0.6)));
        const decoys = [];
        // Decoys come from the same family as a real answer: grid next to flex, items-center next to items-end.
        for (let pass = 0; pass < 3 && decoys.length < want; pass++) {
            for (const token of answers) {
                if (decoys.length >= want) break;
                const entry = entryFor(token);
                if (!entry) continue;
                const prefix = token.slice(0, token.length - token.split(':').pop().length);
                const options = SUGGEST_KEYS.filter(other => other.g === entry.g && !other.k.endsWith(':') && !taken.has(prefix + other.k));
                if (!options.length) continue;
                const pick = prefix + options[Math.floor(rng() * options.length)].k;
                taken.add(pick);
                decoys.push(pick);
            }
        }
        const items = [...answers, ...decoys].map(token => ({ text: token, token }));
        for (let index = items.length - 1; index > 0; index--) {
            const other = Math.floor(rng() * (index + 1));
            [items[index], items[other]] = [items[other], items[index]];
        }
        return items;
    }

    function renderPouch() {
        if (!puzzle) return;
        const forge = puzzle.css !== undefined;
        $('pouch').hidden = !pouch.length;
        $('pouch-into').innerHTML = forge
            ? 'click a piece to put it into the Forge CSS at the cursor'
            : focusTarget ? `hover to preview, click to cast into <b>${esc(puzzle.targets[focusTarget].label)}</b>` : '';
        const current = new Set(tokensOf(values[focusTarget]));
        $('pouch-chips').innerHTML = pouch.map((item, index) => {
            const about = item.d ?? entryFor(item.text)?.d ?? '';
            const active = item.token && current.has(item.token);
            return `<button type="button" class="pouch-chip ${active ? 'active' : ''}" data-index="${index}" title="${esc(about)}"><code>${esc(item.text)}</code>${about ? `<span>${esc(about)}</span>` : ''}</button>`;
        }).join('');
    }

    function toggled(token) {
        const list = tokensOf(values[focusTarget]);
        return (list.includes(token) ? list.filter(other => other !== token) : [...list, token]).join(' ');
    }

    function startPreview(item) {
        if (!item?.token || !focusTarget || !main?.doc) return;
        previewing = item.token;
        UF.applyValues(main, puzzle, { ...values, [focusTarget]: toggled(item.token) });
        $('scry-frame').classList.add('previewing');
        lastCompiled = '';
    }

    function endPreview() {
        if (!previewing) return;
        previewing = null;
        if (main?.doc) UF.applyValues(main, puzzle, values);
        $('scry-frame').classList.remove('previewing');
        lastCompiled = '';
    }

    function cast(item) {
        if (puzzle.css !== undefined) return forgeInsert(item);
        if (!focusTarget) return;
        const input = $('targets').querySelector(`input[data-target="${focusTarget}"]`);
        endPreview();
        input.value = toggled(item.token);
        onTargetInput(input);
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
    }

    function startCaret(text) {
        const at = text.indexOf('{\n  ');
        return at === -1 ? text.length : at + 4;
    }

    function forgeInsert(item) {
        const area = $('forge-css');
        if (item.wrap) {
            const body = area.value.trim().split('\n').map(line => `  ${line}`).join('\n');
            area.value = `${item.wrap[0]}\n${body}\n${item.wrap[1]}\n`;
            lastCaret = area.value.length;
        } else {
            const raw = item.insert ?? `${item.text} `;
            const cursor = raw.indexOf('|');
            const text = raw.replace('|', '');
            const at = Math.min(lastCaret, area.value.length);
            area.setRangeText(text, at, at, 'end');
            lastCaret = at + (cursor === -1 ? text.length : cursor);
        }
        area.focus();
        area.setSelectionRange(lastCaret, lastCaret);
        onCssInput();
    }

    // ----- Evaluation -----
    function tick() {
        if (!puzzle || !main?.doc) return;
        // A preview is not a real answer, so goals wait until it ends.
        if (previewing) {
            renderCompiled([previewing]);
            updateHighlight();
            if (xrayOn) renderXray();
            return;
        }
        const ctx = UF.makeContext(main, memo);
        const before = results.slice();
        puzzle.goals.forEach((goal, index) => {
            if (goal.at) {
                results[index] = sizeResults.get(index) ?? false;
                return;
            }
            try {
                results[index] = !!goal.test(ctx);
            } catch {
                results[index] = false;
            }
        });
        if (checker?.doc && !checking) runSizeChecks();
        renderGoals(before);
        discoverTokens();
        renderCompiled();
        updateHighlight();
        if (xrayOn) renderXray();
        maybeSolve();
    }

    async function runSizeChecks() {
        checking = true;
        const current = session;
        const frame = frameOf(puzzle);
        const sizes = [];
        for (const goal of puzzle.goals) {
            for (const at of goal.at || []) {
                const size = sizeOf(at, frame);
                if (!sizes.some(other => other.w === size.w && other.h === size.h)) sizes.push(size);
            }
        }
        const found = new Map();
        for (const size of sizes) {
            checker.iframe.style.width = `${size.w}px`;
            checker.iframe.style.height = `${size.h}px`;
            // Reading offsetWidth makes the browser lay out the new size now, so the media queries inside update.
            void checker.iframe.offsetWidth;
            await UF.wait(20);
            if (current !== session) return;
            const ctx = UF.makeContext(checker, memo);
            puzzle.goals.forEach((goal, index) => {
                if (!goal.at?.some(at => {
                    const s = sizeOf(at, frame);
                    return s.w === size.w && s.h === size.h;
                })) return;
                let ok = false;
                try {
                    ok = !!goal.test(ctx, size);
                } catch {
                    ok = false;
                }
                found.set(index, (found.get(index) ?? true) && ok);
            });
        }
        sizeResults = found;
        checking = false;
    }

    function renderGoals(before) {
        for (const item of $('goals').children) {
            const index = Number(item.dataset.goal);
            item.classList.toggle('done', results[index]);
            if (results[index] && !before[index]) {
                item.classList.remove('flash');
                void item.offsetWidth;
                item.classList.add('flash');
                UF.audio.goal();
            }
        }
    }

    function maybeSolve() {
        if (!results.every(Boolean)) return;
        if (!$('solved').hidden) return;
        $('solved').hidden = false;
        if (!UF.state.solved[puzzle.id]) {
            UF.state.solved[puzzle.id] = true;
            solvedThisSession = true;
            persist();
            for (const key of puzzle.onSolve || []) UF.discover(key, puzzle.id);
            for (const key of puzzle.runes) UF.discover(key, puzzle.id);
            renderRunes();
            UF.World.refresh();
            UF.ui.updateHud();
        }
        UF.audio.solve();
        const rect = $('solved').getBoundingClientRect();
        UF.ui.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 46);
        $('btn-return').focus({ preventScroll: true });
    }

    function discoverTokens() {
        const tokens = new Set(Object.values(values).flatMap(tokensOf));
        for (const token of tokens) {
            const keys = UF.codexKeysForToken(token).filter(key => !UF.state.codex[key]);
            if (!keys.length) continue;
            const rule = UF.findRule(main, token);
            if (!rule) continue;
            for (const key of keys) UF.discover(key, puzzle.id, token, UF.prettyCss(rule.cssText));
            renderRunes();
        }
        if (puzzle.css !== undefined) {
            for (const key of UF.codexKeysForCss(main.cssText).filter(key => !UF.state.codex[key])) {
                UF.discover(key, puzzle.id, key, main.cssText.trim());
                renderRunes();
            }
        }
    }

    // ----- What Tailwind wrote -----
    function renderCompiled(only) {
        const useCss = !only && puzzle.css !== undefined && (document.activeElement === $('forge-css') || !focusTarget);
        const tokens = only || (useCss ? puzzle.inspect || [] : tokensOf(values[focusTarget]));
        const parts = tokens.slice(0, 8).map(token => {
            const rule = UF.findRule(main, token);
            return rule
                ? `<div class="compiled-item"><code class="token">${esc(token)}</code><pre class="css">${esc(UF.prettyCss(rule.cssText))}</pre></div>`
                : `<div class="compiled-item missing"><code class="token">${esc(token)}</code><p>${token.endsWith(':') ? 'A prefix needs a utility after it, like hover:bg-white.' : 'Tailwind made no CSS for this. A typo, an unfinished word, or a class that does not exist.'}</p></div>`;
        });
        const html = parts.join('') || `<p class="compiled-empty">${useCss ? 'Write some CSS above, then look here.' : 'Type a class in a rune slot to see the CSS Tailwind writes for it.'}</p>`;
        if (html !== lastCompiled) {
            $('compiled-body').innerHTML = html;
            lastCompiled = html;
        }
    }

    // ----- Highlight and X-ray -----
    function focusedElement() {
        if (!focusTarget || !main?.doc) return null;
        return UF.targetElements(main, focusTarget)[0] || null;
    }

    function updateHighlight() {
        const box = $('scry-highlight');
        const element = focusedElement();
        if (!box || !element || focusTarget === 'html' || puzzle.css !== undefined && document.activeElement === $('forge-css')) {
            if (box) box.hidden = true;
            return;
        }
        const rect = element.getBoundingClientRect();
        box.hidden = false;
        Object.assign(box.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
        box.dataset.label = puzzle.targets[focusTarget]?.label || '';
    }

    function setXray(on) {
        xrayOn = on;
        $('xray').hidden = !on;
        $('btn-xray').classList.toggle('active', on);
        $('btn-xray').textContent = on ? 'Back to the scene' : 'X-ray box model';
        lastXray = '';
    }

    function renderXray() {
        const element = focusedElement();
        if (!element) return;
        const style = main.win.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const read = name => ['top', 'right', 'bottom', 'left'].map(side => Math.round(parseFloat(style.getPropertyValue(name.replace('%', side))) * 10) / 10 || 0);
        const [mt, mr, mb, ml] = read('margin-%');
        const [bt, br, bb, bl] = read('border-%-width');
        const [pt, pr, pb, pl] = read('padding-%');
        const boxes = [
            { name: 'margin', x: -ml, y: -mt, w: rect.width + ml + mr, h: rect.height + mt + mb, info: `${mt} ${mr} ${mb} ${ml}` },
            { name: 'border', x: 0, y: 0, w: rect.width, h: rect.height, info: `${bt} ${br} ${bb} ${bl}` },
            { name: 'padding', x: bl, y: bt, w: rect.width - bl - br, h: rect.height - bt - bb, info: `${pt} ${pr} ${pb} ${pl}` },
            { name: 'content', x: bl + pl, y: bt + pt, w: rect.width - bl - br - pl - pr, h: rect.height - bt - bb - pt - pb, info: `${Math.round(rect.width - bl - br - pl - pr)} × ${Math.round(rect.height - bt - bb - pt - pb)}` }
        ];
        const minX = Math.min(...boxes.map(b => b.x));
        const minY = Math.min(...boxes.map(b => b.y));
        const maxX = Math.max(...boxes.map(b => b.x + b.w));
        const maxY = Math.max(...boxes.map(b => b.y + b.h));
        const scale = Math.min(250 / Math.max(1, maxX - minX), 170 / Math.max(1, maxY - minY), 2.2);
        const signature = JSON.stringify(boxes) + focusTarget;
        if (signature === lastXray) return;
        lastXray = signature;
        $('xray-stage').innerHTML = boxes.map((b, index) => `<div class="slab slab--${b.name}" style="left:${(b.x - minX) * scale}px;top:${(b.y - minY) * scale}px;width:${Math.max(2, b.w * scale)}px;height:${Math.max(2, b.h * scale)}px;--z:${index * 34}px"><span>${b.name}</span></div>`).join('');
        $('xray-stage').style.width = `${(maxX - minX) * scale}px`;
        $('xray-stage').style.height = `${(maxY - minY) * scale}px`;
        $('xray-caption').innerHTML = `<b>${esc(puzzle.targets[focusTarget].label)}</b>` + boxes.map(b => `<span class="cap cap--${b.name}">${b.name} <code>${b.info}</code></span>`).join('') + '<small>Sides go top, right, bottom, left, in px.</small>';
    }

    // ----- Fitting the scene -----
    function fit() {
        const frame = $('scry-frame');
        const host = $('scry-scale');
        if (!frame || !host) return;
        const scale = Math.min(1, (frame.clientWidth - 16) / viewSize.w, (frame.clientHeight - 16) / viewSize.h);
        host.style.width = `${viewSize.w}px`;
        host.style.height = `${viewSize.h}px`;
        host.style.transform = `translate(-50%, -50%) scale(${scale})`;
        if (main) {
            main.iframe.style.width = `${viewSize.w}px`;
            main.iframe.style.height = `${viewSize.h}px`;
        }
        $('scry-size').textContent = `${viewSize.w} × ${viewSize.h}${scale < 1 ? ` · shown at ${Math.round(scale * 100)}%` : ''}`;
    }

    function updateTideLabel() {
        const width = Number($('tide-range').value);
        $('tide-out').textContent = `${width}px`;
        $('tide-bps').innerHTML = BREAKPOINTS.map(([name, min]) => `<span class="bp ${width >= min ? 'on' : ''}">${name}</span>`).join('');
    }

    function updateShapeButtons() {
        for (const button of document.querySelectorAll('#shape [data-shape]')) {
            const size = SHAPES[button.dataset.shape];
            button.classList.toggle('active', size.w === viewSize.w && size.h === viewSize.h);
        }
    }

    // ----- Hints and reset -----
    function hint() {
        hintLevel++;
        const box = $('panel-hint');
        box.hidden = false;
        if (hintLevel <= puzzle.hints.length) {
            box.innerHTML = `<b>Tilly:</b> ${esc(puzzle.hints[hintLevel - 1])}`;
        } else {
            const solution = Object.entries(puzzle.solution).map(([target, text]) => target === 'css'
                ? `<pre class="css">${esc(text)}</pre>`
                : `<div><b>${esc(puzzle.targets[target].label)}:</b> <code>${esc(text)}</code></div>`).join('');
            box.innerHTML = `<b>One solution</b> (others work too):${solution}`;
            $('btn-hint').disabled = true;
        }
        $('btn-hint').textContent = hintLevel < puzzle.hints.length ? 'Another hint' : 'Show a solution';
        if ($('btn-hint').disabled) $('btn-hint').textContent = 'No more hints';
    }

    function reset() {
        values = Object.fromEntries(Object.entries(puzzle.targets).map(([target, def]) => [target, def.value]));
        cssText = puzzle.css ?? '';
        memo = { mem: {}, flags: {} };
        renderTargets();
        $('forge-css').value = cssText;
        lastCaret = startCaret(cssText);
        renderPouch();
        if (main?.doc) {
            UF.applyValues(main, puzzle, values);
            if (puzzle.css !== undefined) UF.setCss(main, cssText);
        }
        if (checker?.doc) {
            UF.applyValues(checker, puzzle, values);
            if (puzzle.css !== undefined) UF.setCss(checker, cssText);
        }
        persist();
        lastCompiled = '';
    }

    function persist() {
        if (!puzzle) return;
        UF.state.inputs[puzzle.id] = { targets: { ...values }, css: puzzle.css !== undefined ? cssText : undefined };
        UF.save();
    }

    function persistSoon() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(persist, 400);
    }

    // Used by the self-test: fills in the reference solution.
    async function applySolution() {
        for (const [target, text] of Object.entries(puzzle.solution)) {
            if (target === 'css') {
                $('forge-css').value = text;
                onCssInput();
            } else {
                const input = $('targets').querySelector(`input[data-target="${target}"]`);
                input.value = text;
                onTargetInput(input);
            }
        }
    }

    // ----- Wiring -----
    $('targets').addEventListener('input', event => {
        if (event.target.classList.contains('rune-input')) onTargetInput(event.target);
    });
    $('targets').addEventListener('focusin', event => {
        if (!event.target.classList.contains('rune-input')) return;
        focusTarget = event.target.dataset.target;
        for (const node of $('targets').children) node.classList.toggle('focused', node.dataset.target === focusTarget);
        suggest(event.target);
        renderPouch();
        lastCompiled = '';
        lastXray = '';
    });
    $('targets').addEventListener('keyup', event => {
        if (event.target.classList.contains('rune-input') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) suggest(event.target);
    });
    $('targets').addEventListener('keydown', event => {
        if (event.key === 'Enter' && event.target.classList.contains('rune-input')) {
            const first = $('suggest').querySelector('[data-insert]');
            if (first) {
                event.preventDefault();
                insertSuggestion(first.dataset.insert);
            }
        }
    });
    $('suggest').addEventListener('mousedown', event => event.preventDefault());
    $('suggest').addEventListener('click', event => {
        const button = event.target.closest('[data-insert]');
        if (button) insertSuggestion(button.dataset.insert);
    });
    $('pouch-chips').addEventListener('mousedown', event => event.preventDefault());
    $('pouch-chips').addEventListener('click', event => {
        const chip = event.target.closest('[data-index]');
        if (!chip) return;
        justCast = Number(chip.dataset.index);
        cast(pouch[justCast]);
    });
    // The chip just clicked stays quiet until the pointer leaves it, so its effect is not previewed away again.
    $('pouch-chips').addEventListener('mouseover', event => {
        const chip = event.target.closest('[data-index]');
        const index = chip ? Number(chip.dataset.index) : -1;
        if (index === justCast) return;
        justCast = -1;
        if (chip) startPreview(pouch[index]);
        else endPreview();
    });
    $('pouch-chips').addEventListener('mouseleave', () => {
        justCast = -1;
        endPreview();
    });
    $('pouch-chips').addEventListener('focusin', event => {
        const chip = event.target.closest('[data-index]');
        if (chip) startPreview(pouch[Number(chip.dataset.index)]);
    });
    $('pouch-chips').addEventListener('focusout', endPreview);
    // Only the player's own typing and clicking move the remembered cursor; setting the text from code does not.
    for (const name of ['keyup', 'click', 'input']) {
        $('forge-css').addEventListener(name, () => {
            lastCaret = $('forge-css').selectionStart;
        });
    }
    $('forge-css').addEventListener('input', onCssInput);
    $('forge-css').addEventListener('focus', () => {
        lastCompiled = '';
    });
    $('forge-css').addEventListener('keydown', event => {
        if (event.key === 'Tab' && !event.shiftKey) {
            event.preventDefault();
            const area = event.target;
            const at = area.selectionStart;
            area.setRangeText('  ', at, area.selectionEnd, 'end');
            onCssInput();
        }
    });
    $('altar-runes').addEventListener('click', event => {
        const chip = event.target.closest('.rune-chip.known');
        if (chip) UF.ui.openCodex(chip.dataset.key);
    });
    $('btn-xray').addEventListener('click', () => setXray(!xrayOn));
    $('btn-hint').addEventListener('click', hint);
    $('btn-reset').addEventListener('click', reset);
    $('btn-return').addEventListener('click', close);
    $('panel-close').addEventListener('click', close);
    $('tide-range').addEventListener('input', () => {
        viewSize = { w: Number($('tide-range').value), h: frameOf(puzzle).h };
        updateTideLabel();
        fit();
    });
    $('shape').addEventListener('click', event => {
        const button = event.target.closest('[data-shape]');
        if (!button) return;
        viewSize = { ...SHAPES[button.dataset.shape] };
        updateShapeButtons();
        fit();
    });
    new ResizeObserver(fit).observe($('scry-frame'));

    return {
        open, close, applySolution,
        get isOpen() { return !!puzzle; },
        get results() { return results.slice(); },
        get puzzle() { return puzzle; },
        get scene() { return main; }
    };
})();
