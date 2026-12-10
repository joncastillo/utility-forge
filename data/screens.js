// Maneki's Menu: one menu, three screens. Each round shows the menu's classes and three screen widths; the player
// says how many dishes sit in the TOP ROW on each screen. The answer is read from three real iframes at those widths.
// box: classes on the list. n: dishes. each: classes on every dish. items: { index: classes } for single dishes.
// screens: the three widths in px. why: shown after the call.
export const DISHES = ['&#127836;', '&#127843;', '&#127857;', '&#127844;', '&#127833;', '&#127841;'];

export const ROUNDS = [
    { box: 'grid grid-cols-1 md:grid-cols-3', n: 6, screens: [390, 768, 1280], time: 22,
        why: 'No prefix means every width. md: adds to it from 768px up, so the phone keeps one column and the other two get three.' },
    { box: 'grid grid-cols-2 lg:grid-cols-4', n: 6, screens: [390, 768, 1280], time: 20,
        why: 'lg: starts at 1024px. A 768px tablet is below it and still gets the unprefixed two columns.' },
    { box: 'flex flex-col sm:flex-row', n: 3, each: 'w-20', screens: [390, 640, 1024], time: 20,
        why: 'flex-col stacks them, one per row. sm: starts at exactly 640px, and from there it is a row of three.' },
    { box: 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6', n: 6, screens: [390, 1024, 1280], time: 20,
        why: 'Each prefix holds until a bigger one takes over: sm: still rules at 1024px, and xl: starts at exactly 1280px.' },
    { box: 'grid grid-cols-4 max-md:grid-cols-2', n: 6, screens: [390, 767, 768], time: 20,
        why: 'max-md: is everything BELOW 768px. At 767px it still applies; at 768px it stops and the four columns come back.' },
    { box: 'flex', n: 4, each: 'w-16', items: { 2: 'hidden lg:block', 3: 'md:hidden' }, screens: [390, 768, 1024], time: 24,
        why: 'Dish 3 is hidden until lg. Dish 4 disappears from md up. Phone: 1, 2, 4. Tablet: 1, 2. Laptop: 1, 2, 3.' },
    { box: 'grid grid-cols-1 md:max-lg:grid-cols-3', n: 6, screens: [390, 800, 1280], time: 22,
        why: 'md:max-lg: is a range: from 768px up to just under 1024px. Outside it, on both sides, the single column is back.' },
    { box: 'grid grid-cols-2 min-[900px]:grid-cols-5', n: 6, screens: [768, 900, 1280], time: 20,
        why: 'min-[900px]: is a one-off breakpoint. It starts at exactly 900px, whatever the named ones are.' },
    { box: 'grid grid-cols-4', n: 5, items: { 0: 'col-span-4 md:col-span-2 lg:col-span-1' }, screens: [390, 768, 1024], time: 24,
        why: 'The grid never changes; the first dish does. It takes all four columns, then two (leaving room for two more), then one.' },
    { box: 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-3', n: 6, items: { 0: 'sm:col-span-2 lg:col-span-3', 1: 'max-sm:hidden' }, screens: [390, 640, 1024], time: 28,
        why: 'Phone: two columns, dish 2 hidden, so dishes 1 and 3. At 640px: four columns, dish 1 takes two, then 2 and 3. At 1024px: dish 1 spans all three.' }
];

export const QUIPS = {
    right: ['Chef Maneki waves at all three screens.', 'The menu fits. The cat is pleased.', 'Three screens, zero complaints.'],
    wrong: ['A customer is scrolling sideways. Chef Maneki can hear it.', 'The ramen fell off the edge of the tablet.', 'The laptop is showing one lonely dumpling.']
};
