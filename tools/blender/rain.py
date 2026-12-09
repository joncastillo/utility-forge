# Class Invaders rain: one tileable still per depth layer, rendered with real motion blur and depth of field.
#   blender -b --factory-startup --python tools/blender/rain.py -- <far|mid|near|all> [width] [samples]
# All drops of a layer are one mesh that falls during the shutter, so Cycles smears each into a streak. Every drop
# is also copied one frame-width and one frame-height away at its own depth, so the picture wraps on both axes:
# the game scrolls it down forever. Writes tools/art-src/blender/rain-<layer>.png (straight alpha) and a preview.
# Prints the scroll speed in tile heights per second that matches the rendered streak length.
import bpy
import bmesh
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
WHICH = argv[0] if argv else 'all'
WIDTH = int(argv[1]) if len(argv) > 1 else 640
SAMPLES = int(argv[2]) if len(argv) > 2 else 96
HEIGHT = WIDTH * 2
FPS = 24
SPEED = 8.5          # m/s, heavy rain
WIND = 0.9           # m/s sideways
SENSOR = 36.0
LENS = 30.0
FOCUS = 11.0

# depth range (m), drop count per tile, drop radius (m), brightness
LAYERS = {
    'far': dict(depth=(16.0, 45.0), count=1100, radius=0.011, glow=18.0),
    'mid': dict(depth=(5.0, 14.0), count=260, radius=0.006, glow=22.0),
    'near': dict(depth=(0.9, 3.2), count=12, radius=0.011, glow=10.0),
}


def frame_size(depth):
    width = depth * SENSOR / LENS
    return width, width * HEIGHT / WIDTH


def drop_mesh(name, spec, seed):
    random.seed(seed)
    # one small sphere, copied to every drop position with numpy (bmesh ops on a growing mesh get slow)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=1.0)
    tv = np.array([v.co[:] for v in bm.verts], dtype=np.float32)
    tf = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    tv[:, 2] *= 1.6  # falling drops are slightly stretched
    centers, radii = [], []
    lo, hi = spec['depth']
    for _ in range(spec['count']):
        # more drops far away (uniform in volume, not in depth)
        d = (lo ** 3 + random.random() * (hi ** 3 - lo ** 3)) ** (1 / 3) if hi > 3 * lo else random.uniform(lo, hi)
        w, h = frame_size(d)
        x = random.uniform(-w / 2, w / 2)
        z = random.uniform(-h / 2, h / 2)
        r = spec['radius'] * random.uniform(0.7, 1.3)
        for dx in (-w, 0, w):
            for dz in (-h, 0, h):
                cx, cz = x + dx, z + dz
                if abs(cx) > w * 0.62 or abs(cz) > h * 0.62:  # this copy never reaches the frame
                    continue
                centers.append((cx, d, cz))
                radii.append(r)
    centers = np.array(centers, dtype=np.float32)
    radii = np.array(radii, dtype=np.float32)
    verts = (tv[None, :, :] * radii[:, None, None] + centers[:, None, :]).reshape(-1, 3)
    n = len(tv)
    faces = [[i + k * n for i in face] for k in range(len(centers)) for face in tf]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts.tolist(), [], faces)
    for poly in mesh.polygons:
        poly.use_smooth = True
    print(name, len(centers), 'drops', flush=True)
    return mesh


def water(strength):
    """A drop lit by the neon around it: mostly see-through, a bright rim (where a real drop refracts and reflects
    the signs) whose colour varies drop to drop between magenta, cyan and the cool white of the storm."""
    mat = bpy.data.materials.new('water')
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    coord = nodes.new('ShaderNodeTexCoord')
    pick = nodes.new('ShaderNodeTexNoise')
    pick.inputs['Scale'].default_value = 0.35
    pick.inputs['Detail'].default_value = 0.0
    links.new(coord.outputs['Object'], pick.inputs['Vector'])
    ramp = nodes.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.3, (1.0, 0.42, 0.78, 1)
    e[1].position, e[1].color = 0.7, (0.5, 0.9, 1.0, 1)
    mid = e.new(0.5)
    mid.color = (0.8, 0.85, 1.0, 1)
    links.new(pick.outputs['Fac'], ramp.inputs['Fac'])
    layer = nodes.new('ShaderNodeLayerWeight')
    layer.inputs['Blend'].default_value = 0.35
    rim = nodes.new('ShaderNodeMapRange')
    rim.inputs['To Min'].default_value = 0.35
    rim.inputs['To Max'].default_value = 1.0
    links.new(layer.outputs['Facing'], rim.inputs['Value'])
    power = nodes.new('ShaderNodeMath')
    power.operation = 'MULTIPLY'
    power.inputs[1].default_value = strength
    links.new(rim.outputs['Result'], power.inputs[0])
    emit = nodes.new('ShaderNodeEmission')
    links.new(ramp.outputs['Color'], emit.inputs['Color'])
    links.new(power.outputs[0], emit.inputs['Strength'])
    glossy = nodes.new('ShaderNodeBsdfGlossy')
    glossy.inputs['Roughness'].default_value = 0.05
    add = nodes.new('ShaderNodeAddShader')
    links.new(emit.outputs[0], add.inputs[0])
    links.new(glossy.outputs[0], add.inputs[1])
    clear = nodes.new('ShaderNodeBsdfTransparent')
    mix = nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = 0.5
    links.new(clear.outputs[0], mix.inputs[1])
    links.new(add.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs['Surface'])
    return mat


