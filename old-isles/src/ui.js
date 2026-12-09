// Dialog, toasts, particles, the HUD and the codex.
window.UF = window.UF || {};

UF.ui = (() => {
    const $ = id => document.getElementById(id);
    const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

    // ----- Tilly's dialog -----
    let lines = [];
    let lineIndex = 0;
    let typing = null;
    let onDone = null;

    function say(newLines, done) {
        lines = newLines;
        lineIndex = 0;
        onDone = done || null;
        $('dialog').hidden = false;
        typeLine();
    }

    function typeLine() {
        const text = lines[lineIndex];
        const target = $('dialog-text');
        target.textContent = '';
        let shown = 0;
        clearInterval(typing);
        typing = setInterval(() => {
            shown += 2;
            target.textContent = text.slice(0, shown);
            if (shown % 6 === 0) UF.audio.talk();
            if (shown >= text.length) {
                clearInterval(typing);
                typing = null;
            }
        }, 22);
    }

    function advance() {
        if ($('dialog').hidden) return false;
        if (typing) {
            clearInterval(typing);
            typing = null;
            $('dialog-text').textContent = lines[lineIndex];
            return true;
        }
        lineIndex++;
        if (lineIndex < lines.length) {
            typeLine();
        } else {
            $('dialog').hidden = true;
            const done = onDone;
            onDone = null;
            done?.();
        }
        return true;
    }

    $('dialog').addEventListener('click', advance);

    // ----- Toasts and particles -----
    function toast(html, kind = '') {
        const node = document.createElement('div');
        node.className = `toast ${kind}`;
        node.innerHTML = html;
        $('toasts').append(node);
        while ($('toasts').children.length > 4) $('toasts').firstElementChild.remove();
        setTimeout(() => node.classList.add('out'), 3200);
        setTimeout(() => node.remove(), 3700);
    }

    function burst(x, y, count = 28, colors = ['#fbbf24', '#7dd3fc', '#f472b6', '#a3e635', '#fff']) {
        for (let index = 0; index < count; index++) {
            const spark = document.createElement('i');
            spark.className = 'spark';
            const angle = Math.random() * Math.PI * 2;
            const distance = 60 + Math.random() * 160;
            spark.style.left = `${x}px`;
            spark.style.top = `${y}px`;
            spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
            spark.style.setProperty('--dy', `${Math.sin(angle) * distance - 40}px`);
            spark.style.setProperty('--c', colors[index % colors.length]);
            spark.style.animationDelay = `${Math.random() * 120}ms`;
            $('fx').append(spark);
            setTimeout(() => spark.remove(), 1500);
        }
    }

    function fireworks(rounds = 6) {
        for (let index = 0; index < rounds; index++) {
            setTimeout(() => burst(window.innerWidth * (0.2 + Math.random() * 0.6), window.innerHeight * (0.15 + Math.random() * 0.4), 40), index * 380);
        }
    }

    // ----- HUD -----
    function updateHud() {
        const index = Math.max(0, UF.World.island);
        const island = UF.ISLANDS[index];
        $('hud-island').textContent = island.name;
        $('hud-topic').textContent = `Isle ${index + 1} of ${UF.ISLANDS.length} · ${island.topic}`;
        $('hud-dots').innerHTML = island.altars.map(altar => {
            const puzzle = UF.PUZZLE_BY_ID[altar.p];
            return `<span class="dot ${UF.state.solved[altar.p] ? 'done' : ''}" title="${escapeHtml(puzzle.title)}"></span>`;
        }).join('');
        const solved = UF.PUZZLES.filter(puzzle => UF.state.solved[puzzle.id]).length;
        const runes = Object.keys(UF.state.codex).length;
        $('hud-altars').innerHTML = `<b>${solved}</b>/${UF.PUZZLES.length} altars`;
        $('hud-runes').innerHTML = `<b>${runes}</b>/${UF.CODEX.length} runes`;
    }

    // ----- Codex -----
    let selected = null;

    function openCodex(focusKey) {
        $('codex').hidden = false;
        $('codex-search').value = '';
        selected = focusKey || selected;
        renderCodex();
        setTimeout(() => $('codex-search').focus(), 30);
    }

    function closeCodex() {
        $('codex').hidden = true;
    }

    function renderCodex() {
        const query = $('codex-search').value.trim().toLowerCase();
        const found = Object.keys(UF.state.codex).length;
        $('codex-progress').innerHTML = `<b>${found}</b> of ${UF.CODEX.length} runes discovered<span class="bar"><i style="width:${(found / UF.CODEX.length) * 100}%"></i></span>`;
        $('codex-list').innerHTML = UF.CODEX_GROUPS.map(group => {
            const entries = UF.CODEX.filter(entry => entry.g === group && (!query || entry.k.toLowerCase().includes(query) || entry.d.toLowerCase().includes(query)));
            if (!entries.length) return '';
            return `<section><h3>${escapeHtml(group)}</h3><div class="codex-chips">${entries.map(entry => {
                const known = !!UF.state.codex[entry.k];
                return `<button type="button" class="codex-chip ${known ? 'known' : ''} ${selected === entry.k ? 'selected' : ''}" data-key="${escapeHtml(entry.k)}">${known ? escapeHtml(entry.k) : '???'}</button>`;
            }).join('')}</div></section>`;
        }).join('') || '<p class="codex-empty">No rune matches that search.</p>';
        renderDetail();
    }

    function renderDetail() {
        const entry = selected && UF.CODEX_BY_KEY[selected];
        if (!entry) {
            $('codex-detail').innerHTML = '<p class="codex-hint">Pick a rune to read about it. Runes you have not found yet show as ???, with a clue to where they are.</p>';
            return;
        }
        const record = UF.state.codex[entry.k];
        const altar = UF.PUZZLES.find(puzzle => puzzle.runes.includes(entry.k));
        const where = altar ? `${escapeHtml(altar.title)}, on ${escapeHtml(UF.ISLANDS[altar.island].name)}` : 'somewhere on the isles';
        if (!record) {
            $('codex-detail').innerHTML = `<p class="codex-group">${escapeHtml(entry.g)}</p><h3 class="codex-name">???</h3><p>Not discovered yet. Look for it at <b>${where}</b>.</p>`;
            return;
        }
        $('codex-detail').innerHTML = `<p class="codex-group">${escapeHtml(entry.g)}</p><h3 class="codex-name">${escapeHtml(entry.k)}</h3>
            <p>${escapeHtml(entry.d)}</p>
            ${record.css ? `<p class="codex-label">What Tailwind wrote${record.token && record.token !== entry.k ? ` for <code>${escapeHtml(record.token)}</code>` : ''}</p><pre class="css">${escapeHtml(record.css)}</pre>` : ''}
            <p class="codex-where">Taught at ${where}.</p>`;
    }

    $('codex-list').addEventListener('click', event => {
        const chip = event.target.closest('[data-key]');
        if (!chip) return;
        selected = chip.dataset.key;
        renderCodex();
    });
    $('codex-search').addEventListener('input', renderCodex);
    $('codex-close').addEventListener('click', closeCodex);
    $('codex').addEventListener('click', event => {
        if (event.target.id === 'codex') closeCodex();
    });

    return { say, advance, toast, burst, fireworks, updateHud, openCodex, closeCodex, renderCodex, escapeHtml, get talking() { return !$('dialog').hidden; } };
})();
