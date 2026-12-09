# Class Invaders background: a wet rooftop under a neon-lit storm, rendered as three layers for parallax.
#   blender -b --factory-startup --python tools/blender/rooftop.py -- <tall|wide> [percent] [samples] [layers]
#   layers: comma list of sky,city,roof (default all)
# sky  : storm clouds lit from below by the city, with a lightning-lit core (opaque)
# city : distant skyline with lit windows and aerial haze (alpha)
# roof : wet rooftop, parapet and railing, water tank, AC units, antennas, neon signs (alpha)
# Each pass hides the other layers from camera rays only, so puddles still reflect the sky and the signs.
# Writes tools/art-src/blender/roof-<orient>-<layer>.png, roof-<orient>-comp.png and rooftop.blend.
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
ORIENT = argv[0] if argv else 'tall'
PERCENT = int(argv[1]) if len(argv) > 1 else 100
SAMPLES = int(argv[2]) if len(argv) > 2 else 192
PASSES = argv[3].split(',') if len(argv) > 3 else ['sky', 'city', 'roof']
rng = random.Random(7)
R90 = math.radians(90)

scene = fc.reset_scene()
fc.use_gpu(scene, SAMPLES)
scene.cycles.max_bounces = 8
scene.cycles.glossy_bounces = 4
scene.cycles.volume_bounces = 1
scene.cycles.sample_clamp_indirect = 6.0
for name, value in (('volume_step_rate', 4.0), ('volume_max_steps', 512)):
    try:
        setattr(scene.cycles, name, value)
    except Exception as error:
        print('setting', name, error)
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception as error:
    print('view transform:', error)
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.color_depth = '16'

GROUPS = {'sky': [], 'city': [], 'roof': []}
current = 'roof'


def put(obj):
    GROUPS[current].append(obj)
    return obj


_orig_link = fc.link


def _link(obj, parent=None):  # every object the helpers make is filed under the layer being built
    _orig_link(obj, parent)
    GROUPS[current].append(obj)
    return obj


fc.link = _link


