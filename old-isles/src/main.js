// Game state, saving, input, and the story beats.
window.UF = window.UF || {};

(() => {
    const $ = id => document.getElementById(id);
    const SAVE_KEY = 'unstyled-isles-v1';
    const fresh = () => ({ solved: {}, inputs: {}, codex: {}, pos: null, visited: {}, muted: false, started: false });

    UF.state = (() => {
        try {
            return { ...fresh(), ...JSON.parse(localStorage.getItem(SAVE_KEY)) };
        } catch {
            return fresh();
        }
    })();

    UF.save = () => {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(UF.state));
        } catch {
            // Private windows can refuse storage; the game still works for this visit.
        }
    };
    let saveTimer = 0;
    UF.saveSoon = () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(UF.save, 500);
    };

    UF.discover = (key, puzzleId, token = key, css = '') => {
        if (UF.state.codex[key] || !UF.CODEX_BY_KEY[key]) return;
        UF.state.codex[key] = { from: puzzleId, token, css };
        UF.saveSoon();
        UF.audio.discover();
        UF.ui.toast(`<span class="toast-kicker">Rune discovered</span><code>${UF.ui.escapeHtml(key)}</code>`, 'rune');
        UF.ui.updateHud();
        if (!$('codex').hidden) UF.ui.renderCodex();
    };

    const autotest = new URLSearchParams(location.search).has('autotest');
    const held = [];
    const DIRECTIONS = {
        ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0]
    };

    const overlayOpen = () => !$('title').hidden || UF.Panel.isOpen || !$('codex').hidden || !$('menu').hidden || !$('ending').hidden;

    UF.Game = {
        canWalk: () => !overlayOpen() && !UF.ui.talking,

        onEnterIsland(index) {
            UF.ui.updateHud();
            if (UF.state.visited[index]) return;
            UF.state.visited[index] = true;
            UF.save();
            if (!autotest) UF.ui.say(UF.ISLANDS[index].intro);
        },

        updatePrompt() {
            const altar = UF.World.nearAltar();
            const prompt = $('prompt');
            if (!altar || overlayOpen() || UF.ui.talking) {
                prompt.hidden = true;
                return;
            }
            const puzzle = UF.PUZZLE_BY_ID[altar];
            prompt.innerHTML = `<kbd>E</kbd> Inspect <b>${UF.ui.escapeHtml(puzzle.title)}</b>${UF.state.solved[altar] ? ' <span class="restored">restored</span>' : ''}`;
            prompt.hidden = false;
        },

        goToAltar(id) {
            if (!UF.Game.canWalk()) return;
            const at = UF.World.altarPosition(id);
            const near = UF.World.nearAltar();
            if (near === id) return UF.Game.openAltar(id);
            UF.World.walkBeside(at.x, at.y, () => UF.Game.openAltar(id));
        },

        openAltar(id) {
            const at = UF.World.altarPosition(id);
            UF.World.cancelPath();
            UF.World.focusOn((at.x + 0.5) * UF.World.T, (at.y + 0.5) * UF.World.T, 1.35);
            $('prompt').hidden = true;
            UF.audio.open();
            UF.Panel.open(id);
        },

        onPanelClosed(id, newlySolved) {
            UF.World.focusOn(null);
            UF.audio.close();
            UF.ui.updateHud();
            const island = UF.PUZZLE_BY_ID[id].island;
            if (newlySolved && UF.World.islandComplete(island)) {
                if (UF.PUZZLES.every(puzzle => UF.state.solved[puzzle.id])) finale();
                else raiseBridge(island);
            }
            UF.Game.updatePrompt();
        }
    };

    function raiseBridge(index) {
        const center = UF.World.bridgeCenter(index);
        if (!center) return;
        UF.World.focusOn(center.x, center.y, 1.1);
        setTimeout(() => {
            UF.World.refresh(true);
            UF.audio.bridge();
        }, 450);
        setTimeout(() => {
            UF.World.focusOn(null);
            UF.ui.say([`The isle is styled again! A bridge rises toward ${UF.ISLANDS[index + 1].name}.`]);
        }, 2300);
    }

    function finale() {
        UF.World.refresh(true);
        UF.audio.fanfare();
        UF.ui.fireworks(9);
        UF.ui.say(UF.ENDING, () => {
            $('ending-runes').textContent = `${Object.keys(UF.state.codex).length} of ${UF.CODEX.length}`;
            $('ending').hidden = false;
        });
    }

    function interact() {
        const altar = UF.World.nearAltar();
        if (altar) UF.Game.openAltar(altar);
    }

    function toggleSound() {
        UF.state.muted = !UF.state.muted;
        UF.audio.setMuted(UF.state.muted);
        $('btn-sound').classList.toggle('off', UF.state.muted);
        $('btn-sound').querySelector('span').textContent = UF.state.muted ? 'Sound off' : 'Sound on';
        UF.save();
    }

    function begin() {
        $('title').hidden = true;
        $('hud').hidden = false;
        document.body.classList.add('playing');
        UF.audio.setMuted(UF.state.muted);
        UF.World.fitZoom();
        UF.ui.updateHud();
        if (!UF.state.started) {
            UF.state.started = true;
            UF.save();
            UF.ui.say([
                'Long ago, the stylesmiths gave every isle its look with little runes called utility classes.',
                'Then the Preflight Fog rolled in and reset everything to plain, unstyled grey.'
            ], () => UF.Game.onEnterIsland(0));
        }
        UF.Game.updatePrompt();
    }

    // ----- Input -----
    document.addEventListener('keydown', event => {
        const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
        if (event.key === 'Escape') {
            if (UF.Panel.isOpen) return UF.Panel.close();
            if (!$('codex').hidden) return UF.ui.closeCodex();
            if (!$('menu').hidden) return ($('menu').hidden = true);
            if (!$('ending').hidden) return ($('ending').hidden = true);
        }
        if (typing) return;
        if (!$('title').hidden) {
            if (event.key === 'Enter') ($('btn-continue').hidden ? $('btn-begin') : $('btn-continue')).click();
            return;
        }
        if (UF.ui.talking) {
            if (['Space', 'Enter', 'KeyE'].includes(event.code)) {
                event.preventDefault();
                UF.ui.advance();
                UF.Game.updatePrompt();
            }
            return;
        }
        if (event.code === 'KeyC' && !UF.Panel.isOpen) {
            return $('codex').hidden ? UF.ui.openCodex() : UF.ui.closeCodex();
        }
        if (event.code === 'KeyM') return toggleSound();
        if (overlayOpen()) return;
        if (['KeyE', 'Enter', 'Space'].includes(event.code)) {
            event.preventDefault();
            return interact();
        }
        const direction = DIRECTIONS[event.code];
        if (direction) {
            event.preventDefault();
            UF.World.cancelPath();
            if (!held.includes(event.code)) held.push(event.code);
        }
    });

    document.addEventListener('keyup', event => {
        const index = held.indexOf(event.code);
        if (index !== -1) held.splice(index, 1);
    });
    window.addEventListener('blur', () => (held.length = 0));

    setInterval(() => {
        if (!held.length || UF.World.moving || !UF.Game.canWalk()) return;
        const [dx, dy] = DIRECTIONS[held[held.length - 1]];
        UF.World.step(dx, dy);
    }, 30);

    $('btn-begin').addEventListener('click', () => {
        if (UF.state.started && !confirm('Start a new journey? Your progress on the isles will be erased.')) return;
        if (UF.state.started) {
            Object.assign(UF.state, fresh(), { muted: UF.state.muted });
            UF.save();
            location.reload();
            return;
        }
        begin();
    });
    $('btn-continue').addEventListener('click', begin);
    $('btn-codex').addEventListener('click', () => UF.ui.openCodex());
    $('btn-sound').addEventListener('click', toggleSound);
    $('btn-menu').addEventListener('click', () => ($('menu').hidden = false));
    $('menu-resume').addEventListener('click', () => ($('menu').hidden = true));
    $('menu-reset').addEventListener('click', () => {
        if (!confirm('Erase all progress and start over?')) return;
        localStorage.removeItem(SAVE_KEY);
        location.reload();
    });
    $('ending-close').addEventListener('click', () => ($('ending').hidden = true));
    $('menu').addEventListener('click', event => {
        if (event.target.id === 'menu') $('menu').hidden = true;
    });

    // ----- Start -----
    UF.World.build();
    const start = UF.ISLANDS[0].start;
    const saved = UF.state.pos;
    if (saved && UF.World.walkable(saved.x, saved.y)) UF.World.setPlayer(saved.x, saved.y);
    else UF.World.setPlayer(start.x, start.y);
    UF.World.fitZoom();
    $('btn-continue').hidden = !UF.state.started;
    $('btn-begin').textContent = UF.state.started ? 'New journey' : 'Begin the journey';
    $('btn-sound').classList.toggle('off', UF.state.muted);
    $('btn-sound').querySelector('span').textContent = UF.state.muted ? 'Sound off' : 'Sound on';
    requestAnimationFrame(() => document.body.classList.add('ready'));

    if (autotest) runAutotest();
    else if (new URLSearchParams(location.search).has('view')) showView();

    // For screenshots: ?view=world|codex|altar:<id>, with &solved=<islands> to restore the first isles.
    function showView() {
        const params = new URLSearchParams(location.search);
        const solvedIslands = Number(params.get('solved')) || 0;
        UF.save = () => {};
        UF.state = { ...fresh(), started: true, muted: true, visited: { 0: true } };
        UF.ISLANDS.slice(0, solvedIslands).forEach((island, index) => {
            UF.state.visited[index] = true;
            for (const altar of island.altars) UF.state.solved[altar.p] = true;
        });
        for (const puzzle of UF.PUZZLES.filter(puzzle => UF.state.solved[puzzle.id])) {
            for (const key of puzzle.runes) UF.state.codex[key] = { from: puzzle.id, token: key, css: '' };
        }
        UF.World.refresh(false);
        const near = UF.ISLANDS[solvedIslands] || UF.ISLANDS[0];
        UF.World.setPlayer(near.x + (near.start?.x ?? 1), near.y + (near.start?.y ?? 2));
        begin();
        const view = params.get('view');
        if (view.startsWith('altar:')) {
            UF.Game.openAltar(view.slice(6));
            setTimeout(async () => {
                if (params.has('solve')) await UF.Panel.applySolution();
                if (params.has('xray')) document.getElementById('btn-xray').click();
                document.querySelector('.rune-input')?.focus();
            }, 2500);
        }
        if (view === 'codex') UF.ui.openCodex(UF.CODEX[3].k);
        if (params.has('say')) UF.ui.say(UF.ISLANDS[solvedIslands].intro);
    }

    // ----- Self-test: ?autotest solves every altar with its reference solution -----
    async function runAutotest() {
        UF.state = fresh();
        UF.state.muted = true;
        UF.audio.setMuted(true);
        UF.save = () => {};
        $('title').hidden = true;
        const report = [];
        const waitFor = async (check, ms) => {
            for (let elapsed = 0; elapsed < ms; elapsed += 100) {
                if (check()) return true;
                await UF.wait(100);
            }
            return check();
        };

        // Focus can be driven from script; hover and clicks on the lever need a real pointer.
        const interactiveDriven = goal => !/hover|Hover|lever/.test(goal.text);
        const covered = new Set(UF.PUZZLES.flatMap(puzzle => puzzle.runes));
        const missing = UF.CODEX.filter(entry => !covered.has(entry.k)).map(entry => entry.k);
        const unknown = [...covered].filter(key => !UF.CODEX_BY_KEY[key]);
        report.push(`coverage missing=[${missing}] unknown=[${unknown}]`);

        const only = new URLSearchParams(location.search).get('autotest');
        const chosen = only ? UF.PUZZLES.filter(puzzle => only.split(',').includes(puzzle.id)) : UF.PUZZLES;
        for (const puzzle of chosen) {
            for (let index = 0; index < puzzle.island; index++) {
                for (const altar of UF.ISLANDS[index].altars) UF.state.solved[altar.p] = true;
            }
            UF.World.refresh(false);
            const at = UF.World.altarPosition(puzzle.id);
            const start = UF.ISLANDS[0].start;
            UF.World.setPlayer(start.x, start.y);
            const reachable = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => UF.World.walkable(at.x + dx, at.y + dy) && UF.World.findPath(at.x + dx, at.y + dy) !== null);

            UF.Panel.open(puzzle.id);
            await waitFor(() => document.getElementById('scry-scale').querySelector('iframe')?.contentDocument?.getElementById('scene')?.children.length, 8000);
            await UF.wait(1200);
            const plain = puzzle.goals.map((goal, index) => !goal.interactive && UF.Panel.results[index]);
            const initiallySolved = puzzle.goals.some(goal => !goal.interactive) && puzzle.goals.every((goal, index) => goal.interactive || plain[index]);
            const pouchNote = await solveWithPouch(puzzle);
            await UF.wait(400);
            // Interactive goals: focus and blur every control in the scene the way a keyboard user would.
            const hasInteractive = puzzle.goals.some(goal => goal.interactive);
            if (hasInteractive) {
                for (const control of UF.Panel.scene.doc.querySelectorAll('[data-t]')) {
                    control.focus();
                    await UF.wait(400);
                    control.blur();
                    await UF.wait(400);
                }
            }
            const counts = goal => goal.interactive ? interactiveDriven(goal) : true;
            const solved = await waitFor(() => puzzle.goals.every((goal, index) => !counts(goal) || UF.Panel.results[index]), 6000);
            const failed = puzzle.goals.map((goal, index) => (counts(goal) && !UF.Panel.results[index] ? index : null)).filter(index => index !== null);
            const ok = solved && !initiallySolved && reachable && !pouchNote;
            report.push(`${ok ? 'PASS' : 'FAIL'} ${puzzle.id}${solved ? '' : ` failed=[${failed}]`}${initiallySolved ? ' initially-solved' : ''}${reachable ? '' : ' unreachable'}${pouchNote}`);
            UF.Panel.close();
            await UF.wait(150);
        }
        // Solves an altar the way a player would: clicking the pouch chips.
        async function solveWithPouch(puzzle) {
            const chips = [...document.querySelectorAll('#pouch-chips .pouch-chip')];
            const textOf = chip => chip.querySelector('code').textContent;
            const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            if (puzzle.css !== undefined) {
                const css = puzzle.solution.css;
                const right = chips.filter(chip => {
                    const item = textOf(chip);
                    const wrap = item.match(/^(@layer \w+) \{/);
                    return wrap ? css.startsWith(wrap[1]) : new RegExp(`(^|\\s)${escape(item)}(?=[\\s;]|$)`).test(css);
                });
                if (!right.length) return ' pouch-empty';
                for (const chip of right) {
                    chip.click();
                    await UF.wait(60);
                }
                return '';
            }
            const scene = UF.Panel.scene;
            const probe = scene.doc.createElement('div');
            probe.className = chips.map(textOf).join(' ');
            scene.doc.getElementById('__probes').append(probe);
            await UF.wait(500);
            const broken = chips.map(textOf).filter(token => !UF.findRule(scene, token));
            const missing = [];
            for (const [target, text] of Object.entries(puzzle.solution)) {
                const input = document.querySelector(`#targets input[data-target="${target}"]`);
                input.focus();
                input.value = '';
                input.dispatchEvent(new Event('input', { bubbles: true }));
                for (const token of text.split(/\s+/).filter(Boolean)) {
                    const chip = [...document.querySelectorAll('#pouch-chips .pouch-chip')].find(other => textOf(other) === token);
                    if (!chip) {
                        missing.push(token);
                        continue;
                    }
                    chip.click();
                    await UF.wait(40);
                }
            }
            return `${broken.length ? ` decoys-not-compiled=[${broken}]` : ''}${missing.length ? ` not-in-pouch=[${missing}]` : ''}`;
        }

        const out = document.createElement('pre');
        out.id = 'autotest';
        out.textContent = report.join('\n');
        document.body.append(out);
        document.title = `AUTOTEST ${report.filter(line => line.startsWith('PASS')).length}/${chosen.length}`;
    }
})();
