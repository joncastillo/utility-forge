// Bento Box: the orders. A bento is a real CSS grid; the dishes go in one at a time, in this order, each with the
// classes the chef calls. The player draws the cells a dish will cover before it lands.
// cols / rows: the box (grid-cols-N grid-rows-N). dishes: [emoji, name, classes, tip]. '' means no class at all.
// tip: the rule behind where it lands, shown after the call.
export const BENTOS = [
    {
        name: 'Salmon set', cols: 3, rows: 2, time: 16,
        dishes: [
            ['&#127834;', 'Rice', 'col-span-2', 'col-span-2 makes the dish two columns wide. It starts at the first free cell.'],
            ['&#127843;', 'Salmon', '', 'No class: one cell, the next free one in the row.'],
            ['&#127859;', 'Tamago', 'col-span-3', 'Three columns is the whole width, and row one is full, so it takes row two.']
        ]
    },
    {
        name: 'Tempura set', cols: 4, rows: 2, time: 16,
        dishes: [
            ['&#127844;', 'Tempura', 'col-span-2 row-span-2', 'Two columns wide and two rows tall: a square of four cells.'],
            ['&#127834;', 'Rice', 'col-span-2', 'It fills the two cells left in row one, beside the tempura.'],
            ['&#129375;', 'Gyoza', '', 'Row two starts under the rice: the tempura already holds columns 1 and 2.'],
            ['&#129362;', 'Pickles', 'col-start-4', 'col-start-4 pins the dish to column 4.']
        ]
    },
    {
        name: 'Sushi set', cols: 4, rows: 3, time: 18,
        dishes: [
            ['&#127843;', 'Sushi', 'col-start-2 col-span-2', 'It starts at column 2 and runs two columns: 2 and 3. Column 1 stays empty.'],
            ['&#129755;', 'Edamame', '', 'Auto placement only moves forward: the next free cell after the sushi is column 4. It does not go back to the hole in column 1.'],
            ['&#127831;', 'Karaage', 'row-span-2', 'Row one has no cell left after the cursor, so it starts row two and hangs down two rows.'],
            ['&#127834;', 'Rice', 'col-span-3', 'Three columns beside the karaage: columns 2 to 4 of row two.'],
            ['&#127833;', 'Onigiri', 'col-start-3 row-start-3', 'Both pinned: column 3, row 3. A dish with a column and a row ignores the flow.']
        ]
    },
    {
        name: 'Eel set', cols: 4, rows: 3, time: 18,
        dishes: [
            ['&#127857;', 'Eel', 'col-span-full', 'col-span-full runs from the first column line to the last: the whole row.'],
            ['&#129480;', 'Tofu', 'row-start-3', 'Only the row is pinned. In that row it takes the first free column.'],
            ['&#127844;', 'Shrimp', 'col-span-2 row-span-2', 'A 2 by 2 square needs rows 2 and 3. Column 1 of row 3 is taken by the tofu, so it slides to columns 2 and 3.'],
            ['&#127841;', 'Dango', '', 'The next free cell after the shrimp: column 4 of row two.'],
            ['&#127845;', 'Naruto', 'col-start-4 row-start-3', 'Both pinned: column 4, row 3.']
        ]
    }
];

export const QUIPS = {
    right: ['Chef Maneki waves. He was already waving.', 'Clean plating. Nyan.', 'Itadakimasu.', 'The chef purrs. That is a Michelin star.'],
    wrong: ['Chef Maneki knocks the tray off the counter. Slowly. Looking at you.', 'The customer ordered a bento, not a puzzle.', 'Soy sauce is leaking into the wrong compartment.', 'The chef is upside down with rage.']
};
