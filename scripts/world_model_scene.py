# /// script
# requires-python = "==3.11.*"
# dependencies = ["bpy==4.5.4", "numpy==1.26.4", "pillow==13.0.0"]
# ///
"""Render the cup study locally with Blender Cycles.

Run `uv run --script scripts/world_model_scene.py both` once to provision the
dependencies. Thereafter `uv run --offline --script scripts/world_model_scene.py
both` rebuilds the poster and MP4. The clip also requires FFmpeg with libx264.
"""

import os
from argparse import ArgumentParser
from math import cos, pi, radians, sin
from pathlib import Path
from subprocess import PIPE, Popen
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image, ImageFilter

SIZE = (840, 510)
FPS = 24
OUT = Path(__file__).resolve().parents[1] / "public" / "art"


def cubic(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def material(name, rgb, metal=0, rough=0.35, glazed=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = glazed
    p.inputs["Coat Roughness"].default_value = 0.16
    return m


def origin(name, loc, parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = loc
    return obj


def finish(obj, name, mat, parent):
    obj.name = name
    obj.data.materials.append(mat)
    obj.parent = parent
    return obj


def block(name, loc, size, mat, parent, bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(obj, name, mat, parent)
    obj.location = loc
    if bevel:
        mod = obj.modifiers.new("Machined radius", "BEVEL")
        mod.width = bevel
        mod.segments = 4
        obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return obj


def cylinder(name, loc, radius, length, mat, parent, axis="Z", sides=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=length)
    obj = finish(bpy.context.object, name, mat, parent)
    obj.location = loc
    if axis == "Y":
        obj.rotation_euler.x = pi / 2
    if axis == "X":
        obj.rotation_euler.y = pi / 2
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    mod = obj.modifiers.new("Edge radius", "BEVEL")
    mod.width = min(0.012, length * 0.1)
    mod.segments = 3
    obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return obj


def tube(name, coords, radius, mat, parent):
    c = bpy.data.curves.new(name, "CURVE")
    c.dimensions = "3D"
    c.resolution_u = 16
    c.bevel_depth = radius
    c.bevel_resolution = 5
    spline = c.splines.new("BEZIER")
    spline.bezier_points.add(len(coords) - 1)
    for b, pt in zip(spline.bezier_points, coords):
        b.co = pt
        b.handle_left_type = "AUTO"
        b.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, c)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, mat, parent)


def body(parent, ivory, foot, ring):
    # A closed, turned cross section includes the foot, rolled lip and interior.
    profile = [
        (0.004, 0.008),
        (0.45, 0.008),
        (0.50, 0.012),
        (0.52, 0.025),
        (0.53, 0.065),
        (0.555, 0.075),
        (0.57, 0.088),
        (0.59, 0.13),
        (0.607, 0.22),
        (0.63, 0.42),
        (0.66, 0.70),
        (0.685, 0.91),
        (0.69, 1.07),
        (0.689, 1.115),
        (0.681, 1.133),
        (0.668, 1.142),
        (0.647, 1.139),
        (0.635, 1.127),
        (0.632, 1.10),
        (0.627, 0.94),
        (0.60, 0.67),
        (0.57, 0.41),
        (0.54, 0.24),
        (0.51, 0.18),
        (0.45, 0.15),
        (0.004, 0.15),
    ]
    n = 128
    verts = []
    faces = []
    indices = []
    for radius, z in profile:
        for j in range(n):
            a = 2 * pi * j / n
            verts.append((radius * cos(a), radius * sin(a), z))
    for i in range(len(profile) - 1):
        for j in range(n):
            k = i * n + j
            l = i * n + (j + 1) % n
            faces.append([k, l, l + n, k + n])
            indices.append(2 if i in (7, 13) else 1 if 2 <= i <= 8 else 0)
    mesh = bpy.data.meshes.new("Thrown cup")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("Porcelain", mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    for mat in [ivory, foot, ring]:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index", np.asarray(indices, dtype=np.int32))
    for f in mesh.polygons:
        f.use_smooth = True
    # The handle points toward the camera as well as sideways, clear of the jaws.
    axis = (-0.91, -0.415)
    path = [
        (0.63, 0.91),
        (0.82, 0.92),
        (1.08, 0.89),
        (1.23, 0.76),
        (1.25, 0.61),
        (1.18, 0.44),
        (0.97, 0.33),
        (0.74, 0.32),
        (0.59, 0.39),
    ]
    tube("Loop handle", [(d * axis[0], d * axis[1], z) for d, z in path], 0.097, ivory, parent)


def lamp(name, loc, target, watts, width, height, tint):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = watts
    data.shape = "RECTANGLE"
    data.size = width
    data.size_y = height
    data.color = tint
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 16
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.use_adaptive_sampling = True
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 6
    sc.render.resolution_x, sc.render.resolution_y = SIZE
    sc.render.resolution_percentage = 100
    sc.world = bpy.data.worlds.new("Studio ambient")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.45, 0.43, 0.39, 1)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.16
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    ivory = material("Glazed bone china", (0.74, 0.64, 0.48), rough=0.22, glazed=0.27)
    foot = material("Iron-rich slip", (0.29, 0.078, 0.028), rough=0.31, glazed=0.2)
    trim = material("Ochre glaze", (0.36, 0.16, 0.069), rough=0.32)
    silver = material("Satin aluminium", (0.56, 0.55, 0.53), 0.83, 0.28)
    bright = material("Machined edges", (0.75, 0.77, 0.75), 0.89, 0.22)
    gunmetal = material("Gunmetal", (0.107, 0.113, 0.115), 0.78, 0.29)
    rubber = material("Grip compound", (0.018, 0.018, 0.017), 0.08, 0.59)
    copper = material("Anodized copper", (0.38, 0.129, 0.056), 0.70, 0.29)
    table = material("Walnut tabletop", (0.057, 0.040, 0.031), 0.10, 0.55)
    cup = origin("Cup", (0, 0, 0))
    gripper = origin("Gripper", (0, 0, 0))
    gripper.rotation_euler.z = radians(-17)
    body(cup, ivory, foot, trim)
    cup.scale.x = 1.14
    cup.scale.y = 1.14
    bpy.ops.mesh.primitive_plane_add(size=200)
    floor = finish(bpy.context.object, "Table", table, None)
    # The opposed carriages slide on the same rail, directly above the cup.
    block("Actuator housing", (0, 0, 1.87), (1.51, 0.49, 0.43), gunmetal, gripper, 0.071)
    block("Front cover", (0, -0.244, 1.9), (1.39, 0.041, 0.30), silver, gripper, 0.047)
    block("Rail aperture", (0, -0.274, 1.802), (1.19, 0.016, 0.060), rubber, gripper, 0.020)
    block("Service inset", (0.03, -0.268, 1.93), (0.63, 0.016, 0.135), gunmetal, gripper, 0.038)
    for x in [-0.17, 0, 0.17]:
        block("Air outlet", (x, -0.279, 1.93), (0.098, 0.009, 0.022), rubber, gripper, 0.008)
    block("Upper shoulder", (0, 0, 2.08), (1.17, 0.44, 0.115), silver, gripper, 0.034)
    cylinder("Wrist flange", (0, 0, 2.165), 0.235, 0.108, gunmetal, gripper)
    cylinder("Wrist collar", (0, 0, 2.213), 0.26, 0.068, bright, gripper)
    cylinder("Tool mount", (0, 0, 2.352), 0.166, 0.24, silver, gripper)
    cylinder("Coupling groove", (0, 0, 2.325), 0.17, 0.028, rubber, gripper)
    cylinder("Pneumatic connection", (0.50, 0.02, 2.17), 0.075, 0.16, copper, gripper)
    tube(
        "Pneumatic line",
        [(0.50, 0.02, 2.22), (0.53, 0.03, 2.43), (0.38, 0.14, 2.59), (0.19, 0.21, 2.50)],
        0.033,
        rubber,
        gripper,
    )
    jaws = []
    for sign in [-1, 1]:
        jaw = origin("Left jaw" if sign < 0 else "Right jaw", (0, 0, 0), gripper)
        jaws.append(jaw)
        block("Slide shoe", (sign * 0.52, 0, 1.62), (0.40, 0.43, 0.175), bright, jaw, 0.027)
        block("Jaw carrier", (sign * 0.70, 0, 1.54), (0.31, 0.35, 0.19), gunmetal, jaw, 0.030)
        block("Finger", (sign * 0.766, 0, 1.235), (0.16, 0.30, 0.62), silver, jaw, 0.036)
        block("Pad seat", (sign * 0.765, 0, 0.909), (0.16, 0.31, 0.226), gunmetal, jaw, 0.024)
        block("Contact pad", (sign * 0.705, 0, 0.91), (0.063, 0.31, 0.205), rubber, jaw, 0.012)
        for h in [0.86, 0.91, 0.96]:
            block("Pad tread", (sign * 0.682, 0, h), (0.021, 0.30, 0.018), rubber, jaw, 0.006)
        for px, pz, owner in [
            (sign * 0.58, 1.966, gripper),
            (sign * 0.58, 1.862, gripper),
            (sign * 0.766, 1.45, jaw),
            (sign * 0.766, 1.055, jaw),
        ]:
            front = -0.274 if owner == gripper else -0.157
            cylinder("Bolt", (px, front, pz), 0.041, 0.020, bright, owner, "Y", 32)
            cylinder("Hex socket", (px, front - 0.012, pz), 0.022, 0.006, rubber, owner, "Y", 6)
    cam = bpy.data.cameras.new("Plate camera")
    ob = bpy.data.objects.new("Plate camera", cam)
    bpy.context.collection.objects.link(ob)
    aim = Vector((0, 0, 1.3))
    ob.location = aim + Vector((2.25, -9.10, 3.25))
    ob.rotation_euler = (aim - ob.location).to_track_quat("-Z", "Y").to_euler()
    cam.lens = 73
    cam.sensor_width = 36
    sc.camera = ob
    lamp("Large studio silk", (-2.4, -3.7, 5.4), (0, 0, 0.85), 430, 3.1, 1.8, (1.0, 0.87, 0.72))
    lamp("Vertical reflection", (3.0, -1.5, 3.0), (0, 0, 1.0), 195, 1.2, 3.6, (0.87, 0.92, 1.0))
    lamp("Copper rim", (1.2, 2.55, 4.05), (0, 0, 1.15), 470, 2.2, 0.84, (1.0, 0.78, 0.52))
    return sc, cup, gripper, jaws, floor


def shot(sc, path, samples):
    sc.cycles.samples = samples
    sc.render.filepath = str(path)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    bpy.ops.render.render(write_still=True)
    with Image.open(path) as im:
        return im.convert("RGBA")


def camera_view(sc, target, offset, lens):
    aim = Vector(target)
    camera = sc.camera
    camera.location = aim + Vector(offset)
    camera.rotation_euler = (aim - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = lens


def between(frame, start, end):
    return cubic((frame - start) / (end - start))


def encode_video(path, frames):
    command = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{SIZE[0]}x{SIZE[1]}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        "18",
        "-vf",
        "scale=out_color_matrix=bt709,format=yuv420p",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "iec61966-2-1",
        "-movflags",
        "+faststart",
        str(path),
    ]
    with Popen(command, stdin=PIPE) as encoder:
        for frame in frames:
            encoder.stdin.write(frame.convert("RGB").tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError(f"FFmpeg did not finish {path.name}")


def use_local_device(sc):
    # Both studies render with Cycles. Metal can be selected for a workstation with a supported GPU.
    if os.getenv("CEREBRA_RENDER_DEVICE", "CPU") == "METAL":
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "METAL"
        prefs.refresh_devices()
        if any(d.type == "METAL" and d.use for d in prefs.devices):
            sc.cycles.device = "GPU"


def world_pose(sc, cup, head, jaws, i):
    travel = between(i, 60, 87)
    lower = between(i, 79, 100)
    close = between(i, 101, 111)
    lift = 0.46 * between(i, 111, 136)
    cup.location = (-0.50, -0.07, lift)
    head.location = (1.16 - 1.66 * travel, 0.30 - 0.37 * travel, 0.64 * (1 - lower) + lift)
    head.rotation_euler.z = radians(10 - 27 * travel)
    for sign, jaw in zip((-1, 1), jaws):
        jaw.location.x = (0.094 + 0.21 * (1 - close)) * sign
    track = between(i, 68, 135)
    camera_view(
        sc,
        (0.02 - 0.73 * track, 0, 1.48 - 0.14 * track + 0.43 * lift),
        (2.0, -9.2, 3.18),
        55 + 9 * track,
    )


def measured_view(cut):
    """A projected pose drawing from the same camera and gripper geometry as the plate."""
    matte = np.asarray(cut.getchannel("A"), dtype=float) / 255
    thin = np.asarray(cut.getchannel("A").filter(ImageFilter.MinFilter(5)), dtype=float) / 255
    silhouette = np.clip(matte - thin, 0, 1)
    detail = np.asarray(cut.convert("L").filter(ImageFilter.FIND_EDGES), dtype=float) / 255
    ink = np.clip(0.13 * matte + 0.92 * silhouette + 1.15 * detail * matte, 0, 1)
    result = Image.new("RGBA", SIZE, (249, 194, 117, 0))
    result.putalpha(Image.fromarray(np.uint8(255 * ink)))
    return result


def place(image, source_center, target_center, magnification):
    x, y = source_center
    tx, ty = target_center
    inv = 1 / magnification
    return image.transform(
        SIZE,
        Image.Transform.AFFINE,
        (inv, 0, x - tx * inv, 0, inv, y - ty * inv),
        resample=Image.Resampling.BICUBIC,
    )


def inputs(alone, paired, cut):
    from PIL import ImageDraw

    measured = measured_view(cut)
    x0, y0, x1, y1 = cut.getchannel("A").getbbox()
    machine_center = np.array([(x0 + x1) / 2, (y0 + y1) / 2])
    cup_center = np.array([307.0, 350.0])
    drafting = Image.new("RGB", SIZE, "#232824")
    draw = ImageDraw.Draw(drafting)
    for x in range(0, SIZE[0], 32):
        draw.line((x, 0, x, SIZE[1]), fill="#343934")
    for y in range(0, SIZE[1], 32):
        draw.line((0, y, SIZE[0], y), fill="#343934")
    for i in range(61):
        merge = between(i, 25, 57)
        # The split apertures move into one camera. Both affine maps end at identity.
        border = round(420 + (SIZE[0] - 420) * merge)
        optical_center = np.array([213, 327]) * (1 - merge) + cup_center * merge
        pose_center = np.array([635, 254]) * (1 - merge) + machine_center * merge
        physical = Image.blend(alone, paired, between(i, 42, 60))
        left = place(physical, cup_center, optical_center, 1 + 0.18 * (1 - merge))
        right = place(measured, machine_center, pose_center, 1 + 0.14 * (1 - merge))
        frame = drafting.copy()
        frame.paste(left.crop((0, 0, border, SIZE[1])), (0, 0))
        strength = 1 - between(i, 47, 60)
        if strength > 0:
            opacity = [round(a * strength) for a in range(256)]
            frame.paste(right, mask=right.getchannel("A").point(opacity))
        if border < SIZE[0]:
            pen = ImageDraw.Draw(frame)
            pen.line((border, 0, border, SIZE[1]), fill="#debb88", width=3)
        yield frame


def produce(mode, target_dir):
    sc, cup, head, jaws, floor = setup()
    use_local_device(sc)
    with TemporaryDirectory(dir=target_dir, prefix=".world-study-") as scratch:
        tmp = Path(scratch)
        path = tmp / "pass.png"
        world_pose(sc, cup, head, jaws, 143)
        poster = shot(sc, path, 40).convert("RGB")
        if mode in ("poster", "both"):
            poster.save(tmp / "world-models.webp", quality=91, method=6)
        if mode in ("clip", "both"):
            world_pose(sc, cup, head, jaws, 60)
            group = list(head.children_recursive)
            for part in group:
                part.hide_render = True
            alone = shot(sc, path, 32).convert("RGB")
            for part in group:
                part.hide_render = False
            paired = shot(sc, path, 32).convert("RGB")
            floor.hide_render = True
            for part in cup.children_recursive:
                part.is_holdout = True
            sc.render.film_transparent = True
            cut = shot(sc, path, 20)
            floor.hide_render = False
            for part in cup.children_recursive:
                part.is_holdout = False
            sc.render.film_transparent = False

            def frames():
                yield from inputs(alone, paired, cut)
                for i in range(61, 144):
                    if i >= 136:
                        yield poster
                    else:
                        world_pose(sc, cup, head, jaws, i)
                        yield shot(sc, path, 14)

            encode_video(tmp / "world-models.mp4", frames())
            (tmp / "world-models.mp4").replace(target_dir / "world-models.mp4")
        if mode in ("poster", "both"):
            (tmp / "world-models.webp").replace(target_dir / "world-models.webp")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["poster", "clip", "both"])
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    produce(args.mode, args.out)
