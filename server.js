// Serves the game at http://localhost:4848 with nothing but Node. Run: npm start
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const port = Number(process.env.PORT) || 4848;
const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.json': 'application/json',
    '.png': 'image/png',
    '.glb': 'model/gltf-binary',
    '.webmanifest': 'application/manifest+json'
};
// Only these parts of node_modules are served: the Tailwind compiler and three.js.
const aliases = { '/vendor/tailwindcss-browser.js': 'node_modules/@tailwindcss/browser/dist/index.global.js' };
const prefixes = { '/vendor/three/': 'node_modules/three/' };

function resolve(pathname) {
    if (aliases[pathname]) return aliases[pathname];
    for (const [prefix, target] of Object.entries(prefixes)) {
        if (pathname.startsWith(prefix)) {
            // An encoded "%2e%2e" survives URL parsing, so check the result stays inside the folder.
            const inside = path.normalize(target + pathname.slice(prefix.length));
            return inside.startsWith(path.normalize(target)) ? inside : '';
        }
    }
    let relative = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    relative = path.normalize(relative).replace(/^[/\\]+/, '');
    return relative.split(path.sep)[0] === 'node_modules' ? '' : relative;
}

http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    // Accounts live on the deployed site (worker/index.js). Locally, say so; progress stays in the browser.
    if (url.pathname.startsWith('/api/')) {
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ username: null, local: true }));
        return;
    }
    const relative = resolve(decodeURIComponent(url.pathname));
    const file = path.join(root, relative);
    if (!relative || !file.startsWith(root + path.sep)) {
        response.writeHead(404);
        response.end('Not found');
        return;
    }
    fs.readFile(file, (error, data) => {
        if (error) {
            response.writeHead(404);
            response.end('Not found');
            return;
        }
        response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        response.end(data);
    });
}).listen(port, '127.0.0.1', () => {
    console.log(`Utility Forge is running at http://localhost:${port}`);
});
