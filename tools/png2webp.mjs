// Converts a PNG to WebP with headless Chrome, keeping the alpha channel:
//   node tools/png2webp.mjs <in.png> <out.webp> [width] [quality]
// width 0 (or omitted) keeps the size; quality is 0..1 (default 0.86).
import { chromium } from 'playwright';
import fs from 'node:fs';

const [, , input, output, width = '0', quality = '0.86'] = process.argv;
if (!input || !output) {
    console.error('usage: node tools/png2webp.mjs <in.png> <out.webp> [width] [quality]');
    process.exit(1);
}
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const data = `data:image/png;base64,${fs.readFileSync(input).toString('base64')}`;
const result = await page.evaluate(async ({ data, width, quality }) => {
    const image = new Image();
    image.src = data;
    await image.decode();
    const scale = width ? width / image.naturalWidth : 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { url: canvas.toDataURL('image/webp', quality), width: canvas.width, height: canvas.height };
}, { data, width: Number(width), quality: Number(quality) });
fs.writeFileSync(output, Buffer.from(result.url.split(',')[1], 'base64'));
console.log(`${output} ${result.width}x${result.height} ${Math.round(fs.statSync(output).size / 1024)} KB`);
await browser.close();
