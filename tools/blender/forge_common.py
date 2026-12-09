# Shared helpers for the Utility Forge Blender scripts (Blender 5.x, Cycles/OptiX).
# Everything is procedural: geometry from bmesh/curves, shader-node materials, no external assets.
import bpy
import bmesh
import math
import numpy as np
from mathutils import Vector, Matrix, Euler


# ---------------------------------------------------------------- scene
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new('World')
    return scene


def use_gpu(scene, samples=128):
    import os
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    cpu = os.environ.get('FORGE_DEVICE', '').upper() == 'CPU'  # the GPU is shared; when it is full, Cycles stalls
    try:
        if cpu:
            raise RuntimeError('FORGE_DEVICE=CPU')
        prefs.compute_device_type = 'OPTIX'
        prefs.get_devices()
        for device in prefs.devices:
            device.use = device.type in ('OPTIX', 'CUDA')
        scene.cycles.device = 'GPU'
    except Exception as error:  # falls back to CPU
        print('rendering on CPU:', error)
        scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = 'OPENIMAGEDENOISE' if scene.cycles.device == 'CPU' else 'OPTIX'
    except Exception:
        pass
    scene.cycles.max_bounces = 6
    scene.cycles.sample_clamp_indirect = 8.0


def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def empty(name, loc=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.location = loc
    return link(obj, parent)


# ---------------------------------------------------------------- materials
def _principled(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = next(node for node in nodes if node.type == 'BSDF_PRINCIPLED')
    return mat, nodes, mat.node_tree.links, bsdf


def _set(bsdf, **values):
    names = {
        'color': 'Base Color', 'metallic': 'Metallic', 'roughness': 'Roughness', 'coat': 'Coat Weight',
        'coat_roughness': 'Coat Roughness', 'emission': 'Emission Color', 'strength': 'Emission Strength',
        'alpha': 'Alpha', 'transmission': 'Transmission Weight', 'ior': 'IOR', 'specular': 'Specular IOR Level'
    }
    for key, value in values.items():
        socket = bsdf.inputs[names[key]]
        if key in ('color', 'emission') and len(value) == 3:
            value = (*value, 1)
        socket.default_value = value


def mat_surface(name, color, roughness=0.45, metallic=0.0, coat=0.0, wet=0.0, bump=0.0, scale=40.0, rough_var=0.15):
    """Hard-surface material. wet adds rain beads (bump + glossy spots); bump adds fine grain;
    rough_var breaks up the roughness with large soft noise so highlights are not uniform."""
    mat, nodes, links, bsdf = _principled(name)
    _set(bsdf, color=color, roughness=roughness, metallic=metallic, coat=coat, coat_roughness=0.08)
    coord = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 3.5
    noise.inputs['Detail'].default_value = 6
    links.new(coord.outputs['Object'], noise.inputs['Vector'])
    ramp = nodes.new('ShaderNodeMapRange')
    ramp.inputs['From Min'].default_value = 0.3
    ramp.inputs['From Max'].default_value = 0.7
    ramp.inputs['To Min'].default_value = max(0.03, roughness - rough_var)
    ramp.inputs['To Max'].default_value = min(1.0, roughness + rough_var)
    links.new(noise.outputs['Fac'], ramp.inputs['Value'])
    rough_out = ramp.outputs['Result']
    height = None
    if bump > 0:
        grain = nodes.new('ShaderNodeTexNoise')
        grain.inputs['Scale'].default_value = scale
        grain.inputs['Detail'].default_value = 4
        links.new(coord.outputs['Object'], grain.inputs['Vector'])
        height = grain.outputs['Fac']
    if wet > 0:
        vor = nodes.new('ShaderNodeTexVoronoi')
        vor.inputs['Scale'].default_value = scale * 0.9
        links.new(coord.outputs['Object'], vor.inputs['Vector'])
        bead = nodes.new('ShaderNodeMapRange')
        bead.inputs['From Min'].default_value = 0.10
        bead.inputs['From Max'].default_value = 0.22
        bead.inputs['To Min'].default_value = 1.0
        bead.inputs['To Max'].default_value = 0.0
        links.new(vor.outputs['Distance'], bead.inputs['Value'])
        mix = nodes.new('ShaderNodeMix')
        mix.data_type = 'FLOAT'
        links.new(bead.outputs['Result'], mix.inputs[0])
        links.new(rough_out, mix.inputs[2])
        mix.inputs[3].default_value = 0.04
        rough_out = mix.outputs[0]
        if height is not None:
            add = nodes.new('ShaderNodeMath')
            add.operation = 'ADD'
            links.new(height, add.inputs[0])
            scl = nodes.new('ShaderNodeMath')
            scl.operation = 'MULTIPLY'
            scl.inputs[1].default_value = 3.0 * wet
            links.new(bead.outputs['Result'], scl.inputs[0])
            links.new(scl.outputs[0], add.inputs[1])
            height = add.outputs[0]
        else:
            height = bead.outputs['Result']
    links.new(rough_out, bsdf.inputs['Roughness'])
    if height is not None:
        bump_node = nodes.new('ShaderNodeBump')
        bump_node.inputs['Strength'].default_value = max(bump, 0.15 * wet)
        bump_node.inputs['Distance'].default_value = 0.004
        links.new(height, bump_node.inputs['Height'])
        links.new(bump_node.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


def mat_emit(name, color, strength=20.0):
    mat, nodes, links, bsdf = _principled(name)
    _set(bsdf, color=(0, 0, 0), emission=color, strength=strength, roughness=0.3)
    return mat


def mat_glass(name, color=(0.02, 0.02, 0.03), roughness=0.02):
    mat, nodes, links, bsdf = _principled(name)
    _set(bsdf, color=color, roughness=roughness, coat=1.0, coat_roughness=0.01, specular=1.0)
    return mat


# ---------------------------------------------------------------- geometry
def _finish(bm, name, mat, smooth_angle=35.0, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    try:
        mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
    except Exception:
        pass
    if mat is not None:
        mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    return link(obj, parent)


def box(name, size, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.02, segments=3, parent=None, taper=None):
    """Bevelled box. taper=(sx, sy) scales the +Z face (for wedge shapes)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for vert in bm.verts:
        if taper and vert.co.z > 0:
            vert.co.x *= taper[0]
            vert.co.y *= taper[1]
        vert.co.x *= size[0]
        vert.co.y *= size[1]
        vert.co.z *= size[2]
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, offset_type='OFFSET', segments=segments, profile=0.5, affect='EDGES', clamp_overlap=True)
    return _finish(bm, name, mat, 40, parent, loc, rot)


def cyl(name, radius, depth, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.01, radius2=None, verts=48, parent=None):
    """Cylinder/cone along local Z, with bevelled rims."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=radius, radius2=radius if radius2 is None else radius2, depth=depth)
    if bevel > 0:
        rim = [edge for edge in bm.edges if abs(edge.verts[0].co.z - edge.verts[1].co.z) < 1e-6]
        bmesh.ops.bevel(bm, geom=rim, offset=bevel, offset_type='OFFSET', segments=2, profile=0.5, affect='EDGES', clamp_overlap=True)
    return _finish(bm, name, mat, 40, parent, loc, rot)


def sphere(name, radius, mat, loc=(0, 0, 0), scale=(1, 1, 1), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=radius)
    obj = _finish(bm, name, mat, 180, parent, loc)
    obj.scale = scale
    return obj


def torus(name, major, minor, mat, loc=(0, 0, 0), rot=(0, 0, 0), zscale=1.0, parent=None, seg=64, ring=16):
    """Torus around local Z; zscale stretches the tube section (for duct shrouds)."""
    bm = bmesh.new()
    grid = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        row = []
        for j in range(ring):
            b = 2 * math.pi * j / ring
            r = major + minor * math.cos(b)
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), minor * math.sin(b) * zscale)))
        grid.append(row)
    for i in range(seg):
        for j in range(ring):
            bm.faces.new((grid[i][j], grid[(i + 1) % seg][j], grid[(i + 1) % seg][(j + 1) % ring], grid[i][(j + 1) % ring]))
    return _finish(bm, name, mat, 180, parent, loc, rot)


