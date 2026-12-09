// Builds dist/: the same files server.js serves, laid out as plain static assets for Cloudflare. Run: npm run build
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const dist = path.join(root, 'dist');
const copies = [
    ['index.html', 'index.html'],
    ['manifest.webmanifest', 'manifest.webmanifest'],
    ['icons', 'icons'],
    ['art', 'art'],
    ['audio', 'audio'],
    ['css', 'css'],
    ['data', 'data'],
    ['src', 'src'],
    // The vendor paths server.js maps onto node_modules: only what the game imports.
    ['node_modules/@tailwindcss/browser/dist/index.global.js', 'vendor/tailwindcss-browser.js'],
    ['node_modules/three/build/three.module.js', 'vendor/three/build/three.module.js'],
    ['node_modules/three/build/three.core.js', 'vendor/three/build/three.core.js'],
    ['node_modules/three/examples/jsm/postprocessing', 'vendor/three/examples/jsm/postprocessing'],
    ['node_modules/three/examples/jsm/renderers', 'vendor/three/examples/jsm/renderers'],
    ['node_modules/three/examples/jsm/shaders', 'vendor/three/examples/jsm/shaders']
];

fs.rmSync(dist, { recursive: true, force: true });
for (const [from, to] of copies) {
    fs.cpSync(path.join(root, from), path.join(dist, to), { recursive: true });
}
console.log(`Built ${path.relative(root, dist)}/`);
