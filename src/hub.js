// The course map: a 3D night sea with one floating island per chapter, built from code with three.js.
// Every island has a portal ring that glows (through a bloom pass) once its chapter is open.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { ticker, esc } from './core/ui.js';

const SPACING = 15;

function seeded(seed) {
    let value = seed * 9301 + 49297;
    return () => {
        value = (value * 9301 + 49297) % 233280;
        return value / 233280;
    };
}

export function islandPosition(index) {
    return new THREE.Vector3(Math.sin(index * 0.95) * 13, 0, -index * SPACING);
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0.05, ...extra });
const glow = (color, intensity = 2.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, flatShading: true });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    return m;
}

function tree(rand, color = 0x3fbf6a, scale = 1) {
    const group = new THREE.Group();
    group.add(mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.8, 5), mat(0x6b4226), 0, 0.4, 0));
    group.add(mesh(new THREE.ConeGeometry(0.75, 1.5, 6), mat(color), 0, 1.4, 0));
    group.add(mesh(new THREE.ConeGeometry(0.55, 1.1, 6), mat(color), 0, 2.0, 0));
    group.scale.setScalar(scale * (0.8 + rand() * 0.5));
    group.rotation.y = rand() * Math.PI;
    return group;
}

// Decorations per biome, placed on the island top (y = 0 is the grass surface).
const BIOMES = {
    meadow: { top: 0x58d68d, rock: 0x6d5a8c, deco(g, r) {
        for (let i = 0; i < 5; i++) g.add(place(tree(r), r, 1.4, 3.4));
        for (let i = 0; i < 6; i++) g.add(place(mesh(new THREE.IcosahedronGeometry(0.12, 0), glow([0xff4fd8, 0xffd24a, 0xffffff][i % 3], 1.2)), r, 1, 3.6, 0.15));
    } },
    desert: { top: 0xf2c46d, rock: 0x9a6b4f, deco(g, r) {
        g.add(mesh(new THREE.ConeGeometry(1.9, 2.2, 4), mat(0xe8b45a), -0.6, 1.1, -0.8));
        for (let i = 0; i < 3; i++) {
            const cactus = new THREE.Group();
            cactus.add(mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.4, 6), mat(0x4caf50), 0, 0.7, 0));
            cactus.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 6), mat(0x4caf50), 0.3, 0.9, 0));
            g.add(place(cactus, r, 2, 3.4));
        }
    } },
    canyon: { top: 0xe07a4a, rock: 0x8c4a3a, deco(g, r) {
        for (let i = 0; i < 5; i++) {
            const height = 0.8 + r() * 2.2;
            g.add(place(mesh(new THREE.BoxGeometry(0.8 + r(), height, 0.8 + r()), mat(0xc8643c)), r, 1.2, 3.3, height / 2));
        }
    } },
    library: { top: 0x7b68c8, rock: 0x4a3f78, deco(g, r) {
        g.add(mesh(new THREE.CylinderGeometry(0.9, 1.1, 3.6, 8), mat(0xd9d2ff), -0.5, 1.8, -0.6));
        g.add(mesh(new THREE.ConeGeometry(1.25, 1.3, 8), mat(0x5b3fd1), -0.5, 4.25, -0.6));
        g.add(mesh(new THREE.BoxGeometry(0.35, 0.5, 0.05), glow(0xffd24a, 1.5), -0.5, 2.6, 0.48));
        for (let i = 0; i < 6; i++) g.add(place(mesh(new THREE.BoxGeometry(0.7, 0.18, 0.5), mat([0xff4fd8, 0x5ef2ff, 0xffd24a, 0xb6ff4a][i % 4])), r, 1.8, 3.4, 0.09 + (i % 3) * 0.18));
    } },
    crystal: { top: 0x3c6e8f, rock: 0x2c3e66, deco(g, r) {
        for (let i = 0; i < 7; i++) {
            const crystal = mesh(new THREE.OctahedronGeometry(0.45, 0), glow(i % 2 ? 0x5ef2ff : 0xa48bff, 1.8));
            crystal.scale.set(1, 2.2 + r() * 1.5, 1);
            crystal.rotation.z = (r() - 0.5) * 0.6;
            g.add(place(crystal, r, 0.6, 3.4, 0.9));
        }
    } },
    jungle: { top: 0x3fa34d, rock: 0x4e5d3a, deco(g, r) {
        for (let i = 0; i < 8; i++) g.add(place(tree(r, i % 2 ? 0x2e8b57 : 0x7ccf3a, 1.25), r, 0.8, 3.6));
    } },
    city: { top: 0x3a3361, rock: 0x2b2550, deco(g, r) {
        for (let i = 0; i < 7; i++) {
            const height = 1 + r() * 3.4;
            const building = new THREE.Group();
            building.add(mesh(new THREE.BoxGeometry(0.9, height, 0.9), mat(0x1d1840), 0, height / 2, 0));
            building.add(mesh(new THREE.BoxGeometry(0.92, 0.08, 0.92), glow(i % 2 ? 0xff4fd8 : 0x5ef2ff, 2), 0, height * 0.7, 0));
            building.add(mesh(new THREE.BoxGeometry(0.92, 0.08, 0.92), glow(i % 2 ? 0x5ef2ff : 0xff4fd8, 2), 0, height * 0.35, 0));
            g.add(place(building, r, 0.8, 3.2));
        }
    } },
    ruins: { top: 0xb5835a, rock: 0x6e5244, deco(g, r) {
        for (let i = 0; i < 6; i++) {
            const height = 0.6 + r() * 2;
            g.add(place(mesh(new THREE.CylinderGeometry(0.28, 0.32, height, 8), mat(0xe6d5b8)), r, 1.3, 3.4, height / 2));
        }
        g.add(mesh(new THREE.BoxGeometry(2.4, 0.3, 0.6), mat(0xe6d5b8), 0.4, 2.2, -1.2));
        g.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.1, 8), mat(0xe6d5b8), -0.6, 1.05, -1.2));
        g.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.1, 8), mat(0xe6d5b8), 1.4, 1.05, -1.2));
    } },
    temple: { top: 0x5b4b9a, rock: 0x3e3470, deco(g) {
        for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(3.2 - i * 0.7, 0.55, 3.2 - i * 0.7), mat(0xa18cf0), -0.3, 0.28 + i * 0.55, -0.6));
        g.add(mesh(new THREE.OctahedronGeometry(0.35, 0), glow(0x9b7bff, 3), -0.3, 2.85, -0.6));
    } },
    coast: { top: 0xf5deb3, rock: 0x6f7fa8, deco(g, r) {
        const house = new THREE.Group();
        for (let i = 0; i < 4; i++) house.add(mesh(new THREE.CylinderGeometry(0.45 - i * 0.04, 0.5 - i * 0.04, 0.9, 10), mat(i % 2 ? 0xff5e7a : 0xffffff), 0, 0.45 + i * 0.9, 0));
        house.add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.45, 10), glow(0xfff3b0, 4), 0, 3.85, 0));
        house.add(mesh(new THREE.ConeGeometry(0.45, 0.6, 10), mat(0xff5e7a), 0, 4.35, 0));
        house.position.set(-1.4, 0, -1);
        g.add(house);
        for (let i = 0; i < 3; i++) {
            const palm = new THREE.Group();
            palm.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.8, 5), mat(0x8b5a2b), 0, 0.9, 0));
            for (let k = 0; k < 5; k++) {
                const leaf = mesh(new THREE.BoxGeometry(1.1, 0.05, 0.3), mat(0x2fbf71), 0.45, 1.8, 0);
                const pivot = new THREE.Group();
                pivot.add(leaf);
                pivot.rotation.set(0, (k / 5) * Math.PI * 2, -0.4);
                pivot.position.y = 0;
                palm.add(pivot);
            }
            g.add(place(palm, r, 1.6, 3.4));
        }
    } },
    volcano: { top: 0x4a2a35, rock: 0x3a2030, deco(g) {
        g.add(mesh(new THREE.CylinderGeometry(0.8, 3, 3.2, 9), mat(0x3b2430), 0, 1.6, -0.5));
        g.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 9), glow(0xff5e2a, 4), 0, 3.22, -0.5));
        g.add(mesh(new THREE.IcosahedronGeometry(0.35, 0), glow(0xff8a4a, 3), 0.2, 3.8, -0.4));
    } },
    forge: { top: 0x5a4636, rock: 0x3e3029, deco(g) {
        const anvil = new THREE.Group();
        anvil.add(mesh(new THREE.BoxGeometry(0.6, 0.6, 0.5), mat(0x3a3f4a), 0, 0.3, 0));
        anvil.add(mesh(new THREE.BoxGeometry(1.6, 0.35, 0.6), mat(0x4b5263), 0, 0.78, 0));
        anvil.position.set(1.2, 0, 0.6);
        g.add(anvil);
        g.add(mesh(new THREE.BoxGeometry(2, 2, 1.8), mat(0x6b4a3a), -1.2, 1, -1));
        g.add(mesh(new THREE.BoxGeometry(1, 0.8, 0.1), glow(0xffb84a, 4), -1.2, 0.8, -0.08));
        g.add(mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.6, 8), mat(0x4a3a30), -1.6, 2.8, -1.3));
    } },
    summit: { top: 0xe8ecff, rock: 0x6b7394, deco(g) {
        g.add(mesh(new THREE.ConeGeometry(2.6, 4.2, 7), mat(0x8890b0), -0.4, 2.1, -0.8));
        g.add(mesh(new THREE.ConeGeometry(1.05, 1.7, 7), mat(0xffffff), -0.4, 3.35, -0.8));
        g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 5), mat(0xdddddd), -0.4, 4.6, -0.8));
        g.add(mesh(new THREE.BoxGeometry(0.7, 0.4, 0.04), glow(0xffd24a, 2.5), -0.05, 5.05, -0.8));
    } }
};

