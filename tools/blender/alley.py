# A procedural rain-soaked night alley (test scene, not wired into the game).
#   blender -b --factory-startup --python tools/blender/alley.py -- wide|tall [percent] [samples] [depthonly]
# Writes tools/art-src/blender/alley-<name>.png, alley-<name>-depth.png (8-bit, near = white) and alley.blend.
# Everything is generated here: no HDRIs, models or textures from outside.
import bpy
import sys
import os
import math
import random
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import forge_common as fc  # noqa: E402

OUT = os.path.normpath(os.path.join(HERE, '..', 'art-src', 'blender'))
os.makedirs(OUT, exist_ok=True)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WHICH = argv[0] if argv else 'wide'
PERCENT = int(argv[1]) if len(argv) > 1 else 100
SAMPLES = int(argv[2]) if len(argv) > 2 else 160
DEPTH_ONLY = len(argv) > 3 and argv[3] == 'depthonly'

rng = random.Random(7)
scene = fc.reset_scene()
fc.use_gpu(scene, SAMPLES)
scene.cycles.max_bounces = 8
scene.cycles.volume_bounces = 1
scene.cycles.sample_clamp_indirect = 6.0
scene.cycles.sample_clamp_direct = 0.0
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception as error:
    print('view transform:', error)

W = 4.4            # street width
HALF = W / 2
R90 = math.radians(90)


