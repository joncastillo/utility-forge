// Voices every lesson card (and any other line in the voice list) with Fish Audio, slowly and politely:
// two requests at a time, exponential backoff on 429 / 5xx / network errors, files that exist are skipped.
//   APIKEY_FISH_AUDIO=... node tools/gen-voice.mjs [--until 07:15] [--only basics]
// Writes audio/voice/<id>.mp3 and audio/voice/index.json ({ id: file }), which the game reads.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const outDir = path.join(root, 'audio', 'voice');
const key = process.env.APIKEY_FISH_AUDIO;
if (!key) throw new Error('APIKEY_FISH_AUDIO is not set');

// Voices from the public Fish Audio library, chosen as original voices (not imitations of real people).
export const VOICES = {
    narrator: '46e236a33f0e49ec977b6d5f3c639a41', // "Friendly Australian": a clear, casual Australian woman, for lessons and articles (the owner's pick)
    narratorMale: '9d98ae60c8824cae8ba05803683820ca', // the owner's pick for a male narrator: the same lessons and articles, ids ending -male
    guide: 'bf322df2096a46f18c579d0baa36f41d', // "Adrian": a steady narrator, for the adventure
    tilly: '001262690f2a4eea84aa764cc536df24', // "Amy": a conversational grandmother
    kaito: '711cf3ed00ab441a8f54a45058047b7a', // "Verity": an energetic, friendly young man
    mori: '8867e81f31bc48d591749b1af0ac6fe0', // "Slax": a deep, measured older man
    // The corner toys have voices of their own, picked by their generic library descriptions.
    maneki: 'bd1ac757abce40e69525c54415418135', // "cute anime girl voice": lively, cheerful, conversational
    daruma: 'b0f79e4bac084142a2ca8266bd959ae5', // "Grandpa": an old man with a wide, expressive range
    duck: '5689264fa7d84442810d9daf3d3f84e6' // "Mafia": middle-aged, raspy, New York accent
};

const argv = process.argv.slice(2);
const arg = name => {
    const index = argv.indexOf(name);
    return index === -1 ? null : argv[index + 1];
};
const until = arg('--until');
const deadline = until ? (() => {
    const [h, m] = until.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    if (d < new Date()) d.setDate(d.getDate() + 1);
    return d.getTime();
})() : Infinity;
const only = arg('--only');

// What a card says out loud: the title, then the text without markup.
const speakable = html => html.replace(/<code>(.*?)<\/code>/g, (_, code) => code.replace(/-/g, ' ').replace(/\//g, ' slash ').replace(/\[|\]/g, ' ')).replace(/<[^>]+>/g, '').replace(/&rarr;/g, 'to').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

async function lines() {
    const { CHAPTERS } = await import(pathToFileURL(path.join(root, 'data', 'course.js')).href);
    const list = [];
    for (const chapter of CHAPTERS) {
        chapter.lesson.forEach((card, index) => list.push({ id: `lesson-${chapter.id}-${index + 1}`, voice: 'narrator', text: `${card.title}. ${speakable(card.text)}` }));
    }
    const extra = path.join(root, 'data', 'voice-lines.js');
    if (fs.existsSync(extra)) {
        const { VOICE_LINES } = await import(pathToFileURL(extra).href);
        list.unshift(...VOICE_LINES);
    }
    // The narrator comes in two voices; the game plays the one the player chose.
    list.push(...list.filter(line => line.voice === 'narrator').map(line => ({ ...line, id: `${line.id}-male`, voice: 'narratorMale' })));
    return only ? list.filter(line => line.id.includes(only)) : list;
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const indexFile = path.join(outDir, 'index.json');
fs.mkdirSync(outDir, { recursive: true });
const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
// Two runs can be going at once (lessons, articles): merge with what is on disk instead of overwriting it.
const removed = new Set();
const saveIndex = () => {
    const disk = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
    for (const id of removed) delete disk[id];
    Object.assign(disk, index);
    fs.writeFileSync(indexFile, JSON.stringify(Object.fromEntries(Object.entries(disk).sort()), null, 1));
};

async function speak(line) {
    const hash = crypto.createHash('sha1').update(`${line.voice}|${line.text}`).digest('hex').slice(0, 8);
    const file = `${line.id}.${hash}.mp3`;
    if (index[line.id] === file && fs.existsSync(path.join(outDir, file))) return 'cached';
    let delay = 5000;
    for (let attempt = 1; Date.now() < deadline; attempt++) {
        try {
            const response = await fetch('https://api.fish.audio/v1/tts', {
                method: 'POST',
                headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', model: 's3-pro-free' },
                body: JSON.stringify({ text: line.text, reference_id: VOICES[line.voice] || line.voice, format: 'mp3', mp3_bitrate: 64, latency: 'normal', prosody: { speed: line.speed || 1 } }),
                signal: AbortSignal.timeout(5 * 60 * 1000)
            });
            if (response.ok) {
                const bytes = Buffer.from(await response.arrayBuffer());
                if (bytes.length < 2000) throw new Error(`suspiciously small audio (${bytes.length} B)`);
                const old = index[line.id];
                fs.writeFileSync(path.join(outDir, file), bytes);
                index[line.id] = file;
                saveIndex();
                if (old && old !== file) fs.rmSync(path.join(outDir, old), { force: true });
                return 'made';
            }
            const body = (await response.text()).slice(0, 200);
            if ([400, 401, 402, 403, 413, 415, 422].includes(response.status)) {
                console.log(`  ${line.id}: HTTP ${response.status} ${body}: not retrying`);
                return response.status === 402 || response.status === 401 ? 'fatal' : 'failed';
            }
            console.log(`  ${line.id}: HTTP ${response.status}, retry ${attempt} in ${Math.round(delay / 1000)}s`);
        } catch (error) {
            console.log(`  ${line.id}: ${error.message}, retry ${attempt} in ${Math.round(delay / 1000)}s`);
        }
        await wait(delay + Math.random() * 1000);
        delay = Math.min(delay * 2, 10 * 60 * 1000);
    }
    return 'deadline';
}

const queue = await lines();
// Drop recordings whose text has since changed, so the game never plays narration for a different card.
if (!only) {
    const wanted = new Map(queue.map(line => [line.id, `${line.id}.${crypto.createHash('sha1').update(`${line.voice}|${line.text}`).digest('hex').slice(0, 8)}.mp3`]));
    let dropped = 0;
    for (const [id, file] of Object.entries(index)) {
        if (wanted.get(id) === file) continue;
        fs.rmSync(path.join(outDir, file), { force: true });
        delete index[id];
        removed.add(id);
        dropped++;
    }
    if (dropped) {
        saveIndex();
        console.log(`dropped ${dropped} stale recordings`);
    }
}
console.log(`${queue.length} lines, ${queue.filter(line => index[line.id]).length} already voiced`);
let stop = false;
const counts = {};
async function worker() {
    while (queue.length && !stop && Date.now() < deadline) {
        const line = queue.shift();
        const started = Date.now();
        const result = await speak(line);
        counts[result] = (counts[result] || 0) + 1;
        if (result !== 'cached') console.log(`${new Date().toLocaleTimeString()} ${result} ${line.id} (${Math.round((Date.now() - started) / 1000)}s, ${queue.length} left)`);
        if (result === 'fatal') stop = true;
    }
}
await Promise.all([worker(), worker()]);
console.log('done', counts);