def beam(name, p0, p1, width, height, mat, bevel=0.015, parent=None, taper=None, roll=0.0):
    """Box running from p0 to p1 (its local Z axis), section width x height."""
    p0, p1 = Vector(p0), Vector(p1)
    axis = p1 - p0
    obj = box(name, (width, height, axis.length), mat, bevel=bevel, parent=parent, taper=taper)
    quat = axis.to_track_quat('Z', 'Y')
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = quat @ Euler((0, 0, roll)).to_quaternion()
    obj.location = (p0 + p1) / 2
    return obj


def rod(name, p0, p1, radius, mat, parent=None, radius2=None, bevel=0.0):
    p0, p1 = Vector(p0), Vector(p1)
    axis = p1 - p0
    obj = cyl(name, radius, axis.length, mat, bevel=bevel, radius2=radius2, verts=24, parent=parent)
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = axis.to_track_quat('Z', 'Y')
    obj.location = (p0 + p1) / 2
    return obj


def tube(name, points, radius, mat, parent=None, cyclic=False, resolution=12):
    """Smooth tube through points (bezier, auto handles)."""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 5
    curve.resolution_u = resolution
    curve.use_fill_caps = True
    spline = curve.splines.new('BEZIER')
    spline.bezier_points.add(len(points) - 1)
    for point, co in zip(spline.bezier_points, points):
        point.co = co
        point.handle_left_type = point.handle_right_type = 'AUTO'
    spline.use_cyclic_u = cyclic
    if mat is not None:
        curve.materials.append(mat)
    obj = bpy.data.objects.new(name, curve)
    return link(obj, parent)


