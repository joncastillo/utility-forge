// Box Sorter: four waves of crates. Each crate is stamped with a class and belongs in exactly one bin of its wave.
// crates: [class, bin id, the CSS it writes, why it belongs there]. `take` crates are drawn per wave; `must` ones always appear.
export const WAVES = [
    {
        title: 'Which CSS property?',
        hint: 'Send each crate to the property its class sets.',
        take: 8,
        bins: [
            { id: 'display', label: 'display', sub: 'how the box lays out' },
            { id: 'visibility', label: 'visibility', sub: 'seen or unseen' },
            { id: 'overflow', label: 'overflow', sub: 'content too big' }
        ],
        must: ['hidden', 'invisible'],
        crates: [
            ['block', 'display', 'display: block;', 'A block starts on a new line and fills the row.'],
            ['flex', 'display', 'display: flex;', 'Turns the box into a flex container for its children.'],
            ['grid', 'display', 'display: grid;', 'Turns the box into a grid container.'],
            ['inline-block', 'display', 'display: inline-block;', 'Sits in the line of text but keeps a width and height.'],
            ['hidden', 'display', 'display: none;', 'The trap: hidden is display: none, not visibility.'],
            ['invisible', 'visibility', 'visibility: hidden;', 'The box is unseen but still holds its place.'],
            ['visible', 'visibility', 'visibility: visible;', 'Undoes invisible.'],
            ['collapse', 'visibility', 'visibility: collapse;', 'For table rows and columns: hides them and closes the gap.'],
            ['overflow-hidden', 'overflow', 'overflow: hidden;', 'Anything that sticks out is cut off.'],
            ['overflow-auto', 'overflow', 'overflow: auto;', 'Scrollbars appear only when the content needs them.']
        ]
    },
    {
        title: 'Which CSS property?',
        hint: 'Four bins now. Images and shapes join the belt.',
        take: 9,
        bins: [
            { id: 'display', label: 'display', sub: 'how the box lays out' },
            { id: 'overflow', label: 'overflow', sub: 'content too big' },
            { id: 'object-fit', label: 'object-fit', sub: 'image inside its box' },
            { id: 'aspect-ratio', label: 'aspect-ratio', sub: 'width to height' }
        ],
        must: ['truncate', 'contents'],
        crates: [
            ['inline-flex', 'display', 'display: inline-flex;', 'A flex container that itself sits in a line of text.'],
            ['contents', 'display', 'display: contents;', 'The box disappears; its children act as if they were one level up.'],
            ['table', 'display', 'display: table;', 'Behaves like a table element.'],
            ['inline', 'display', 'display: inline;', 'Flows with the text; width and height are ignored.'],
            ['overflow-x-scroll', 'overflow', 'overflow-x: scroll;', 'Always scrolls sideways.'],
            ['overflow-clip', 'overflow', 'overflow: clip;', 'Cuts content off and forbids any scrolling.'],
            ['truncate', 'overflow', 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;', 'Three declarations; overflow: hidden does the cutting.'],
            ['object-cover', 'object-fit', 'object-fit: cover;', 'The image fills the box and crops what does not fit.'],
            ['object-contain', 'object-fit', 'object-fit: contain;', 'The whole image stays visible, with empty bands if needed.'],
            ['aspect-video', 'aspect-ratio', 'aspect-ratio: 16 / 9;', 'Locks the box to a 16:9 shape.'],
            ['aspect-square', 'aspect-ratio', 'aspect-ratio: 1 / 1;', 'Locks the box to a square.']
        ]
    },
    {
        title: 'What happens to the box?',
        hint: 'No property names now. Sort by what the user gets.',
        take: 7,
        bins: [
            { id: 'gone', label: 'Gone', sub: 'takes no space' },
            { id: 'ghost', label: 'Unseen', sub: 'but keeps its space' },
            { id: 'sr', label: 'Heard only', sub: 'screen readers get it' },
            { id: 'shown', label: 'Shown', sub: 'everyone sees it' }
        ],
        must: ['hidden', 'invisible', 'sr-only'],
        crates: [
            ['hidden', 'gone', 'display: none;', 'Removed from the layout and from screen readers. Takes no space.'],
            ['invisible', 'ghost', 'visibility: hidden;', 'Unseen, but the gap it leaves stays in the layout.'],
            ['opacity-0', 'ghost', 'opacity: 0;', 'Fully see-through, still takes space (and can still be clicked).'],
            ['sr-only', 'sr', 'position: absolute; width: 1px; height: 1px; clip-path: inset(50%); ...', 'Shrunk to a clipped pixel: unseen, but screen readers still read it.'],
            ['visible', 'shown', 'visibility: visible;', 'Makes an invisible box seen again.'],
            ['block', 'shown', 'display: block;', 'A normal, visible block.'],
            ['not-sr-only', 'shown', 'position: static; width: auto; height: auto; ...', 'Undoes sr-only, so everyone sees it again.']
        ]
    },
    {
        title: 'What happens to the overflow?',
        hint: 'Final wave: the content is too big for its box.',
        take: 9,
        bins: [
            { id: 'scroll', label: 'Scrolls', sub: 'you can reach the rest' },
            { id: 'clip', label: 'Clips', sub: 'the rest is cut off' },
            { id: 'spill', label: 'Spills out', sub: 'pokes past the edge' },
            { id: 'shape', label: 'Shapes the box', sub: 'not about overflow' }
        ],
        must: ['overflow-auto', 'overflow-hidden', 'overflow-visible', 'truncate'],
        crates: [
            ['overflow-auto', 'scroll', 'overflow: auto;', 'Scrolls, but only shows scrollbars when needed.'],
            ['overflow-scroll', 'scroll', 'overflow: scroll;', 'Always scrolls, both ways.'],
            ['overflow-x-scroll', 'scroll', 'overflow-x: scroll;', 'Scrolls sideways.'],
            ['overflow-y-auto', 'scroll', 'overflow-y: auto;', 'Scrolls up and down when the content is taller than the box.'],
            ['overflow-hidden', 'clip', 'overflow: hidden;', 'Cut off, no scrollbar.'],
            ['overflow-clip', 'clip', 'overflow: clip;', 'Cut off, and not even scripts can scroll it.'],
            ['truncate', 'clip', 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap;', 'One line, cut off with an ellipsis (...).'],
            ['overflow-visible', 'spill', 'overflow: visible;', 'The default: content pokes out over whatever is next to it.'],
            ['aspect-video', 'shape', 'aspect-ratio: 16 / 9;', 'Sets the shape of the box, not what overflow does.'],
            ['aspect-square', 'shape', 'aspect-ratio: 1 / 1;', 'Sets the shape of the box, not what overflow does.'],
            ['box-border', 'shape', 'box-sizing: border-box;', 'Width and height include padding and border.']
        ]
    }
];
