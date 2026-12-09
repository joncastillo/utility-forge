# Class Invaders sprites, rendered with Cycles on a transparent film.
#   blender -b --factory-startup --python tools/blender/sprites.py -- drone|boss|turret [frames] [frame_width] [samples]
# Writes tools/art-src/blender/<name>-fNN.png (with bloom, straight alpha), <name>-sheet.png (frames side by side)
# and <name>.blend. frames=1 renders a single still.
import bpy
import sys
import os
import math
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import forge_common as fc  # noqa: E402

OUT = os.path.normpath(os.path.join(HERE, '..', 'art-src', 'blender'))
os.makedirs(OUT, exist_ok=True)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
WHICH = argv[0] if argv else 'drone'
FRAMES = int(argv[1]) if len(argv) > 1 else 1
WIDTH = int(argv[2]) if len(argv) > 2 else 768
SAMPLES = int(argv[3]) if len(argv) > 3 else 160

MAGENTA = (1.0, 0.03, 0.5)
VIOLET = (0.52, 0.22, 1.0)
CYAN = (0.1, 0.85, 1.0)
RED = (1.0, 0.06, 0.03)

scene = fc.reset_scene()
fc.use_gpu(scene, SAMPLES)
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.color_depth = '8'
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception as error:
    print('view transform:', error)
scene.frame_start, scene.frame_end = 1, max(1, FRAMES)


class Mats:
    def __init__(self):
        self.shell = fc.mat_surface('shell', (0.04, 0.043, 0.05), roughness=0.38, coat=0.5, wet=1.0, bump=0.12, scale=55)
        self.carbon = fc.mat_surface('carbon', (0.022, 0.023, 0.027), roughness=0.55, bump=0.35, scale=90, wet=0.6)
        self.armor = fc.mat_surface('armor', (0.13, 0.135, 0.15), roughness=0.4, metallic=0.85, coat=0.3, wet=1.0, bump=0.45, scale=30, rough_var=0.22)
        self.metal = fc.mat_surface('metal', (0.22, 0.23, 0.25), roughness=0.28, metallic=1.0, bump=0.1, scale=120)
        self.dark_metal = fc.mat_surface('dark_metal', (0.03, 0.03, 0.035), roughness=0.3, metallic=1.0, bump=0.1, scale=120)
        self.rubber = fc.mat_surface('rubber', (0.008, 0.008, 0.008), roughness=0.8, bump=0.3, scale=150)
        self.glass = fc.mat_glass('glass')
        self.blade = fc.mat_surface('blade', (0.16, 0.16, 0.18), roughness=0.35, coat=0.4)
        self.magenta = fc.mat_emit('magenta', MAGENTA, 1.5)
        self.violet = fc.mat_emit('violet', (0.45, 0.12, 1.0), 1.5)
        self.cyan = fc.mat_emit('cyan', CYAN, 1.6)
        self.cyan_dim = fc.mat_emit('cyan_dim', CYAN, 2.2)
        self.violet_dim = fc.mat_emit('violet_dim', (0.6, 0.1, 1.0), 1.0)
        self.red = fc.mat_emit('red', RED, 6)
        self.white = fc.mat_emit('white', (0.6, 0.15, 1.0), 1.5)


def key_spin(obj, turns_per_frame, phase=0.0):
    """Rotor: linear spin about local Z, fast enough that Cycles motion blur smears the blades."""
    obj.rotation_mode = 'XYZ'
    for frame in (0, FRAMES + 2):
        obj.rotation_euler[2] = phase + frame * turns_per_frame * 2 * math.pi
        obj.keyframe_insert('rotation_euler', index=2, frame=frame)
    linear_keys(obj)


def linear_keys(obj):
    """Blender 5 keeps F-curves in layered actions; walk whatever is there and make keys linear."""
    action = obj.animation_data.action if obj.animation_data else None
    if not action:
        return
    curves = []
    if hasattr(action, 'layers'):
        for layer in action.layers:
            for strip in layer.strips:
                for bag in getattr(strip, 'channelbags', []):
                    curves.extend(bag.fcurves)
    if not curves and hasattr(action, 'fcurves'):
        curves = list(action.fcurves)
    for curve in curves:
        for point in curve.keyframe_points:
            point.interpolation = 'LINEAR'
        curve.extrapolation = 'LINEAR'


def key_hover(root, roll=2.5, pitch=1.6, bob=0.02):
    """A loopable wobble: FRAMES poses around a circle of small roll/pitch/height changes."""
    root.rotation_mode = 'XYZ'
    base = root.location.copy()
    for frame in range(0, FRAMES + 2):
        a = 2 * math.pi * (frame - 1) / max(1, FRAMES)
        root.rotation_euler = (math.radians(pitch) * math.cos(a), math.radians(roll) * math.sin(a), math.radians(roll * 0.6) * math.sin(a + 1.0))
        root.location = base + Vector((0, 0, bob * math.sin(a + 0.6)))
        root.keyframe_insert('rotation_euler', frame=frame)
        root.keyframe_insert('location', frame=frame)
    linear_keys(root)


