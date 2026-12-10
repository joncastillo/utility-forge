# The corner cameos: three toy characters that lean into the screen during play.
#   blender -b --factory-startup --python tools/blender/cameos.py -- daruma|daruma2|cat|duck [size] [samples]
# daruma2 is the daruma with both eyes painted.
# Writes tools/art-src/blender/cameo-<name>.png (transparent film, straight alpha).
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
WHICH = argv[0] if argv else 'daruma'
SIZE = int(argv[1]) if len(argv) > 1 else 640
SAMPLES = int(argv[2]) if len(argv) > 2 else 200

scene = fc.reset_scene()
fc.use_gpu(scene, SAMPLES)
scene.render.film_transparent = True
scene.render.resolution_x = scene.render.resolution_y = SIZE
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
except Exception as error:
    print('view transform:', error)
fc.storm_world(scene, 0.5)


def gloss(name, color, roughness=0.22, coat=1.0, metallic=0.0):
    return fc.mat_surface(name, color, roughness=roughness, coat=coat, metallic=metallic, rough_var=0.06)


def surf(center, radii, az, el, out=1.0):
    """A point on an ellipsoid. az: degrees from the front (-Y) towards +X. el: degrees up."""
    a, e = math.radians(az), math.radians(el)
    return (center[0] + radii[0] * math.cos(e) * math.sin(a) * out, center[1] - radii[1] * math.cos(e) * math.cos(a) * out, center[2] + radii[2] * math.sin(e) * out)


def stroke(name, center, radii, path, radius, mat, out=1.01):
    return fc.tube(name, [surf(center, radii, az, el, out) for az, el in path], radius, mat)


def dot(name, center, radii, az, el, radius, mat, flat=0.35, out=1.0):
    obj = fc.sphere(name, radius, mat, loc=surf(center, radii, az, el, out), scale=(1, flat, 1))
    obj.rotation_euler = (math.radians(-el) * 0.8, 0, math.radians(az))
    return obj


BLACK = gloss('black', (0.006, 0.006, 0.008), 0.3)
WHITE = gloss('white', (0.86, 0.85, 0.82), 0.2)
GOLD = gloss('gold', (0.95, 0.62, 0.12), 0.25, 0.5, 1.0)


def daruma():
    red = gloss('red', (0.5, 0.01, 0.015), 0.2)
    cream = gloss('cream', (0.9, 0.78, 0.6), 0.4, 0.3)
    c, r = (0, 0, 1.0), (1.0, 0.95, 1.05)
    fc.sphere('body', 1.0, red, loc=c, scale=r)
    fc.sphere('face', 1.0, cream, loc=(0, -0.52, 1.2), scale=(0.66, 0.52, 0.56))
    f, fr = (0, -0.52, 1.2), (0.66, 0.52, 0.56)
    fc.torus('rim', 0.6, 0.05, GOLD, loc=(0, -0.7, 1.2), rot=(math.radians(90), 0, 0), zscale=1.0).scale = (1.04, 0.9, 1)
    for side in (-1, 1):
        dot(f'eye{side}', f, fr, side * 30, 12, 0.17, WHITE, 0.3)
        stroke(f'brow{side}', f, fr, [(side * 10, 38), (side * 26, 52), (side * 46, 46), (side * 58, 30)], 0.045, BLACK, 1.02)
        stroke(f'mo{side}', f, fr, [(side * 5, -16), (side * 20, -26), (side * 36, -22), (side * 46, -8)], 0.04, BLACK, 1.02)
        for index, az in enumerate((62, 74, 86)):
            stroke(f'gold{side}{index}', c, r, [(side * az, -38), (side * (az + 4), -10), (side * az, 18)], 0.022, GOLD, 1.005)
    for index, az in enumerate((-30, 30) if WHICH == 'daruma2' else (-30,)):   # one eye painted: the wish is still open
        dot(f'pupil{index}', f, fr, az, 12, 0.09, BLACK, 0.3, 1.07)
        dot(f'glint{index}', f, fr, az - 3, 17, 0.03, WHITE, 0.3, 1.1)
    fc.sphere('nose', 0.07, cream, loc=surf(f, fr, 0, -6, 1.03))
    stroke('mouth', f, fr, [(-8, -33), (0, -37), (8, -33)], 0.03, gloss('lip', (0.4, 0.02, 0.02)), 1.02)
    stroke('belly1', c, r, [(-24, -30), (-10, -42), (0, -34), (10, -42), (24, -30)], 0.03, GOLD, 1.005)
    stroke('belly2', c, r, [(-16, -50), (0, -58), (16, -50)], 0.03, GOLD, 1.005)
    return (0, 0, 1.02), 2.5


