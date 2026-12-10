"""Create an original, animated film-gate test scene in the given directory.

    blender -b -t 4 -P examples/gate-study.py -- example-render
    blender -b example-render/gate.blend -t 4 -f 1001,1010,1024
"""
from pathlib import Path
import math
import sys

import bpy
from mathutils import Vector

output = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
output.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 20
scene.cycles.use_denoising = True
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "BW"
scene.render.film_transparent = False
scene.render.filepath = "//gate_####"
scene.frame_start, scene.frame_end = 1001, 1024
scene.render.fps = 24
scene.world = bpy.data.worlds.new("Darkroom")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.06, .06, .06, 1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = .3


def alloy(name, gray, metallic, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    surface = mat.node_tree.nodes["Principled BSDF"]
    surface.inputs["Base Color"].default_value = (gray, gray, gray, 1)
    surface.inputs["Metallic"].default_value = metallic
    surface.inputs["Roughness"].default_value = roughness
    return mat


def ring(name, width, height, thickness, depth, y, angle, mat):
    # Four matched rectangular loops produce a closed, bevelled aperture.
    verts = []
    for side, inset in [(-1, 0), (-1, thickness), (1, thickness), (1, 0)]:
        x, z = width / 2 - inset, height / 2 - inset
        verts.extend([(a, side * depth / 2, b) for a, b in
                      [(-x, -z), (x, -z), (x, z), (-x, z)]])
    faces = []
    for loop in range(4):
        for i in range(4):
            j = (i + 1) % 4
            a, b = loop * 4, ((loop + 1) % 4) * 4
            faces.append((a + i, a + j, b + j, b + i))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    obj.location = (0, y, 0)
    bevel = obj.modifiers.new("Edge reflection", "BEVEL")
    bevel.width, bevel.segments = .055, 4
    obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    for frame, degrees in [(1001, angle), (1024, angle + 24)]:
        obj.rotation_euler.y = math.radians(degrees)
        obj.keyframe_insert(data_path="rotation_euler", frame=frame)


def look_at(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


def panel(name, where, size, power):
    light = bpy.data.lights.new(name, "AREA")
    light.energy, light.shape, light.size = power, "DISK", size
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = where
    look_at(obj, (0, 0, 0))


silver = alloy("Brushed alloy", .58, .8, .3)
iron = alloy("Graphite", .16, .72, .32)
for i in range(10):
    ring("Gate %02d" % (i + 1), 4.25, 2.96, .24, .16,
         (i - 4.5) * .35, -25 + i * 7, silver if i % 3 != 1 else iron)

panel("Long softbox", (-2, -4, 6), 5, 1300)
panel("Rim", (2, 4, 3), 3, 1700)
panel("Fill", (4, -2, -2), 4, 370)

camera_data = bpy.data.cameras.new("Camera")
camera = bpy.data.objects.new("Camera", camera_data)
scene.collection.objects.link(camera)
camera.location = (7.5, -10.2, 5.1)
look_at(camera, (0, 0, 0))
camera.data.type = "ORTHO"
camera.data.ortho_scale = 8.2
scene.camera = camera
scene.frame_set(1001)
bpy.ops.wm.save_as_mainfile(filepath=str(output / "gate.blend"))
