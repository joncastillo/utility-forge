// Short synthesized sound effects. Nothing loops or drones in the background.
let context = null;
let master = null;
let muted = false;
let listener = null;   // told the name of some sounds as they play, muted or not (the corner cameos listen)

function ready() {
    if (muted) return false;
    if (!context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return false;
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = 0.5;
        master.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume();
    return true;
}

function tone(frequency, duration = 0.12, type = 'sine', volume = 0.1, delay = 0, slideTo = null) {
    if (!ready()) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
}

function noise(duration = 0.25, volume = 0.08, frequency = 1200, delay = 0, type = 'bandpass') {
    if (!ready()) return;
    const start = context.currentTime + delay;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index++) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
}

const notes = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5];

export const sfx = {
    get muted() { return muted; },
    setMuted(value) { muted = value; },
    listen(fn) { listener = fn; },
    cameo: () => { tone(420, 0.16, 'triangle', 0.08, 0, 1250); tone(1250, 0.1, 'triangle', 0.06, 0.15); },
    click: () => tone(880, 0.04, 'sine', 0.05),
    hover: () => tone(1320, 0.025, 'sine', 0.025),
    key: () => tone(1100 + Math.random() * 200, 0.018, 'sine', 0.018),
    laser: () => tone(1400, 0.16, 'sawtooth', 0.04, 0, 180),
    boom: () => { noise(0.45, 0.16, 500, 0, 'lowpass'); tone(110, 0.3, 'sine', 0.12, 0, 40); },
    hit: combo => tone(notes[Math.min(combo, notes.length - 1)], 0.14, 'triangle', 0.09),
    miss: () => tone(220, 0.18, 'sine', 0.07, 0, 140),
    hurt: () => { listener?.('hurt'); noise(0.3, 0.12, 300, 0, 'lowpass'); tone(160, 0.3, 'square', 0.04, 0, 70); },
    whoosh: () => noise(0.35, 0.09, 1800),
    lock: () => { tone(660, 0.08, 'triangle', 0.08); tone(990, 0.14, 'triangle', 0.08, 0.06); },
    perfect: () => [784, 1046.5, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, i * 0.05)),
    count: () => tone(660, 0.1, 'sine', 0.08),
    go: () => tone(1046.5, 0.25, 'triangle', 0.1),
    step: () => tone(300 + Math.random() * 60, 0.03, 'sine', 0.03),
    win: () => [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, i * 0.09)),
    lose: () => [392, 349.2, 311.1, 261.6].forEach((f, i) => tone(f, 0.35, 'triangle', 0.07, i * 0.14)),
    star: index => tone(notes[2 + index * 2], 0.3, 'triangle', 0.1),
    open: () => { tone(392, 0.2, 'sine', 0.05, 0, 784); noise(0.2, 0.03, 2400); }
};
