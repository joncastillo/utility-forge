// The 3D world: islands are CSS planes in one perspective scene. The ground plane is tilted with
// rotateX and turned with rotateZ; sprites turn back by the same angle so they stand up and face you.
window.UF = window.UF || {};

UF.World = (() => {
    const T = 64;
    const STEP_MS = 150;
    const BIOME_DECOR = {
        sand: ['palm', 'rock', 'shell'], grove: ['tree', 'mushroom', 'tree'], steppe: ['cairn', 'grass', 'rock'],
        spire: ['column', 'crystal', 'column'], lagoon: ['coral', 'crystal', 'shell'], cliff: ['quill', 'rock', 'grass'],
        peak: ['easel', 'crystal', 'rock'], sanctum: ['torch', 'column', 'torch'], tide: ['buoy', 'coral', 'shell'],
        forge: ['anvil', 'ember', 'rock']
    };

    const world = document.getElementById('world');
    const camera = document.getElementById('camera');
    const tiles = new Map();
    const bridgeTiles = new Map();
    const altarAt = new Map();
    const altarEls = new Map();
    const islandEls = [];
    const bridgeEls = [];
    const player = { x: 0, y: 0 };
    let playerEl;
    let moving = false;
    let path = [];
    let onArrive = null;
    let camOverride = null;
    let zoomBoost = 1;
    let currentIsland = -1;

    const key = (x, y) => `${x},${y}`;
    const el = (className, parent, style = {}) => {
        const node = document.createElement('div');
        node.className = className;
        Object.assign(node.style, style);
        if (parent) parent.append(node);
        return node;
    };

    function random(seed) {
        return () => {
            seed = (seed + 0x6d2b79f5) | 0;
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function islandComplete(index) {
        return UF.ISLANDS[index].altars.every(altar => UF.state.solved[altar.p]);
    }

    function walkable(x, y) {
        const tile = tiles.get(key(x, y));
        if (tile) return !tile.block;
        const bridge = bridgeTiles.get(key(x, y));
        return bridge !== undefined && islandComplete(bridge);
    }

    function islandAt(x, y) {
        return tiles.get(key(x, y))?.island ?? -1;
    }

    function sprite(type, x, y, island, extraClass = '') {
        const node = el(`sprite ${extraClass}`, world, { left: `${(x + 0.5) * T}px`, top: `${(y + 0.5) * T}px` });
        node.dataset.island = island;
        el('ground-shadow', node);
        const board = el(`bb d-${type}`, node);
        return { node, board };
    }

    function build() {
        world.replaceChildren();
        tiles.clear();
        bridgeTiles.clear();
        altarAt.clear();
        altarEls.clear();
        islandEls.length = 0;
        bridgeEls.length = 0;

        const maxX = Math.max(...UF.ISLANDS.map(island => island.x + island.w));
        const maxY = Math.max(...UF.ISLANDS.map(island => island.y + island.h));
        el('sea', world, { left: `${-14 * T}px`, top: `${-14 * T}px`, width: `${(maxX + 28) * T}px`, height: `${(maxY + 28) * T}px` });

        UF.ISLANDS.forEach((island, index) => {
            const node = el(`island biome-${island.biome}`, world, {
                left: `${island.x * T}px`, top: `${island.y * T}px`, width: `${island.w * T}px`, height: `${island.h * T}px`
            });
            node.style.setProperty('--depth', `${island.depth}px`);
            node.style.setProperty('--under', `${island.depth * 2.4 + 60}px`);
            const top = el('top', node);
            el('side side--front', node);
            el('side side--left', node);
            el('under', node);
            el('label', node).textContent = island.name;
            top.addEventListener('click', event => clickTile(island.x + Math.floor(event.offsetX / T), island.y + Math.floor(event.offsetY / T)));
            islandEls.push(node);
            for (let dy = 0; dy < island.h; dy++) {
                for (let dx = 0; dx < island.w; dx++) tiles.set(key(island.x + dx, island.y + dy), { island: index, block: null });
            }
        });

        UF.ISLANDS.forEach((island, index) => {
            if (!island.exit) return;
            const exit = island.exit;
            const node = el('bridge', world, { left: `${exit.x * T}px`, top: `${exit.y * T}px`, width: `${exit.w * T}px`, height: `${exit.h * T}px` });
            node.classList.toggle('bridge--vertical', exit.h > exit.w);
            const top = el('top', node);
            el('side side--front', node);
            el('side side--left', node);
            top.addEventListener('click', event => clickTile(exit.x + Math.floor(event.offsetX / T), exit.y + Math.floor(event.offsetY / T)));
            bridgeEls[index] = node;
            for (let dy = 0; dy < exit.h; dy++) {
                for (let dx = 0; dx < exit.w; dx++) bridgeTiles.set(key(exit.x + dx, exit.y + dy), index);
            }
        });

        UF.ISLANDS.forEach((island, index) => {
            for (const altar of island.altars) {
                const x = island.x + altar.x;
                const y = island.y + altar.y;
                tiles.get(key(x, y)).block = 'altar';
                altarAt.set(key(x, y), altar.p);
                const { node, board } = sprite('altar', x, y, index, 'altar');
                el('altar-ring', node);
                el('altar-stone', board);
                const rune = el('altar-rune', board);
                rune.textContent = UF.PUZZLE_BY_ID[altar.p].glyph;
                board.title = UF.PUZZLE_BY_ID[altar.p].title;
                board.addEventListener('click', () => UF.Game.goToAltar(altar.p));
                altarEls.set(altar.p, node);
            }
            if (island.landmark) {
                const x = island.x + island.landmark.x;
                const y = island.y + island.landmark.y;
                tiles.get(key(x, y)).block = 'landmark';
                const { node, board } = sprite('forge', x, y, index, 'landmark');
                el('forge-fire', board);
                node.id = 'great-forge';
            }
        });

        placeDecor();
        placeClouds(maxX, maxY);

        playerEl = el('player', world);
        el('ground-shadow', playerEl);
        const board = el('bb pip', playerEl);
        const face = el('pip-face', board);
        el('pip-quill', face);
        el('pip-body', face);
        el('pip-hood', face);
        el('pip-eyes', face);
        refresh(false);
    }

    function placeDecor() {
        const keepFree = new Set();
        const mark = (x, y) => {
            for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) keepFree.add(key(x + dx, y + dy));
        };
        for (const k of bridgeTiles.keys()) {
            const [x, y] = k.split(',').map(Number);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                if (tiles.has(key(x + dx, y + dy))) mark(x + dx, y + dy);
            }
        }
        const start = UF.ISLANDS[0].start;
        mark(start.x, start.y);

        UF.ISLANDS.forEach((island, index) => {
            const rng = random(index * 977 + 13);
            const kinds = BIOME_DECOR[island.biome];
            let count = 0;
            for (let dy = 0; dy < island.h; dy++) {
                for (let dx = 0; dx < island.w; dx++) {
                    const ring = dx === 0 || dy === 0 || dx === island.w - 1 || dy === island.h - 1;
                    const x = island.x + dx;
                    const y = island.y + dy;
                    const tile = tiles.get(key(x, y));
                    if (!ring || tile.block || keepFree.has(key(x, y)) || rng() > 0.45) continue;
                    tile.block = 'decor';
                    sprite(kinds[count++ % kinds.length], x, y, index, 'decor');
                }
            }
        });
    }

    function placeClouds(maxX, maxY) {
        const rng = random(4242);
        for (let index = 0; index < 14; index++) {
            const node = el('cloud', world, {
                left: `${(rng() * (maxX + 10) - 5) * T}px`,
                top: `${(rng() * (maxY + 10) - 5) * T}px`
            });
            node.style.setProperty('--z', `${160 + rng() * 140}px`);
            node.style.setProperty('--s', (0.7 + rng() * 0.8).toFixed(2));
            node.style.animationDelay = `${-rng() * 60}s`;
        }
    }

    function refresh(animate = true) {
        UF.ISLANDS.forEach((island, index) => {
            const solved = island.altars.filter(altar => UF.state.solved[altar.p]).length;
            const gray = solved === island.altars.length ? 0 : 0.9 - 0.7 * (solved / island.altars.length);
            islandEls[index].style.setProperty('--gray', gray.toFixed(2));
            for (const node of world.querySelectorAll(`.sprite[data-island="${index}"]`)) node.style.setProperty('--gray', gray.toFixed(2));
            const bridge = bridgeEls[index];
            if (bridge && islandComplete(index) && !bridge.classList.contains('up')) {
                bridge.classList.toggle('instant', !animate);
                bridge.classList.add('up');
            }
        });
        for (const [id, node] of altarEls) node.classList.toggle('solved', !!UF.state.solved[id]);
        const allDone = UF.PUZZLES.every(puzzle => UF.state.solved[puzzle.id]);
        document.getElementById('great-forge')?.classList.toggle('lit', allDone);
    }

    function setCamera(x, y) {
        world.style.setProperty('--cx', `${-x}px`);
        world.style.setProperty('--cy', `${-y}px`);
    }

    function follow() {
        if (camOverride) setCamera(camOverride.x, camOverride.y);
        else setCamera((player.x + 0.5) * T, (player.y + 0.5) * T);
    }

    function fitZoom() {
        const base = Math.min(window.innerWidth / 1250, window.innerHeight / 780);
        camera.style.setProperty('--zoom', (Math.max(0.5, Math.min(1.25, base)) * zoomBoost).toFixed(3));
    }

    function placePlayer() {
        playerEl.style.transform = `translate3d(${(player.x + 0.5) * T}px, ${(player.y + 0.5) * T}px, 0)`;
    }

    function setPlayer(x, y) {
        player.x = x;
        player.y = y;
        placePlayer();
        follow();
        currentIsland = islandAt(x, y);
    }

    function face(dx, dy) {
        // Screen direction of a grid step, after the ground is turned by --turn.
        const turn = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--turn')) * Math.PI) / 180;
        const screenX = Math.cos(turn) * dx + Math.sin(turn) * dy;
        if (screenX !== 0) playerEl.classList.toggle('flip', screenX < 0);
    }

    function step(dx, dy) {
        if (moving) return false;
        face(dx, dy);
        const nx = player.x + dx;
        const ny = player.y + dy;
        if (!walkable(nx, ny)) {
            playerEl.classList.remove('bump');
            void playerEl.offsetWidth;
            playerEl.classList.add('bump');
            UF.audio.blocked();
            path = [];
            onArrive = null;
            return false;
        }
        moving = true;
        player.x = nx;
        player.y = ny;
        placePlayer();
        follow();
        UF.audio.step();
        setTimeout(() => {
            moving = false;
            afterMove();
        }, STEP_MS);
        return true;
    }

    function afterMove() {
        const island = islandAt(player.x, player.y);
        if (island !== -1 && island !== currentIsland) {
            currentIsland = island;
            UF.Game.onEnterIsland(island);
        }
        UF.state.pos = { ...player };
        UF.saveSoon();
        UF.Game.updatePrompt();
        if (path.length) {
            const [x, y] = path.shift();
            if (!step(x - player.x, y - player.y)) path = [];
        } else if (onArrive) {
            const done = onArrive;
            onArrive = null;
            done();
        }
    }

    function findPath(tx, ty) {
        const start = key(player.x, player.y);
        const goal = key(tx, ty);
        if (start === goal) return [];
        const previous = new Map([[start, null]]);
        const queue = [[player.x, player.y]];
        while (queue.length) {
            const [x, y] = queue.shift();
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const nx = x + dx;
                const ny = y + dy;
                const k = key(nx, ny);
                if (previous.has(k) || !walkable(nx, ny)) continue;
                previous.set(k, key(x, y));
                if (k === goal) {
                    const result = [];
                    for (let at = goal; at !== start; at = previous.get(at)) result.unshift(at.split(',').map(Number));
                    return result;
                }
                queue.push([nx, ny]);
            }
        }
        return null;
    }

    function walkTo(tx, ty, then) {
        const route = findPath(tx, ty);
        if (route === null) {
            UF.audio.blocked();
            return false;
        }
        path = route;
        onArrive = then || null;
        if (!moving) {
            if (path.length) {
                const [x, y] = path.shift();
                step(x - player.x, y - player.y);
            } else if (onArrive) {
                const done = onArrive;
                onArrive = null;
                done();
            }
        }
        return true;
    }

    // Walks next to a blocked tile (an altar), picking the closest free side.
    function walkBeside(tx, ty, then) {
        const options = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]
            .map(([dx, dy]) => [tx + dx, ty + dy])
            .filter(([x, y]) => walkable(x, y))
            .map(([x, y]) => ({ x, y, route: findPath(x, y) }))
            .filter(option => option.route !== null)
            .sort((a, b) => a.route.length - b.route.length);
        if (!options.length) {
            UF.audio.blocked();
            return false;
        }
        return walkTo(options[0].x, options[0].y, then);
    }

    function clickTile(x, y) {
        if (!UF.Game.canWalk()) return;
        const altar = altarAt.get(key(x, y));
        if (altar) return UF.Game.goToAltar(altar);
        if (walkable(x, y)) walkTo(x, y);
        else walkBeside(x, y);
    }

    function nearAltar() {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
            const altar = altarAt.get(key(player.x + dx, player.y + dy));
            if (altar) return altar;
        }
        return null;
    }

    function altarPosition(id) {
        for (const [k, value] of altarAt) {
            if (value === id) {
                const [x, y] = k.split(',').map(Number);
                return { x, y };
            }
        }
        return null;
    }

    function focusOn(x, y, boost) {
        camOverride = x === null ? null : { x, y };
        zoomBoost = boost || 1;
        fitZoom();
        follow();
    }

    function bridgeCenter(index) {
        const exit = UF.ISLANDS[index].exit;
        return exit ? { x: (exit.x + exit.w / 2) * T, y: (exit.y + exit.h / 2) * T } : null;
    }

    function cancelPath() {
        path = [];
        onArrive = null;
    }

    window.addEventListener('resize', fitZoom);

    return {
        T, build, refresh, step, walkTo, walkBeside, setPlayer, follow, fitZoom, focusOn, bridgeCenter, cancelPath,
        nearAltar, altarPosition, islandAt, walkable, islandComplete, findPath,
        get player() { return { ...player }; },
        get moving() { return moving; },
        get island() { return currentIsland; },
        get bridges() { return bridgeEls; }
    };
})();
