// Renders icons/icon.svg to the PNG sizes phones want. Run: node tools/make-icons.mjs icons
import { chromium } from 'playwright';
import fs from 'node:fs';
const dir = process.argv[2];
const svg = fs.readFileSync(`${dir}/icon.svg`, 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;background:#04040c}</style>${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}`);
  await page.screenshot({ path: `${dir}/${size === 180 ? 'apple-touch-icon' : `icon-${size}`}.png` });
  await page.close();
}
await browser.close();