def key_blink(mat, on_frames, strength):
    bsdf = next(node for node in mat.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    socket = bsdf.inputs['Emission Strength']
    for frame in range(1, FRAMES + 1):
        socket.default_value = strength if frame in on_frames else 0.4
        socket.keyframe_insert('default_value', frame=frame)


def propeller(m, parent, loc, radius, blades=2, spin=0.31, phase=0.0, tilt=(0, 0, 0)):
    hub = fc.empty('rotor', loc, parent)
    hub.rotation_euler = tilt
    spinner = fc.empty('spin', (0, 0, 0), hub)
    fc.cyl('hub', radius * 0.09, radius * 0.1, m.dark_metal, parent=spinner, bevel=radius * 0.02)
    fc.cyl('hubcap', radius * 0.06, radius * 0.07, m.metal, loc=(0, 0, radius * 0.07), parent=spinner, bevel=radius * 0.02, radius2=radius * 0.03)
    for index in range(blades):
        angle = 2 * math.pi * index / blades
        holder = fc.empty('blade', (0, 0, 0), spinner)
        holder.rotation_euler = (0, 0, angle)
        blade = fc.box('blade', (radius * 0.95, radius * 0.2, radius * 0.014), m.blade, loc=(radius * 0.5, 0, 0), bevel=radius * 0.005, segments=1, parent=holder)
        blade.rotation_euler = (math.radians(12), 0, 0)
        # taper the tip
        for vert in blade.data.vertices:
            t = (vert.co.x / (radius * 0.95)) + 0.5
            vert.co.y *= 1.0 - 0.55 * max(0.0, t - 0.25) ** 1.5 - 0.5 * max(0.0, 0.25 - t)
    key_spin(spinner, spin, phase)
    return hub


# ------------------------------------------------------------------ drone
def build_drone(m):
    root = fc.empty('drone')
    P = root
    # fuselage
    fc.box('body', (0.62, 0.95, 0.24), m.shell, loc=(0, 0.02, 0), bevel=0.085, segments=5, parent=P)
    fc.box('top', (0.46, 0.7, 0.12), m.carbon, loc=(0, 0.08, 0.12), bevel=0.05, segments=4, parent=P)
    fc.box('belly', (0.5, 0.72, 0.1), m.carbon, loc=(0, 0.03, -0.13), bevel=0.04, parent=P)
    fc.box('battery', (0.36, 0.3, 0.17), m.carbon, loc=(0, 0.47, 0.03), bevel=0.03, parent=P)
    fc.box('brow', (0.5, 0.12, 0.07), m.shell, loc=(0, -0.43, 0.1), bevel=0.03, parent=P)
    # seam and vents
    for x in (-0.315, 0.315):
        for i in range(4):
            fc.box('vent', (0.012, 0.07, 0.035), m.rubber, loc=(x, -0.05 + i * 0.1, 0.0), bevel=0.004, segments=1, parent=P)
    # obstacle sensors, either side of the nose
    for x in (-0.2, 0.2):
        fc.cyl('sensor_rim', 0.052, 0.04, m.dark_metal, loc=(x, -0.455, 0.035), rot=(math.radians(90), 0, 0), bevel=0.008, parent=P)
        fc.cyl('sensor_lens', 0.038, 0.012, m.glass, loc=(x, -0.48, 0.035), rot=(math.radians(90), 0, 0), bevel=0.004, parent=P)
    # gimbal and camera eye
    fc.box('gimbal_mount', (0.3, 0.16, 0.08), m.carbon, loc=(0, -0.36, -0.16), bevel=0.03, parent=P)
    for x in (-0.17, 0.17):
        fc.box('gimbal_arm', (0.04, 0.1, 0.26), m.dark_metal, loc=(x, -0.42, -0.26), bevel=0.015, parent=P)
        fc.cyl('gimbal_pin', 0.035, 0.03, m.metal, loc=(x * 1.12, -0.42, -0.3), rot=(0, math.radians(90), 0), bevel=0.006, parent=P)
    fc.box('cam', (0.27, 0.22, 0.24), m.shell, loc=(0, -0.44, -0.3), bevel=0.05, segments=4, parent=P)
    fc.cyl('cam_barrel', 0.105, 0.1, m.dark_metal, loc=(0, -0.57, -0.3), rot=(math.radians(90), 0, 0), bevel=0.012, parent=P)
    fc.cyl('cam_glass', 0.088, 0.02, m.glass, loc=(0, -0.615, -0.3), rot=(math.radians(90), 0, 0), bevel=0.006, parent=P)
    fc.torus('eye_ring', 0.06, 0.01, m.magenta, loc=(0, -0.628, -0.3), rot=(math.radians(90), 0, 0), parent=P)
    fc.cyl('eye_core', 0.012, 0.01, m.magenta, loc=(0, -0.626, -0.3), rot=(math.radians(90), 0, 0), bevel=0, parent=P)
    # arms and motors: front pair wide and high, rear pair lower and closer in
    motors = [(-1.02, -0.38, 0.1), (1.02, -0.38, 0.1), (-0.8, 0.62, -0.1), (0.8, 0.62, -0.1)]
    for index, pos in enumerate(motors):
        side = -1 if pos[0] < 0 else 1
        front = pos[1] < 0
        root_at = (side * 0.26, -0.28 if front else 0.3, 0.03 if front else -0.03)
        fc.beam('arm', root_at, (pos[0], pos[1], pos[2] - 0.04), 0.12, 0.085, m.shell, bevel=0.035, parent=P, taper=(0.75, 0.8))
        fc.box('arm_root', (0.2, 0.2, 0.13), m.carbon, loc=root_at, bevel=0.04, parent=P)
        fc.cyl('motor_base', 0.105, 0.09, m.shell, loc=(pos[0], pos[1], pos[2] - 0.03), bevel=0.02, parent=P)
        fc.cyl('motor', 0.09, 0.1, m.dark_metal, loc=(pos[0], pos[1], pos[2] + 0.06), bevel=0.015, parent=P)
        for k in range(8):
            a = 2 * math.pi * k / 8
            fc.box('motor_slot', (0.025, 0.012, 0.06), m.rubber, loc=(pos[0] + 0.088 * math.cos(a), pos[1] + 0.088 * math.sin(a), pos[2] + 0.06), rot=(0, 0, a + math.pi / 2), bevel=0, parent=P)
        fc.cyl('motor_cap', 0.07, 0.03, m.metal, loc=(pos[0], pos[1], pos[2] + 0.125), bevel=0.01, parent=P)
        propeller(m, P, (pos[0], pos[1], pos[2] + 0.17), 0.52, blades=2, spin=0.24 * (1 if index in (0, 3) else -1), phase=index * 0.9)
        # running light under each motor: magenta bars at the front, red dots at the rear
        if front:
            fc.box('led', (0.15, 0.03, 0.035), m.magenta, loc=(pos[0] - side * 0.02, pos[1] - 0.1, pos[2] - 0.04), rot=(0, 0, side * math.radians(-12)), bevel=0.012, parent=P)
            fc.box('led_housing', (0.2, 0.05, 0.06), m.rubber, loc=(pos[0] - side * 0.02, pos[1] - 0.085, pos[2] - 0.04), rot=(0, 0, side * math.radians(-12)), bevel=0.015, parent=P)
        else:
            fc.sphere('beacon', 0.022, m.red, loc=(pos[0], pos[1] - 0.105, pos[2] - 0.05), parent=P)
    # landing gear: two bowed legs each side joined by a skid
    for side in (-1, 1):
        feet = []
        for y in (-0.2, 0.34):
            top = (side * 0.2, y, -0.14)
            foot = (side * 0.4, y + (0.03 if y > 0 else -0.03), -0.72)
            fc.tube('leg', [top, (side * 0.3, y, -0.3), (side * 0.34, y, -0.5), foot], 0.024, m.carbon, parent=P)
            fc.sphere('leg_joint', 0.04, m.dark_metal, loc=top, parent=P)
            feet.append(foot)
        fc.rod('skid', (feet[0][0], feet[0][1] - 0.1, -0.725), (feet[1][0], feet[1][1] + 0.1, -0.725), 0.022, m.carbon, parent=P)
        fc.rod('skid_pad', (feet[0][0], feet[0][1] - 0.13, -0.725), (feet[0][0], feet[0][1] - 0.03, -0.725), 0.032, m.rubber, parent=P, bevel=0.008)
        fc.rod('skid_pad', (feet[1][0], feet[1][1] + 0.03, -0.725), (feet[1][0], feet[1][1] + 0.13, -0.725), 0.032, m.rubber, parent=P, bevel=0.008)
    # antennas and a top beacon
    for x in (-0.12, 0.12):
        fc.rod('antenna', (x, 0.5, 0.1), (x * 1.6, 0.62, 0.4), 0.008, m.rubber, parent=P)
    fc.cyl('gps', 0.07, 0.03, m.carbon, loc=(0, 0.1, 0.19), bevel=0.01, parent=P)
    fc.sphere('top_beacon', 0.02, m.red, loc=(0, -0.2, 0.19), parent=P)
    return root


def light_flyer(span):
    """Night rig: magenta from below-left, cyan from below-right, cold dim sky from above, violet back rim."""
    s = span
    fc.area_light('magenta', (-1.6 * s, -0.9 * s, -1.1 * s), (0, 0, 0), MAGENTA, 95 * s * s, size=1.2 * s)
    fc.area_light('cyan', (1.7 * s, -0.7 * s, -0.9 * s), (0, 0, 0), CYAN, 75 * s * s, size=1.2 * s)
    fc.area_light('sky', (0.3 * s, -0.8 * s, 2.2 * s), (0, 0, 0), (0.55, 0.65, 1.0), 75 * s * s, size=2.5 * s)
    fc.area_light('rim', (-0.4 * s, 2.2 * s, 0.9 * s), (0, 0, 0), (0.9, 0.4, 1.0), 90 * s * s, size=1.5 * s)
    fc.area_light('front', (0, -2.6 * s, -0.2 * s), (0, 0, 0), (0.75, 0.8, 1.0), 42 * s * s, size=2.0 * s)


# ------------------------------------------------------------------ boss gunship
def build_boss(m):
    root = fc.empty('boss')
    P = root
    R90 = math.radians(90)
    H = fc.empty('hull_group', (0, 0, 0), root)  # the hull is built at 1:1 and enlarged against the rotors
    H.scale = (1.3, 1.12, 1.3)
    # hull: armoured wedge with separate plates
    fc.box('hull', (1.2, 2.3, 0.72), m.armor, loc=(0, 0.1, 0), bevel=0.14, segments=4, parent=H, taper=(0.72, 0.9))
    fc.box('spine', (0.5, 1.9, 0.2), m.carbon, loc=(0, 0.25, 0.4), bevel=0.07, parent=H)
    fc.box('nose', (0.86, 0.5, 0.5), m.armor, loc=(0, -1.12, -0.05), bevel=0.12, segments=4, parent=H, taper=(0.7, 0.8))
    fc.box('nose_plate', (0.6, 0.06, 0.2), m.carbon, loc=(0, -1.38, 0.02), rot=(math.radians(-12), 0, 0), bevel=0.02, parent=H)
    fc.box('visor', (0.46, 0.03, 0.035), m.violet, loc=(0, -1.405, 0.045), rot=(math.radians(-12), 0, 0), bevel=0.01, parent=H)
    for x in (-0.47, 0.47):
        fc.box('cheek', (0.2, 1.3, 0.5), m.carbon, loc=(x * 1.2, -0.2, -0.05), bevel=0.06, parent=H)
        for i in range(5):
            fc.box('cheek_vent', (0.02, 0.1, 0.24), m.rubber, loc=(x * 1.42, -0.55 + i * 0.16, -0.02), bevel=0.004, segments=1, parent=H)
    fc.box('belly', (0.8, 1.6, 0.22), m.carbon, loc=(0, 0.1, -0.42), bevel=0.07, parent=H)
    for x in (-1, 1):
        fc.box('plate_a', (0.05, 0.7, 0.34), m.armor, loc=(x * 0.6, 0.55, 0.02), rot=(0, x * math.radians(-8), 0), bevel=0.015, parent=H)
        fc.box('plate_b', (0.34, 0.5, 0.05), m.armor, loc=(x * 0.3, -0.55, 0.34), rot=(math.radians(8), 0, 0), bevel=0.015, parent=H)
        fc.box('intake', (0.2, 0.1, 0.16), m.rubber, loc=(x * 0.36, -1.3, -0.2), bevel=0.02, parent=H)
        fc.sphere('marker', 0.025, m.red, loc=(x * 0.44, -1.34, -0.02), parent=H)
        for i in range(6):
            fc.cyl('rivet', 0.018, 0.02, m.metal, loc=(x * 0.615, -0.5 + i * 0.2, 0.2), rot=(0, math.radians(90), 0), bevel=0, verts=10, parent=H)
    # shoulder searchlights
    for x in (-0.48, 0.48):
        fc.cyl('lamp_shell', 0.19, 0.46, m.armor, loc=(x, -0.98, 0.37), rot=(R90, 0, 0), bevel=0.04, parent=H)
        fc.cyl('lamp_rim', 0.17, 0.05, m.dark_metal, loc=(x, -1.215, 0.37), rot=(R90, 0, 0), bevel=0.015, parent=H)
        fc.cyl('lamp', 0.09, 0.02, m.white, loc=(x, -1.235, 0.37), rot=(R90, 0, 0), bevel=0.0, parent=H)
        fc.torus('lamp_ring', 0.135, 0.012, m.violet, loc=(x, -1.24, 0.37), rot=(R90, 0, 0), parent=H)
    # chin turret
    fc.cyl('chin_ring', 0.2, 0.08, m.dark_metal, loc=(0, -1.0, -0.36), bevel=0.02, parent=H)
    fc.sphere('chin_ball', 0.19, m.shell, loc=(0, -1.0, -0.46), parent=H)
    for x in (-0.05, 0.05):
        fc.rod('chin_gun', (x, -1.05, -0.5), (x, -1.62, -0.56), 0.028, m.dark_metal, parent=H, bevel=0.005)
    fc.cyl('chin_eye', 0.05, 0.02, m.magenta, loc=(0, -1.185, -0.44), rot=(R90, 0, 0), bevel=0, parent=H)
    for x in (-0.74, 0.74):
        fc.rod('cannon', (x, -0.5, -0.22), (x, -1.95, -0.3), 0.05, m.dark_metal, parent=H, bevel=0.01)
        fc.rod('cannon_sleeve', (x, -0.5, -0.22), (x, -1.2, -0.262), 0.085, m.armor, parent=H, bevel=0.02)
        fc.rod('cannon_brake', (x, -1.8, -0.292), (x, -2.0, -0.303), 0.075, m.dark_metal, parent=H, bevel=0.015)
    # stub wings with weapon pods
    for side in (-1, 1):
        fc.beam('wing', (side * 0.5, 0.0, 0.08), (side * 2.9, 0.1, 0.28), 0.16, 0.6, m.armor, bevel=0.05, parent=P, taper=(0.8, 0.6))
        fc.beam('wing_strut', (side * 0.5, 0.1, -0.3), (side * 1.7, 0.1, 0.12), 0.07, 0.12, m.carbon, bevel=0.025, parent=P)
        for k, x in enumerate((1.15, 1.85)):
            z = 0.13 + (x - 0.5) * 0.083 - 0.3
            fc.box('pylon', (0.08, 0.3, 0.2), m.carbon, loc=(side * x, 0.0, z + 0.16), bevel=0.02, parent=P)
            fc.cyl('pod', 0.15, 0.95, m.armor, loc=(side * x, -0.05, z), rot=(R90, 0, 0), bevel=0.04, parent=P)
            fc.cyl('pod_nose', 0.135, 0.06, m.dark_metal, loc=(side * x, -0.545, z), rot=(R90, 0, 0), bevel=0.02, parent=P)
            fc.cyl('pod_glow', 0.085, 0.02, m.magenta if k == 0 else m.violet, loc=(side * x, -0.58, z), rot=(R90, 0, 0), bevel=0, parent=P)
            for j in range(6):
                a = 2 * math.pi * j / 6
                fc.cyl('pod_tube', 0.022, 0.03, m.rubber, loc=(side * x + 0.11 * math.cos(a), -0.582, z + 0.11 * math.sin(a)), rot=(R90, 0, 0), bevel=0, verts=12, parent=P)
        fc.sphere('wingtip', 0.035, m.red, loc=(side * 2.93, -0.2, 0.3), parent=P)
    # six ducted rotors
    ducts = []
    for side in (-1, 1):
        ducts += [(side * 1.6, -1.0, 0.6, 0.6), (side * 3.0, 0.15, 0.7, 0.66), (side * 2.25, 1.5, 1.5, 0.62)]
    for index, (x, y, z, r) in enumerate(ducts):
        side = -1 if x < 0 else 1
        tilt = (math.radians(-6), side * math.radians(-5), 0)
        holder = fc.empty('duct', (x, y, z), P)
        holder.rotation_euler = tilt
        fc.torus('shroud', r, 0.055, m.armor, zscale=3.2, parent=holder)
        fc.torus('shroud_lip', r, 0.065, m.carbon, loc=(0, 0, 0.17), zscale=0.6, parent=holder)
        fc.torus('shroud_glow', r + 0.045, 0.007, m.violet_dim, loc=(0, 0, -0.17), parent=holder)
        fc.cyl('duct_motor', 0.13, 0.26, m.dark_metal, loc=(0, 0, -0.04), bevel=0.03, parent=holder)
        fc.cyl('duct_cone', 0.12, 0.12, m.metal, loc=(0, 0, -0.22), bevel=0.02, radius2=0.05, parent=holder).rotation_euler = (math.pi, 0, 0)
        for k in range(3):
            a = 2 * math.pi * k / 3 + 0.5
            fc.beam('stator', (0.1 * math.cos(a), 0.1 * math.sin(a), -0.1), (r * math.cos(a), r * math.sin(a), -0.1), 0.03, 0.09, m.carbon, bevel=0.01, parent=holder)
        propeller(m, holder, (0, 0, 0.06), r * 0.94, blades=3, spin=0.2 * (1 if index % 2 else -1), phase=index * 0.7)
        # arm from the hull or wing to the duct
        if abs(x) < 2.6:
            fc.beam('duct_arm', (side * 0.45, y * 0.75, 0.2), (x - side * r, y, z - 0.05), 0.14, 0.2, m.armor, bevel=0.04, parent=P)
        fc.sphere('duct_light', 0.03, m.red if index % 3 == 2 else m.violet, loc=(x + side * (r + 0.07), y - 0.05, z - 0.1), parent=P)
    # underside light bar, landing gear, tail
    fc.box('belly_light', (0.36, 0.04, 0.03), m.magenta, loc=(0, -0.72, -0.535), bevel=0.01, parent=P)
    for side in (-1, 1):
        for y in (-0.45, 0.7):
            fc.beam('gear_leg', (side * 0.34, y, -0.45), (side * 0.52, y, -0.95), 0.07, 0.07, m.dark_metal, bevel=0.02, parent=P)
            fc.cyl('gear_piston', 0.022, 0.4, m.metal, loc=(side * 0.4, y + 0.06, -0.7), rot=(0, side * math.radians(-20), 0), bevel=0, parent=P)
        fc.rod('gear_skid', (side * 0.53, -0.7, -0.97), (side * 0.53, 0.95, -0.97), 0.045, m.dark_metal, parent=P, bevel=0.015)
        fc.box('fin', (0.05, 0.6, 0.6), m.armor, loc=(side * 0.42, 1.35, 0.55), rot=(0, side * math.radians(22), 0), bevel=0.02, parent=P, taper=(1, 0.5))
        fc.rod('whip', (side * 0.2, 0.6, 0.5), (side * 0.32, 0.9, 1.25), 0.01, m.rubber, parent=P)
    fc.sphere('tail_beacon', 0.035, m.red, loc=(0, -0.3, 0.52), parent=P)
    return root


# ------------------------------------------------------------------ turret
def build_turret(m):
    root = fc.empty('turret')
    P = root
    R90 = math.radians(90)
    # tripod
    for k in range(3):
        a = math.radians(90 + 120 * k)
        direction = Vector((math.cos(a), math.sin(a), 0))
        foot = direction * 1.05
        fc.beam('leg', direction * 0.22 + Vector((0, 0, 0.2)), foot + Vector((0, 0, 0.07)), 0.16, 0.1, m.armor, bevel=0.03, parent=P, taper=(0.75, 0.8))
        fc.box('foot', (0.24, 0.34, 0.07), m.dark_metal, loc=(foot.x, foot.y, 0.035), rot=(0, 0, a - R90), bevel=0.02, parent=P)
        fc.box('foot_pad', (0.2, 0.3, 0.03), m.rubber, loc=(foot.x, foot.y, 0.0), rot=(0, 0, a - R90), bevel=0.01, parent=P)
        fc.cyl('foot_bolt', 0.035, 0.03, m.metal, loc=(foot.x, foot.y, 0.08), bevel=0.006, parent=P)
        fc.rod('leg_piston', direction * 0.3 + Vector((0, 0, 0.42)), direction * 0.7 + Vector((0, 0, 0.19)), 0.02, m.metal, parent=P)
    fc.cyl('hub', 0.3, 0.2, m.armor, loc=(0, 0, 0.22), bevel=0.03, parent=P)
    fc.cyl('ring_lower', 0.36, 0.07, m.dark_metal, loc=(0, 0, 0.35), bevel=0.015, parent=P)
    fc.cyl('ring_glow', 0.345, 0.035, m.cyan, loc=(0, 0, 0.4), bevel=0, parent=P)
    for k in range(12):
        a = 2 * math.pi * k / 12
        fc.box('ring_tooth', (0.09, 0.05, 0.05), m.dark_metal, loc=(0.35 * math.cos(a), 0.35 * math.sin(a), 0.4), rot=(0, 0, a + R90), bevel=0.008, segments=1, parent=P)
    fc.cyl('ring_upper', 0.37, 0.08, m.armor, loc=(0, 0, 0.455), bevel=0.02, parent=P)
    # yoke
    fc.box('yoke_base', (0.98, 0.42, 0.12), m.armor, loc=(0, 0, 0.55), bevel=0.04, parent=P)
    pivot_z = 1.2
    for x in (-0.43, 0.43):
        fc.box('yoke_arm', (0.13, 0.34, 0.86), m.armor, loc=(x, 0, 0.95), bevel=0.045, segments=4, parent=P, taper=(1, 0.75))
        fc.cyl('trunnion', 0.11, 0.05, m.dark_metal, loc=(x * 1.17, 0, pivot_z), rot=(0, R90, 0), bevel=0.012, parent=P)
        fc.cyl('trunnion_cap', 0.06, 0.03, m.metal, loc=(x * 1.24, 0, pivot_z), rot=(0, R90, 0), bevel=0.008, parent=P)
        fc.box('arm_strip', (0.012, 0.03, 0.4), m.cyan, loc=(x * 1.155, -0.1, 0.82), bevel=0.004, segments=1, parent=P)
    # gun: local +Z is the firing direction; pitched up and away from the camera
    gun = fc.empty('gun', (0, 0, pivot_z), P)
    gun.rotation_euler = (math.radians(-6), 0, 0)
    G = gun
    fc.cyl('breech', 0.3, 0.8, m.shell, loc=(0, 0, 0.0), bevel=0.05, parent=G)
    fc.cyl('breech_cap', 0.26, 0.08, m.dark_metal, loc=(0, 0, -0.43), bevel=0.02, parent=G)
    fc.cyl('rear_glass', 0.17, 0.03, m.glass, loc=(0, 0, -0.475), bevel=0.008, parent=G)
    fc.torus('rear_ring', 0.2, 0.016, m.cyan, loc=(0, 0, -0.478), parent=G)
    fc.cyl('rear_core', 0.06, 0.02, m.cyan, loc=(0, 0, -0.49), bevel=0, parent=G)
    for k in range(5):
        fc.cyl('fin', 0.335, 0.022, m.dark_metal, loc=(0, 0, 0.46 + k * 0.055), bevel=0.006, parent=G)
    fc.cyl('collar', 0.27, 0.36, m.dark_metal, loc=(0, 0, 0.55), bevel=0.03, parent=G)
    fc.torus('collar_glow', 0.262, 0.016, m.cyan, loc=(0, 0, 0.76), parent=G)
    fc.cyl('barrel', 0.2, 0.8, m.shell, loc=(0, 0, 1.1), bevel=0.03, parent=G)
    fc.torus('muzzle', 0.2, 0.05, m.dark_metal, loc=(0, 0, 1.55), zscale=2.2, parent=G)
    fc.torus('muzzle_glow', 0.212, 0.016, m.cyan, loc=(0, 0, 1.43), parent=G)
    fc.cyl('bore', 0.16, 0.02, m.cyan_dim, loc=(0, 0, 1.5), bevel=0, parent=G)
    # light strip along the back of the gun (the side facing the camera) and side rails
    fc.box('strip', (0.035, 0.02, 0.62), m.cyan, loc=(0, -0.298, 0.0), bevel=0.006, segments=1, parent=G)
    fc.box('strip_bed', (0.09, 0.03, 0.7), m.rubber, loc=(0, -0.29, 0.0), bevel=0.008, parent=G)
    fc.box('strip2', (0.03, 0.02, 0.56), m.cyan, loc=(0, -0.198, 1.08), bevel=0.006, segments=1, parent=G)
    fc.box('strip2_bed', (0.07, 0.03, 0.64), m.rubber, loc=(0, -0.19, 1.08), bevel=0.008, parent=G)
    for x in (-1, 1):
        fc.box('rail', (0.05, 0.1, 0.66), m.dark_metal, loc=(x * 0.21, 0, 1.08), bevel=0.015, parent=G)
        fc.box('side_block', (0.1, 0.3, 0.36), m.armor, loc=(x * 0.31, 0, 0.0), bevel=0.03, parent=G)
    fc.box('scope', (0.12, 0.14, 0.4), m.carbon, loc=(0.27, -0.2, 0.25), bevel=0.03, parent=G)
    fc.cyl('scope_lens', 0.045, 0.02, m.glass, loc=(0.27, -0.2, 0.04), bevel=0.004, parent=G)
    # cables from the breech down to the base
    for x in (-0.16, 0.16):
        fc.tube('cable', [(x, -0.2, pivot_z - 0.35), (x * 1.4, -0.42, 0.95), (x * 1.6, -0.36, 0.7), (x * 1.2, -0.2, 0.6)], 0.022, m.rubber, parent=P)
    fc.box('panel', (0.34, 0.03, 0.14), m.carbon, loc=(0, -0.215, 0.6), bevel=0.01, parent=P)
    fc.box('panel_led', (0.12, 0.012, 0.03), m.cyan, loc=(0, -0.232, 0.6), bevel=0.004, segments=1, parent=P)
    return root


# ------------------------------------------------------------------ extra enemy kinds
AMBER = (1.0, 0.36, 0.0)
LIME = (0.45, 1.0, 0.05)


def slab(name, outline, thickness, mat, parent=None, bevel=0.02, loc=(0, 0, 0), rot=(0, 0, 0)):
    """A flat plate cut to an outline (x, y pairs), extruded along Z and bevelled."""
    import bmesh
    bm = bmesh.new()
    top = [bm.verts.new((x, y, thickness / 2)) for x, y in outline]
    bot = [bm.verts.new((x, y, -thickness / 2)) for x, y in outline]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((bot[i], bot[j], top[j], top[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, offset_type='OFFSET', segments=3, profile=0.5, affect='EDGES', clamp_overlap=True)
    return fc._finish(bm, name, mat, 40, parent, loc, rot)


def build_scout(m):
    """Small, fast delta dart diving nose-first at the roof, amber leading edges."""
    root = fc.empty('scout')
    P = fc.empty('scout_body', (0, 0, 0), root)
    P.rotation_euler = (math.radians(62), 0, 0)  # nose down towards the camera: the planform faces us
    amber = fc.mat_emit('amber', AMBER, 5.0)
    amber_hot = fc.mat_emit('amber_hot', (1.0, 0.6, 0.15), 6.0)
    slab('wing', [(0, -1.0), (0.86, 0.44), (0.6, 0.54), (0.16, 0.36), (0, 0.42), (-0.16, 0.36), (-0.6, 0.54), (-0.86, 0.44)], 0.07, m.shell, P, bevel=0.022)
    slab('wing_inlay', [(0, -0.78), (0.6, 0.3), (0.12, 0.24), (0, 0.3), (-0.12, 0.24), (-0.6, 0.3)], 0.03, m.carbon, P, bevel=0.01, loc=(0, 0, 0.045))
    fc.box('spine', (0.24, 1.15, 0.17), m.armor, loc=(0, -0.08, 0.07), bevel=0.06, segments=4, parent=P, taper=(0.6, 0.85))
    fc.rod('nose', (0, -0.62, 0.06), (0, -1.06, 0.02), 0.075, m.dark_metal, parent=P, radius2=0.012)
    fc.sphere('canopy', 0.1, m.glass, loc=(0, -0.3, 0.15), scale=(0.9, 2.4, 0.6), parent=P)
    for side in (-1, 1):
        # amber strip along the leading edge, slightly proud of it
        fc.beam('edge', (side * 0.05, -0.8, 0.05), (side * 0.72, 0.36, 0.05), 0.03, 0.03, amber, bevel=0.01, parent=P)
        fc.beam('edge_bed', (side * 0.05, -0.79, 0.04), (side * 0.71, 0.36, 0.04), 0.06, 0.03, m.rubber, bevel=0.01, parent=P)
        fc.beam('stripe', (side * 0.2, -0.2, 0.065), (side * 0.48, 0.3, 0.065), 0.025, 0.02, amber, bevel=0.008, parent=P)
        # rear ducted fan
        duct = fc.empty('duct', (side * 0.36, 0.38, 0.08), P)
        fc.torus('shroud', 0.17, 0.03, m.armor, zscale=2.2, parent=duct)
        fc.torus('shroud_glow', 0.2, 0.006, amber, loc=(0, 0, -0.06), parent=duct)
        propeller(m, duct, (0, 0, 0.02), 0.16, blades=3, spin=0.29 * side, phase=side)
        fc.box('fin', (0.025, 0.24, 0.2), m.armor, loc=(side * 0.16, 0.32, 0.18), rot=(0, side * math.radians(-20), 0), bevel=0.01, parent=P, taper=(1, 0.4))
        fc.rod('tube', (side * 0.34, -0.2, -0.06), (side * 0.36, 0.2, -0.06), 0.03, m.dark_metal, parent=P, bevel=0.006)
        fc.sphere('tip', 0.022, m.red, loc=(side * 0.86, 0.44, 0.0), parent=P)
    fc.sphere('eye', 0.035, amber_hot, loc=(0, -0.7, -0.03), parent=P)
    fc.cyl('eye_rim', 0.05, 0.02, m.dark_metal, loc=(0, -0.7, -0.02), bevel=0.005, parent=P)
    fc.box('thruster', (0.16, 0.06, 0.08), m.dark_metal, loc=(0, 0.47, 0.06), bevel=0.02, parent=P)
    fc.box('thruster_glow', (0.12, 0.012, 0.04), amber_hot, loc=(0, 0.505, 0.06), bevel=0.005, segments=1, parent=P)
    return root


def build_heavy(m):
    """Wide armoured carrier: a slab hull on four big ducts with a cargo pod slung underneath, violet lights."""
    root = fc.empty('heavy')
    P = root
    violet = fc.mat_emit('violet_hi', (0.42, 0.08, 1.0), 2.4)
    fc.box('hull', (1.9, 1.15, 0.42), m.armor, loc=(0, 0, 0), bevel=0.12, segments=4, parent=P, taper=(0.86, 0.9))
    fc.box('deck', (1.2, 0.8, 0.16), m.carbon, loc=(0, 0.05, 0.27), bevel=0.05, parent=P)
    fc.box('brow', (1.5, 0.16, 0.2), m.armor, loc=(0, -0.58, 0.1), bevel=0.05, parent=P, taper=(0.9, 0.6))
    fc.box('visor_bed', (1.12, 0.05, 0.1), m.rubber, loc=(0, -0.665, 0.03), bevel=0.02, parent=P)
    for i in range(5):
        fc.box('visor', (0.14, 0.03, 0.035), violet, loc=(-0.44 + i * 0.22, -0.69, 0.03), bevel=0.008, parent=P)
    for side in (-1, 1):
        fc.box('side_plate', (0.08, 1.0, 0.36), m.armor, loc=(side * 0.98, 0, -0.02), rot=(0, side * math.radians(-10), 0), bevel=0.025, parent=P)
        for i in range(4):
            fc.cyl('rivet', 0.02, 0.02, m.metal, loc=(side * 1.03, -0.36 + i * 0.24, 0.1), rot=(0, math.radians(90), 0), bevel=0, verts=10, parent=P)
        fc.box('armor_chevron', (0.5, 0.05, 0.12), m.carbon, loc=(side * 0.5, -0.6, -0.12), rot=(0, side * math.radians(14), 0), bevel=0.015, parent=P)
    # cargo pod
    fc.box('pylon', (0.5, 0.3, 0.2), m.carbon, loc=(0, 0.05, -0.28), bevel=0.04, parent=P)
    fc.box('pod', (1.05, 0.62, 0.42), m.shell, loc=(0, 0.05, -0.55), bevel=0.07, segments=4, parent=P)
    for x in (-0.36, 0.0, 0.36):
        fc.box('pod_rib', (0.05, 0.66, 0.46), m.dark_metal, loc=(x, 0.05, -0.55), bevel=0.012, parent=P)
    fc.box('pod_light', (0.8, 0.02, 0.03), violet, loc=(0, -0.275, -0.68), bevel=0.008, parent=P)
    fc.sphere('pod_eye', 0.06, m.magenta, loc=(0, -0.26, -0.5), parent=P)
    # four ducts on outrigger arms
    for side in (-1, 1):
        for y in (-0.42, 0.5):
            x = side * 1.45
            holder = fc.empty('duct', (x, y, 0.2), P)
            holder.rotation_euler = (math.radians(-5), side * math.radians(-6), 0)
            r = 0.46
            fc.torus('shroud', r, 0.06, m.armor, zscale=3.0, parent=holder)
            fc.torus('shroud_lip', r, 0.07, m.carbon, loc=(0, 0, 0.17), zscale=0.6, parent=holder)
            fc.torus('shroud_glow', r + 0.05, 0.009, violet, loc=(0, 0, -0.16), parent=holder)
            fc.cyl('duct_motor', 0.11, 0.24, m.dark_metal, loc=(0, 0, -0.04), bevel=0.03, parent=holder)
            for k in range(3):
                a = 2 * math.pi * k / 3 + 0.4
                fc.beam('stator', (0.08 * math.cos(a), 0.08 * math.sin(a), -0.1), (r * math.cos(a), r * math.sin(a), -0.1), 0.03, 0.08, m.carbon, bevel=0.01, parent=holder)
            propeller(m, holder, (0, 0, 0.05), r * 0.93, blades=3, spin=0.18 * side * (1 if y < 0 else -1), phase=y * 3)
            fc.beam('outrigger', (side * 0.8, y * 0.7, 0.05), (x - side * r, y, 0.15), 0.16, 0.18, m.armor, bevel=0.04, parent=P)
            fc.sphere('duct_light', 0.03, m.red if y > 0 else violet, loc=(x + side * (r + 0.08), y - 0.05, 0.1), parent=P)
    fc.rod('mast', (0.3, 0.3, 0.33), (0.4, 0.45, 0.85), 0.012, m.rubber, parent=P)
    fc.sphere('mast_beacon', 0.025, m.red, loc=(0.4, 0.45, 0.86), parent=P)
    return root


def build_weaver(m):
    """Ring drone: a vertical ring around a lime eye, two side thrusters that it swings between."""
    root = fc.empty('weaver')
    P = root
    lime = fc.mat_emit('lime', LIME, 3.5)
    lime_hot = fc.mat_emit('lime_hot', (0.7, 1.0, 0.3), 6.0)
    R90 = math.radians(90)
    ring_axis = fc.empty('ring_axis', (0, 0, 0), P)
    ring_axis.rotation_euler = (R90, 0, 0)
    ring = fc.empty('ring', (0, 0, 0), ring_axis)
    fc.torus('ring_outer', 0.72, 0.11, m.armor, zscale=1.8, parent=ring, seg=96)
    fc.torus('ring_inner', 0.6, 0.035, m.dark_metal, parent=ring, seg=96)
    fc.torus('ring_glow', 0.72, 0.016, lime, loc=(0, 0, 0.205), parent=ring, seg=96)
    fc.torus('ring_glow_in', 0.6, 0.01, lime, loc=(0, 0, 0.06), parent=ring, seg=96)
    for k in range(12):
        a = 2 * math.pi * k / 12
        fc.box('ring_plate', (0.16, 0.05, 0.24), m.carbon if k % 2 else m.shell, loc=(0.83 * math.cos(a), 0.83 * math.sin(a), 0), rot=(0, 0, a + R90), bevel=0.015, parent=ring)
    for k in range(3):
        a = 2 * math.pi * k / 3 - R90
        fc.beam('spoke', (0.16 * math.cos(a), 0, 0.16 * math.sin(a)), (0.6 * math.cos(a), 0, 0.6 * math.sin(a)), 0.07, 0.05, m.carbon, bevel=0.012, parent=P)
    fc.sphere('core', 0.2, m.shell, loc=(0, 0, 0), parent=P)
    fc.cyl('core_rim', 0.15, 0.06, m.dark_metal, loc=(0, -0.18, 0), rot=(R90, 0, 0), bevel=0.012, parent=P)
    fc.cyl('core_lens', 0.12, 0.02, m.glass, loc=(0, -0.215, 0), rot=(R90, 0, 0), bevel=0.004, parent=P)
    fc.torus('core_ring', 0.08, 0.012, lime_hot, loc=(0, -0.225, 0), rot=(R90, 0, 0), parent=P)
    fc.sphere('core_eye', 0.03, lime_hot, loc=(0, -0.222, 0), parent=P)
    for side in (-1, 1):
        pod = fc.empty('pod', (side * 1.0, 0.05, -0.05), P)
        fc.cyl('pod_body', 0.13, 0.42, m.shell, rot=(0, 0, 0), bevel=0.04, parent=pod)
        fc.cyl('pod_nozzle', 0.1, 0.1, m.dark_metal, loc=(0, 0, -0.25), bevel=0.02, radius2=0.13, parent=pod)
        fc.cyl('pod_flame', 0.08, 0.01, lime_hot, loc=(0, 0, -0.305), bevel=0, parent=pod)
        fc.torus('pod_band', 0.135, 0.012, lime, loc=(0, 0, 0.1), parent=pod)
        propeller(m, pod, (0, 0, 0.26), 0.36, blades=2, spin=0.27 * side, phase=side * 0.6)
        fc.beam('pod_arm', (side * 0.8, 0.05, -0.05), (side * 0.9, 0.05, -0.05), 0.08, 0.08, m.carbon, bevel=0.02, parent=P)
    fc.rod('tail', (0, 0.05, -0.83), (0, 0.05, -1.08), 0.015, m.rubber, parent=P)
    fc.sphere('tail_light', 0.028, m.red, loc=(0, 0.05, -1.09), parent=P)
    # the ring's lights chase round it
    return root, ring


# ------------------------------------------------------------------ assemble
m = Mats()
fc.storm_world(scene, 0.5)
if WHICH == 'drone':
    root = build_drone(m)
    fc.camera('cam', (0.0, -9.0, -2.1), (0, 0, -0.22), lens=115)
    light_flyer(1.2)
    ASPECT = 384 / 272
    key_hover(root, roll=3.0, pitch=2.0, bob=0.02)
    key_blink(m.red, {1, 2, 5}, 8)
elif WHICH == 'boss':
    root = build_boss(m)
    fc.camera('cam', (0.0, -27.5, -7.0), (0, 0, 0.3), lens=112)
    light_flyer(3.2)
    ASPECT = 640 / 360
    key_hover(root, roll=1.6, pitch=1.0, bob=0.03)
    key_blink(m.red, {1, 2, 5}, 8)
elif WHICH == 'scout':
    root = build_scout(m)
    fc.camera('cam', (0.0, -9.0, -2.1), (0, 0, -0.05), lens=128)
    light_flyer(1.0)
    ASPECT = 320 / 256
    key_hover(root, roll=4.0, pitch=2.0, bob=0.02)
    key_blink(m.red, {1, 3, 5, 7}, 8)
elif WHICH == 'heavy':
    root = build_heavy(m)
    fc.camera('cam', (0.0, -12.0, -3.2), (0, 0, -0.18), lens=78)
    light_flyer(1.9)
    ASPECT = 448 / 240
    key_hover(root, roll=1.4, pitch=1.0, bob=0.015)
    key_blink(m.red, {1, 2, 5}, 8)
elif WHICH == 'weaver':
    root, ring = build_weaver(m)
    fc.camera('cam', (0.0, -9.0, -2.0), (0, 0, -0.08), lens=92)
    light_flyer(1.2)
    ASPECT = 320 / 264
    key_hover(root, roll=6.0, pitch=2.0, bob=0.02)
    key_spin(ring, 1 / 48, 0.0)  # 7.5 degrees a frame: the alternating plates repeat every 60 degrees, so 8 frames loop
    key_blink(m.red, {2, 6}, 8)
else:
    root = build_turret(m)
    fc.camera('cam', (0.0, -8.2, 6.6), (0, 0.05, 1.22), lens=106)
    s = 1.6
    fc.area_light('cyan', (2.6, -1.5, 0.6), (0, 0, 1.2), CYAN, 90, size=1.6)
    fc.area_light('magenta', (-2.8, -0.5, 0.9), (0, 0, 1.2), MAGENTA, 100, size=1.6)
    fc.area_light('sky', (0.5, -2.5, 5.0), (0, 0, 1.2), (0.6, 0.7, 1.0), 320, size=3.5)
    fc.area_light('rim', (0.0, 3.5, 3.0), (0, 0, 1.4), (0.5, 0.8, 1.0), 90, size=1.6)
    ASPECT = 1.0

scene.render.resolution_x = WIDTH
scene.render.resolution_y = round(WIDTH / ASPECT)
scene.render.resolution_percentage = 100
if FRAMES > 1:
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.5
elif WHICH != 'turret':
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.5

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f'{WHICH}.blend'))

frames = []
for frame in range(1, FRAMES + 1):
    scene.frame_set(frame)
    raw = os.path.join(OUT, f'{WHICH}-raw-f{frame:02d}.png')
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    k = WIDTH / 768
    image = fc.bloom(fc.load_rgba(raw), threshold=0.55, sigmas=(3 * k, 10 * k, 30 * k), weights=(0.9, 0.8, 0.6))
    fc.save_rgba(os.path.join(OUT, f'{WHICH}-f{frame:02d}.png'), image)
    os.remove(raw)
    frames.append(image)
    print(f'rendered {WHICH} frame {frame}/{FRAMES}', flush=True)

import numpy as np  # noqa: E402
fc.save_rgba(os.path.join(OUT, f'{WHICH}-sheet.png'), np.concatenate(frames, axis=1))
fc.save_rgba(os.path.join(OUT, f'{WHICH}-preview.png'), fc.preview(frames[0]))
print('done', WHICH)
