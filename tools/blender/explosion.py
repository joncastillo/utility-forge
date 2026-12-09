# Class Invaders explosions: animated procedural volumes (noise-warped density, blackbody heat that cools into
# smoke), a fire light that decays with the heat, motion-blurred sparks and tumbling debris shards.
#   blender -b --factory-startup --python tools/blender/explosion.py -- <kind> [frame_px] [samples] [only]
#   kind: drone | boss | hit | ground       only: comma list of frames to render (quick looks), default all
# Writes tools/art-src/blender/fx-<kind>-fNN.png (straight alpha, fire's light packed into alpha so it reads
# additive over any background), fx-<kind>-sheet.png (grid, COLS frames per row) and fx-<kind>-preview.png.
import bpy
import sys
import os
import math
import random
import numpy as np
from mathutils import Vector, Euler

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import forge_common as fc  # noqa: E402

OUT = os.path.normpath(os.path.join(HERE, '..', 'art-src', 'blender'))
os.makedirs(OUT, exist_ok=True)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
KIND = argv[0] if argv else 'drone'
FPS = 24

# Each blob is one fireball: centre, radius, delay (s), seed, squash (x, y, z), heat life (s), rise (units/s).
KINDS = {
    'drone': dict(frames=20, px=320, ortho=3.4, cols=5, sparks=40, spark_speed=(3.5, 9.0), debris=9,
                  blobs=[((0, 0, 0), 0.85, 0.0, 3, (1, 1, 1), 0.42, 0.55),
                         ((0.42, 0.1, 0.22), 0.42, 0.05, 8, (1, 1, 1), 0.3, 0.7),
                         ((-0.45, -0.1, -0.15), 0.38, 0.08, 13, (1.2, 1, 0.9), 0.3, 0.5),
                         ((0.05, 0.15, -0.5), 0.34, 0.1, 19, (1, 1, 1), 0.25, 0.4)],
                  light=900, smoke=1.0, center=(0, 0, 0.1)),
    'boss': dict(frames=28, px=384, ortho=4.6, cols=7, sparks=80, spark_speed=(2.6, 7.5), debris=16,
                 blobs=[((0, 0, 0), 1.0, 0.0, 5, (1.15, 1, 0.95), 0.55, 0.5),
                        ((-0.75, 0.15, 0.25), 0.55, 0.12, 11, (1, 1, 1), 0.4, 0.6),
                        ((0.8, -0.1, -0.15), 0.6, 0.22, 17, (1, 1, 1), 0.4, 0.6),
                        ((0.1, 0.2, 0.45), 0.5, 0.34, 23, (1, 1, 1), 0.35, 0.7)],
                 light=2200, smoke=1.1, center=(0, 0, 0.15)),
    'hit': dict(frames=10, px=192, ortho=2.2, cols=5, sparks=34, spark_speed=(3.0, 7.0), debris=3,
                blobs=[((0, 0, 0), 0.32, 0.0, 2, (1, 1, 1), 0.16, 0.3),
                       ((0.15, 0.05, 0.12), 0.2, 0.03, 6, (1, 1, 1), 0.12, 0.4)],
                light=350, smoke=0.45, center=(0, 0, 0)),
    'ground': dict(frames=18, px=320, ortho=3.4, cols=6, sparks=50, spark_speed=(2.2, 5.5), debris=10,
                   blobs=[((0, 0, -0.75), 0.75, 0.0, 4, (1.7, 1.2, 0.75), 0.38, 0.6),
                          ((-0.5, 0.1, -0.7), 0.45, 0.07, 9, (1.3, 1, 0.8), 0.3, 0.7),
                          ((0.55, -0.1, -0.72), 0.45, 0.11, 14, (1.3, 1, 0.8), 0.3, 0.7)],
                   light=900, smoke=1.0, center=(0, 0, 0.35), floor=-0.95),
}
K = KINDS[KIND]
FRAMES = K['frames']
PX = int(argv[1]) if len(argv) > 1 and argv[1] != '-' else K['px']
SAMPLES = int(argv[2]) if len(argv) > 2 else 64
ONLY = [int(x) for x in argv[3].split(',')] if len(argv) > 3 else list(range(1, FRAMES + 1))
DURATION = (FRAMES - 1) / FPS