function place(object, rand, min, max, y = 0) {
    for (let attempt = 0; attempt < 8; attempt++) {
        const angle = rand() * Math.PI * 2;
        const radius = min + rand() * (max - min);
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        // Keep the front of the island clear for the portal.
        if (z > 1.2 && Math.abs(x) < 1.8) continue;
        object.position.set(x, y, z);
        return object;
    }
    object.position.set(-2, y, -2);
    return object;
}

function buildIsland(chapter, index) {
    const biome = BIOMES[chapter.biome] || BIOMES.meadow;
    const rand = seeded(index + 7);
    const group = new THREE.Group();

    const rockGeometry = new THREE.CylinderGeometry(4.6, 1.1, 5.5, 9, 4);
    const position = rockGeometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
        const y = position.getY(i);
        if (y > 2.7) continue;
        position.setX(i, position.getX(i) * (0.85 + rand() * 0.3));
        position.setZ(i, position.getZ(i) * (0.85 + rand() * 0.3));
        position.setY(i, y + (rand() - 0.5) * 0.5);
    }
    rockGeometry.computeVertexNormals();
    group.add(mesh(rockGeometry, mat(biome.rock), 0, -2.75, 0));
    group.add(mesh(new THREE.CylinderGeometry(4.75, 4.6, 0.45, 9), mat(biome.top), 0, 0.1, 0));
    for (let i = 0; i < 4; i++) {
        const stone = mesh(new THREE.DodecahedronGeometry(0.3 + rand() * 0.4, 0), mat(biome.rock));
        stone.position.set((rand() - 0.5) * 6, -4.5 - rand() * 2, (rand() - 0.5) * 6);
        group.add(stone);
    }
    const deco = new THREE.Group();
    deco.position.y = 0.32;
    biome.deco(deco, rand);
    group.add(deco);

    const color = new THREE.Color(chapter.color);
    const portalMaterial = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4, flatShading: true });
    const portal = new THREE.Group();
    const ring = mesh(new THREE.TorusGeometry(1.25, 0.16, 8, 28), portalMaterial);
    portal.add(ring);
    const disc = mesh(new THREE.CircleGeometry(1.15, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    portal.add(disc);
    portal.position.set(0, 1.75, 2.6);
    group.add(portal);
    group.add(mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.25, 12), mat(0x2a2a40), 0, 0.42, 2.6));

    group.userData = { index, portal, ring, disc, portalMaterial, color, bob: rand() * Math.PI * 2 };
    return group;
}

