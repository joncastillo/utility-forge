// Progress, saved in the browser.
const KEY = 'utility-forge-v2';
const fresh = () => ({ lessons: {}, stars: {}, best: {}, muted: false, chapter: 0 });

export const state = (() => {
    try {
        return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) };
    } catch {
        return fresh();
    }
})();

const saveListeners = new Set();
// Called after every save (the account sync listens here).
export const onSave = fn => saveListeners.add(fn);

export function save() {
    try {
        localStorage.setItem(KEY, JSON.stringify({ ...state, unlockAll: undefined }));
    } catch {
        // Private windows can refuse storage; progress then lasts for this visit only.
    }
    saveListeners.forEach(fn => fn());
}

export function reset() {
    localStorage.removeItem(KEY);
    Object.assign(state, fresh());
}

export function record(gameId, { score, stars }) {
    const improved = { score: score > (state.best[gameId] || 0), stars: stars > (state.stars[gameId] || 0) };
    state.best[gameId] = Math.max(state.best[gameId] || 0, score);
    state.stars[gameId] = Math.max(state.stars[gameId] || 0, stars);
    save();
    return improved;
}

export const totalStars = () => Object.values(state.stars).reduce((sum, value) => sum + value, 0);

const RANKS = [[0, 'Fresh Pixel'], [4, 'Utility Apprentice'], [10, 'Class Adept'], [18, 'Layout Knight'], [28, 'Style Sorcerer'], [40, 'Tailwind Archmage']];

export function rank() {
    const stars = totalStars();
    let current = RANKS[0];
    let next = null;
    for (const entry of RANKS) {
        if (stars >= entry[0]) current = entry;
        else if (!next) next = entry;
    }
    return { title: current[1], next: next ? { title: next[1], at: next[0] } : null, stars };
}

// A chapter opens when the one before it has its lesson read and a star in every game.
export function chapterCleared(chapter) {
    return !!state.lessons[chapter.id] && chapter.games.every(game => (state.stars[game.id] || 0) >= 1);
}

export function chapterOpen(chapters, index) {
    return index === 0 || chapterCleared(chapters[index - 1]) || !!state.unlockAll;
}