random.seed(KIND)
scene = fc.reset_scene()
fc.use_gpu(scene, SAMPLES)
scene.render.film_transparent = True
scene.render.fps = FPS
scene.render.resolution_x = scene.render.resolution_y = PX
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.color_depth = '16'
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 1.0
scene.frame_start, scene.frame_end = 1, FRAMES
for name, value in (('volume_bounces', 1), ('volume_step_rate', 1.6), ('volume_preview_step_rate', 2.0), ('volume_max_steps', 256)):
    try:
        setattr(scene.cycles, name, value)
    except Exception as error:
        print('volume setting', name, error)
try:
    scene.view_settings.view_transform = 'Standard'
except Exception:
    pass

# World: almost black with a little storm colour, so smoke picks up a cool ambient.
world = scene.world
world.use_nodes = True
bg = world.node_tree.nodes.get('Background') or world.node_tree.nodes.new('ShaderNodeBackground')
bg.inputs['Color'].default_value = (0.03, 0.035, 0.07, 1)
bg.inputs['Strength'].default_value = 0.6
out = world.node_tree.nodes.get('World Output') or world.node_tree.nodes.new('ShaderNodeOutputWorld')
world.node_tree.links.new(bg.outputs['Background'], out.inputs['Surface'])

cam = fc.camera('cam', (0, -12, 0), (0, 0, 0), ortho=K['ortho'])
cam.location = (K['center'][0], -12, K['center'][2])
cam.rotation_euler = (math.radians(90), 0, 0)
# The city's neon on the smoke: magenta from the lower left, cyan from the right, a cold top.
fc.area_light('magenta', (-4, -3, -2.5), (0, 0, 0), (1.0, 0.1, 0.55), 150, size=3)
fc.area_light('cyan', (4, -2.5, -1.0), (0, 0, 0), (0.15, 0.8, 1.0), 80, size=3)
fc.area_light('sky', (0.5, -2, 5), (0, 0, 0), (0.6, 0.7, 1.0), 140, size=4)


def node(tree, kind, **inputs):
    n = tree.nodes.new(kind)
    for key, value in inputs.items():
        if key.startswith('_'):
            setattr(n, key[1:], value)
        else:
            n.inputs[key].default_value = value
    return n


def math_node(tree, op, a=None, b=None, clamp=False):
    n = tree.nodes.new('ShaderNodeMath')
    n.operation = op
    n.use_clamp = clamp
    for index, value in enumerate((a, b)):
        if value is None:
            continue
        if isinstance(value, (int, float)):
            n.inputs[index].default_value = value
        else:
            tree.links.new(value, n.inputs[index])
    return n.outputs[0]


