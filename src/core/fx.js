// Particles, beams and floating text, drawn on one canvas over everything.
const canvas = document.getElementById('fx');
const ctx = canvas.getContext('2d');
const particles = [];
const beams = [];
const texts = [];
let running = false;
let last = 0;

function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * ratio;
    canvas.height = window.innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
resize();
window.addEventListener('resize', resize);

function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.globalCompositeOperation = 'lighter';

    for (let index = beams.length - 1; index >= 0; index--) {
        const beam = beams[index];
        beam.life -= dt;
        if (beam.life <= 0) {
            beams.splice(index, 1);
            continue;
        }
        const alpha = beam.life / beam.max;
        ctx.strokeStyle = beam.color;
        ctx.lineCap = 'round';
        for (const [width, opacity] of [[14, 0.15], [6, 0.45], [2, 1]]) {
            ctx.globalAlpha = alpha * opacity;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(beam.x1, beam.y1);
            ctx.lineTo(beam.x2, beam.y2);
            ctx.stroke();
        }
    }

    for (let index = particles.length - 1; index >= 0; index--) {
        const p = particles[index];
        p.life -= dt;
        if (p.life <= 0) {
            particles.splice(index, 1);
            continue;
        }
        p.vy += p.gravity * dt;
        p.vx *= 1 - p.drag * dt;
        p.vy *= 1 - p.drag * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.min(1, p.life / p.max * 1.4);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
    for (let index = texts.length - 1; index >= 0; index--) {
        const t = texts[index];
        t.life -= dt;
        if (t.life <= 0) {
            texts.splice(index, 1);
            continue;
        }
        t.y -= 40 * dt;
        const age = 1 - t.life / t.max;
        ctx.globalAlpha = Math.min(1, t.life * 2);
        ctx.font = `800 ${t.size * (age < 0.15 ? 0.6 + age * 2.7 : 1)}px "Segoe UI", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    if (particles.length || beams.length || texts.length) {
        requestAnimationFrame(loop);
    } else {
        running = false;
    }
}

function wake() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(loop);
}

export const fx = {
    burst(x, y, { count = 26, colors = ['#5ef2ff', '#ff4fd8', '#ffd24a', '#ffffff'], speed = 320, size = 4, gravity = 260, life = 0.9 } = {}) {
        for (let index = 0; index < count; index++) {
            const angle = Math.random() * Math.PI * 2;
            const velocity = speed * (0.3 + Math.random() * 0.7);
            particles.push({
                x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, gravity, drag: 1.6,
                size: size * (0.5 + Math.random()), color: colors[index % colors.length], life: life * (0.6 + Math.random() * 0.6), max: life
            });
        }
        wake();
    },
    beam(x1, y1, x2, y2, color = '#5ef2ff', life = 0.22) {
        beams.push({ x1, y1, x2, y2, color, life, max: life });
        wake();
    },
    text(x, y, text, color = '#ffd24a', size = 26, life = 1) {
        texts.push({ x, y, text, color, size, life, max: life });
        wake();
    },
    confetti(count = 140) {
        for (let index = 0; index < count; index++) {
            particles.push({
                x: Math.random() * window.innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 200,
                gravity: 120, drag: 0.4, size: 3 + Math.random() * 4, color: ['#5ef2ff', '#ff4fd8', '#ffd24a', '#b6ff4a', '#a48bff'][index % 5],
                life: 2.5 + Math.random() * 1.5, max: 3.5
            });
        }
        wake();
    },
    center(element) {
        const rect = element.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    },
    shake(element, strength = 10) {
        element.animate([
            { transform: `translate(${strength}px, ${-strength / 2}px)` }, { transform: `translate(${-strength}px, ${strength / 2}px)` },
            { transform: `translate(${strength / 2}px, ${strength / 3}px)` }, { transform: 'translate(0, 0)' }
        ], { duration: 280, easing: 'ease-out' });
    },
    clear() {
        particles.length = 0;
        beams.length = 0;
        texts.length = 0;
    }
};