function water() {
    const geometry = new THREE.PlaneGeometry(600, 600, 180, 180);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uCamera: { value: new THREE.Vector3() } },
        vertexShader: `
uniform float uTime;
varying vec3 vWorld;
varying float vWave;
void main() {
    vec3 p = position;
    float w = sin(p.x * 0.18 + uTime * 0.9) * 0.35 + sin(p.z * 0.22 + uTime * 0.7) * 0.3 + sin((p.x + p.z) * 0.5 + uTime * 1.6) * 0.08;
    p.y += w;
    vWave = w;
    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
}`,
        fragmentShader: `
uniform float uTime;
uniform vec3 uCamera;
varying vec3 vWorld;
varying float vWave;
void main() {
    vec3 deep = vec3(0.02, 0.02, 0.09);
    vec3 shallow = vec3(0.12, 0.06, 0.3);
    vec3 color = mix(deep, shallow, smoothstep(-0.5, 0.6, vWave));
    float grid = smoothstep(0.96, 1.0, abs(sin(vWorld.x * 0.25))) + smoothstep(0.96, 1.0, abs(sin(vWorld.z * 0.25)));
    color += vec3(0.25, 0.1, 0.5) * grid * 0.18;
    float sparkle = pow(max(0.0, sin(vWorld.x * 3.1 + uTime * 2.0) * sin(vWorld.z * 2.7 - uTime * 1.3)), 24.0);
    color += vec3(0.6, 0.9, 1.0) * sparkle * 0.6;
    float dist = length(vWorld.xz - uCamera.xz);
    vec3 fog = vec3(0.09, 0.03, 0.17);
    color = mix(color, fog, smoothstep(30.0, 150.0, dist));
    gl_FragColor = vec4(color, 1.0);
}`
    });
    const plane = new THREE.Mesh(geometry, material);
    plane.position.y = -3.4;
    return plane;
}