def fire_material(name, seed):
    """Density and heat from a warped noise ball. Values driven per frame: radius R, heat H, density D,
    erosion E (raises the noise floor so smoke breaks into wisps) and time W (evolves the noise)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    L = tree.links
    output = tree.nodes.new('ShaderNodeOutputMaterial')
    vol = tree.nodes.new('ShaderNodeVolumePrincipled')
    L.new(vol.outputs[0], output.inputs['Volume'])
    params = {key: tree.nodes.new('ShaderNodeValue') for key in ('R', 'H', 'D', 'E', 'W')}
    for key, n in params.items():
        n.label = key
    coord = tree.nodes.new('ShaderNodeTexCoord')
    # warp: low-frequency 4D noise pushes the lookup around, so the ball boils instead of scaling
    warp = node(tree, 'ShaderNodeTexNoise', _noise_dimensions='4D', Scale=1.3, Detail=2.0, Roughness=0.5)
    L.new(coord.outputs['Object'], warp.inputs['Vector'])
    L.new(params['W'].outputs[0], warp.inputs['W'])
    centered = node(tree, 'ShaderNodeVectorMath', _operation='SUBTRACT')
    L.new(warp.outputs['Color'], centered.inputs[0])
    centered.inputs[1].default_value = (0.5, 0.5, 0.5)
    scaled = node(tree, 'ShaderNodeVectorMath', _operation='SCALE')
    L.new(centered.outputs[0], scaled.inputs[0])
    scaled.inputs['Scale'].default_value = 0.75
    p = node(tree, 'ShaderNodeVectorMath', _operation='ADD')
    L.new(coord.outputs['Object'], p.inputs[0])
    L.new(scaled.outputs[0], p.inputs[1])
    length = node(tree, 'ShaderNodeVectorMath', _operation='LENGTH')
    L.new(p.outputs[0], length.inputs[0])
    dist = math_node(tree, 'DIVIDE', length.outputs['Value'], params['R'].outputs[0])
    # detail noise: billows
    detail = node(tree, 'ShaderNodeTexNoise', _noise_dimensions='4D', Scale=2.4, Detail=10.0, Roughness=0.6, Lacunarity=2.2)
    detail.inputs['W'].default_value = 0
    L.new(p.outputs[0], detail.inputs['Vector'])
    wseed = math_node(tree, 'ADD', params['W'].outputs[0], float(seed) * 7.31)
    L.new(wseed, detail.inputs['W'])
    L.new(wseed, warp.inputs['W'])
    # billowy surface: the noise pushes the edge of the ball in and out (cauliflower), then a tight falloff
    bump = math_node(tree, 'SUBTRACT', 0.5, detail.outputs['Fac'])
    edge = math_node(tree, 'MULTIPLY_ADD', bump, 0.9)
    L.new(dist, edge.node.inputs[2])
    shell = node(tree, 'ShaderNodeMapRange', _interpolation_type='SMOOTHERSTEP')
    shell.inputs['From Min'].default_value = 0.8
    shell.inputs['From Max'].default_value = 1.0
    shell.inputs['To Min'].default_value = 1.0
    shell.inputs['To Max'].default_value = 0.0
    L.new(edge, shell.inputs['Value'])
    billow = node(tree, 'ShaderNodeMapRange', _interpolation_type='SMOOTHSTEP')
    L.new(detail.outputs['Fac'], billow.inputs['Value'])
    L.new(params['E'].outputs[0], billow.inputs['From Min'])
    billow.inputs['From Max'].default_value = 0.68
    billow.inputs['To Min'].default_value = 0.0
    billow.inputs['To Max'].default_value = 1.0
    # heat: hottest in the core of the billowy ball, scaled by H
    core = node(tree, 'ShaderNodeMapRange', _interpolation_type='SMOOTHSTEP')
    core.inputs['From Min'].default_value = 1.0
    core.inputs['From Max'].default_value = 0.25
    L.new(edge, core.inputs['Value'])
    heat = math_node(tree, 'MULTIPLY', core.outputs['Result'], math_node(tree, 'ADD', detail.outputs['Fac'], 0.25))
    heat = math_node(tree, 'MULTIPLY', heat, params['H'].outputs[0], clamp=True)
    # hot gas is thin and glowing; soot (dense, dark) is what is left once it cools
    thin = math_node(tree, 'MULTIPLY_ADD', heat, -0.85)
    thin.node.inputs[2].default_value = 1.0
    density = math_node(tree, 'MULTIPLY', shell.outputs['Result'], billow.outputs['Result'])
    density = math_node(tree, 'MULTIPLY', density, params['D'].outputs[0])
    density = math_node(tree, 'MULTIPLY', density, math_node(tree, 'MAXIMUM', thin, 0.12))
    L.new(density, vol.inputs['Density'])
    temp = math_node(tree, 'MULTIPLY_ADD', heat, 2900.0)
    temp.node.inputs[2].default_value = 650.0
    black = tree.nodes.new('ShaderNodeBlackbody')
    L.new(temp, black.inputs['Temperature'])
    L.new(black.outputs['Color'], vol.inputs['Emission Color'])
    strength = math_node(tree, 'POWER', heat, 2.0)
    strength = math_node(tree, 'MULTIPLY', strength, 60.0)
    strength = math_node(tree, 'MULTIPLY', strength, shell.outputs['Result'])
    L.new(strength, vol.inputs['Emission Strength'])
    vol.inputs['Color'].default_value = (0.13, 0.12, 0.115, 1)
    vol.inputs['Absorption Color'].default_value = (0.0, 0.0, 0.0, 1)
    vol.inputs['Anisotropy'].default_value = 0.25
    return mat, params


def smoothstep(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


blobs = []
for index, (center, radius, delay, seed, squash, life, rise) in enumerate(K['blobs']):
    mat, params = fire_material(f'fire{index}', seed)
    span = radius * 2.6
    obj = fc.box(f'domain{index}', (span, span, span * 1.15), mat, loc=center, bevel=0)
    obj.scale = squash
    blobs.append(dict(obj=obj, params=params, center=Vector(center), radius=radius, delay=delay, life=life, rise=rise, squash=squash))

fire_light = bpy.data.lights.new('fire', 'POINT')
fire_light.color = (1.0, 0.55, 0.2)
fire_light.shadow_soft_size = K['blobs'][0][1] * 0.6
light_obj = bpy.data.objects.new('fire', fire_light)
light_obj.location = K['blobs'][0][0]
fc.link(light_obj)

# ---------------------------------------------------------------- sparks and debris
spark_mat = fc.mat_emit('spark', (1.0, 0.5, 0.15), 110)
spark_hot = fc.mat_emit('spark_hot', (1.0, 0.85, 0.55), 160)
shard_mat = fc.mat_surface('shard', (0.05, 0.05, 0.055), roughness=0.35, metallic=0.9, bump=0.3, scale=60)
ember_mat = fc.mat_emit('ember', (1.0, 0.3, 0.06), 14)
GRAVITY = 7.0
floor = K.get('floor')


def ballistic(p0, v0, t, drag=1.3):
    """Position under gravity and linear drag (closed form)."""
    k = drag
    e = (1 - math.exp(-k * t)) / k
    x = p0.x + v0.x * e
    y = p0.y + v0.y * e
    z = p0.z + (v0.z + GRAVITY / k) * e - GRAVITY * t / k
    if floor is not None and z < floor:
        z = floor
    return Vector((x, y, z))


def random_dir(up_bias=0.25, flat=False):
    while True:
        v = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))
        if 0.1 < v.length <= 1:
            break
    v.normalize()
    v.z += up_bias
    if flat:
        v.z = abs(v.z) * 0.45 + 0.08
    return v.normalized()


def key_path(obj, p0, v0, born, die, drag, size, spin=None):
    for frame in range(0, FRAMES + 2):
        t = (frame - 1) / FPS - born
        alive = 0 <= t <= die
        obj.location = ballistic(p0, v0, max(0.0, t), drag)
        s = size * (1 - smoothstep(die * 0.6, die, t)) if alive else 0.0
        obj.scale = (s, s, s)
        obj.keyframe_insert('location', frame=frame)
        obj.keyframe_insert('scale', frame=frame)
        if spin is not None:
            obj.rotation_euler = Euler((spin[0] * t, spin[1] * t, spin[2] * t))
            obj.keyframe_insert('rotation_euler', frame=frame)


main_center = Vector(K['blobs'][0][0])
flat = KIND == 'ground'
lo, hi = K['spark_speed']
for index in range(K['sparks']):
    spark = fc.sphere(f'spark{index}', 0.0095, spark_hot if index % 3 == 0 else spark_mat)
    direction = random_dir(0.2 if not flat else 0, flat)
    speed = random.uniform(lo, hi) * (1.0 if index % 4 else 1.35)
    born = random.uniform(0, 0.08)
    die = random.uniform(0.25, 0.75) * (0.6 if KIND == 'hit' else 1)
    start = main_center + direction * K['blobs'][0][1] * random.uniform(0.05, 0.35)
    key_path(spark, start, direction * speed, born, die, 1.6, random.uniform(0.6, 1.3) * (1.2 if KIND == 'boss' else 1))

for index in range(K['debris']):
    bm_size = random.uniform(0.05, 0.12) * (1.4 if KIND == 'boss' else 1)
    shard = fc.box(f'shard{index}', (bm_size, bm_size * random.uniform(0.3, 0.7), bm_size * random.uniform(0.6, 1.6)),
                   shard_mat, bevel=0.004, segments=1, taper=(random.uniform(0.1, 0.6), random.uniform(0.3, 1)))
    if index % 3 == 0:  # a glowing hot edge on some
        fc.box(f'ember{index}', (bm_size * 0.9, bm_size * 0.15, bm_size * 0.15), ember_mat, loc=(0, 0, -bm_size * 0.45), bevel=0, parent=shard)
    direction = random_dir(0.55, flat)
    speed = random.uniform(1.6, 3.8)
    spin = [random.uniform(-14, 14) for _ in range(3)]
    key_path(shard, main_center + direction * K['blobs'][0][1] * 0.3, direction * speed, random.uniform(0.045, 0.08), DURATION * random.uniform(0.75, 1.1), 0.9, 1.0, spin)


def drive(frame):
    t_global = (frame - 1) / FPS
    total_light = 0.0
    for blob in blobs:
        t = t_global - blob['delay']
        p = blob['params']
        if t < 0:
            p['D'].outputs[0].default_value = 0.0
            p['H'].outputs[0].default_value = 0.0
            p['R'].outputs[0].default_value = 0.05
            continue
        life = blob['life']
        u = t / max(1e-3, DURATION - blob['delay'])  # 0..1 over what is left of the clip
        R = blob['radius'] * (0.42 + 0.5 * (1 - math.exp(-t * 9.0)) + 0.28 * u)
        heat = math.exp(-t / (life * 0.95)) * (1 - smoothstep(life * 0.8, life * 1.4, t))
        heat = 1.7 * heat if t < 0.02 else 1.25 * heat  # white-hot first frame
        density = (14.0 + 10.0 * smoothstep(0.1, 0.5, u)) * (1 - smoothstep(0.45, 1.0, u)) * K['smoke']
        erosion = 0.3 + 0.32 * smoothstep(0.25, 1.0, u)
        p['R'].outputs[0].default_value = R
        p['H'].outputs[0].default_value = heat
        p['D'].outputs[0].default_value = density
        p['E'].outputs[0].default_value = erosion
        p['W'].outputs[0].default_value = t * 1.6
        obj = blob['obj']
        obj.location = blob['center'] + Vector((0, 0, blob['rise'] * t * (0.5 + u)))
        total_light += heat * blob['radius']
    fire_light.energy = K['light'] * min(2.5, total_light) ** 1.6


bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f'fx-{KIND}.blend'))


def tonemap(rgba):
    """Premultiplied linear -> straight-alpha sRGB, with the fire's light packed into alpha."""
    rgb = np.maximum(rgba[:, :, :3], 0)
    a = np.clip(rgba[:, :, 3], 0, 1)
    # soft shoulder that desaturates the hottest core towards white, like film
    peak = rgb.max(axis=2, keepdims=True)
    mapped = 1 - np.exp(-rgb * 1.15)
    white = np.clip((peak - 1.2) / 6.0, 0, 1)
    mapped = mapped * (1 - white * 0.5) + white * 0.5 * (1 - np.exp(-peak * 1.15))
    srgb = np.where(mapped <= 0.0031308, mapped * 12.92, 1.055 * np.power(np.clip(mapped, 0, 1), 1 / 2.4) - 0.055)
    light = srgb.max(axis=2)
    alpha = np.maximum(a, np.clip(light * 1.05, 0, 1))
    straight = srgb / np.maximum(alpha, 1e-4)[:, :, None]
    return np.dstack([np.clip(straight, 0, 1), alpha]).astype(np.float32)