def render_layer(name):
    spec = LAYERS[name]
    scene = fc.reset_scene()
    fc.use_gpu(scene, SAMPLES)
    scene.cycles.use_denoising = False  # the denoiser smears thin streaks into mush
    scene.cycles.use_adaptive_sampling = False  # mostly empty pixels would stop it before the streaks are clean
    scene.render.film_transparent = True
    scene.cycles.film_transparent_glass = True
    scene.cycles.film_transparent_roughness = 0.1
    scene.cycles.max_bounces = 8
    scene.cycles.transmission_bounces = 8
    scene.render.resolution_x, scene.render.resolution_y = WIDTH, HEIGHT
    scene.render.fps = FPS
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 1.8
    scene.render.image_settings.file_format = 'OPEN_EXR'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    fc.storm_world(scene, 1.4)
    cam = fc.camera('cam', (0, 0, 0), (0, 1, 0), lens=LENS)
    cam.data.sensor_fit = 'HORIZONTAL'
    cam.data.sensor_width = SENSOR
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = FOCUS
    cam.data.dof.aperture_fstop = 0.8
    # neon behind and to the sides: drops light up where they refract it
    fc.area_light('magenta', (-9, 26, 3), (0, 6, 0), (1.0, 0.08, 0.5), 9000, size=8)
    fc.area_light('cyan', (10, 24, -2), (0, 6, 0), (0.1, 0.8, 1.0), 7000, size=8)
    fc.area_light('warm', (2, 30, 9), (0, 6, 0), (1.0, 0.6, 0.3), 3000, size=10)
    fc.area_light('top', (0, 4, 12), (0, 6, 0), (0.6, 0.7, 1.0), 2500, size=10)
    obj = bpy.data.objects.new('rain', drop_mesh('rain', spec, name))
    obj.data.materials.append(water(spec['glow']))
    fc.link(obj)
    # fall during the shutter: frame 1 is the middle of the exposure
    step = Vector((WIND / FPS, 0, -SPEED / FPS))
    for frame in (0, 1, 2):
        obj.location = step * (frame - 1)
        obj.keyframe_insert('location', frame=frame)
    for fcurve in _curves(obj):
        for point in fcurve.keyframe_points:
            point.interpolation = 'LINEAR'
    scene.frame_set(1)
    raw = os.path.join(OUT, f'rain-{name}-raw.exr')
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(raw)
    data = np.empty(WIDTH * HEIGHT * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    os.remove(raw)
    rgba = pack(data.reshape(HEIGHT, WIDTH, 4), 1.0)
    fc.save_rgba(os.path.join(OUT, f'rain-{name}.png'), rgba)
    tiled = np.concatenate([np.concatenate([rgba, rgba], axis=1)] * 2, axis=0)
    fc.save_rgba(os.path.join(OUT, f'rain-{name}-preview.png'), fc.preview(tiled))
    lo, hi = spec['depth']
    mid = (lo * hi) ** 0.5
    print(f'{name}: scroll {SPEED / frame_size(mid)[1]:.3f} tile heights/s, drift {WIND / frame_size(mid)[0]:.3f} tile widths/s')


def _curves(obj):
    action = obj.animation_data.action
    curves = []
    if hasattr(action, 'layers'):
        for layer in action.layers:
            for strip in layer.strips:
                for bag in getattr(strip, 'channelbags', []):
                    curves.extend(bag.fcurves)
    if not curves and hasattr(action, 'fcurves'):
        curves = list(action.fcurves)
    return curves


def pack(rgba, gain):
    """Premultiplied linear -> straight sRGB; the light a streak carries becomes its alpha (adds over the plate)."""
    rgb = np.maximum(rgba[:, :, :3], 0) * gain
    a = np.clip(rgba[:, :, 3], 0, 1)
    mapped = 1 - np.exp(-rgb * 1.6)
    srgb = np.where(mapped <= 0.0031308, mapped * 12.92, 1.055 * np.power(np.clip(mapped, 0, 1), 1 / 2.4) - 0.055)
    alpha = np.clip(np.maximum(a * 0.25, srgb.max(axis=2) * 1.1), 0, 1)
    straight = srgb / np.maximum(alpha, 1e-4)[:, :, None]
    return np.dstack([np.clip(straight, 0, 1), alpha]).astype(np.float32)


if __name__ == '__main__':
    for layer in (LAYERS if WHICH == 'all' else [WHICH]):
        render_layer(layer)
    print('done rain')
