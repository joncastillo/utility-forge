// No kind of game twice in the whole course: the owner's rule. A chapter has one game, sometimes a second one. The key is the chapter id in data/course.js.
// Each entry: id (progress is saved under it), type (a module in src/games, described in src/games/registry.js),
// title, and whatever settings that game reads.
const ALL = {
    basics: [{ id: 'inv-basics', type: 'invaders', title: 'Class Invaders', pack: 'basics' }],
    color: [{ id: 'shade-hunter', type: 'shadehunter', title: 'Shade Hunter' }, { id: 'gate-glider', type: 'glide', title: 'Gate Glider' }],
    spacing: [{ id: 'stop-spacing', type: 'stopper', title: 'Scale Stopper', kinds: ['width', 'padding', 'gap', 'margin'], stars: [1400, 2100, 2800] }, { id: 'class-barber', type: 'pluck', title: 'Class Barber' }],
    sizing: [{ id: 'tape-measure', type: 'tapemeasure', title: 'Tape Measure' }],
    type: [{ id: 'neon-match', type: 'match', title: 'Neon Match' }, { id: 'neon-sling', type: 'sling', title: 'Neon Sling' }],
    boxes: [{ id: 'mock-cards', type: 'mockup', title: 'Mockup Rush', levels: ['card-profile', 'card-alert', 'card-ticket'] }],
    layout: [{ id: 'box-sorter', type: 'sorter', title: 'Box Sorter' }, { id: 'bug-surgery', type: 'surgery', title: 'Bug Surgery' }],
    flex: [{ id: 'dash-full', type: 'flexdash', title: 'Flex Dash', groups: { justify: [0, 1, 2, 3], items: [0, 1, 2], direction: [0, 1, 2, 3] }, stars: [6, 12, 20], startTime: 8 }],
    grid: [{ id: 'sniper-6', type: 'gridsniper', title: 'Grid Sniper', cols: 6, rows: 4, mode: 'ghost', time: 75, maxSpan: 4, stars: [5, 9, 13] }],
    position: [{ id: 'layer-stack', type: 'layerstack', title: 'Layer Stack' }],
    states: [{ id: 'chain-forge', type: 'chain', title: 'Chain Forge' }],
    responsive: [{ id: 'viewport-pilot', type: 'viewport', title: 'Viewport Pilot' }],
    effects: [{ id: 'effect-detective', type: 'detective', title: 'Effect Detective' }],
    a11y: [{ id: 'contrast-duel', type: 'contrast', title: 'Contrast Duel' }],
    custom: [{ id: 'swipe-verdict', type: 'swipe', title: 'Swipe Verdict' }],
    capstone: [{ id: 'neon-noir', type: 'adventure', title: 'Neon Noir', episodes: ['dead-sign', 'missing-planks', 'market-grid', 'tower-keypad', 'neon-forge'] }]
};

// Kinds of game whose module has shipped. A chapter whose game is not ready yet opens from its lesson alone.
const READY = new Set(['adventure', 'sling', 'glide', 'surgery', 'pluck', 'viewport', 'detective', 'contrast', 'swipe', 'sorter', 'layerstack', 'chain', 'shadehunter', 'tapemeasure', 'match', 'invaders', 'stopper', 'mockup', 'flexdash', 'gridsniper']);
// ?view=game&id=... (used while building a game) and ?allgames see everything.
const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const all = params.has('allgames') || params.get('view') === 'game';
export const GAMES = Object.fromEntries(Object.entries(ALL).map(([chapter, games]) => [chapter, games.filter(game => all || READY.has(game.type))]));