def area_light(name, loc, target, color, power, size=1.0, size_y=None, spread=None):
    data = bpy.data.lights.new(name, 'AREA')
    data.color = color
    data.energy = power
    data.size = size
    if size_y:
        data.shape = 'RECTANGLE'
        data.size_y = size_y
    if spread is not None:
        try:
            data.spread = spread
        except Exception:
            pass
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    direction = Vector(target) - Vector(loc)
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return link(obj)


def camera(name, loc, target, lens=85.0, ortho=None):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    if ortho:
        data.type = 'ORTHO'
        data.ortho_scale = ortho
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    direction = Vector(target) - Vector(loc)
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    link(obj)
    bpy.context.scene.camera = obj
    return obj


def storm_world(scene, strength=0.35):
    """Dark storm sky with magenta and cyan patches, only for reflections and soft fill."""
    world = scene.world
    world.use_nodes = True
    nodes, links = world.node_tree.nodes, world.node_tree.links
    nodes.clear()
    out = nodes.new('ShaderNodeOutputWorld')
    background = nodes.new('ShaderNodeBackground')
    coord = nodes.new('ShaderNodeTexCoord')
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1.6
    noise.inputs['Detail'].default_value = 5
    links.new(coord.outputs['Generated'], noise.inputs['Vector'])
    ramp = nodes.new('ShaderNodeValToRGB')
    stops = ramp.color_ramp.elements
    stops[0].position, stops[0].color = 0.30, (0.0, 0.22, 0.30, 1)
    stops[1].position, stops[1].color = 0.70, (0.45, 0.02, 0.28, 1)
    mid = stops.new(0.5)
    mid.color = (0.01, 0.012, 0.03, 1)
    links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    background.inputs['Strength'].default_value = strength
    links.new(ramp.outputs['Color'], background.inputs['Color'])
    links.new(background.outputs['Background'], out.inputs['Surface'])


# ---------------------------------------------------------------- image post (numpy)
def load_rgba(path, data=False):
    image = bpy.data.images.load(path)
    if data:  # values are numbers, not colours: read them without a colour-space conversion
        image.colorspace_settings.name = 'Non-Color'
    width, height = image.size
    data = np.empty(width * height * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    return data.reshape(height, width, 4)


def save_rgba(path, array):
    height, width = array.shape[:2]
    image = bpy.data.images.new('out', width, height, alpha=True)
    image.alpha_mode = 'STRAIGHT'
    image.pixels.foreach_set(np.clip(array, 0, 1).astype(np.float32).ravel())
    image.file_format = 'PNG'
    image.filepath_raw = path
    image.save()
    bpy.data.images.remove(image)


def gaussian(array, sigma):
    """Gaussian blur of an HxWxC array with FFT (edges padded so glow does not wrap)."""
    pad = int(sigma * 3) + 1
    padded = np.pad(array, ((pad, pad), (pad, pad), (0, 0)))
    h, w = padded.shape[:2]
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    kernel = np.exp(-2 * (math.pi * sigma) ** 2 * (fx * fx + fy * fy))
    out = np.empty_like(padded)
    for channel in range(padded.shape[2]):
        out[:, :, channel] = np.fft.irfft2(np.fft.rfft2(padded[:, :, channel]) * kernel, s=(h, w))
    return out[pad:-pad, pad:-pad]


def bloom(rgba, threshold=0.8, sigmas=(4, 14, 40), weights=(0.6, 0.5, 0.35), keep_alpha=True):
    """Adds glow around the brightest pixels. With keep_alpha the glow is written into the alpha
    channel as well (straight alpha out), so it composites additively-looking over any background."""
    rgb = rgba[:, :, :3] * rgba[:, :, 3:4]
    alpha = rgba[:, :, 3]
    peak = rgb.max(axis=2, keepdims=True)
    t = np.clip((peak - threshold) / (1 - threshold), 0, 1)
    source = rgb * (t * t * (3 - 2 * t))
    glow = np.zeros_like(rgb)
    for sigma, weight in zip(sigmas, weights):
        glow += gaussian(source, sigma) * weight
    glow = np.clip(glow, 0, 1)
    out_rgb = 1 - (1 - np.clip(rgb, 0, 1)) * (1 - glow)
    if not keep_alpha:
        return np.dstack([out_rgb, np.ones_like(alpha)])
    out_alpha = 1 - (1 - alpha) * (1 - glow.max(axis=2))
    safe = np.maximum(out_alpha, 1e-5)[:, :, None]
    return np.dstack([np.clip(out_rgb / safe, 0, 1), out_alpha])


def preview(rgba):
    """The sprite over a dark storm blue (left) and over near-white (right), to judge look and alpha edges."""
    out = []
    for back in ((0.06, 0.07, 0.16), (0.9, 0.9, 0.92)):
        a = rgba[:, :, 3:4]
        rgb = rgba[:, :, :3] * a + np.array(back, dtype=np.float32) * (1 - a)
        out.append(np.dstack([rgb, np.ones(rgba.shape[:2], dtype=np.float32)]))
    return np.concatenate(out, axis=1)
