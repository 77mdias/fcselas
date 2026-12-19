"""Filme de órbita da sela para o hero.

blender -b --python blender/film.py -- probe            # 4 vistas de conferência em render/probe/
blender -b --python blender/film.py -- desktop [f0 f1]  # 1600x900, sela à direita
blender -b --python blender/film.py -- mobile  [f0 f1]  # 720x1280, sela no alto
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index("--") + 1:]
mode = args[0]
FRAMES = 270

# (quadro, azimute da câmera em graus, distância, altura da câmera, alvo x, y, z)
# Sela normalizada em 2 unidades de altura, centro na origem, frente para -Y.
# Os mesmos quadros estão em src/main.js (STATIONS).
STATIONS = [
    (1, 35, 4.6, 0.45, 0.0, 0.0, 0.0),      # abertura, sela inteira
    (55, 20, 2.2, 1.25, 0.0, -0.25, 0.85),  # pito
    (100, 150, 2.5, 1.55, 0.0, 0.15, 0.55), # assento
    (145, 250, 2.3, 0.45, -0.45, 0.1, 0.2), # aba entalhada
    (190, 300, 2.4, -0.55, -0.5, 0.0, -0.75),  # estribo
    (235, 372, 2.7, -0.2, 0.0, 0.0, 0.25),  # suador, visto de frente e de baixo
    (270, 395, 4.6, 0.45, 0.0, 0.0, 0.0),   # fecha onde abriu
]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT / "assets/3d/sela.glb"))
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]

# normaliza: 2 unidades de altura, centro na origem
bpy.context.view_layer.update()
pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
lo = Vector(min(p[i] for p in pts) for i in range(3))
hi = Vector(max(p[i] for p in pts) for i in range(3))
root = bpy.data.objects.new("sela", None)
bpy.context.scene.collection.objects.link(root)
for o in list(bpy.context.scene.objects):
    if o.parent is None and o is not root:
        o.parent = root
for o in meshes:
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth()
s = 2.0 / (hi.z - lo.z)
root.scale = (s, s, s)
root.location = -(lo + hi) / 2 * s
print("BOUNDS", [round(v * s, 2) for v in (hi - lo)])

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.fps = 60
scene.frame_start, scene.frame_end = 1, FRAMES
try:
    scene.eevee.taa_render_samples = 32
except AttributeError:
    pass

world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.016, 0.012, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
scene.world = world
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass

pivot = bpy.data.objects.new("pivot", None)
target = bpy.data.objects.new("target", None)
scene.collection.objects.link(pivot)
scene.collection.objects.link(target)

cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 70
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
cam.parent = pivot
track = cam.constraints.new("TRACK_TO")
track.target = target
track.track_axis = "TRACK_NEGATIVE_Z"
track.up_axis = "UP_Y"
scene.camera = cam


def light(name, loc, energy, color, size):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.color, d.size = energy, color, size
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.parent = pivot  # a luz gira com a câmera: mesmo desenho de luz em todo quadro
    o.location = loc
    t = o.constraints.new("TRACK_TO")
    t.target = target
    t.track_axis = "TRACK_NEGATIVE_Z"
    t.up_axis = "UP_Y"


# câmera fica em -Y no espaço do pivô
light("key", (-2.6, -3.0, 2.6), 520, (1.0, 0.95, 0.88), 2.5)
light("fill", (3.2, -2.4, 0.4), 50, (0.85, 0.9, 1.0), 4.0)
light("rim", (1.6, 3.4, 2.2), 4200, (1.0, 0.62, 0.3), 1.2)  # recorte quente
light("rim2", (-2.8, 2.6, -0.4), 1500, (1.0, 0.7, 0.4), 1.5)

mobile = mode == "mobile"
for f, az, dist, h, tx, ty, tz in STATIONS:
    k = 1.45 if mobile else 1.0
    pivot.rotation_euler = (0, 0, math.radians(az))
    cam.location = (0, -dist * k, h)
    target.location = (tx, ty, tz)
    pivot.keyframe_insert("rotation_euler", frame=f)
    cam.keyframe_insert("location", frame=f)
    target.keyframe_insert("location", frame=f)

if mode == "probe":
    out = ROOT / "render/probe"
    scene.render.resolution_x, scene.render.resolution_y = 480, 480
    for f, *_ in STATIONS[:-1]:
        scene.frame_set(f)
        scene.render.filepath = str(out / f"{f:03d}.png")
        bpy.ops.render.render(write_still=True)
else:
    if mobile:
        scene.render.resolution_x, scene.render.resolution_y = 720, 1280
        cam_data.shift_y = -0.10
    else:
        scene.render.resolution_x, scene.render.resolution_y = 1600, 900
        cam_data.sensor_fit = "VERTICAL"  # mesmas distâncias valem para qualquer largura
        cam_data.sensor_height = 36
        cam_data.shift_x = -0.18
    if len(args) > 2:
        scene.frame_start, scene.frame_end = int(args[1]), int(args[2])
    if len(args) > 3:
        scene.frame_step = int(args[3])
    scene.render.filepath = str(ROOT / "render" / mode) + "/"
    bpy.ops.render.render(animation=True)
