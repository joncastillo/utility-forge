# Class Invaders rain splashes: one raindrop landing on a wet roof, as a short strip of frames.
#   blender -b --factory-startup --python tools/blender/splash.py -- [frame_px] [samples]
# A crown ring that spreads and sinks, droplets flung out of it, a little jet in the middle, all lit like the
# rain (a neon rim on see-through water) and motion blurred. Writes tools/art-src/blender/splash-sheet.png.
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
import rain  # noqa: E402  (reuses its water material and packing; importing it renders nothing without the CLI args)

OUT = os.path.normpath(os.path.join(HERE, '..', 'art-src', 'blender'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PX = int(argv[0]) if argv else 128
SAMPLES = int(argv[1]) if len(argv) > 1 else 256
FRAMES = 10
FPS = 30
random.seed(5)

scene = fc.reset_scene()
fc.use_gpu(scene, SAMPLES)
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = False
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = PX, PX * 3 // 4
scene.render.fps = FPS
scene.render.use_motion_blur = True
scene.render.motion_blur_shutter = 0.8
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
fc.storm_world(scene, 0.8)
cam = fc.camera('cam', (0, -6, 1.9), (0, 0, 0.35), ortho=2.6)
water = rain.water(3.0)


def keyed(obj, frame, loc=None, scale=None):
    if loc is not None:
        obj.location = loc
        obj.keyframe_insert('location', frame=frame)
    if scale is not None:
        obj.scale = scale
        obj.keyframe_insert('scale', frame=frame)


ring = fc.torus('crown', 1.0, 0.05, water, zscale=2.5, seg=64, ring=10)
jet = fc.sphere('jet', 0.06, water)
drops = []
for i in range(9):
    a = 2 * math.pi * i / 9 + random.uniform(-0.2, 0.2)
    speed = random.uniform(2.6, 4.2)
    drops.append((fc.sphere('droplet', random.uniform(0.03, 0.05), water), Vector((math.cos(a) * speed * 0.55, math.sin(a) * speed * 0.55, speed))))

for frame in range(0, FRAMES + 2):
    t = max(0.0, (frame - 1) / FPS)
    u = min(1.0, t / ((FRAMES - 1) / FPS))
    radius = 0.08 + 0.9 * (1 - math.exp(-t * 9))
    wall = max(0.0, 1.0 - u * 1.15)
    keyed(ring, frame, (0, 0, 0), (radius, radius, wall * 1.0 + 0.001))
    h = max(0.0, 3.2 * t - 9 * t * t)
    js = 1.0 if 0.05 < t < 0.3 else 0.0
    keyed(jet, frame, (0, 0, 0.05 + h * 0.8), (js * 0.8, js * 0.8, js * (1 + h * 6)))
    for obj, v in drops:
        p = Vector((v.x * t, v.y * t, v.z * t - 0.5 * 42 * t * t))
        alive = 1.0 if p.z > -0.02 and t > 0.02 else 0.0
        keyed(obj, frame, p, (alive, alive, alive * 1.6))

frames = []
for frame in range(1, FRAMES + 1):
    scene.frame_set(frame)
    raw = os.path.join(OUT, 'splash-raw.exr')
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(raw)
    w, h = image.size
    data = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    frames.append(rain.pack(data.reshape(h, w, 4), 1.0))
os.remove(raw)
sheet = np.concatenate(frames, axis=1)
fc.save_rgba(os.path.join(OUT, 'splash-sheet.png'), sheet)
fc.save_rgba(os.path.join(OUT, 'splash-preview.png'), fc.preview(sheet))
print('done splash')
