// Rain over a photograph: a full-screen WebGL2 pass that turns a still plate into a living, rain-soaked scene.
// Raindrops on the lens refract the picture, drops slide down leaving trails, falling streaks pick up the neon
// behind them, puddles ripple, bright signs glow and flicker. Crossfades between plates; drifts slowly (a camera
// push plus parallax from the pointer or the phone's tilt). Falls back to a plain CSS background without WebGL2.

const VERTEX = `#version 300 es
in vec2 p;
out vec2 vUv;
void main() { vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 color;
uniform sampler2D uA, uB;
uniform float uMix, uTime, uAspectA, uAspectB, uRain, uDrops, uZoom, uGrade;
uniform vec2 uRes, uParallax;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { float n = hash(p); return vec2(n, hash(p + n)); }

// Cover-fit a picture of the given aspect, with a slow push-in and parallax.
vec2 cover(vec2 uv, float aspect) {
  float screen = uRes.x / uRes.y;
  vec2 scale = screen > aspect ? vec2(1.0, aspect / screen) : vec2(screen / aspect, 1.0);
  vec2 c = (uv - 0.5) * scale / uZoom + 0.5;
  return c + uParallax * 0.012;
}

vec3 plate(vec2 uv, float lod) {
  vec3 a = textureLod(uA, cover(uv, uAspectA), lod).rgb;
  vec3 b = textureLod(uB, cover(uv, uAspectB), lod).rgb;
  return mix(a, b, uMix);
}

// Static droplets that bead up and evaporate on the lens.
vec2 beads(vec2 uv, float t, float density) {
  vec2 grid = uv * vec2(uRes.x / uRes.y, 1.0) * density;
  vec2 id = floor(grid);
  vec2 f = fract(grid) - 0.5;
  vec2 r = hash2(id);
  vec2 d = f - (r - 0.5) * 0.7;
  float life = fract(t * 0.07 + r.x * 7.0);
  float size = 0.06 + 0.14 * r.y;
  float m = smoothstep(size, 0.0, length(d));
  m = m * m * smoothstep(1.0, 0.85, life) * smoothstep(0.0, 0.08, life);
  return -d * m * 1.6 * (r.y > 0.72 ? 1.0 : 0.0);
}

// Drops that slide down the lens with a stick-slip motion, leaving a beaded trail.
vec3 runners(vec2 uv, float t, float columns) {
  vec2 a = vec2(columns, columns * 0.25);
  vec2 st = uv * vec2(uRes.x / uRes.y, 1.0) * a;
  float colId = floor(st.x);
  float n = hash(vec2(colId, 7.1));
  st.y += t * (0.05 + n * 0.08) + n * 13.0;
  vec2 id = floor(st);
  vec2 f = fract(st) - 0.5;
  float h = hash(id);
  float ti = fract(t * (0.15 + h * 0.2) + h * 6.28);
  float y = -0.45 + 0.9 * (1.0 - (ti + sin(ti * 6.28318) * 0.15));
  float x = (h - 0.5) * 0.6 + sin(f.y * 7.0 + h * 10.0) * 0.06;
  vec2 d = (f - vec2(x, y)) / vec2(1.0, 4.0) * vec2(1.0, 1.0);
  float main = smoothstep(0.06, 0.03, length(d * vec2(1.0, 1.6)));
  float trailZone = smoothstep(-0.02, 0.02, f.y - y) * smoothstep(0.5, 0.0, f.y - y);
  float trailFy = fract((f.y) * 8.0) - 0.5;
  vec2 td = vec2(f.x - x, trailFy / 8.0 * 4.0) / vec2(1.0, 4.0);
  float trail = smoothstep(0.025, 0.012, length(td)) * trailZone;
  float m = (main + trail * 0.6) * step(0.35, h);
  return vec3(d * main * 2.0 + td * trail, m);
}

// Falling streaks in the scene, lit by whatever glows behind them.
float streaks(vec2 uv, float t, float scale, float speed, float slant) {
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.0);
  p.x += p.y * slant;
  p *= vec2(scale, scale * 0.08);
  p.y += t * speed;
  vec2 id = floor(p);
  vec2 f = fract(p);
  float h = hash(id);
  float x = abs(f.x - 0.2 - h * 0.6);
  float line = smoothstep(0.035, 0.0, x) * smoothstep(0.0, 0.3, f.y) * smoothstep(1.0, 0.55, f.y);
  return line * step(0.72, h);
}

// Rings on puddles in the lower part of the frame.
vec2 ripples(vec2 uv, float t) {
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.0) * vec2(9.0, 22.0);
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  float h = hash(id);
  float life = fract(t * 0.9 + h * 17.0);
  vec2 c = (hash2(id + 3.1) - 0.5) * 0.5;
  float dist = length((f - c) * vec2(1.0, 2.4));
  float ring = sin((dist - life * 0.45) * 60.0) * smoothstep(0.45 * life + 0.04, 0.45 * life, dist) * smoothstep(0.45 * life - 0.08, 0.45 * life, dist) * (1.0 - life);
  return (f - c) * ring * 0.012 * step(0.5, h);
}

void main() {
  vec2 uv = vUv;
  float t = uTime;
  vec2 offset = vec2(0.0);

  // Lens drops refract the image (they show it shifted and slightly magnified).
  vec2 b = beads(uv, t, 7.0) + beads(uv * 1.7 + 3.0, t * 1.3, 9.0) * 0.6;
  vec3 r = runners(uv, t, 7.0);
  offset += (b * 0.9 + r.xy * 0.35) * uDrops;
  float onDrop = clamp(length(b) * 6.0 + r.z, 0.0, 1.0) * uDrops;

  float ground = smoothstep(0.42, 0.0, uv.y);
  offset += ripples(uv, t) * ground * uRain;

  vec2 suv = uv + offset;
  float lod = mix(0.0, 0.6, onDrop);
  vec3 col = plate(suv, lod);

  // Glow from bright signs: a soft halo from a blurry copy, with a faint flicker.
  vec3 halo = plate(uv, 5.0) * 0.55 + plate(uv, 3.0) * 0.35;
  float flicker = 0.92 + 0.08 * sin(t * 23.0 + sin(t * 3.7) * 4.0) * step(0.93, hash(vec2(floor(t * 2.0), 1.0)));
  col += max(halo - 0.12, 0.0) * 0.55 * flicker;

  // Streaks in three depths, colored by the light behind them.
  vec3 behind = plate(uv, 4.0);
  float s = streaks(uv, t, 70.0, 2.6, 0.12) * 0.18 + streaks(uv + 0.3, t, 40.0, 1.8, 0.1) * 0.28 + streaks(uv + 0.7, t, 22.0, 1.2, 0.08) * 0.4;
  col += s * uRain * (behind * 1.6 + 0.03);

  // Highlights on drops.
  col += pow(max(0.0, b.y * 5.0 + r.y * 2.0), 3.0) * 0.05 * uDrops;

  // Grade: lift the shadows toward blue, warm the highlights, vignette, grain.
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col, col * vec3(0.86, 0.95, 1.12) + vec3(0.0, 0.004, 0.018), (1.0 - smoothstep(0.0, 0.5, luma)) * uGrade);
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.9;
  col += (hash(uv * uRes + fract(t * 7.0)) - 0.5) * 0.035;
  color = vec4(col, 1.0);
}`;

