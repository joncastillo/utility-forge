// Renders the art in tools/art.json with Krea 2 on the local ComfyUI (http://127.0.0.1:8188), then saves each
// picture as art/<id>.webp (and a small art/<id>.lq.webp placeholder) for the game. Existing files are skipped.
//   node tools/gen-art.mjs [--only ch-] [--force] [--seed 7]
// The PNG originals stay in tools/art-src/ (not committed).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const comfy = process.env.COMFY_URL || 'http://127.0.0.1:8188';
const { style, shots } = JSON.parse(fs.readFileSync(path.join(here, 'art.json'), 'utf8'));
const argv = process.argv.slice(2);
const arg = name => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
const only = arg('--only');
const seedBase = Number(arg('--seed') || 1);
const force = argv.includes('--force');
const srcDir = path.join(here, 'art-src');
const outDir = path.join(root, 'art');
fs.mkdirSync(srcDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const graph = (text, w, h, seed, prefix) => ({
    3: { class_type: 'KSampler', inputs: { seed, steps: 8, cfg: 1, sampler_name: 'euler', scheduler: 'simple', denoise: 1, model: ['10', 0], positive: ['6', 0], negative: ['13', 0], latent_image: ['5', 0] } },
    5: { class_type: 'EmptyLatentImage', inputs: { width: w, height: h, batch_size: 1 } },
    6: { class_type: 'CLIPTextEncode', inputs: { text, clip: ['11', 0] } },
    8: { class_type: 'VAEDecode', inputs: { samples: ['3', 0], vae: ['12', 0] } },
    10: { class_type: 'UNETLoader', inputs: { unet_name: 'krea2_turbo_int8_convrot.safetensors', weight_dtype: 'default' } },
    11: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen3vl_4b_fp8_scaled.safetensors', type: 'krea2', device: 'default' } },
    12: { class_type: 'VAELoader', inputs: { vae_name: 'qwen_image_vae.safetensors' } },
    13: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['6', 0] } },
    29: { class_type: 'SaveImage', inputs: { images: ['8', 0], filename_prefix: prefix } }
});

async function json(url, options) {
    const response = await fetch(url, options);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status} ${(await response.text()).slice(0, 300)}`);
    return response.json();
}

const todo = shots.filter(shot => (!only || shot.id.includes(only)) && (force || !fs.existsSync(path.join(outDir, `${shot.id}.webp`))));
console.log(`${todo.length} shots to render`);

// Queue everything at once, so ComfyUI loads Krea once for the whole batch.
const jobs = [];
for (const [index, shot] of todo.entries()) {
    // raw: a sprite on black, without the scene style.
    const text = shot.raw ? shot.prompt : `${shot.prompt} ${style}`;
    const { prompt_id: id } = await json(`${comfy}/prompt`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: graph(text, shot.w, shot.h, seedBase * 1000 + index + 1, `utility-forge/${shot.id}`), client_id: 'utility-forge-art' }) });
    jobs.push({ shot, id });
}

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
// cutout: the picture was rendered on black; turn the black into transparency.
async function toWebp(png, out, width, quality, cutout = false) {
    const data = `data:image/png;base64,${fs.readFileSync(png).toString('base64')}`;
    const webp = await page.evaluate(async ({ data, width, quality, cutout }) => {
        const image = new Image();
        image.src = data;
        await image.decode();
        const scale = width ? width / image.naturalWidth : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.naturalWidth * scale);
        canvas.height = Math.round(image.naturalHeight * scale);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        if (cutout) {
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
            const d = pixels.data;
            for (let i = 0; i < d.length; i += 4) {
                const t = Math.min(1, Math.max(0, (Math.max(d[i], d[i + 1], d[i + 2]) - 8) / 30));
                d[i + 3] = Math.round(255 * t * t * (3 - 2 * t));
            }
            context.putImageData(pixels, 0, 0);
        }
        return canvas.toDataURL('image/webp', quality);
    }, { data, width, quality, cutout });
    fs.writeFileSync(out, Buffer.from(webp.split(',')[1], 'base64'));
}

for (const { shot, id } of jobs) {
    let entry = null;
    for (let tries = 0; tries < 60 * 60 && !entry; tries++) {
        const history = await json(`${comfy}/history/${id}`).catch(() => ({}));
        if (history[id]?.status?.completed || history[id]?.outputs?.['29']) entry = history[id];
        else if (history[id]?.status?.status_str === 'error') break;
        else await wait(2000);
    }
    const image = entry?.outputs?.['29']?.images?.[0];
    if (!image) {
        console.log(`FAILED ${shot.id}`);
        continue;
    }
    const url = `${comfy}/view?filename=${encodeURIComponent(image.filename)}&subfolder=${encodeURIComponent(image.subfolder)}&type=${image.type}`;
    const png = path.join(srcDir, `${shot.id}.png`);
    fs.writeFileSync(png, Buffer.from(await (await fetch(url)).arrayBuffer()));
    await toWebp(png, path.join(outDir, `${shot.id}.webp`), shot.raw ? 512 : 0, shot.raw ? 0.9 : 0.84, !!shot.raw);
    await toWebp(png, path.join(outDir, `${shot.id}.lq.webp`), 48, 0.5);
    console.log(`${new Date().toLocaleTimeString()} saved ${shot.id} (${Math.round(fs.statSync(path.join(outDir, `${shot.id}.webp`)).size / 1024)} KB)`);
}
await browser.close();