# ------------------------------------------------------------------ materials
def nodes_of(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    return mat, nodes, links, bsdf


def tex(nodes, links, kind, vector, **inputs):
    n = nodes.new(kind)
    for key, value in inputs.items():
        if key.startswith('_'):
            setattr(n, key[1:], value)
        else:
            n.inputs[key].default_value = value
    if vector is not None:
        links.new(vector, n.inputs['Vector'])
    return n


def maprange(nodes, links, value, a, b, c, d, smooth=False):
    n = nodes.new('ShaderNodeMapRange')
    if smooth:
        n.interpolation_type = 'SMOOTHSTEP'
    n.inputs['From Min'].default_value = a
    n.inputs['From Max'].default_value = b
    n.inputs['To Min'].default_value = c
    n.inputs['To Max'].default_value = d
    links.new(value, n.inputs['Value'])
    return n.outputs['Result']


def mix_rgb(nodes, links, fac, a, b, blend='MIX'):
    n = nodes.new('ShaderNodeMix')
    n.data_type = 'RGBA'
    n.blend_type = blend
    for socket, value in ((0, fac), (6, a), (7, b)):
        if isinstance(value, tuple):
            n.inputs[socket].default_value = value if len(value) == 4 else (*value, 1)
        elif isinstance(value, (int, float)):
            n.inputs[socket].default_value = value
        else:
            links.new(value, n.inputs[socket])
    return n.outputs[2]


def mat_roof_floor():
    """Wet concrete pavers: tar-filled joints, grime, moss-dark edges, roughness that varies, standing water
    that mirrors the sky in the dips, and rain rings in the puddles."""
    mat, nodes, links, bsdf = nodes_of('roof_floor')
    coord = nodes.new('ShaderNodeTexCoord')
    obj = coord.outputs['Object']
    pavers = tex(nodes, links, 'ShaderNodeTexBrick', obj, Scale=1.0, **{'Brick Width': 1.2, 'Row Height': 0.9, 'Mortar Size': 0.018, 'Mortar Smooth': 0.3})
    pavers.offset = 0.5
    pavers.inputs['Color1'].default_value = (1, 1, 1, 1)
    pavers.inputs['Color2'].default_value = (0.75, 0.75, 0.78, 1)
    big = tex(nodes, links, 'ShaderNodeTexNoise', obj, Scale=0.35, Detail=8.0, Roughness=0.65)
    grime = tex(nodes, links, 'ShaderNodeTexNoise', obj, Scale=2.2, Detail=10.0, Roughness=0.7, Distortion=0.4)
    speck = tex(nodes, links, 'ShaderNodeTexVoronoi', obj, Scale=60.0)
    puddle = tex(nodes, links, 'ShaderNodeTexNoise', obj, Scale=0.28, Detail=7.0, Roughness=0.6, Distortion=0.5)
    water = maprange(nodes, links, puddle.outputs['Fac'], 0.47, 0.53, 0.0, 1.0, smooth=True)   # 1 = standing water
    # joints hold water too
    joint = maprange(nodes, links, pavers.outputs['Fac'], 0.0, 1.0, 1.0, 0.0)
    wet = nodes.new('ShaderNodeMath')
    wet.operation = 'MAXIMUM'
    links.new(water, wet.inputs[0])
    links.new(joint, wet.inputs[1])
    base = mix_rgb(nodes, links, big.outputs['Fac'], (0.075, 0.072, 0.07), (0.14, 0.135, 0.125))
    base = mix_rgb(nodes, links, pavers.outputs['Color'], base, (1, 1, 1), 'MULTIPLY')
    base = mix_rgb(nodes, links, maprange(nodes, links, grime.outputs['Fac'], 0.45, 0.7, 0.0, 0.8, True), base, (0.025, 0.026, 0.022), 'MIX')
    base = mix_rgb(nodes, links, maprange(nodes, links, speck.outputs['Distance'], 0.0, 0.08, 0.35, 0.0), base, (0.2, 0.2, 0.19))
    base = mix_rgb(nodes, links, joint, base, (0.01, 0.01, 0.012))
    base = mix_rgb(nodes, links, water, base, (0.012, 0.012, 0.014))
    links.new(base, bsdf.inputs['Base Color'])
    dry_rough = maprange(nodes, links, grime.outputs['Fac'], 0.3, 0.7, 0.22, 0.62)
    rough = nodes.new('ShaderNodeMix')
    rough.data_type = 'FLOAT'
    links.new(wet.outputs[0], rough.inputs[0])
    links.new(dry_rough, rough.inputs[2])
    rough.inputs[3].default_value = 0.015
    links.new(rough.outputs[0], bsdf.inputs['Roughness'])
    bsdf.inputs['Specular IOR Level'].default_value = 0.6
    # surface relief outside the water, rain rings inside it
    relief = nodes.new('ShaderNodeMath')
    relief.operation = 'ADD'
    links.new(speck.outputs['Distance'], relief.inputs[0])
    links.new(pavers.outputs['Fac'], relief.inputs[1])
    dry = nodes.new('ShaderNodeMath')
    dry.operation = 'SUBTRACT'
    dry.inputs[0].default_value = 1.0
    links.new(wet.outputs[0], dry.inputs[1])
    strength = nodes.new('ShaderNodeMath')
    strength.operation = 'MULTIPLY'
    strength.inputs[1].default_value = 0.35
    links.new(dry.outputs[0], strength.inputs[0])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = 0.01
    links.new(strength.outputs[0], bump.inputs['Strength'])
    links.new(relief.outputs[0], bump.inputs['Height'])
    rings = tex(nodes, links, 'ShaderNodeTexVoronoi', obj, Scale=7.0)
    ring_wave = nodes.new('ShaderNodeMath')
    ring_wave.operation = 'SINE'
    scale = nodes.new('ShaderNodeMath')
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = 90.0
    links.new(rings.outputs['Distance'], scale.inputs[0])
    links.new(scale.outputs[0], ring_wave.inputs[0])
    fade = maprange(nodes, links, rings.outputs['Distance'], 0.0, 0.2, 1.0, 0.0)
    ring_h = nodes.new('ShaderNodeMath')
    ring_h.operation = 'MULTIPLY'
    links.new(ring_wave.outputs[0], ring_h.inputs[0])
    links.new(fade, ring_h.inputs[1])
    bump2 = nodes.new('ShaderNodeBump')
    bump2.inputs['Distance'].default_value = 0.002
    ring_strength = nodes.new('ShaderNodeMath')
    ring_strength.operation = 'MULTIPLY'
    ring_strength.inputs[1].default_value = 0.12
    links.new(water, ring_strength.inputs[0])
    links.new(ring_strength.outputs[0], bump2.inputs['Strength'])
    links.new(ring_h.outputs[0], bump2.inputs['Height'])
    links.new(bump.outputs['Normal'], bump2.inputs['Normal'])
    links.new(bump2.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_grimy(name, color, roughness=0.5, metallic=0.0, rust=0.0, streaks=True, scale=1.0):
    """Painted or bare surfaces with dirt that gathers low, rain streaks running down, chipped paint showing rust,
    roughness that varies, and a fine grain bump."""
    mat, nodes, links, bsdf = nodes_of(name)
    coord = nodes.new('ShaderNodeTexCoord')
    obj = coord.outputs['Object']
    mapping = nodes.new('ShaderNodeMapping')
    mapping.inputs['Scale'].default_value = (4.0 * scale, 4.0 * scale, 0.25 * scale)
    links.new(obj, mapping.inputs['Vector'])
    streak = tex(nodes, links, 'ShaderNodeTexNoise', mapping.outputs[0], Scale=2.5, Detail=6.0, Roughness=0.6)
    blotch = tex(nodes, links, 'ShaderNodeTexNoise', obj, Scale=1.4 * scale, Detail=8.0, Roughness=0.7)
    chip = tex(nodes, links, 'ShaderNodeTexNoise', obj, Scale=7.0 * scale, Detail=12.0, Roughness=0.75)
    grain = tex(nodes, links, 'ShaderNodeTexNoise', obj, Scale=80.0 * scale, Detail=3.0)
    gen = nodes.new('ShaderNodeSeparateXYZ')
    links.new(coord.outputs['Generated'], gen.inputs[0])
    low = maprange(nodes, links, gen.outputs['Z'], 0.0, 0.35, 0.7, 0.0)   # dirt collects at the bottom
    col = mix_rgb(nodes, links, blotch.outputs['Fac'], tuple(c * 0.7 for c in color), tuple(min(1, c * 1.2) for c in color))
    if streaks:
        col = mix_rgb(nodes, links, maprange(nodes, links, streak.outputs['Fac'], 0.5, 0.72, 0.0, 0.75, True), col, (0.02, 0.018, 0.016))
    col = mix_rgb(nodes, links, low, col, (0.03, 0.028, 0.022))
    chipped = maprange(nodes, links, chip.outputs['Fac'], 0.62, 0.66, 0.0, rust, True)
    col = mix_rgb(nodes, links, chipped, col, (0.16, 0.06, 0.025))
    links.new(col, bsdf.inputs['Base Color'])
    rough = maprange(nodes, links, streak.outputs['Fac'], 0.3, 0.7, max(0.05, roughness - 0.3), min(1.0, roughness + 0.2))
    links.new(rough, bsdf.inputs['Roughness'])
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Coat Weight'].default_value = 0.35  # rain film
    bsdf.inputs['Coat Roughness'].default_value = 0.06
    height = nodes.new('ShaderNodeMath')
    height.operation = 'ADD'
    links.new(grain.outputs['Fac'], height.inputs[0])
    links.new(chipped, height.inputs[1])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.22
    bump.inputs['Distance'].default_value = 0.01
    links.new(height.outputs[0], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_building(name, wall, lit_colors, density=0.3):
    """Distant towers: a window grid where some cells glow, faded into the storm haze by distance."""
    mat, nodes, links, bsdf = nodes_of(name)
    coord = nodes.new('ShaderNodeTexCoord')
    info = nodes.new('ShaderNodeObjectInfo')
    pos = nodes.new('ShaderNodeVectorMath')
    pos.operation = 'ADD'
    links.new(coord.outputs['Object'], pos.inputs[0])
    links.new(info.outputs['Location'], pos.inputs[1])
    # window cells: 3.2m wide, 3.6m storeys, on both facade axes
    cells = nodes.new('ShaderNodeMapping')
    cells.inputs['Scale'].default_value = (1 / 3.2, 1 / 3.2, 1 / 3.6)
    links.new(coord.outputs['Object'], cells.inputs['Vector'])
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(cells.outputs[0], sep.inputs[0])
    floor_xyz = nodes.new('ShaderNodeVectorMath')
    floor_xyz.operation = 'FLOOR'
    links.new(cells.outputs[0], floor_xyz.inputs[0])
    frac = nodes.new('ShaderNodeVectorMath')
    frac.operation = 'FRACTION'
    links.new(cells.outputs[0], frac.inputs[0])
    fsep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(frac.outputs[0], fsep.inputs[0])
    # pane mask: inside a cell, away from its edges (both horizontal axes, so either facade works)
    def band(value, lo, hi):
        a = maprange(nodes, links, value, lo, lo + 0.04, 0.0, 1.0)
        b = maprange(nodes, links, value, hi - 0.04, hi, 1.0, 0.0)
        m = nodes.new('ShaderNodeMath')
        m.operation = 'MULTIPLY'
        links.new(a, m.inputs[0])
        links.new(b, m.inputs[1])
        return m.outputs[0]
    hx = band(fsep.outputs['X'], 0.12, 0.88)
    hy = band(fsep.outputs['Y'], 0.12, 0.88)
    hz = band(fsep.outputs['Z'], 0.2, 0.8)
    horiz = nodes.new('ShaderNodeMath')
    horiz.operation = 'MAXIMUM'
    links.new(hx, horiz.inputs[0])
    links.new(hy, horiz.inputs[1])
    pane = nodes.new('ShaderNodeMath')
    pane.operation = 'MULTIPLY'
    links.new(horiz.outputs[0], pane.inputs[0])
    links.new(hz, pane.inputs[1])
    # which cells are lit: white noise per cell (offset by the object so towers differ)
    cell_id = nodes.new('ShaderNodeVectorMath')
    cell_id.operation = 'ADD'
    links.new(floor_xyz.outputs[0], cell_id.inputs[0])
    links.new(info.outputs['Location'], cell_id.inputs[1])
    white = nodes.new('ShaderNodeTexWhiteNoise')
    white.noise_dimensions = '3D'
    links.new(cell_id.outputs[0], white.inputs['Vector'])
    lit = maprange(nodes, links, white.outputs['Value'], 1 - density, 1 - density + 0.01, 0.0, 1.0)
    tone = nodes.new('ShaderNodeValToRGB')
    stops = tone.color_ramp.elements
    stops[0].position, stops[0].color = 0.0, (*lit_colors[0], 1)
    stops[1].position, stops[1].color = 1.0, (*lit_colors[-1], 1)
    for i, c in enumerate(lit_colors[1:-1]):
        stop = stops.new((i + 1) / (len(lit_colors) - 1))
        stop.color = (*c, 1)
    tone.color_ramp.interpolation = 'CONSTANT'
    white2 = nodes.new('ShaderNodeTexWhiteNoise')
    white2.noise_dimensions = '4D'
    links.new(cell_id.outputs[0], white2.inputs['Vector'])
    white2.inputs['W'].default_value = 3.3
    links.new(white2.outputs['Value'], tone.inputs['Fac'])
    glow = nodes.new('ShaderNodeMath')
    glow.operation = 'MULTIPLY'
    links.new(pane.outputs[0], glow.inputs[0])
    links.new(lit, glow.inputs[1])
    bright = maprange(nodes, links, white2.outputs['Value'], 0.0, 1.0, 0.4, 2.0)
    glow2 = nodes.new('ShaderNodeMath')
    glow2.operation = 'MULTIPLY'
    links.new(glow.outputs[0], glow2.inputs[0])
    links.new(bright, glow2.inputs[1])
    # haze: fade towards the storm glow with distance (and lose the window light)
    cam = nodes.new('ShaderNodeCameraData')
    haze = maprange(nodes, links, cam.outputs['View Distance'], 100.0, 1000.0, 0.2, 0.9)
    dim = maprange(nodes, links, cam.outputs['View Distance'], 100.0, 1100.0, 1.0, 0.3)
    strength = nodes.new('ShaderNodeMath')
    strength.operation = 'MULTIPLY'
    links.new(glow2.outputs[0], strength.inputs[0])
    links.new(dim, strength.inputs[1])
    links.new(tone.outputs['Color'], bsdf.inputs['Emission Color'])
    links.new(strength.outputs[0], bsdf.inputs['Emission Strength'])
    noise = tex(nodes, links, 'ShaderNodeTexNoise', pos.outputs[0], Scale=0.05, Detail=4.0)
    wall_col = mix_rgb(nodes, links, noise.outputs['Fac'], tuple(c * 0.6 for c in wall), wall)
    # add haze as emission on top of the wall, mixing it away
    hazed = mix_rgb(nodes, links, haze, wall_col, (0.0, 0.0, 0.0))
    links.new(hazed, bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.35
    bsdf.inputs['Coat Weight'].default_value = 0.4
    # final: mix the whole shader with a haze emission by distance
    out = next(n for n in nodes if n.type == 'OUTPUT_MATERIAL')
    hz = nodes.new('ShaderNodeEmission')
    hz.inputs['Color'].default_value = (0.11, 0.05, 0.13, 1)
    hz.inputs['Strength'].default_value = 1.0
    mix = nodes.new('ShaderNodeMixShader')
    links.new(haze, mix.inputs[0])
    links.new(bsdf.outputs[0], mix.inputs[1])
    links.new(hz.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs['Surface'])
    return mat


def mat_cloud():
    """Storm deck: a flat dark base with towering billows, thicker and lumpier in the middle distance."""
    mat = bpy.data.materials.new('cloud')
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    vol = nodes.new('ShaderNodeVolumePrincipled')
    links.new(vol.outputs[0], out.inputs['Volume'])
    coord = nodes.new('ShaderNodeTexCoord')
    gen = coord.outputs['Generated']
    obj = coord.outputs['Object']
    warp = tex(nodes, links, 'ShaderNodeTexNoise', obj, Scale=0.006, Detail=3.0)
    wv = nodes.new('ShaderNodeVectorMath')
    wv.operation = 'SUBTRACT'
    links.new(warp.outputs['Color'], wv.inputs[0])
    wv.inputs[1].default_value = (0.5, 0.5, 0.5)
    ws = nodes.new('ShaderNodeVectorMath')
    ws.operation = 'SCALE'
    links.new(wv.outputs[0], ws.inputs[0])
    ws.inputs['Scale'].default_value = 90.0
    p = nodes.new('ShaderNodeVectorMath')
    p.operation = 'ADD'
    links.new(obj, p.inputs[0])
    links.new(ws.outputs[0], p.inputs[1])
    shape = tex(nodes, links, 'ShaderNodeTexNoise', p.outputs[0], Scale=0.011, Detail=10.0, Roughness=0.58, Lacunarity=2.3)
    sep = nodes.new('ShaderNodeSeparateXYZ')
    links.new(gen, sep.inputs[0])
    # height profile: nothing at the very bottom, a dense layer, then billows that thin out upwards
    base = maprange(nodes, links, sep.outputs['Z'], 0.0, 0.12, 0.0, 1.0, True)
    top = maprange(nodes, links, sep.outputs['Z'], 0.25, 1.0, 0.0, 0.42)
    threshold = nodes.new('ShaderNodeMath')
    threshold.operation = 'ADD'
    threshold.inputs[1].default_value = 0.55
    links.new(top, threshold.inputs[0])
    # fine erosion so the edges break into curls instead of a soft fog
    fine = tex(nodes, links, 'ShaderNodeTexNoise', p.outputs[0], Scale=0.06, Detail=6.0, Roughness=0.6)
    erode = nodes.new('ShaderNodeMath')
    erode.operation = 'MULTIPLY_ADD'
    links.new(fine.outputs['Fac'], erode.inputs[0])
    erode.inputs[1].default_value = 0.16
    links.new(shape.outputs['Fac'], erode.inputs[2])
    sub = nodes.new('ShaderNodeMath')
    sub.operation = 'SUBTRACT'
    links.new(erode.outputs[0], sub.inputs[0])
    links.new(threshold.outputs[0], sub.inputs[1])
    dens = nodes.new('ShaderNodeMath')
    dens.operation = 'MULTIPLY'
    dens.use_clamp = False
    links.new(sub.outputs[0], dens.inputs[0])
    dens.inputs[1].default_value = 1.2
    clamp = nodes.new('ShaderNodeMath')
    clamp.operation = 'MAXIMUM'
    links.new(dens.outputs[0], clamp.inputs[0])
    clamp.inputs[1].default_value = 0.0
    final = nodes.new('ShaderNodeMath')
    final.operation = 'MULTIPLY'
    links.new(clamp.outputs[0], final.inputs[0])
    links.new(base, final.inputs[1])
    links.new(final.outputs[0], vol.inputs['Density'])
    vol.inputs['Color'].default_value = (0.5, 0.5, 0.56, 1)
    vol.inputs['Anisotropy'].default_value = 0.35
    return mat


M = {
    'floor': mat_roof_floor(),
    'parapet': mat_grimy('parapet', (0.16, 0.155, 0.15), roughness=0.6, rust=0.0),
    'rail': mat_grimy('rail', (0.08, 0.085, 0.09), roughness=0.35, metallic=0.8, rust=0.6, streaks=False, scale=3.0),
    'tank': mat_grimy('tank', (0.2, 0.21, 0.22), roughness=0.4, metallic=0.7, rust=0.8, scale=1.5),
    'ac': mat_grimy('ac', (0.32, 0.32, 0.3), roughness=0.45, metallic=0.2, rust=0.4, scale=2.0),
    'steel': mat_grimy('steel', (0.06, 0.06, 0.065), roughness=0.4, metallic=0.9, rust=0.5, streaks=False, scale=3.0),
    'hut': mat_grimy('hut', (0.12, 0.13, 0.13), roughness=0.55, rust=0.0),
    'rubber': fc.mat_surface('rubber', (0.01, 0.01, 0.01), roughness=0.55, bump=0.2, scale=60),
    'panel': fc.mat_surface('panel', (0.01, 0.01, 0.012), roughness=0.35),
    'grille': fc.mat_surface('grille', (0.02, 0.02, 0.022), roughness=0.4, metallic=0.8),
    'cloud': mat_cloud(),
}
NEON = {'magenta': (1.0, 0.03, 0.45), 'cyan': (0.05, 0.8, 1.0), 'amber': (1.0, 0.42, 0.05), 'violet': (0.5, 0.15, 1.0),
        'red': (1.0, 0.05, 0.03), 'white': (1.0, 0.92, 0.85)}
for key, color in NEON.items():
    M['neon_' + key] = fc.mat_emit('neon_' + key, color, 4.0)
    M['box_' + key] = fc.mat_emit('box_' + key, color, 0.9)


# ------------------------------------------------------------------ builders
def glyph(center, right, up, size, mat, thickness=0.05, weight=0.085):
    """An invented sign character: a few strokes on a 3x3 lattice. Not a real script."""
    marks = [-0.36, 0.0, 0.36]
    strokes = []
    for _ in range(rng.randint(3, 6)):
        kind = rng.choice('hhvvdbo')
        if kind == 'h':
            a, b = sorted(rng.sample([-0.42, -0.15, 0.15, 0.42], 2))
            strokes.append(((a + b) / 2, rng.choice(marks), b - a + weight, weight, 0))
        elif kind == 'v':
            a, b = sorted(rng.sample([-0.42, -0.15, 0.15, 0.42], 2))
            strokes.append((rng.choice(marks), (a + b) / 2, weight, b - a + weight, 0))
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
        fc.box('stroke', (w * size, thickness, h * size), mat, loc=pos, rot=(0, angle, 0), bevel=min(0.02, size * 0.01), segments=1)


def neon_sign(x, y, z, width, height, color, vertical=False, lightbox=False, frame=True):
    """A rooftop sign facing the camera (-Y): a dark panel, glyphs in neon tube or on a lightbox, a steel frame
    behind it on legs down to z=base."""
    fc.box('sign_back', (width, 0.25, height), M['panel'], loc=(x, y, z), bevel=0.03)
    face_y = y - 0.14
    if lightbox:
        fc.box('sign_face', (width - 0.2, 0.03, height - 0.2), M['box_' + color], loc=(x, face_y, z), bevel=0)
        ink, dy = M['panel'], -0.03
    else:
        ink, dy = M['neon_' + color], -0.04
    if vertical:
        cells = max(2, int(height / (width * 0.95)))
        cell = height / cells
        for i in range(cells):
            glyph((x, face_y + dy, z + height / 2 - cell * (i + 0.5)), (1, 0, 0), (0, 0, 1), min(width, cell) * 0.74, ink)
    else:
        cells = max(2, int(width / (height * 0.95)))
        cell = width / cells
        for i in range(cells):
            glyph((x - width / 2 + cell * (i + 0.5), face_y + dy, z), (1, 0, 0), (0, 0, 1), min(height, cell) * 0.74, ink)
    if not lightbox:
        hw, hh = width / 2 - 0.08, height / 2 - 0.08
        pts = [(x - hw, face_y - 0.03, z - hh), (x + hw, face_y - 0.03, z - hh), (x + hw, face_y - 0.03, z + hh), (x - hw, face_y - 0.03, z + hh)]
        tube = M['neon_' + rng.choice(['white', color])]
        for a, b in zip(pts, pts[1:] + pts[:1]):
            fc.rod('sign_tube', a, b, 0.025, tube)
    if frame:
        bottom = z - height / 2
        for fx in (x - width * 0.4, x + width * 0.4):
            fc.beam('sign_leg', (fx, y + 0.4, bottom - 3.5), (fx, y + 0.4, z + height / 2), 0.12, 0.12, M['steel'], bevel=0.01)
        for k in range(3):
            zz = bottom - 3.0 + k * (height + 3.0) / 2.5
            fc.beam('sign_brace', (x - width * 0.4, y + 0.4, zz), (x + width * 0.4, y + 0.4, zz + 0.6), 0.06, 0.06, M['steel'], bevel=0.005)


def railing(y, x0, x1, z0):
    posts = int((x1 - x0) / 1.4) + 1
    for i in range(posts):
        x = x0 + i * (x1 - x0) / (posts - 1)
        fc.beam('post', (x, y, z0), (x, y, z0 + 1.1), 0.05, 0.05, M['rail'], bevel=0.01)
        for k in range(1, 4):  # balusters between posts
            if i < posts - 1:
                bx = x + k * (x1 - x0) / (posts - 1) / 4
                fc.rod('baluster', (bx, y, z0), (bx, y, z0 + 1.05), 0.012, M['rail'])
    for zz, r in ((z0 + 1.1, 0.032), (z0 + 0.55, 0.018), (z0 + 0.08, 0.018)):
        fc.rod('rail', (x0, y, zz), (x1, y, zz), r, M['rail'])


def ac_unit(x, y, rot=0.0):
    root = fc.empty('ac', (x, y, 0), None)
    root.rotation_euler = (0, 0, rot)
    fc.box('ac_body', (1.3, 0.9, 0.95), M['ac'], loc=(0, 0, 0.62), bevel=0.04, parent=root)
    fc.box('ac_plinth', (1.4, 1.0, 0.14), M['steel'], loc=(0, 0, 0.07), bevel=0.02, parent=root)
    fc.cyl('ac_fan', 0.36, 0.04, M['grille'], loc=(0, 0, 1.1), bevel=0.01, parent=root)
    fc.torus('ac_ring', 0.38, 0.025, M['ac'], loc=(0, 0, 1.12), parent=root, seg=32, ring=8)
    for k in range(7):
        fc.box('ac_bar', (0.74, 0.015, 0.015), M['grille'], loc=(0, -0.3 + k * 0.1, 1.13), bevel=0, parent=root)
    for k in range(9):
        fc.box('ac_louver', (1.1, 0.012, 0.035), M['grille'], loc=(0, -0.455, 0.3 + k * 0.07), rot=(math.radians(30), 0, 0), bevel=0, parent=root)
    fc.tube('ac_pipe', [(0.5, 0.45, 0.4), (0.6, 0.8, 0.25), (0.7, 1.4, 0.06), (0.75, 2.4, 0.06)], 0.035, M['rubber'], parent=root)
    return root


def water_tank(x, y):
    fc.cyl('tank', 1.25, 2.3, M['tank'], loc=(x, y, 2.85), bevel=0.05, verts=64)
    fc.cyl('tank_roof', 1.3, 0.35, M['tank'], loc=(x, y, 4.15), bevel=0.03, radius2=0.1, verts=64)
    for zz in (2.0, 2.85, 3.7):
        fc.torus('tank_band', 1.26, 0.025, M['steel'], loc=(x, y, zz), seg=64, ring=8)
    for dx, dy in ((-0.9, -0.9), (0.9, -0.9), (-0.9, 0.9), (0.9, 0.9)):
        fc.beam('tank_leg', (x + dx, y + dy, 0), (x + dx * 0.85, y + dy * 0.85, 1.72), 0.12, 0.12, M['steel'], bevel=0.01)
    for a, b in (((-0.9, -0.9), (0.9, -0.9)), ((-0.9, -0.9), (-0.9, 0.9))):
        fc.beam('tank_x', (x + a[0], y + a[1], 0.2), (x + b[0], y + b[1], 1.6), 0.05, 0.05, M['steel'], bevel=0.005)
        fc.beam('tank_x', (x + a[0], y + a[1], 1.6), (x + b[0], y + b[1], 0.2), 0.05, 0.05, M['steel'], bevel=0.005)
    fc.box('tank_deck', (2.2, 2.2, 0.08), M['steel'], loc=(x, y, 1.72), bevel=0.01)
    for side in (-0.25, 0.25):  # ladder up the front
        fc.rod('ladder', (x + side, y - 1.28, 0), (x + side, y - 1.28, 4.0), 0.02, M['rail'])
    for k in range(13):
        fc.rod('rung', (x - 0.25, y - 1.28, 0.3 + k * 0.3), (x + 0.25, y - 1.28, 0.3 + k * 0.3), 0.012, M['rail'])
    fc.rod('tank_pipe', (x + 0.6, y - 0.6, 1.72), (x + 0.6, y - 0.6, 0.0), 0.06, M['steel'])


def antenna(x, y, height):
    fc.rod('mast', (x, y, 0), (x, y, height), 0.06, M['steel'], radius2=0.03)
    for k in range(4):
        zz = height * (0.45 + k * 0.14)
        w = 1.2 - k * 0.22
        fc.rod('yagi', (x - w, y, zz), (x + w, y, zz), 0.012, M['steel'])
        for j in range(5):
            fc.rod('yagi_el', (x - w + j * w / 2, y - 0.25, zz), (x - w + j * w / 2, y + 0.25, zz), 0.006, M['steel'])
    for dx, dy in ((-1.6, -0.6), (1.4, -0.9), (0.2, 1.6)):
        fc.rod('guy', (x, y, height * 0.7), (x + dx, y + dy, 0), 0.004, M['steel'])
    fc.sphere('beacon', 0.07, M['neon_red'], loc=(x, y, height + 0.05))


def dish(x, y, z, facing=0.4):
    root = fc.empty('dish', (x, y, z), None)
    root.rotation_euler = (math.radians(-55), 0, facing)
    fc.cyl('dish_bowl', 0.7, 0.18, M['ac'], bevel=0.02, radius2=0.15, verts=48, parent=root)
    fc.rod('dish_arm', (0, 0, 0.1), (0, 0, 0.75), 0.015, M['steel'], parent=root)
    fc.rod('dish_post', (x, y, 0), (x, y, z), 0.05, M['steel'])


# ------------------------------------------------------------------ the scene
TALL = ORIENT == 'tall'
# the roof: floor, a stair hut on the left, parapet with a railing across, a lower parapet in front
current = 'roof'
floor = fc.box('floor', (40, 26, 0.2), M['floor'], loc=(0, 7, -0.1), bevel=0)
PARAPET_Y = 15.0
fc.box('parapet', (40, 0.35, 0.65), M['parapet'], loc=(0, PARAPET_Y, 0.32), bevel=0.04)
fc.box('coping', (40, 0.5, 0.08), M['steel'], loc=(0, PARAPET_Y, 0.68), bevel=0.02)
railing(PARAPET_Y, -20, 20, 0.72)
water_tank(-7.5 if TALL else -10.5, 11.5)
fc.box('hut', (3.2, 3.0, 2.8), M['hut'], loc=(9.5 if TALL else 12.5, 9.5, 1.4), bevel=0.05)
fc.box('hut_roof', (3.5, 3.3, 0.15), M['steel'], loc=(9.5 if TALL else 12.5, 9.5, 2.87), bevel=0.03)
fc.box('hut_door', (1.0, 0.06, 2.1), M['steel'], loc=(8.9 if TALL else 11.9, 7.98, 1.05), bevel=0.02)
fc.box('hut_light', (0.35, 0.12, 0.12), M['box_white'], loc=(8.9 if TALL else 11.9, 7.9, 2.35), bevel=0.02)
for i, (x, y, r) in enumerate([(5.5, 11.5, 0.1), (3.6, 12.2, -0.05), (-4.0, 12.8, 0.08)] + ([(14.0, 12.0, -0.1), (-15.0, 12.5, 0.2)] if not TALL else [])):
    ac_unit(x, y, r)
antenna(7.2 if TALL else 9.0, 13.5, 9.5)
antenna(-10.5 if TALL else -15.5, 13.8, 7.0)
dish(-3.2, 13.6, 1.2, 0.5)
# conduit along the floor and a few crates, a bucket, cable spools: clutter
fc.rod('conduit', (-20, 13.8, 0.1), (20, 13.8, 0.1), 0.06, M['steel'])
fc.rod('conduit2', (-20, 14.2, 0.08), (20, 14.2, 0.08), 0.04, M['rubber'])
for x, y, s in ((-2.0, 10.5, 0.6), (-1.4, 10.9, 0.45), (2.2, 9.0, 0.5)):
    fc.box('crate', (s, s * 0.8, s * 0.7), M['ac'], loc=(x, y, s * 0.35), rot=(0, 0, rng.uniform(-0.3, 0.3)), bevel=0.02)
fc.cyl('bucket', 0.18, 0.35, M['tank'], loc=(1.0, 6.5, 0.175), bevel=0.01, radius2=0.15)
fc.cyl('spool', 0.4, 0.3, M['hut'], loc=(-5.0, 8.0, 0.4), rot=(R90, 0, 0.3), bevel=0.03)

# signs on the next building over, just beyond the railing
current = 'roof'
neon_sign(-4.5 if TALL else -6.0, 24.0, 4.2, 4.2, 1.6, 'cyan')
neon_sign(3.8 if TALL else 5.5, 27.0, 5.2, 3.4, 1.4, 'magenta', lightbox=True)
neon_sign(10.5 if TALL else 15.0, 23.0, 5.5, 1.4, 4.4, 'amber', vertical=True)
if not TALL:
    neon_sign(-16.0, 26.0, 6.0, 1.3, 4.0, 'violet', vertical=True)
fc.box('next_roof', (60, 14, 0.3), M['parapet'], loc=(0, 26.0, -0.6), bevel=0)

# the city: towers from the next block out to the horizon, ground far below
current = 'city'
WALLS = [(0.05, 0.05, 0.06), (0.07, 0.065, 0.06), (0.04, 0.045, 0.055)]
LIT = [[(1.0, 0.62, 0.3), (1.0, 0.75, 0.5), (0.6, 0.85, 1.0)], [(0.55, 0.85, 1.0), (1.0, 0.4, 0.75), (1.0, 0.7, 0.4)]]
bmats = [mat_building(f'bld{i}', WALLS[i % 3], LIT[i % 2], density=0.22 + 0.1 * (i % 3)) for i in range(6)]
for i in range(520):
    d = 110 + (rng.random() ** 1.3) * 900
    spread = d * (0.9 if TALL else 1.4)
    x = rng.uniform(-spread, spread)
    w = rng.uniform(14, 34)
    depth = rng.uniform(14, 30)
    top = rng.uniform(-30, 4) + (rng.random() ** 3) * 90 * (d / 400)
    base = -120
    h = top - base
    b = fc.box('tower', (w, depth, h), rng.choice(bmats), loc=(x, d, base + h / 2), bevel=0)
    if rng.random() < 0.3 and top > 10:
        fc.sphere('aviation', 0.5, M['neon_red'], loc=(x, d - depth / 2, top + 0.6))
    if rng.random() < 0.18:
        neon_sign(x, d - depth / 2 - 0.3, top - 6, rng.uniform(6, 12), rng.uniform(2.5, 4), rng.choice(['magenta', 'cyan', 'amber', 'violet']), lightbox=rng.random() < 0.5, frame=False)

# the sky: a storm deck lit from the city below, with a lightning core
current = 'sky'
cloud = fc.box('cloud', (2600, 1400, 420), M['cloud'], loc=(0, 900, 330), bevel=0)
fc.box('cloud_low', (2600, 600, 160), M['cloud'], loc=(0, 520, 150), bevel=0).scale = (1, 1, 1)
world = scene.world
world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links
wn.clear()
wout = wn.new('ShaderNodeOutputWorld')
wbg = wn.new('ShaderNodeBackground')
wgrad = wn.new('ShaderNodeTexGradient')
wcoord = wn.new('ShaderNodeTexCoord')
wsep = wn.new('ShaderNodeSeparateXYZ')
wl.new(wcoord.outputs['Generated'], wsep.inputs[0])
wramp = wn.new('ShaderNodeValToRGB')
wl.new(wsep.outputs['Z'], wramp.inputs['Fac'])
e = wramp.color_ramp.elements
e[0].position, e[0].color = 0.45, (0.3, 0.06, 0.22, 1)     # horizon glow
e[1].position, e[1].color = 0.62, (0.006, 0.008, 0.02, 1)
wl.new(wramp.outputs['Color'], wbg.inputs['Color'])
wbg.inputs['Strength'].default_value = 1.0
wl.new(wbg.outputs['Background'], wout.inputs['Surface'])
# city glow from below the clouds: magenta left, cyan right, warm in the middle
fc.area_light('glow_m', (-450, 1000, -160), (-350, 1100, 300), (1.0, 0.08, 0.5), 9.0e7, size=700)
fc.area_light('glow_c', (450, 1050, -160), (350, 1150, 300), (0.1, 0.75, 1.0), 7.0e7, size=700)
fc.area_light('glow_w', (0, 900, -160), (0, 1100, 300), (1.0, 0.4, 0.18), 2.0e7, size=600)
bolt = bpy.data.lights.new('lightning', 'POINT')
bolt.color = (0.6, 0.7, 1.0)
bolt.energy = 1.2e9
bolt.shadow_soft_size = 40
bobj = bpy.data.objects.new('lightning', bolt)
bobj.location = (-120 if TALL else -260, 900, 260)
fc.link(bobj)
moon = fc.area_light('sky_top', (0, 400, 900), (0, 900, 300), (0.45, 0.55, 1.0), 3.0e6, size=900)

# key light for the roof: the signs plus a cold fill from the sky and a warm practical from the hut
current = 'roof'
for light in (fc.area_light('roof_fill', (0, 2, 14), (0, 10, 0), (0.45, 0.55, 1.0), 900, size=12),
              fc.area_light('sign_m', (3.8 if TALL else 5.5, 26.3, 5.2), (2, 8, 0), (1.0, 0.1, 0.55), 2600, size=3),
              fc.area_light('sign_c', (-4.5 if TALL else -6.0, 23.3, 4.2), (-3, 8, 0), (0.1, 0.8, 1.0), 2400, size=4),
              fc.area_light('sign_a', (10.5 if TALL else 15.0, 22.3, 5.5), (6, 8, 0), (1.0, 0.45, 0.1), 1500, size=1.5),
              fc.area_light('hut_lamp', (8.9 if TALL else 11.9, 7.6, 2.3), (8, 5, 0), (1.0, 0.75, 0.5), 160, size=0.4)):
    light.visible_camera = False  # stand-ins for the signs' own light: never seen, not even in the puddles
    light.visible_glossy = False
NO_CAMERA = {obj.name for obj in bpy.data.objects if obj.type == 'LIGHT'}

# ------------------------------------------------------------------ camera
if TALL:
    cam = fc.camera('cam', (0, -6.5, 1.75), (0, 30, 13.5), lens=15)
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.sensor_height = 24
    scene.render.resolution_x, scene.render.resolution_y = 832, 1472
else:
    cam = fc.camera('cam', (0, -7.5, 1.9), (0, 30, 8.5), lens=20)
    cam.data.sensor_fit = 'HORIZONTAL'
    cam.data.sensor_width = 36
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
cam.data.clip_end = 4000
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 22
cam.data.dof.aperture_fstop = 5.6
scene.render.resolution_percentage = PERCENT

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'rooftop.blend'))


def set_pass(name):
    for group, objs in GROUPS.items():
        for obj in objs:
            if obj.type == 'LIGHT':
                continue
            try:
                obj.visible_camera = group == name
            except Exception:
                pass
    scene.render.film_transparent = name != 'sky'


layers = {}
for name in PASSES:
    set_pass(name)
    path = os.path.join(OUT, f'roof-{ORIENT}-{name}.png')
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    layers[name] = fc.load_rgba(path)
    print('rendered', name, flush=True)

if len(layers) == 3:
    comp = layers['sky'].copy()
    for name in ('city', 'roof'):
        a = layers[name][:, :, 3:4]
        comp[:, :, :3] = layers[name][:, :, :3] * a + comp[:, :, :3] * (1 - a)
    comp[:, :, 3] = 1
    fc.save_rgba(os.path.join(OUT, f'roof-{ORIENT}-comp.png'), comp)
print('done rooftop', ORIENT)
