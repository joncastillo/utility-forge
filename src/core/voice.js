// The narrator (lessons and library articles) comes in two voices, recorded separately: the female voice under
// the plain line id, the male voice under the same id ending -male. The player's choice is kept in the browser.
const KEY = 'dojo-narrator';

export const narratorVoice = {
    get male() {
        try {
            return localStorage.getItem(KEY) === 'male';
        } catch {
            return false;
        }
    },
    toggle() {
        const next = !this.male;
        try {
            localStorage.setItem(KEY, next ? 'male' : 'female');
        } catch {
            // Storage can be refused; the default voice stays.
        }
        return next;
    },
    // The recording for a line in the chosen voice. A line not yet recorded in the male voice falls back to the female one.
    file(index, id) {
        return (this.male && index?.[`${id}-male`]) || index?.[id] || null;
    },
    // What the choice button shows and says.
    get label() {
        return this.male ? 'M' : 'F';
    },
    get aria() {
        return this.male ? 'Narrator: male voice. Switch to the female voice' : 'Narrator: female voice. Switch to the male voice';
    }
};