frames = []
for frame in ONLY:
    scene.frame_set(frame)
    drive(frame)
    raw = os.path.join(OUT, f'fx-{KIND}-raw.exr')
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(raw)
    data = np.empty(PX * PX * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    data = data.reshape(PX, PX, 4)
    if frame == ONLY[0]:
        a = data[:, :, 3]
        print('alpha range', float(a.min()), float(a.max()), 'rgb max at alpha<0.05', float(data[:, :, :3][a < 0.05].max(initial=0)))
    rgba = tonemap(data)
    rgba = fc.bloom(rgba, threshold=0.7, sigmas=(2 * PX / 320, 7 * PX / 320), weights=(0.35, 0.25))
    fc.save_rgba(os.path.join(OUT, f'fx-{KIND}-f{frame:02d}.png'), rgba)
    frames.append(rgba)
    print(f'rendered {KIND} frame {frame}/{FRAMES}', flush=True)
os.remove(raw)

cols = K['cols'] if len(frames) == FRAMES else len(frames)
rows = math.ceil(len(frames) / cols)
blank = np.zeros_like(frames[0])
grid = [np.concatenate([frames[r * cols + c] if r * cols + c < len(frames) else blank for c in range(cols)], axis=1) for r in range(rows)]
# image rows are stored bottom-up: the first row of frames goes last
sheet = np.concatenate(grid[::-1], axis=0)
name = 'sheet' if len(frames) == FRAMES else 'test'
fc.save_rgba(os.path.join(OUT, f'fx-{KIND}-{name}.png'), sheet)
fc.save_rgba(os.path.join(OUT, f'fx-{KIND}-{name}-preview.png'), fc.preview(sheet))
print('done', KIND, len(frames), 'frames')
