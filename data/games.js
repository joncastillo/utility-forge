// No kind of game twice in the whole course: the owner's rule. A chapter has one game, sometimes a second one. The key is the chapter id in data/course.js.
// Each entry: id (progress is saved under it), type (a module in src/games, described in src/games/registry.js),
// title, and whatever settings that game reads.
const ALL = {
    basics: [{ id: 'inv-basics', type: 'invaders', title: 'Class Invaders', pack: 'basics' }],
    color: [{ id: 'patch-job', type: 'patchjob', title: 'Patch Job' }, { id: 'gate-glider', type: 'glide', title: 'Gate Glider' }],
    spacing: [{ id: 'redline', type: 'redline', title: 'Redline' }, { id: 'class-barber', type: 'pluck', title: 'Class Barber' }],
    sizing: [{ id: 'tape-measure', type: 'tapemeasure', title: 'Tape Measure' }],
    type: [{ id: 'neon-match', type: 'match', title: 'Neon Match' }, { id: 'spot-the-diff', type: 'diff', title: 'Spot the Diff' }],
    boxes: [{ id: 'mock-cards', type: 'mockup', title: 'Mockup Rush', levels: ['card-profile', 'card-alert', 'card-ticket'] }],
    layout: [{ id: 'box-sorter', type: 'sorter', title: 'Box Sorter' }, { id: 'bug-surgery', type: 'surgery', title: 'Bug Surgery' }],
    flex: [{ id: 'dash-full', type: 'flexdash', title: 'Flex Dash', groups: { justify: [0, 1, 2, 3], items: [0, 1, 2], direction: [0, 1, 2, 3] }, stars: [6, 12, 20], startTime: 8 }, { id: 'yamaboko-parade', type: 'parade', title: 'Gion Parade' }],
    grid: [{ id: 'sniper-6', type: 'gridsniper', title: 'Grid Sniper', cols: 6, rows: 4, mode: 'ghost', time: 75, maxSpan: 4, stars: [5, 9, 13] }, { id: 'bento-box', type: 'bento', title: 'Bento Box' }],
    position: [{ id: 'layer-stack', type: 'layerstack', title: 'Layer Stack' }, { id: 'pin-the-daruma', type: 'pin', title: 'Pin the Daruma' }],
    states: [{ id: 'chain-forge', type: 'chain', title: 'Chain Forge' }, { id: 'boss-walks-in', type: 'bows', title: 'Boss Walks In' }],
    responsive: [{ id: 'viewport-pilot', type: 'viewport', title: 'Viewport Pilot' }, { id: 'manekis-menu', type: 'screens', title: 'Maneki\'s Menu' }],
    effects: [{ id: 'effect-detective', type: 'detective', title: 'Effect Detective' }],
    a11y: [{ id: 'contrast-duel', type: 'contrast', title: 'Contrast Duel' }],
    custom: [{ id: 'swipe-verdict', type: 'swipe', title: 'Swipe Verdict' }],
    capstone: [{ id: 'neon-noir', type: 'adventure', title: 'Neon Noir', episodes: ['dead-sign', 'missing-planks', 'market-grid', 'tower-keypad', 'neon-forge'] }]
};

// Kinds of game whose module has shipped. A chapter whose game is not ready yet opens from its lesson alone.
const READY = new Set(['screens', 'pin', 'bento', 'bows', 'parade', 'adventure', 'diff', 'glide', 'surgery', 'pluck', 'viewport', 'detective', 'contrast', 'swipe', 'sorter', 'layerstack', 'chain', 'patchjob', 'tapemeasure', 'match', 'invaders', 'redline', 'mockup', 'flexdash', 'gridsniper']);
// ?view=game&id=... (used while building a game) and ?allgames see everything.
const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
const all = params.has('allgames') || params.get('view') === 'game';
export const GAMES = Object.fromEntries(Object.entries(ALL).map(([chapter, games]) => [chapter, games.filter(game => all || READY.has(game.type))]));