function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
}

const loaded = new Map();
function loadImage(url) {
    if (!loaded.has(url)) {
        loaded.set(url, new Promise((resolve, reject) => {
            const image = new Image();
            image.decoding = 'async';
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = url;
        }));
    }
    return loaded.get(url);
}

export function preloadPlate(url) {
    return loadImage(url).catch(() => null);
}

// Creates the scene inside container (absolutely filling it). Returns { show(url), pause(), resume(), destroy() }.
// still: true keeps the plate exactly where it is (no camera push, no parallax), for scenes with things placed on them.
export function createRain(container, { url, rain = 1, drops = 1, quality, still = false } = {}) {
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 size-full';
    canvas.setAttribute('aria-hidden', 'true');
    container.prepend(canvas);
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!gl) {
        // No WebGL2: the plain photograph.
        canvas.remove();
        const still = document.createElement('div');
        still.className = 'absolute inset-0 bg-cover bg-center';
        container.prepend(still);
        const show = next => {
            still.style.backgroundImage = `url(${next})`;
        };
        show(url);
        return { show, pause() {}, resume() {}, destroy: () => still.remove(), canvas: still };
    }

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['uA', 'uB', 'uMix', 'uTime', 'uAspectA', 'uAspectB', 'uRain', 'uDrops', 'uZoom', 'uGrade', 'uRes', 'uParallax'].map(name => [name, gl.getUniformLocation(program, name)]));
    gl.uniform1i(u.uA, 0);
    gl.uniform1i(u.uB, 1);

    const makeTexture = () => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([4, 4, 12, 255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return { texture, aspect: 16 / 9 };
    };
    let A = makeTexture();
    let B = makeTexture();
    const upload = (slot, image) => {
        gl.bindTexture(gl.TEXTURE_2D, slot.texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        slot.aspect = image.naturalWidth / image.naturalHeight;
    };

    // Resolution: phones render at about 1x and step down further if frames run slow.
    let scale = quality ?? Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 1 : 1.25);
    function resize() {
        const rect = container.getBoundingClientRect();
        canvas.width = Math.max(1, Math.round(rect.width * scale));
        canvas.height = Math.max(1, Math.round(rect.height * scale));
        gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    let mix = 0;
    let fading = false;
    let current = null;
    let pending = null;
    async function show(next) {
        if (!next || next === current) return;
        current = next;
        pending = next;
        const image = await loadImage(next).catch(() => null);
        if (!image || pending !== next) return;
        if (!started) {
            upload(A, image);
            mix = 0;
            started = true;
            return;
        }
        upload(B, image);
        mix = 0;
        fading = true;
    }
    let started = false;

    const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = event => {
        parallax.tx = (event.clientX / innerWidth - 0.5) * 2;
        parallax.ty = (event.clientY / innerHeight - 0.5) * 2;
    };
    const onTilt = event => {
        if (event.gamma == null) return;
        parallax.tx = Math.max(-1, Math.min(1, event.gamma / 25));
        parallax.ty = Math.max(-1, Math.min(1, (event.beta - 45) / 25));
    };
    if (!still) {
        addEventListener('pointermove', onMove, { passive: true });
        addEventListener('deviceorientation', onTilt, { passive: true });
    }

    let running = true;
    let frame = 0;
    let last = performance.now();
    let time = Math.random() * 100;
    let slow = 0;
    function tick(now) {
        frame = requestAnimationFrame(tick);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        if (!running || document.hidden) return;
        // Adaptive quality: a run of slow frames lowers the resolution.
        if (dt > 1 / 40) slow++;
        else slow = Math.max(0, slow - 1);
        if (slow > 45 && scale > 0.5) {
            scale = Math.max(0.5, scale * 0.8);
            slow = 0;
            resize();
        }
        time += reduced ? dt * 0.15 : dt;
        if (fading) {
            mix = Math.min(1, mix + dt / 1.1);
            if (mix >= 1) {
                [A, B] = [B, A];
                mix = 0;
                fading = false;
            }
        }
        parallax.x += (parallax.tx - parallax.x) * Math.min(1, dt * 2.5);
        parallax.y += (parallax.ty - parallax.y) * Math.min(1, dt * 2.5);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, A.texture);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, B.texture);
        gl.uniform1f(u.uMix, mix * mix * (3 - 2 * mix));
        gl.uniform1f(u.uTime, time);
        gl.uniform1f(u.uAspectA, A.aspect);
        gl.uniform1f(u.uAspectB, B.aspect);
        gl.uniform1f(u.uRain, reduced ? rain * 0.3 : rain);
        gl.uniform1f(u.uDrops, drops);
        gl.uniform1f(u.uZoom, still ? 1 : 1.04 + Math.sin(time * 0.05) * 0.02);
        gl.uniform1f(u.uGrade, 1);
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        gl.uniform2f(u.uParallax, still ? 0 : parallax.x, still ? 0 : parallax.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    frame = requestAnimationFrame(tick);
    show(url);

    return {
        canvas, show,
        set(options) {
            if (options.rain !== undefined) rain = options.rain;
            if (options.drops !== undefined) drops = options.drops;
        },
        pause() {
            running = false;
        },
        resume() {
            running = true;
            last = performance.now();
        },
        destroy() {
            cancelAnimationFrame(frame);
            observer.disconnect();
            removeEventListener('pointermove', onMove);
            removeEventListener('deviceorientation', onTilt);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
            canvas.remove();
        }
    };
}
