// Short synthesized sound effects, so the game needs no audio files. No background drone: it got tiring.
window.UF = window.UF || {};

UF.audio = (() => {
    let context = null;
    let master = null;
    let muted = false;

    function ensure() {
        if (muted) return false;
        if (!context) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return false;
            context = new AudioContext();
            master = context.createGain();
            master.gain.value = 0.55;
            master.connect(context.destination);
        }
        if (context.state === 'suspended') context.resume();
        return true;
    }

    function tone(frequency, duration = 0.12, type = 'sine', volume = 0.12, delay = 0, slideTo = null) {
        if (!ensure()) return;
        const start = context.currentTime + delay;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain).connect(master);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.05);
    }

    function noise(duration = 0.3, volume = 0.05, frequency = 1200, delay = 0) {
        if (!ensure()) return;
        const start = context.currentTime + delay;
        const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
        const source = context.createBufferSource();
        source.buffer = buffer;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = frequency;
        const gain = context.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + duration * 0.3);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        source.connect(filter).connect(gain).connect(master);
        source.start(start);
    }

    return {
        get muted() { return muted; },
        setMuted(value) {
            muted = value;
        },
        step: () => tone(150 + Math.random() * 40, 0.06, 'triangle', 0.05),
        blocked: () => tone(140, 0.09, 'sine', 0.05, 0, 110),
        tick: () => tone(1200 + Math.random() * 200, 0.02, 'sine', 0.015),
        goal: () => { tone(660, 0.14, 'sine', 0.11); tone(990, 0.22, 'sine', 0.09, 0.08); },
        lost: () => tone(330, 0.12, 'sine', 0.05, 0, 250),
        solve: () => [523.3, 659.3, 784, 1046.5, 1318.5].forEach((frequency, index) => tone(frequency, 0.45, 'triangle', 0.11, index * 0.09)),
        discover: () => { tone(1318.5, 0.09, 'sine', 0.07); tone(1760, 0.16, 'sine', 0.06, 0.06); },
        open: () => { noise(0.35, 0.05, 1800); tone(392, 0.3, 'sine', 0.05, 0.05, 784); },
        close: () => noise(0.25, 0.04, 900),
        bridge: () => { noise(1.4, 0.07, 500); tone(98, 1.3, 'sawtooth', 0.04, 0, 196); [392, 523.3, 659.3].forEach((f, i) => tone(f, 0.6, 'triangle', 0.07, 0.6 + i * 0.12)); },
        talk: () => tone(600 + Math.random() * 220, 0.03, 'sine', 0.025),
        fanfare: () => [523.3, 659.3, 784, 1046.5, 784, 1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, i * 0.13))
    };
})();