def cat():
    orange = gloss('orange', (0.85, 0.3, 0.03), 0.25)
    pink = gloss('pink', (0.9, 0.35, 0.4), 0.3)
    red = gloss('collar', (0.6, 0.02, 0.03), 0.25)
    fc.sphere('body', 1.0, WHITE, loc=(0, 0, 0.72), scale=(0.78, 0.7, 0.8))
    h, hr = (0, -0.05, 1.82), (0.78, 0.68, 0.64)
    fc.sphere('head', 1.0, WHITE, loc=h, scale=hr)
    for side in (-1, 1):
        ear = fc.cyl(f'ear{side}', 0.26, 0.5, WHITE, loc=(side * 0.48, 0, 2.42), radius2=0.02, bevel=0.02)
        ear.rotation_euler = (0, math.radians(side * 22), 0)
        inner = fc.cyl(f'in{side}', 0.17, 0.36, pink, loc=(side * 0.47, -0.09, 2.39), radius2=0.01, bevel=0.0)
        inner.rotation_euler = (0, math.radians(side * 22), 0)
        stroke(f'eye{side}', h, hr, [(side * 16, 6), (side * 28, 17), (side * 40, 6)], 0.035, BLACK, 1.01)   # shut, smiling
        for index, el in enumerate((-4, -14)):
            stroke(f'wh{side}{index}', h, hr, [(side * 42, el), (side * 66, el + (4 if index == 0 else -6))], 0.012, BLACK, 1.02)
        fc.sphere(f'cheek{side}', 0.1, pink, loc=surf(h, hr, side * 44, -10, 0.99), scale=(1, 0.3, 0.7))
        stroke(f'mouth{side}', h, hr, [(0, -14), (side * 7, -22), (side * 15, -15)], 0.022, BLACK, 1.01)
        fc.sphere(f'foot{side}', 0.24, WHITE, loc=(side * 0.42, -0.5, 0.16), scale=(1, 1.2, 0.7))
    fc.sphere('nose', 0.055, pink, loc=surf(h, hr, 0, -9, 1.02), scale=(1.2, 0.8, 0.8))
    fc.sphere('patch1', 0.34, orange, loc=surf(h, hr, 38, 62, 0.82), scale=(1, 1, 0.7))
    fc.sphere('patch2', 0.3, BLACK, loc=surf(h, hr, -52, 58, 0.84), scale=(1, 1, 0.7))
    fc.torus('collar', 0.5, 0.075, red, loc=(0, -0.03, 1.3))
    fc.sphere('bell', 0.15, GOLD, loc=(0, -0.55, 1.2))
    fc.cyl('slot', 0.03, 0.2, BLACK, loc=(0, -0.68, 1.15), rot=(0, math.radians(90), 0), bevel=0)
    # the raised paw, beckoning
    fc.rod('arm', (0.62, -0.12, 1.15), (0.92, -0.25, 2.05), 0.2, WHITE, radius2=0.19)
    fc.sphere('shoulder', 0.21, WHITE, loc=(0.62, -0.12, 1.15))
    fc.sphere('paw', 0.27, WHITE, loc=(0.94, -0.34, 2.14), scale=(1, 1.1, 0.95))
    fc.sphere('pad', 0.12, pink, loc=(0.94, -0.6, 2.12), scale=(1, 0.3, 0.9))
    # the other paw holds a gold coin
    fc.sphere('coin', 1.0, GOLD, loc=(-0.12, -0.66, 0.74), scale=(0.3, 0.07, 0.44))
    fc.sphere('arm2', 0.2, WHITE, loc=(-0.5, -0.5, 0.9), scale=(1.2, 1, 0.9))
    return (0.08, 0, 1.28), 3.0


def duck():
    yellow = gloss('yellow', (0.9, 0.45, 0.0), 0.3, 0.8)
    orange = gloss('beak', (0.9, 0.2, 0.01), 0.3, 0.6)
    lens = fc.mat_glass('lens', (0.004, 0.004, 0.006), 0.03)
    fc.sphere('body', 1.0, yellow, loc=(0, 0.15, 0.62), scale=(0.82, 1.05, 0.64))
    fc.sphere('chest', 1.0, yellow, loc=(0, -0.5, 0.72), scale=(0.62, 0.6, 0.56))
    tail = fc.cyl('tail', 0.3, 0.6, yellow, loc=(0, 1.05, 0.95), radius2=0.03, bevel=0.03)
    tail.rotation_euler = (math.radians(-50), 0, 0)
    h, hr = (0, -0.42, 1.52), (0.6, 0.58, 0.56)
    fc.sphere('head', 1.0, yellow, loc=h, scale=hr)
    fc.sphere('beak-top', 1.0, orange, loc=(0, -1.0, 1.42), scale=(0.34, 0.3, 0.085))
    fc.sphere('beak-low', 1.0, orange, loc=(0, -0.95, 1.33), scale=(0.27, 0.24, 0.06))
    for side in (-1, 1):
        fc.sphere(f'wing{side}', 1.0, yellow, loc=(side * 0.76, 0.25, 0.7), scale=(0.1, 0.46, 0.3))
        fc.box(f'lens{side}', (0.36, 0.05, 0.22), lens, loc=(side * 0.24, -0.99, 1.66), bevel=0.05, rot=(0, 0, math.radians(side * -14)))
        fc.rod(f'temple{side}', (side * 0.42, -0.98, 1.7), (side * 0.6, -0.4, 1.68), 0.018, BLACK)
    fc.box('bridge', (0.16, 0.04, 0.05), BLACK, loc=(0, -1.02, 1.73), bevel=0.015)
    return (0, 0.0, 1.02), 2.5


target, span = {'daruma': daruma, 'daruma2': daruma, 'cat': cat, 'duck': duck}[WHICH]()
fc.camera('cam', (3.2 if WHICH == 'duck' else 0.5, -9, target[2] + 0.9), target, lens=85, ortho=span)
fc.area_light('key', (-3, -5, 5), target, (1.0, 0.95, 0.9), 520, size=4)
fc.area_light('fill', (4, -5, 1.5), target, (0.75, 0.85, 1.0), 220, size=5)
fc.area_light('rim-cyan', (4, 4, 3.5), target, (0.1, 0.85, 1.0), 1400, size=2.5)
fc.area_light('rim-pink', (-4, 4, 2.5), target, (1.0, 0.1, 0.6), 1400, size=2.5)
scene.render.filepath = os.path.join(OUT, f'cameo-{WHICH}.png')
bpy.ops.render.render(write_still=True)
print('wrote', scene.render.filepath)
