// The corner cameos: three toys that lean into the screen while you play. Who they are and what they say.
// Every line is also recorded (tools/gen-voice.mjs, ids cameo-<event>-<n>); a line with no recording still shows.
export const CAST = {
    cat: { name: 'Maneki', art: '/art/cameo-cat.webp', voice: 'maneki', color: '#ffd24a' },
    daruma: { name: 'Daruma-san', art: '/art/cameo-daruma.webp', voice: 'daruma', color: '#ff4fd8' },
    duck: { name: 'Boss Duck', art: '/art/cameo-duck.webp', voice: 'duck', color: '#5ef2ff' },
    // A daruma gets its second eye painted when the wish comes true.
    daruma2: { name: 'Daruma-san', art: '/art/cameo-daruma2.webp', voice: 'daruma', color: '#ff4fd8' }
};

// event: [who, line]. Streak events fire when a streak or combo reaches that number.
export const LINES = {
    streak3: [['cat', 'Lucky!'], ['cat', 'Nice class.'], ['duck', 'Three. I am mildly impressed.'], ['cat', 'Purr-fect.']],
    streak5: [['cat', 'Five in a row! Somebody read the docs.'], ['cat', 'You are on fire. Tastefully.'], ['duck', 'Five. Fine. You may ship.']],
    streak8: [['cat', 'Eight! Are you the compiler?'], ['daruma', 'Eight rises. No falls. Unusual.'], ['cat', 'Unstoppable!']],
    streak12: [['cat', 'Twelve! Tell me your secrets.'], ['duck', 'Twelve. I am taking off the sunglasses.'], ['daruma2', 'You painted my other eye!']],
    hurt: [
        ['daruma', 'Get up.'], ['daruma', 'Again.'], ['daruma', 'Seven falls. Eight rises.'], ['daruma', 'I felt that.'],
        ['daruma', 'Read the class. Then tap.'], ['duck', 'Looks fine on my machine.'], ['duck', 'Have you tried important?'],
        ['duck', 'I would have used inline styles.'], ['duck', 'Quack.'], ['cat', 'Unlucky!'], ['daruma', 'Pain is feedback with bad padding.']
    ],
    flawless: [['cat', 'Flawless! Suspicious, but flawless.'], ['cat', 'Three stars! Drinks are on the cat.'], ['daruma2', 'Both eyes. I can see. It is mostly divs.']],
    win: [['duck', 'Passed. Good enough to ship on a Friday.'], ['cat', 'A win is a win!'], ['duck', 'It works. Nobody touch it.']],
    fail: [['daruma', 'You fell. Good. Now rise.'], ['duck', 'The classes won this round.'], ['daruma', 'Again. From the top.'], ['duck', 'Explain it to me. I am a rubber duck.']],
    idle: [
        ['duck', 'Pick a district. I will judge silently.'], ['cat', 'Come in, come in. The games are fresh today.'], ['daruma', 'Clear a chapter. Paint my other eye.'],
        ['duck', 'Quack.'], ['cat', 'Psst. Tap me next time. I dare you.'], ['duck', 'Still raining. Still centring divs.']
    ],
    secret: [['daruma2', 'Every door is open. Tell no one.']],
    secretOff: [['daruma', 'Doors closed. Earn it this time.']],
    caught: [['cat', 'Hey! No petting on the job.'], ['duck', 'You saw nothing.'], ['daruma', 'Do not poke the daruma.'], ['duck', 'Fast hands. Slow build.'], ['cat', 'Caught me! Lucky you.']]
};