function sky() {
    const material = new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
varying vec3 vDir;
void main() {
    float h = vDir.y;
    vec3 horizon = vec3(0.32, 0.08, 0.3);
    vec3 mid = vec3(0.09, 0.03, 0.17);
    vec3 top = vec3(0.01, 0.01, 0.04);
    vec3 color = mix(horizon, mid, smoothstep(-0.05, 0.15, h));
    color = mix(color, top, smoothstep(0.15, 0.7, h));
    gl_FragColor = vec4(color, 1.0);
}`
    });
    return new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), material);
}

function stars() {
    const count = 1600;
    const positions = new Float32Array(count * 3);
    const rand = seeded(99);
    for (let i = 0; i < count; i++) {
        const theta = rand() * Math.PI * 2;
        const phi = Math.acos(rand() * 0.95);
        positions.set([Math.sin(phi) * Math.cos(theta) * 420, Math.cos(phi) * 420, Math.sin(phi) * Math.sin(theta) * 420], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }));
}

function fireflies(count, length) {
    const positions = new Float32Array(count * 3);
    const base = [];
    const rand = seeded(5);
    for (let i = 0; i < count; i++) {
        const point = [(rand() - 0.5) * 50, -1 + rand() * 9, 10 - rand() * length];
        base.push([...point, rand() * Math.PI * 2]);
        positions.set(point, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: 0xffe08a, size: 0.22, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    points.userData.base = base;
    return points;
}

export function createHub(container, options) {
    const { chapters } = options;
    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
        return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.id = 'hub-canvas';
    container.append(renderer.domElement);

    const labels = new CSS2DRenderer();
    labels.domElement.className = 'pointer-events-none absolute inset-0';
    container.append(labels.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x170830, 40, 140);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1200);
    scene.add(sky(), stars());
    const sea = water();
    scene.add(sea);

    const moon = mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffe9f6, fog: false }), -120, 90, -320);
    scene.add(moon);
    scene.add(new THREE.HemisphereLight(0x9f8cff, 0x1a0b2e, 1.1));
    const moonLight = new THREE.DirectionalLight(0xffd9f2, 1.6);
    moonLight.position.set(-40, 60, 30);
    scene.add(moonLight);
    const focusLight = new THREE.PointLight(0xffffff, 40, 22, 1.6);
    scene.add(focusLight);

    const islands = chapters.map((chapter, index) => {
        const island = buildIsland(chapter, index);
        island.position.copy(islandPosition(index));
        scene.add(island);
        const label = document.createElement('div');
        label.className = 'hub-label';
        label.dataset.island = index;
        const object = new CSS2DObject(label);
        object.position.set(0, 6.4, 0);
        island.add(object);
        island.userData.label = label;
        return island;
    });

    // A dotted, glowing route between the islands.
    const curve = new THREE.CatmullRomCurve3(islands.map(island => island.position.clone().add(new THREE.Vector3(0, 0.6, 0))));
    const dots = 260;
    const dotMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), dots);
    const dotT = [];
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < dots; i++) {
        const t = i / (dots - 1);
        const point = curve.getPointAt(t);
        // Skip the dots inside an island.
        const near = islands.some(island => island.position.distanceTo(point) < 5.2);
        matrix.makeTranslation(point.x, near ? -100 : point.y - 1.2, point.z);
        dotMesh.setMatrixAt(i, matrix);
        dotT.push(t);
    }
    scene.add(dotMesh);

    const flies = fireflies(220, chapters.length * SPACING + 20);
    scene.add(flies);

    const beam = mesh(new THREE.CylinderGeometry(0.9, 2.2, 40, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    scene.add(beam);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.55, 0.55);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    let selected = options.selected || 0;
    const cameraTarget = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();
    const lookNow = new THREE.Vector3();
    const goal = index => {
        const p = islands[index].position;
        lookTarget.set(p.x * 0.75, 0.5, p.z - 2);
        cameraTarget.set(p.x * 0.55 + 4, 9.5, p.z + 21);
    };
    goal(selected);
    camera.position.copy(cameraTarget).add(new THREE.Vector3(10, 14, 30));
    lookNow.copy(lookTarget);

    function refresh() {
        let lastOpen = 0;
        islands.forEach((island, index) => {
            const open = options.isOpen(index);
            if (open) lastOpen = index;
            const { portalMaterial, disc, color, label } = island.userData;
            portalMaterial.emissive.copy(open ? color : new THREE.Color(0x111111));
            portalMaterial.color.copy(open ? color : new THREE.Color(0x555566));
            disc.visible = open;
            const { stars: got, max } = options.starsFor(index);
            label.className = `hub-label ${open ? '' : 'hub-label-locked'}`;
            label.innerHTML = `
<button class="flex cursor-pointer items-center gap-2 rounded-full border bg-void-950/80 py-1 pr-3 pl-1 text-left whitespace-nowrap shadow-lg backdrop-blur transition hover:scale-105 ${index === selected ? 'scale-110 border-white/60' : 'border-white/15'}">
  <span class="grid size-7 place-items-center rounded-full text-sm font-black text-void-950" style="background:${open ? chapters[index].color : '#555'}">${open ? index + 1 : '&#128274;'}</span>
  <span class="text-sm font-semibold">${esc(chapters[index].title)}</span>
  ${open ? `<span class="font-mono text-xs text-neon-gold">&#9733; ${got}/${max}</span>` : ''}
</button>`;
        });
        const colors = new THREE.Color();
        const reached = (lastOpen + 0.5) / Math.max(1, chapters.length - 1);
        dotT.forEach((t, i) => {
            colors.set(t <= reached ? 0xffd24a : 0x3a2f63);
            dotMesh.setColorAt(i, colors);
        });
        dotMesh.instanceColor.needsUpdate = true;
    }

    function select(index) {
        selected = Math.max(0, Math.min(chapters.length - 1, index));
        goal(selected);
        refresh();
    }

    // Clicks on an island or its label.
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downAt = null;
    const onDown = event => {
        downAt = [event.clientX, event.clientY];
    };
    const onUp = event => {
        const label = event.target.closest?.('[data-island]');
        if (label) return options.onPick?.(Number(label.dataset.island));
        if (!downAt || Math.hypot(event.clientX - downAt[0], event.clientY - downAt[1]) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(pointer, camera);
        const hit = raycaster.intersectObjects(islands, true)[0];
        if (!hit) return;
        let object = hit.object;
        while (object && object.userData.index === undefined) object = object.parent;
        if (object) options.onPick?.(object.userData.index);
    };
    container.addEventListener('pointerdown', onDown);
    container.addEventListener('pointerup', onUp);

    function resize() {
        const width = container.clientWidth || window.innerWidth;
        const height = container.clientHeight || window.innerHeight;
        renderer.setSize(width, height, false);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        labels.setSize(width, height);
        composer.setSize(width, height);
        bloom.resolution.set(width / 2, height / 2);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    refresh();

    let time = 0;
    let running = true;
    const fliesBase = flies.userData.base;
    const flyPositions = flies.geometry.attributes.position;
    const stop = ticker(dt => {
        if (!running) return;
        time += dt;
        const ease = 1 - Math.pow(0.04, dt);
        camera.position.lerp(cameraTarget, ease);
        lookNow.lerp(lookTarget, ease);
        camera.position.x += Math.sin(time * 0.3) * 0.004;
        camera.lookAt(lookNow);
        sea.material.uniforms.uTime.value = time;
        sea.material.uniforms.uCamera.value.copy(camera.position);
        islands.forEach((island, index) => {
            const data = island.userData;
            island.position.y = Math.sin(time * 0.8 + data.bob) * 0.35;
            data.ring.rotation.z = time * (index === selected ? 1.6 : 0.4);
            data.disc.material.opacity = 0.16 + Math.sin(time * 3 + index) * 0.06;
        });
        const focus = islands[selected].position;
        focusLight.position.set(focus.x, focus.y + 6, focus.z + 5);
        beam.position.set(focus.x, focus.y + 20, focus.z);
        beam.material.opacity = 0.06 + Math.sin(time * 2) * 0.02;
        for (let i = 0; i < fliesBase.length; i++) {
            const [x, y, z, phase] = fliesBase[i];
            flyPositions.setXYZ(i, x + Math.sin(time * 0.5 + phase) * 0.8, y + Math.sin(time * 0.9 + phase * 2) * 0.6, z + Math.cos(time * 0.4 + phase) * 0.8);
        }
        flyPositions.needsUpdate = true;
        composer.render();
        labels.render(scene, camera);
    });

    return {
        select, refresh,
        get selected() {
            return selected;
        },
        pause() {
            running = false;
        },
        resume() {
            running = true;
            resize();
        },
        destroy() {
            stop();
            observer.disconnect();
            container.removeEventListener('pointerdown', onDown);
            container.removeEventListener('pointerup', onUp);
            renderer.dispose();
            renderer.domElement.remove();
            labels.domElement.remove();
        }
    };
}