# ------------------------------------------------------------------ materials
def nodes_of(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    return mat, nodes, links, bsdf


def wall_coords(nodes, links, axis):
    """Object coordinates turned so a texture's XY plane lies on the wall. axis 'x': wall faces along X."""
    coord = nodes.new('ShaderNodeTexCoord')
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(coord.outputs['Object'], sep.inputs[0])
    comb = nodes.new('ShaderNodeCombineXYZ')
    order = ('Y', 'Z', 'X') if axis == 'x' else ('X', 'Z', 'Y')
    for target, source in zip(('X', 'Y', 'Z'), order):
        links.new(sep.outputs[source], comb.inputs[target])
    return coord, comb.outputs[0]


def mat_wall(name, base, base2, roughness=0.55, tile=None, axis='x'):
    """Stained concrete or small glazed tiles, with rain streaks running down."""
    mat, nodes, links, bsdf = nodes_of(name)
    coord, vec = wall_coords(nodes, links, axis)
    big = nodes.new('ShaderNodeTexNoise')
    big.inputs['Scale'].default_value = 0.6
    big.inputs['Detail'].default_value = 8
    big.inputs['Roughness'].default_value = 0.7
    links.new(coord.outputs['Object'], big.inputs['Vector'])
    # streaks: noise stretched vertically
    mapping = nodes.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = (5.0, 0.18, 1.0)
    links.new(vec, mapping.inputs['Vector'])
    streak = nodes.new('ShaderNodeTexNoise')
    streak.inputs['Scale'].default_value = 1.5
    streak.inputs['Detail'].default_value = 5
    links.new(mapping.outputs[0], streak.inputs['Vector'])
    mixer = nodes.new('ShaderNodeMix')
    mixer.data_type = 'RGBA'
    links.new(big.outputs['Fac'], mixer.inputs[0])
    mixer.inputs[6].default_value = (*base, 1)
    mixer.inputs[7].default_value = (*base2, 1)
    dirt = nodes.new('ShaderNodeMix')
    dirt.data_type = 'RGBA'
    dirt.blend_type = 'MULTIPLY'
    ramp = nodes.new('ShaderNodeMapRange')
    ramp.inputs['From Min'].default_value = 0.45
    ramp.inputs['From Max'].default_value = 0.75
    links.new(streak.outputs['Fac'], ramp.inputs['Value'])
    links.new(ramp.outputs['Result'], dirt.inputs[0])
    links.new(mixer.outputs[2], dirt.inputs[6])
    dirt.inputs[7].default_value = (0.25, 0.23, 0.2, 1)
    color = dirt.outputs[2]
    height = big.outputs['Fac']
    bump_strength = 0.25
    if tile:
        brick = nodes.new('ShaderNodeTexBrick')
        brick.inputs['Scale'].default_value = 1.0
        brick.inputs['Brick Width'].default_value = tile[0]
        brick.inputs['Row Height'].default_value = tile[1]
        brick.inputs['Mortar Size'].default_value = 0.006
        brick.inputs['Color1'].default_value = (1, 1, 1, 1)
        brick.inputs['Color2'].default_value = (0.8, 0.8, 0.8, 1)
        brick.inputs['Mortar'].default_value = (0.25, 0.25, 0.25, 1)
        links.new(vec, brick.inputs['Vector'])
        tiles = nodes.new('ShaderNodeMix')
        tiles.data_type = 'RGBA'
        tiles.blend_type = 'MULTIPLY'
        tiles.inputs[0].default_value = 1.0
        links.new(color, tiles.inputs[6])
        links.new(brick.outputs['Color'], tiles.inputs[7])
        color = tiles.outputs[2]
        height = brick.outputs['Fac']
        bump_strength = -0.5
    links.new(color, bsdf.inputs['Base Color'])
    rough = nodes.new('ShaderNodeMapRange')
    rough.inputs['To Min'].default_value = roughness - 0.25
    rough.inputs['To Max'].default_value = roughness + 0.15
    links.new(streak.outputs['Fac'], rough.inputs['Value'])
    links.new(rough.outputs['Result'], bsdf.inputs['Roughness'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = bump_strength
    bump.inputs['Distance'].default_value = 0.02
    links.new(height, bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_shutter(name, color, axis='x'):
    """Roll-up shutter: horizontal corrugation as bump, worn paint."""
    mat, nodes, links, bsdf = nodes_of(name)
    coord, vec = wall_coords(nodes, links, axis)
    wave = nodes.new('ShaderNodeTexWave')
    wave.bands_direction = 'Y'
    wave.inputs['Scale'].default_value = 5.5
    links.new(vec, wave.inputs['Vector'])
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 2.0
    noise.inputs['Detail'].default_value = 8
    links.new(coord.outputs['Object'], noise.inputs['Vector'])
    mixer = nodes.new('ShaderNodeMix')
    mixer.data_type = 'RGBA'
    links.new(noise.outputs['Fac'], mixer.inputs[0])
    mixer.inputs[6].default_value = (*color, 1)
    mixer.inputs[7].default_value = (color[0] * 0.4, color[1] * 0.35, color[2] * 0.3, 1)
    links.new(mixer.outputs[2], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = 0.6
    bsdf.inputs['Roughness'].default_value = 0.38
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.9
    bump.inputs['Distance'].default_value = 0.03
    links.new(wave.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_asphalt():
    """Wet road: rough aggregate where it is high, mirror puddles where noise says the surface dips."""
    mat, nodes, links, bsdf = nodes_of('asphalt')
    coord = nodes.new('ShaderNodeTexCoord')
    puddle = nodes.new('ShaderNodeTexNoise')
    puddle.inputs['Scale'].default_value = 0.42
    puddle.inputs['Detail'].default_value = 6
    puddle.inputs['Roughness'].default_value = 0.62
    puddle.inputs['Distortion'].default_value = 0.6
    links.new(coord.outputs['Object'], puddle.inputs['Vector'])
    mask = nodes.new('ShaderNodeMapRange')      # 1 = standing water
    mask.interpolation_type = 'SMOOTHSTEP'
    mask.inputs['From Min'].default_value = 0.40
    mask.inputs['From Max'].default_value = 0.47
    mask.inputs['To Min'].default_value = 1.0
    mask.inputs['To Max'].default_value = 0.0
    links.new(puddle.outputs['Fac'], mask.inputs['Value'])
    grain = nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 90
    grain.inputs['Detail'].default_value = 3
    links.new(coord.outputs['Object'], grain.inputs['Vector'])
    stone = nodes.new('ShaderNodeTexVoronoi')
    stone.inputs['Scale'].default_value = 160
    links.new(coord.outputs['Object'], stone.inputs['Vector'])
    patch = nodes.new('ShaderNodeTexNoise')
    patch.inputs['Scale'].default_value = 1.3
    patch.inputs['Detail'].default_value = 4
    links.new(coord.outputs['Object'], patch.inputs['Vector'])
    base = nodes.new('ShaderNodeMix')
    base.data_type = 'RGBA'
    links.new(patch.outputs['Fac'], base.inputs[0])
    base.inputs[6].default_value = (0.018, 0.018, 0.02, 1)
    base.inputs[7].default_value = (0.05, 0.05, 0.052, 1)
    wet = nodes.new('ShaderNodeMix')
    wet.data_type = 'RGBA'
    links.new(mask.outputs['Result'], wet.inputs[0])
    links.new(base.outputs[2], wet.inputs[6])
    wet.inputs[7].default_value = (0.006, 0.006, 0.008, 1)
    links.new(wet.outputs[2], bsdf.inputs['Base Color'])
    rough = nodes.new('ShaderNodeMix')
    rough.data_type = 'FLOAT'
    links.new(mask.outputs['Result'], rough.inputs[0])
    damp = nodes.new('ShaderNodeMapRange')
    damp.inputs['To Min'].default_value = 0.2
    damp.inputs['To Max'].default_value = 0.5
    links.new(grain.outputs['Fac'], damp.inputs['Value'])
    links.new(damp.outputs['Result'], rough.inputs[2])
    rough.inputs[3].default_value = 0.012
    links.new(rough.outputs[0], bsdf.inputs['Roughness'])
    bsdf.inputs['Coat Weight'].default_value = 0.6
    bsdf.inputs['Coat Roughness'].default_value = 0.03
    # bump only outside the puddles, plus faint ripples inside them
    height = nodes.new('ShaderNodeMath')
    height.operation = 'ADD'
    links.new(grain.outputs['Fac'], height.inputs[0])
    links.new(stone.outputs['Distance'], height.inputs[1])
    dry = nodes.new('ShaderNodeMath')
    dry.operation = 'SUBTRACT'
    dry.inputs[0].default_value = 1.0
    links.new(mask.outputs['Result'], dry.inputs[1])
    strength = nodes.new('ShaderNodeMath')
    strength.operation = 'MULTIPLY'
    strength.inputs[1].default_value = 0.55
    links.new(dry.outputs[0], strength.inputs[0])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = 0.006
    links.new(strength.outputs[0], bump.inputs['Strength'])
    links.new(height.outputs[0], bump.inputs['Height'])
    ripple = nodes.new('ShaderNodeTexNoise')
    ripple.inputs['Scale'].default_value = 14
    ripple.inputs['Detail'].default_value = 2
    links.new(coord.outputs['Object'], ripple.inputs['Vector'])
    bump2 = nodes.new('ShaderNodeBump')
    bump2.inputs['Strength'].default_value = 0.035
    bump2.inputs['Distance'].default_value = 0.01
    links.new(ripple.outputs['Fac'], bump2.inputs['Height'])
    links.new(bump.outputs['Normal'], bump2.inputs['Normal'])
    links.new(bump2.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_window(name, color, strength):
    """A lit window: blinds and soft shapes inside, brightness varying per pane."""
    mat, nodes, links, bsdf = nodes_of(name)
    coord, vec = wall_coords(nodes, links, 'x')
    info = nodes.new('ShaderNodeObjectInfo')
    wave = nodes.new('ShaderNodeTexWave')
    wave.bands_direction = 'Y'
    wave.inputs['Scale'].default_value = 9.0
    links.new(vec, wave.inputs['Vector'])
    inside = nodes.new('ShaderNodeTexNoise')
    inside.inputs['Scale'].default_value = 1.7
    inside.inputs['Detail'].default_value = 2
    offset = nodes.new('ShaderNodeVectorMath')
    offset.operation = 'ADD'
    links.new(coord.outputs['Object'], offset.inputs[0])
    links.new(info.outputs['Location'], offset.inputs[1])
    links.new(offset.outputs[0], inside.inputs['Vector'])
    blinds = nodes.new('ShaderNodeMapRange')
    blinds.inputs['To Min'].default_value = 0.35
    blinds.inputs['To Max'].default_value = 1.0
    links.new(wave.outputs['Fac'], blinds.inputs['Value'])
    shape = nodes.new('ShaderNodeMapRange')
    shape.inputs['From Min'].default_value = 0.3
    shape.inputs['From Max'].default_value = 0.7
    shape.inputs['To Min'].default_value = 0.15
    shape.inputs['To Max'].default_value = 1.0
    links.new(inside.outputs['Fac'], shape.inputs['Value'])
    mul = nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    links.new(blinds.outputs['Result'], mul.inputs[0])
    links.new(shape.outputs['Result'], mul.inputs[1])
    per = nodes.new('ShaderNodeMapRange')
    per.inputs['To Min'].default_value = 0.35 * strength
    per.inputs['To Max'].default_value = 1.3 * strength
    links.new(info.outputs['Random'], per.inputs['Value'])
    final = nodes.new('ShaderNodeMath')
    final.operation = 'MULTIPLY'
    links.new(mul.outputs[0], final.inputs[0])
    links.new(per.outputs['Result'], final.inputs[1])
    bsdf.inputs['Base Color'].default_value = (0.02, 0.02, 0.02, 1)
    bsdf.inputs['Roughness'].default_value = 0.05
    bsdf.inputs['Emission Color'].default_value = (*color, 1)
    links.new(final.outputs[0], bsdf.inputs['Emission Strength'])
    return mat


def mat_lantern():
    """Paper lantern: warm glow, brighter in the middle, with horizontal ribs."""
    mat, nodes, links, bsdf = nodes_of('lantern')
    coord = nodes.new('ShaderNodeTexCoord')
    wave = nodes.new('ShaderNodeTexWave')
    wave.bands_direction = 'Z'
    wave.inputs['Scale'].default_value = 28
    links.new(coord.outputs['Object'], wave.inputs['Vector'])
    ribs = nodes.new('ShaderNodeMapRange')
    ribs.inputs['To Min'].default_value = 0.7
    ribs.inputs['To Max'].default_value = 1.5
    links.new(wave.outputs['Fac'], ribs.inputs['Value'])
    bsdf.inputs['Base Color'].default_value = (0.5, 0.05, 0.02, 1)
    bsdf.inputs['Roughness'].default_value = 0.7
    bsdf.inputs['Emission Color'].default_value = (1.0, 0.1, 0.02, 1)
    links.new(ribs.outputs['Result'], bsdf.inputs['Emission Strength'])
    return mat


M = {
    'asphalt': mat_asphalt(),
    'concrete': mat_wall('concrete', (0.16, 0.16, 0.16), (0.09, 0.09, 0.095), 0.6),
    'concrete_y': mat_wall('concrete_y', (0.15, 0.15, 0.15), (0.08, 0.08, 0.085), 0.6, axis='y'),
    'plaster': mat_wall('plaster', (0.22, 0.2, 0.16), (0.12, 0.11, 0.09), 0.65),
    'tile': mat_wall('tile', (0.2, 0.17, 0.13), (0.12, 0.1, 0.08), 0.3, tile=(0.24, 0.07)),
    'tile_blue': mat_wall('tile_blue', (0.05, 0.09, 0.12), (0.03, 0.05, 0.07), 0.28, tile=(0.12, 0.12)),
    'brick': mat_wall('brick', (0.13, 0.06, 0.045), (0.07, 0.035, 0.03), 0.5, tile=(0.22, 0.075)),
    'dark': mat_wall('dark', (0.045, 0.045, 0.05), (0.025, 0.025, 0.028), 0.5),
    'shutter': mat_shutter('shutter', (0.2, 0.22, 0.24)),
    'shutter_green': mat_shutter('shutter_green', (0.05, 0.14, 0.12)),
    'shutter_rust': mat_shutter('shutter_rust', (0.2, 0.1, 0.06)),
    'metal': fc.mat_surface('alley_metal', (0.12, 0.12, 0.13), roughness=0.35, metallic=0.9, bump=0.2, scale=60),
    'metal_dark': fc.mat_surface('alley_metal_dark', (0.02, 0.02, 0.022), roughness=0.4, metallic=0.8, bump=0.2, scale=60),
    'ac': fc.mat_surface('ac', (0.34, 0.33, 0.3), roughness=0.45, bump=0.25, scale=30, rough_var=0.2),
    'pipe': fc.mat_surface('pipe', (0.1, 0.09, 0.08), roughness=0.5, metallic=0.4, bump=0.3, scale=40),
    'rubber': fc.mat_surface('alley_rubber', (0.008, 0.008, 0.008), roughness=0.6),
    'glass': fc.mat_glass('alley_glass', (0.01, 0.012, 0.015), 0.03),
    'frame': fc.mat_surface('frame', (0.05, 0.05, 0.05), roughness=0.4, metallic=0.7),
    'panel': fc.mat_surface('sign_panel', (0.012, 0.012, 0.014), roughness=0.35),
    'paint': fc.mat_surface('paint', (0.5, 0.5, 0.46), roughness=0.35, bump=0.3, scale=25, rough_var=0.25),
    'awning_red': fc.mat_surface('awning_red', (0.25, 0.02, 0.02), roughness=0.6, bump=0.3, scale=80),
    'awning_blue': fc.mat_surface('awning_blue', (0.02, 0.04, 0.16), roughness=0.6, bump=0.3, scale=80),
    'awning_green': fc.mat_surface('awning_green', (0.02, 0.12, 0.07), roughness=0.6, bump=0.3, scale=80),
    'win_warm': mat_window('win_warm', (1.0, 0.55, 0.22), 1.6),
    'win_cool': mat_window('win_cool', (0.5, 0.78, 1.0), 1.3),
    'win_green': mat_window('win_green', (0.6, 1.0, 0.75), 1.6),
    'win_pink': mat_window('win_pink', (1.0, 0.3, 0.6), 1.6),
    'lantern': mat_lantern(),
    'shop_warm': fc.mat_emit('shop_warm', (1.0, 0.6, 0.3), 1.4),
    'shop_cool': fc.mat_emit('shop_cool', (0.7, 0.9, 1.0), 1.3),
    'vend': fc.mat_emit('vend', (0.8, 0.92, 1.0), 1.6),
}
NEON = {
    'magenta': (1.0, 0.03, 0.45), 'cyan': (0.05, 0.8, 1.0), 'red': (1.0, 0.05, 0.03), 'amber': (1.0, 0.45, 0.05),
    'green': (0.1, 1.0, 0.35), 'violet': (0.5, 0.15, 1.0), 'white': (1.0, 0.9, 0.8), 'blue': (0.1, 0.25, 1.0)
}
for key, color in NEON.items():
    M['neon_' + key] = fc.mat_emit('neon_' + key, color, 5.0)
    M['box_' + key] = fc.mat_emit('box_' + key, color, 1.1)
CAN_COLORS = [fc.mat_surface(f'can{i}', c, roughness=0.3, metallic=0.5) for i, c in enumerate([(0.7, 0.05, 0.05), (0.05, 0.2, 0.7), (0.8, 0.6, 0.05), (0.05, 0.5, 0.2), (0.8, 0.8, 0.8), (0.5, 0.1, 0.5)])]


# ------------------------------------------------------------------ builders
def glyph(center, right, up, size, mat, depth_axis, thickness=0.03, weight=0.075):
    """An invented sign character: a few strokes on a 3x3 lattice. Not a real script."""
    cx, cy, cz = center
    marks = [-0.36, 0.0, 0.36]
    strokes = []
    count = rng.randint(3, 6)
    for _ in range(count):
        kind = rng.choice('hhvvdbo')
        if kind == 'h':
            y = rng.choice(marks)
            a, b = sorted(rng.sample([-0.42, -0.15, 0.15, 0.42], 2))
            strokes.append(((a + b) / 2, y, b - a + weight, weight, 0))
        elif kind == 'v':
            x = rng.choice(marks)
            a, b = sorted(rng.sample([-0.42, -0.15, 0.15, 0.42], 2))
            strokes.append((x, (a + b) / 2, weight, b - a + weight, 0))
        elif kind == 'd':
            strokes.append((rng.choice([-0.2, 0.2]), rng.choice([-0.2, 0.2]), 0.5, weight, rng.choice([-0.8, 0.8])))
        elif kind == 'b':
            x, y = rng.choice([-0.2, 0.2]), rng.choice([-0.2, 0.2])
            for dx, dy, w, h in ((0, 0.14, 0.36, weight), (0, -0.14, 0.36, weight), (-0.14, 0, weight, 0.36), (0.14, 0, weight, 0.36)):
                strokes.append((x + dx, y + dy, w, h, 0))
        else:
            strokes.append((rng.choice(marks), rng.choice(marks), weight * 1.6, weight * 1.6, 0))
    for sx, sy, w, h, angle in strokes:
        pos = Vector(center) + Vector(right) * sx * size + Vector(up) * sy * size
        if depth_axis == 'y':
            fc.box('stroke', (w * size, thickness, h * size), mat, loc=pos, rot=(0, angle, 0), bevel=0.008, segments=1)
        else:
            fc.box('stroke', (thickness, w * size, h * size), mat, loc=pos, rot=(angle, 0, 0), bevel=0.008, segments=1)


def vertical_sign(side, y, z, height, width, color, lightbox):
    """A sign hanging out over the street, readable from down the alley; glyphs stacked top to bottom."""
    x = side * (HALF - 0.25 - width / 2)
    fc.box('sign_back', (width, 0.16, height), M['panel'], loc=(x, y, z), bevel=0.015)
    for bracket_z in (z + height / 2 - 0.2, z - height / 2 + 0.2):
        fc.rod('sign_bracket', (x, y, bracket_z), (side * (HALF + 0.3), y, bracket_z), 0.02, M['metal_dark'])
    cells = max(2, int(height / (width * 0.95)))
    cell = height / cells
    for face in (-1, 1):
        fy = y + face * 0.085
        if lightbox:
            fc.box('sign_face', (width - 0.08, 0.02, height - 0.08), M['box_' + color], loc=(x, fy, z), bevel=0)
            ink, dy = M['panel'], face * 0.012
        else:
            ink, dy = M['neon_' + color], face * 0.02
        for index in range(cells):
            cz = z + height / 2 - cell * (index + 0.5)
            glyph((x, fy + dy, cz), (1, 0, 0), (0, 0, 1), min(width, cell) * 0.78, ink, 'y')
    if not lightbox:
        # a border tube round the panel
        hw, hh = width / 2 - 0.04, height / 2 - 0.04
        pts = [(x - hw, y - 0.1, z - hh), (x + hw, y - 0.1, z - hh), (x + hw, y - 0.1, z + hh), (x - hw, y - 0.1, z + hh)]
        for a, b in zip(pts, pts[1:] + pts[:1]):
            fc.rod('sign_tube', a, b, 0.012, M['neon_' + rng.choice(['white', color])])


def flat_sign(side, y, z, length, height, color, lightbox, face_x):
    """A sign flat on the facade above a shopfront; glyphs run along it."""
    x = face_x - side * 0.06
    fc.box('flat_back', (0.1, length, height), M['panel'], loc=(x, y, z), bevel=0.012)
    fx = x - side * 0.055
    if lightbox:
        fc.box('flat_face', (0.02, length - 0.08, height - 0.08), M['box_' + color], loc=(fx, y, z), bevel=0)
        ink, dx = M['panel'], -side * 0.012
    else:
        ink, dx = M['neon_' + color], -side * 0.02
    cells = max(2, int(length / (height * 0.95)))
    cell = length / cells
    for index in range(cells):
        cy = y - length / 2 + cell * (index + 0.5)
        glyph((fx + dx, cy, z), (0, 1, 0), (0, 0, 1), min(height, cell) * 0.78, ink, 'x')


def lantern(pos, scale=1.0):
    x, y, z = pos
    body = fc.sphere('lantern', 0.2 * scale, M['lantern'], loc=pos, scale=(1, 1, 1.25))
    fc.cyl('lantern_cap', 0.09 * scale, 0.05 * scale, M['rubber'], loc=(x, y, z + 0.25 * scale), bevel=0.005, verts=16)
    fc.cyl('lantern_foot', 0.09 * scale, 0.05 * scale, M['rubber'], loc=(x, y, z - 0.25 * scale), bevel=0.005, verts=16)
    fc.rod('lantern_cord', (x, y, z + 0.26 * scale), (x, y, z + 0.5 * scale), 0.006, M['rubber'])
    return body


def ac_unit(side, face_x, y, z):
    x = face_x - side * 0.2
    fc.box('ac', (0.34, 0.82, 0.56), M['ac'], loc=(x, y, z), bevel=0.02)
    fc.cyl('ac_fan', 0.2, 0.02, M['metal_dark'], loc=(x - side * 0.172, y - 0.12, z), rot=(0, R90, 0), bevel=0, verts=24)
    fc.torus('ac_ring', 0.21, 0.012, M['ac'], loc=(x - side * 0.178, y - 0.12, z), rot=(0, R90, 0), seg=24, ring=6)
    for k in range(4):
        fc.box('ac_grille', (0.012, 0.42, 0.012), M['ac'], loc=(x - side * 0.182, y - 0.12, z - 0.15 + k * 0.1), bevel=0)
    for dy in (-0.3, 0.3):
        fc.box('ac_bracket', (0.4, 0.03, 0.03), M['metal_dark'], loc=(x, y + dy, z - 0.3), bevel=0)
    fc.tube('ac_hose', [(x, y + 0.4, z + 0.1), (x + side * 0.1, y + 0.5, z - 0.3), (x + side * 0.17, y + 0.5, z - 1.4)], 0.018, M['rubber'])


def window(side, face_x, y, z, width, height, lit_chance):
    x = face_x
    fc.box('win_frame', (0.1, width + 0.12, height + 0.12), M['frame'], loc=(x, y, z), bevel=0.01)
    roll = rng.random()
    if roll < lit_chance:
        mat = M[rng.choices(['win_warm', 'win_cool', 'win_green', 'win_pink'], [5, 3, 1.5, 1])[0]]
    else:
        mat = M['glass']
    fc.box('win_pane', (0.04, width, height), mat, loc=(x - side * 0.04, y, z), bevel=0)
    fc.box('win_mullion', (0.05, 0.035, height), M['frame'], loc=(x - side * 0.05, y, z), bevel=0)
    fc.box('win_sill', (0.18, width + 0.2, 0.04), M['concrete'], loc=(x - side * 0.05, y, z - height / 2 - 0.08), bevel=0.008)


def shopfront(side, face_x, y0, length, kind):
    """Ground floor of one building."""
    y = y0 + length / 2
    x = face_x
    if kind == 'shutter':
        mat = M[rng.choice(['shutter', 'shutter_green', 'shutter_rust', 'shutter'])]
        fc.box('shutter', (0.06, length - 0.7, 2.5), mat, loc=(x - side * 0.01, y, 1.25), bevel=0.0)
        fc.box('shutter_box', (0.22, length - 0.6, 0.26), M['metal'], loc=(x - side * 0.08, y, 2.62), bevel=0.02)
        for dy in (-(length - 0.7) / 2, (length - 0.7) / 2):
            fc.box('shutter_rail', (0.1, 0.07, 2.5), M['metal'], loc=(x - side * 0.03, y + dy, 1.25), bevel=0.008)
    elif kind == 'shop':
        glow = M[rng.choice(['shop_warm', 'shop_warm', 'shop_cool'])]
        fc.box('shop_light', (0.02, length - 0.9, 2.1), glow, loc=(x - side * 0.012, y, 1.3), bevel=0)
        fc.box('shop_glass', (0.03, length - 0.9, 2.1), M['glass'], loc=(x - side * 0.09, y, 1.3), bevel=0)
        n = max(2, int((length - 0.9) / 1.0))
        for k in range(n + 1):
            fc.box('shop_mullion', (0.08, 0.06, 2.2), M['frame'], loc=(x - side * 0.1, y - (length - 0.9) / 2 + k * (length - 0.9) / n, 1.3), bevel=0.006)
        fc.box('shop_base', (0.14, length - 0.8, 0.3), M['tile_blue'], loc=(x - side * 0.03, y, 0.15), bevel=0.01)
        # silhouettes inside: shelves and bottles between the glow and the glass
        for k in range(rng.randint(4, 8)):
            fc.box('shop_item', (0.05, rng.uniform(0.1, 0.5), rng.uniform(0.2, 1.1)), M['rubber'], loc=(x - side * 0.05, y + rng.uniform(-(length - 1.2) / 2, (length - 1.2) / 2), rng.uniform(0.5, 1.5)), bevel=0)
        # cloth strips over the door
        for k in range(4):
            fc.box('noren', (0.02, 0.3, 0.55), M[rng.choice(['awning_blue', 'awning_red'])], loc=(x - side * 0.17, y - 0.5 + k * 0.32, 2.05), rot=(side * rng.uniform(-0.08, 0.08), 0, 0), bevel=0)
    else:  # service wall: door, meters, conduits
        fc.box('door', (0.06, 0.9, 2.05), M['metal'], loc=(x - side * 0.02, y - length * 0.2, 1.03), bevel=0.01)
        fc.sphere('door_knob', 0.03, M['metal'], loc=(x - side * 0.07, y - length * 0.2 + 0.35, 1.0))
        fc.box('door_lamp', (0.08, 0.3, 0.06), M['box_white'], loc=(x - side * 0.08, y - length * 0.2, 2.3), bevel=0.01)
        for k in range(3):
            fc.box('meter', (0.14, 0.26, 0.36), M['ac'], loc=(x - side * 0.08, y + length * 0.12 + k * 0.34, 1.5), bevel=0.015)
            fc.rod('meter_pipe', (x - side * 0.08, y + length * 0.12 + k * 0.34, 1.3), (x - side * 0.08, y + length * 0.12 + k * 0.34, 0.0), 0.016, M['pipe'])
    # awning over shops and some shutters
    if kind == 'shop' or rng.random() < 0.35:
        mat = M[rng.choice(['awning_red', 'awning_blue', 'awning_green'])]
        fc.box('awning', (1.0, length - 0.5, 0.04), mat, loc=(x - side * 0.48, y, 2.72), rot=(0, side * math.radians(20), 0), bevel=0.0)
        fc.box('awning_valance', (0.02, length - 0.5, 0.22), mat, loc=(x - side * 0.95, y, 2.45), bevel=0)
        for dy in (-(length - 0.6) / 2, (length - 0.6) / 2):
            fc.rod('awning_arm', (x, y + dy, 2.3), (x - side * 0.93, y + dy, 2.55), 0.012, M['metal'])
        return True
    return False


def building(side, y0, length, height, inset, wall, lit_chance=0.3, kind=None):
    face_x = side * (HALF + inset)
    depth = 7.0
    fc.box('building', (depth, length - 0.04, height), M[wall], loc=(face_x + side * depth / 2, y0 + length / 2, height / 2), bevel=0.0)
    # exposed side walls where the neighbour sits further back
    fc.box('parapet', (0.25, length, 0.3), M['concrete'], loc=(face_x + side * 0.1, y0 + length / 2, height + 0.1), bevel=0.02)
    floors = int((height - 3.0) / 2.9)
    kind = kind or rng.choices(['shutter', 'shop', 'service'], [3, 4, 2])[0]
    has_awning = shopfront(side, face_x, y0, length, kind)
    fc.box('ground_band', (0.16, length, 0.22), M['concrete'], loc=(face_x - side * 0.02, y0 + length / 2, 3.0), bevel=0.02)
    columns = max(1, int(length / 1.7))
    spacing = length / columns
    win_w, win_h = min(1.15, spacing - 0.45), rng.choice([1.2, 1.35, 1.5])
    for floor in range(floors):
        z = 3.0 + 2.9 * floor + 1.55
        for col in range(columns):
            y = y0 + spacing * (col + 0.5)
            window(side, face_x, y, z, win_w, win_h, lit_chance)
            if rng.random() < 0.3:
                ac_unit(side, face_x, y + rng.uniform(-0.1, 0.1), z - win_h / 2 - 0.55)
        if rng.random() < 0.6:  # balcony rail or ledge
            zl = z - win_h / 2 - 0.22
            fc.box('ledge', (0.5, length - 0.3, 0.08), M['concrete'], loc=(face_x - side * 0.25, y0 + length / 2, zl), bevel=0.015)
            if rng.random() < 0.6:
                fc.box('rail_top', (0.03, length - 0.3, 0.03), M['metal_dark'], loc=(face_x - side * 0.48, y0 + length / 2, zl + 0.85), bevel=0)
                posts = int((length - 0.3) / 0.14)
                for k in range(posts + 1):
                    fc.box('rail_post', (0.014, 0.014, 0.85), M['metal_dark'], loc=(face_x - side * 0.48, y0 + 0.15 + k * (length - 0.3) / posts, zl + 0.43), bevel=0, segments=1)
    # drain pipes and conduits
    for _ in range(rng.randint(1, 3)):
        py = y0 + rng.choice([0.12, length - 0.12, rng.uniform(0.3, length - 0.3)])
        radius = rng.choice([0.04, 0.055, 0.03])
        fc.rod('drain', (face_x - side * (radius + 0.02), py, 0), (face_x - side * (radius + 0.02), py, height), radius, M['pipe'])
        for z in range(1, int(height), 2):
            fc.box('pipe_clamp', (radius * 2.6, 0.04, 0.04), M['metal_dark'], loc=(face_x - side * (radius + 0.02), py, z + 0.3), bevel=0)
    if rng.random() < 0.7:
        zc = rng.uniform(3.15, 3.5)
        fc.rod('conduit', (face_x - side * 0.04, y0, zc), (face_x - side * 0.04, y0 + length, zc), 0.022, M['pipe'])
    return face_x, kind, has_awning


def pole(side, y):
    x = side * (HALF - 0.28)
    fc.cyl('pole', 0.13, 9.0, M['concrete_y'], loc=(x, y, 4.5), bevel=0, radius2=0.1, verts=20)
    for z in (7.6, 8.4):
        fc.box('pole_arm', (1.5, 0.08, 0.08), M['metal_dark'], loc=(x - side * 0.3, y, z), bevel=0.01)
        for dx in (-0.6, -0.2, 0.2, 0.6):
            fc.cyl('insulator', 0.035, 0.1, M['paint'], loc=(x - side * 0.3 + dx, y, z + 0.09), bevel=0.01, verts=12)
    fc.cyl('transformer', 0.26, 0.75, M['metal'], loc=(x - side * 0.42, y, 6.6), bevel=0.04, verts=24)
    fc.box('pole_box', (0.3, 0.2, 0.45), M['ac'], loc=(x - side * 0.2, y - 0.02, 2.4), bevel=0.02)
    fc.rod('lamp_arm', (x, y, 5.6), (x - side * 0.9, y, 5.8), 0.025, M['metal_dark'])
    fc.box('lamp_head', (0.5, 0.18, 0.08), M['metal_dark'], loc=(x - side * 0.95, y, 5.8), bevel=0.02)
    fc.box('lamp_glow', (0.4, 0.12, 0.02), M['box_white'], loc=(x - side * 0.95, y, 5.75), bevel=0)
    lamp = bpy.data.lights.new('street_lamp', 'SPOT')
    lamp.color = (0.75, 1.0, 0.9)
    lamp.energy = 900
    lamp.spot_size = math.radians(120)
    lamp.spot_blend = 0.6
    lamp.shadow_soft_size = 0.15
    lamp_obj = bpy.data.objects.new('street_lamp', lamp)
    lamp_obj.location = (x - side * 0.95, y, 5.7)
    fc.link(lamp_obj)
    fc.box('pole_band', (0.3, 0.3, 0.5), M['paint'], loc=(x, y, 1.2), bevel=0.1)
    return x


def catenary(a, b, sag, radius=0.012):
    a, b = Vector(a), Vector(b)
    pts = []
    for k in range(7):
        t = k / 6
        p = a.lerp(b, t)
        p.z -= sag * 4 * t * (1 - t)
        pts.append(tuple(p))
    return fc.tube('cable', pts, radius, M['rubber'], resolution=6)


def vending(side, face_x, y):
    x = face_x - side * 0.4
    fc.box('vend_body', (0.72, 1.05, 1.85), M['paint'], loc=(x, y, 0.95), bevel=0.02)
    fx = x - side * 0.365
    fc.box('vend_panel', (0.02, 0.9, 0.95), M['vend'], loc=(fx, y, 1.3), bevel=0)
    fc.box('vend_glass', (0.02, 0.92, 0.97), M['glass'], loc=(fx - side * 0.06, y, 1.3), bevel=0)
    for row in range(3):
        fc.box('vend_shelf', (0.08, 0.9, 0.025), M['frame'], loc=(fx - side * 0.03, y, 0.92 + row * 0.31), bevel=0)
        for col in range(8):
            fc.cyl('can', 0.04, 0.2, rng.choice(CAN_COLORS), loc=(fx - side * 0.035, y - 0.385 + col * 0.11, 1.04 + row * 0.31), bevel=0.005, verts=12)
            fc.box('can_button', (0.012, 0.05, 0.02), M['box_' + rng.choice(['cyan', 'red', 'cyan'])], loc=(fx - side * 0.075, y - 0.385 + col * 0.11, 0.9 + row * 0.31), bevel=0)
    fc.box('vend_slot', (0.03, 0.6, 0.18), M['rubber'], loc=(fx - side * 0.005, y, 0.3), bevel=0.01)
    fc.box('vend_coin', (0.03, 0.12, 0.3), M['metal'], loc=(fx - side * 0.005, y + 0.4, 0.65), bevel=0.01)
    fc.box('vend_brand', (0.02, 0.9, 0.14), M['box_blue'], loc=(fx - side * 0.005, y, 1.84 - 0.02), bevel=0)


# ------------------------------------------------------------------ the street
ground = fc.box('ground', (40, 120, 0.2), M['asphalt'], loc=(0, 40, -0.1), bevel=0)
for side in (-1, 1):
    fc.box('gutter', (0.45, 120, 0.03), M['concrete_y'], loc=(side * (HALF - 0.22), 40, 0.005), bevel=0.01)
    fc.box('line', (0.1, 120, 0.004), M['paint'], loc=(side * (HALF - 0.62), 40, 0.002), bevel=0)
for y in (6.5, 17, 30):
    fc.cyl('manhole', 0.36, 0.012, M['metal_dark'], loc=(rng.uniform(-0.6, 0.6), y, 0.004), bevel=0.004)

walls = ['concrete', 'tile', 'plaster', 'brick', 'dark', 'tile_blue', 'concrete', 'tile']
neon_names = list(NEON)
awning_spots = []
shops = []
for side in (-1, 1):
    y = -8.0
    index = 0
    while y < 62:
        length = rng.uniform(4.2, 7.0)
        height = rng.uniform(8.5, 17.0) + (6 if y > 35 else 0)
        inset = rng.choice([0.0, 0.0, 0.25, 0.5])
        face_x, kind, has_awning = building(side, y, length, height, inset, rng.choice(walls), lit_chance=0.4, kind='shop' if (-3 < y < 14 and rng.random() < (0.9 if side > 0 else 0.5)) else None)
        mid = y + length / 2
        if has_awning:
            awning_spots.append((side, face_x, y, length))
        if kind == 'shop':
            shops.append((side, face_x, y, length))
            flat_sign(side, mid, 3.35, length - 1.0, 0.55, rng.choice(neon_names), rng.random() < 0.6, face_x)
        # hanging signs: denser further in, so the view stacks up
        for _ in range(rng.choice([1, 1, 2, 2])):
            sign_h = rng.uniform(1.8, 4.2)
            vertical_sign(side, y + rng.uniform(0.6, length - 0.6), rng.uniform(3.6 + sign_h / 2, min(height, 11) - sign_h / 2), sign_h, rng.uniform(0.6, 0.85), rng.choice(neon_names), rng.random() < 0.45)
        y += length
        index += 1

# the far end: a tall block across the alley with a big sign
fc.box('end_block', (30, 6, 26), M['dark'], loc=(0, 66, 13), bevel=0)
for k in range(9):
    for j in range(6):
        if rng.random() < 0.45:
            fc.box('end_win', (1.1, 0.05, 1.3), M[rng.choice(['win_warm', 'win_cool', 'win_pink'])], loc=(-6 + k * 1.5, 62.96, 4.5 + j * 3.0), bevel=0)
fc.box('end_sign', (5.0, 0.1, 2.2), M['box_magenta'], loc=(0.4, 62.9, 9.5), bevel=0)
for k in range(4):
    glyph((-1.4 + k * 1.2, 62.83, 9.5), (1, 0, 0), (0, 0, 1), 1.3, M['panel'], 'y', thickness=0.03, weight=0.1)

# utility poles with runs of cable, and cables sagging across the street
pole_points = []
for k, y in enumerate((3.2, 15.5, 28, 41, 54)):
    side = -1 if k % 2 == 0 else 1
    px = pole(side, y)
    pole_points.append((px - side * 0.3, y, side))
for (xa, ya, sa), (xb, yb, sb) in zip(pole_points, pole_points[1:]):
    for z, dx in ((7.7, -0.5), (7.7, 0.3), (8.5, -0.2), (8.5, 0.5), (6.9, 0.0)):
        catenary((xa + dx * 0.8, ya, z), (xb + dx * 0.8, yb, z), rng.uniform(0.25, 0.6), 0.011)
for _ in range(16):
    y = rng.uniform(1.5, 45)
    z = rng.uniform(4.2, 9.5)
    catenary((-HALF - 0.1, y, z), (HALF + 0.1, y + rng.uniform(-2.5, 2.5), z + rng.uniform(-1.2, 1.2)), rng.uniform(0.2, 0.7), rng.choice([0.008, 0.012, 0.018]))

# lantern strings under the awnings, and one string across the street
for side, face_x, y0, length in awning_spots:
    if y0 < 3:
        continue
    count = max(2, int(length / 1.5))
    for k in range(count):
        lantern((face_x - side * 1.05, y0 + 0.5 + k * (length - 1.0) / max(1, count - 1), 2.05), 0.75)
string_y = 11.5
catenary((-HALF, string_y, 4.6), (HALF, string_y + 0.8, 4.6), 0.55, 0.006)
for k in range(1, 8):
    t = k / 8
    lantern((-HALF + W * t, string_y + 0.8 * t, 4.6 - 0.55 * 4 * t * (1 - t) - 0.5), 0.85)

# vending machines, bins, crates and a bollard or two
vending(1, HALF, 4.6)
vending(1, HALF, 5.75)
vending(-1, -HALF, 19.0)
for _ in range(10):
    side = rng.choice([-1, 1])
    y = rng.uniform(2, 40)
    kind = rng.choice(['bin', 'crate', 'crate', 'cone'])
    x = side * (HALF - rng.uniform(0.3, 0.55))
    if kind == 'bin':
        fc.cyl('bin', 0.24, 0.75, M[rng.choice(['metal', 'awning_blue', 'awning_green'])], loc=(x, y, 0.375), bevel=0.02, radius2=0.27, verts=24)
        fc.cyl('bin_lid', 0.29, 0.05, M['metal_dark'], loc=(x, y, 0.77), bevel=0.015, verts=24)
    elif kind == 'crate':
        for level in range(rng.randint(1, 3)):
            fc.box('crate', (0.38, 0.55, 0.3), M[rng.choice(['awning_red', 'awning_blue', 'paint', 'awning_green'])], loc=(x + rng.uniform(-0.03, 0.03), y, 0.15 + level * 0.3), rot=(0, 0, rng.uniform(-0.15, 0.15)), bevel=0.015)
    else:
        fc.cyl('cone', 0.16, 0.6, M['awning_red'], loc=(x, y, 0.3), bevel=0, radius2=0.03, verts=16)
        fc.box('cone_base', (0.36, 0.36, 0.03), M['rubber'], loc=(x, y, 0.015), bevel=0.005)

# practical lights that help the signs light the fog and the road
for (x, y, z, color, power) in (
        (-1.2, 9, 5.5, NEON['magenta'], 160), (1.3, 14, 6.0, NEON['cyan'], 200), (-1.0, 22, 5.0, NEON['amber'], 120),
        (1.0, 30, 6.5, NEON['magenta'], 250), (0.0, 44, 7.0, NEON['cyan'], 500), (0, 58, 9, NEON['magenta'], 1200),
        (1.2, 5.2, 1.6, (0.8, 0.92, 1.0), 25)):
    data = bpy.data.lights.new('practical', 'POINT')
    data.color = color
    data.energy = power
    data.shadow_soft_size = 0.4
    obj = bpy.data.objects.new('practical', data)
    obj.location = (x, y, z)
    fc.link(obj)

# sky glow and fog
world = scene.world
world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links
wn.clear()
w_out = wn.new('ShaderNodeOutputWorld')
w_bg = wn.new('ShaderNodeBackground')
w_bg.inputs['Color'].default_value = (0.05, 0.03, 0.09, 1)
w_bg.inputs['Strength'].default_value = 0.7
wl.new(w_bg.outputs[0], w_out.inputs['Surface'])

fog = fc.box('fog', (30, 90, 34), None, loc=(0, 28, 16.5), bevel=0)
fog_mat = bpy.data.materials.new('fog')
fog_mat.use_nodes = True
fn, fl = fog_mat.node_tree.nodes, fog_mat.node_tree.links
fn.clear()
f_out = fn.new('ShaderNodeOutputMaterial')
f_vol = fn.new('ShaderNodeVolumePrincipled')
f_vol.inputs['Color'].default_value = (0.8, 0.85, 1.0, 1)
f_vol.inputs['Density'].default_value = 0.016
f_vol.inputs['Anisotropy'].default_value = 0.55
fl.new(f_vol.outputs[0], f_out.inputs['Volume'])
fog.data.materials.append(fog_mat)

# ------------------------------------------------------------------ camera and render
if WHICH == 'tall':
    cam = fc.camera('cam', (-0.35, -1.5, 1.55), (0.25, 14, 4.4), lens=20)
    scene.render.resolution_x, scene.render.resolution_y = 900, 1600
else:
    cam = fc.camera('cam', (-0.5, -1.5, 1.4), (0.3, 14, 3.6), lens=22)
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
cam.data.sensor_width = 36
cam.data.clip_end = 200
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 9.0
cam.data.dof.aperture_fstop = 2.0
scene.render.resolution_percentage = PERCENT
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.exposure = 0.0

if WHICH == 'wide' and not DEPTH_ONLY:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'alley.blend'))

if not DEPTH_ONLY:
    raw = os.path.join(OUT, f'alley-{WHICH}-raw.png')
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    image = fc.load_rgba(raw)
    k = image.shape[1] / 1600 if WHICH == 'wide' else image.shape[1] / 900
    final = fc.bloom(image, threshold=0.78, sigmas=(2.5 * k, 9 * k, 30 * k), weights=(0.35, 0.3, 0.25), keep_alpha=False)
    fc.save_rgba(os.path.join(OUT, f'alley-{WHICH}.png'), final)
    os.remove(raw)
    print('beauty done', flush=True)

# depth: every surface emits its distance from the camera; no fog, no blur, a few samples
far = 70.0
depth_mat = bpy.data.materials.new('depth')
depth_mat.use_nodes = True
dn, dl = depth_mat.node_tree.nodes, depth_mat.node_tree.links
dn.clear()
d_out = dn.new('ShaderNodeOutputMaterial')
d_emit = dn.new('ShaderNodeEmission')
d_cam = dn.new('ShaderNodeCameraData')
d_map = dn.new('ShaderNodeMapRange')
d_map.inputs['From Max'].default_value = far
dl.new(d_cam.outputs['View Z Depth'], d_map.inputs['Value'])
dl.new(d_map.outputs['Result'], d_emit.inputs['Color'])
dl.new(d_emit.outputs[0], d_out.inputs['Surface'])
fog.hide_render = True
bpy.context.view_layer.material_override = depth_mat
w_bg.inputs['Color'].default_value = (1, 1, 1, 1)
w_bg.inputs['Strength'].default_value = 1.0
cam.data.dof.use_dof = False
scene.view_settings.view_transform = 'Raw'
scene.view_settings.look = 'None'
scene.cycles.samples = 8
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.render.image_settings.color_depth = '16'      # 8 bits of linear depth band badly once inverted
raw = os.path.join(OUT, f'alley-{WHICH}-depth-raw.png')
scene.render.filepath = raw
bpy.ops.render.render(write_still=True)
depth = fc.load_rgba(raw, data=True)[:, :, 0]
lo, hi = float(depth.min()), float(depth.max())
# near = white, stored as normalised inverse depth (disparity) so the foreground keeps most of the 8 bits
z = np.maximum(depth, 1e-4) * far
z_near, z_far = max(lo * far, 0.5), hi * far
norm = np.clip((1.0 / z - 1.0 / z_far) / (1.0 / z_near - 1.0 / z_far), 0, 1)
fc.save_rgba(os.path.join(OUT, f'alley-{WHICH}-depth.png'), np.dstack([norm, norm, norm, np.ones_like(norm)]))
os.remove(raw)
print('done alley', WHICH, 'depth range', lo * far, hi * far)