// What the host says as a game starts. One host per game type, a few lines each, none of them helpful.
export const BRIEFS = {
    invaders: ['duck', ['Classes are falling from the sky. Shoot the right one. Do not ask why.', 'They came from the cascade. Send them back.']],
    patchjob: ['cat', ['The sign is broken! Patch it before the landlord wakes up.', 'One class is wrong. It knows what it did.']],
    redline: ['duck', ['The designer sent a spec. I sat on it. Rebuild it.', 'Twenty four pixels. Not twenty three. I will know.']],
    tapemeasure: ['daruma', ['I have no arms. You measure.', 'One rem is sixteen pixels. One daruma is one daruma.']],
    match: ['cat', ['Every sign says the same thing. Tell them apart anyway!', 'Match the tag to the sign. Squint. It is allowed.']],
    mockup: ['duck', ['The client wants it yesterday. Build it today.', 'Make it look like the picture. That is the whole job.']],
    sorter: ['daruma', ['Boxes. Bins. Do not disappoint the boxes.', 'Everything has a place. Yours is here.']],
    flexdash: ['cat', ['Run! The wall has one gap and it is justified.', 'Left, centre, or right. Decide before the wall does.']],
    parade: ['daruma', ['I lead the parade. I cannot walk. Put the floats in order.', 'A float out of order is a scandal. Avoid scandal.']],
    gridsniper: ['duck', ['One shot. One cell. Count from one, not zero.', 'The target is in a cell. So is my patience.']],
    bento: ['cat', ['Chef Maneki is in! Put the dish where the grid says, not where your heart says.', 'Rice first. Feelings later.']],
    layerstack: ['duck', ['Z index nine nine nine nine is not a plan.', 'Somebody is on top. Find out why.']],
    chain: ['daruma', ['Stack the variants. Order matters. So does breathing.', 'Hover. Focus. Dark. In that order, or not at all.']],
    bows: ['duck', ['When I walk in, the right ducks turn red. Tell me which.', 'This is my room. These are my ducks. Count carefully.']],
    viewport: ['cat', ['Resize the window! Something will break. Find out what.', 'Small screen first! The cat insists.']],
    detective: ['duck', ['Somebody put a shadow on that card. Find out who.', 'It was the blur. It is always the blur.']],
    contrast: ['daruma', ['I have one eye and even I cannot read that grey.', 'Grey text on grey. Bold. Wrong, but bold.']],
    swipe: ['cat', ['Swipe right on the good classes. We do not judge. We do judge.', 'Real class or fake class? Trust nobody.']],
    surgery: ['duck', ['The patient is a div. Remove the bad class. Steady hands.', 'Scalpel. Tweezers. Rubber duck. We are ready.']],
    pluck: ['cat', ['A little off the top! Only the classes that do nothing.', 'Trim the dead classes. Leave the sideburns.']],
    diff: ['daruma', ['One of these signs is lying. Stare harder.', 'Spot the difference. I spotted it. I am not telling.']],
    glide: ['duck', ['Fly through the gap. I would do it myself but I only float.', 'The gate has a size. Pick it before you meet the wall.']],
    screens: ['cat', ['One menu. Three screens. Zero sideways scrolling, or I knock something off a shelf.', 'The phone is small. The laptop is big. The menu does not care. You must.']],
    pin: ['daruma', ['Pin me on the duck. Read the class first. I bruise.', 'Absolute means absolute. Relative to what? That is the whole question.']],
    adventure: ['cat', ['A dark alley, a dead sign, and you. Bring classes.', 'Something is broken in the city. Probably a margin.']]
};
for (const [type, [who, texts]] of Object.entries(BRIEFS)) LINES[`brief-${type}`] = texts.map(text => [who, text]);

export const cameoLines = () => Object.entries(LINES).flatMap(([event, lines]) => lines.map(([who, text], index) => ({ id: `cameo-${event}-${index + 1}`, voice: CAST[who].voice, text })));

// Headings for the results card and the countdown: the same news, less solemn.
export const BANTER = {
    won: ['Stage cleared', 'Shipped it', 'Clean build', 'Nailed it', 'Merged without comments'],
    failed: ['Stage failed', 'The CSS won this round', 'Back to the dojo', 'Build failed, spirit intact'],
    go: ['GO!', 'SHIP IT!', 'HAJIME!', 'GO GO GO!'],
    paused: ['The rain keeps falling. Take your time.', 'The classes will wait. They are very patient.', 'Stretch. Hydrate. Blame the cascade.', 'Boss Duck is watching your seat.']
};
