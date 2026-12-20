# /// script
# requires-python = "==3.11.*"
# dependencies = ["bpy==4.5.4", "numpy==1.26.4", "pillow==13.0.0"]
# ///
"""Render the tabletop grasp. Blender Cycles, FFmpeg/libx264 and a local Shadow Hand CAD checkout.

Example: uv run --offline --script scripts/grasp_cycle.py --cad /path/to/mujoco_menagerie/shadow_hand
Use the Menagerie revision in public/art/CREDITS.txt (c78175e250ba36b0c131b8886bdce64eb77bb22a).
The input XML and OBJ files are read without modification. --proof writes a small montage instead.
"""

from argparse import ArgumentParser
from math import cos, pi, radians, sin
from pathlib import Path
from subprocess import PIPE, Popen
from tempfile import TemporaryDirectory
from xml.etree import ElementTree

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from PIL import Image
from world_model_scene import camera_view, cylinder, lamp, material, use_local_device

SIZE = (864, 576)
FPS = 24
COUNT = 192
MARKERS = {0: "reach", 67: "contact", 111: "action"}
MM = 0.01  # Blender units per millimetre.
RADIUS = 47.0
SEAT = Vector((-3, -57.8, 80))
TABLE_BALL = Vector((0, 0, RADIUS))
OUT = Path(__file__).resolve().parents[1] / "public" / "art"

# Joint angles follow the MJCF axes in descending joint number. Each contact pose
# was fitted against the actual OBJ pad surfaces around the same 94 mm sphere.
OPEN = {
    "FF": (-0.17, 0.09, 0.23, 0.13),
    "MF": (-0.045, 0.04, 0.20, 0.14),
    "RF": (-0.018, 0.13, 0.25, 0.15),
    "LF": (0.05, -0.08, 0.23, 0.31, 0.22),
    "TH": (0.20, 0.56, 0.05, -0.12, 0.08),
}
POWER = {
    "FF": (0.0304, 0.8714, 0.6259, 0.4931),
    "MF": (0.0026, 0.768, 0.6594, 0.4001),
    "RF": (-0.1426, 0.6372, 0.7766, 0.3586),
    "LF": (0.1057, -0.0988, 0.525, 0.7244, 0.5711),
    "TH": (-0.191, 1.21, 0.20, 0.6662, -0.0332),
}


def ease(frame, start, end):
    t = min(1.0, max(0.0, (frame - start) / (end - start)))
    return t * t * (3 - 2 * t)


def basis(pitch, roll, yaw):
    long_axis = Vector((-cos(pitch) * cos(yaw), cos(pitch) * sin(yaw), sin(pitch)))
    lateral = Vector((sin(yaw), cos(yaw), 0))
    thumb_side = lateral.cross(long_axis)
    return Matrix(
        (
            thumb_side * cos(roll) + lateral * sin(roll),
            -thumb_side * sin(roll) + lateral * cos(roll),
            long_axis,
        )
    ).transposed()


def performance(frame):
    approach = ease(frame, 0, 51)
    withdraw = ease(frame, 153, COUNT)
    away = 1 - approach + withdraw
    lift = ease(frame, 67, 110) - ease(frame, 110, 148)
    turn = ease(frame, 73, 113) - ease(frame, 113, 145)
    # The palm moves about the wrist. The contact point stays rigidly attached
    # during both the outward and the return roll until the ball meets the table.
    grip_basis = basis(radians(-3), radians(-33), radians(8))
    rotation = basis(
        radians(-3 + 6 * away + 10 * lift),
        radians(-33 + 100 * turn - 5 * away),
        radians(8 - 11 * turn + 7 * away),
    )
    origin = TABLE_BALL - grip_basis @ SEAT
    origin += Vector((156 * away + 21 * lift, 47 * away + 8 * lift, 43 * away + 43 * lift))
    # The fingers enter slightly from behind; their opening clears the sphere.
    origin.y += 29 * (sin(pi * approach) + sin(pi * withdraw))
    returning = sin(pi * ease(frame, 111, 148)) ** 2
    origin += Vector((7 * returning, -6 * returning, 0))
    ball = origin + rotation @ SEAT if 67 <= frame <= 148 else TABLE_BALL
    angles = {"rh_WRJ1": -0.36 + 0.07 * away + 0.62 * turn, "rh_WRJ2": -0.02 + 0.04 * turn}
    for digit, delay in (("LF", -4), ("RF", -2), ("MF", 0), ("FF", 2), ("TH", 4)):
        shape = 0.20 * ease(frame, 4, 40) + 0.80 * ease(frame, 40 + delay, 63 + delay)
        shape -= 0.83 * ease(frame, 148 + (4 - delay) / 2, 165 + (4 - delay) / 2) + 0.17 * ease(
            frame, 167, COUNT
        )
        for k, (start, end) in enumerate(zip(OPEN[digit], POWER[digit])):
            angles[f"rh_{digit}J{len(OPEN[digit]) - k}"] = start + (end - start) * shape
    close = ease(frame, 2, 62) - ease(frame, 68, 114)
    return rotation, origin, ball, angles, close, lift, away


def vector_arg(text):
    return Vector(tuple(map(float, text.split())))


def local_matrix(node):
    translation = vector_arg(node.get("pos", "0 0 0")) * (1000 * MM)
    q = Quaternion(tuple(map(float, node.get("quat", "1 0 0 0").split())))
    q.normalize()
    return Matrix.LocRotScale(translation, q, None)


def object_with_data(name, data, parent=None):
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent = parent
    return obj


def cad_mesh(path, finish):
    vertices = []
    normals = []
    faces = []
    for line in path.read_text().splitlines():
        if line.startswith("v "):
            vertices.append(tuple(float(s) * MM for s in line.split()[1:4]))
        elif line.startswith("vn "):
            normals.append(vector_arg(line[3:]).normalized())
        elif line.startswith("f "):
            faces.append(tuple(int(w.split("/")[0]) - 1 for w in line.split()[1:]))
    mesh = bpy.data.meshes.new(path.stem)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(finish)
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    mesh.set_sharp_from_angle(angle=radians(40))
    if len(normals) == len(vertices):
        mesh.normals_split_custom_set_from_vertices(normals)
    return mesh


def hub_mesh(radius, bright, dark):
    # Revolved shoulder bolt with a recessed, six-sided drive.
    sections = [
        (-0.6, 1.16),
        (-0.13, 1.16),
        (0.02, 1.10),
        (0.09, 0.91),
        (0.40, 0.91),
        (0.82, 0.78),
        (0.82, 0.39),
        (0.59, 0.34),
        (-0.08, 0.34),
    ]
    n = 36
    verts = []
    faces = []
    indices = []
    for i, (depth, width) in enumerate(sections):
        for j in range(n):
            a = j * 2 * pi / n
            w = radius * width * (cos(pi / 6) / cos((a + pi / 6) % (pi / 3) - pi / 6) if i >= 6 else 1)
            verts.append((depth * MM, w * cos(a) * MM, w * sin(a) * MM))
        if i:
            for j in range(n):
                a = (i - 1) * n + j
                b = (i - 1) * n + (j + 1) % n
                faces.append((a, b, b + n, a + n))
                indices.append(int(i < 3 or i >= 7))
    faces.append(tuple(range((len(sections) - 1) * n, len(sections) * n)))
    indices.append(1)
    mesh = bpy.data.meshes.new("Socket head")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    mesh.materials.append(bright)
    mesh.materials.append(dark)
    mesh.polygons.foreach_set("material_index", np.asarray(indices, dtype=np.int32))
    return mesh


def finger_trim(mesh, kind, bright, dark):
    """Trace a narrow rounded pocket across each machined finger cheek."""
    low, high, rad = {
        "f_proximal": (8, 35, 2.0),
        "f_middle": (6, 19, 1.45),
        "th_proximal": (9, 29, 2.0),
        "th_middle": (9, 24, 1.7),
    }[kind]
    coords = np.asarray([tuple(v.co) for v in mesh.vertices]) / MM
    triangles = coords[[tuple(p.vertices) for p in mesh.polygons]]
    origin = triangles[:, 0]
    b, c = triangles[:, 1] - origin, triangles[:, 2] - origin
    det = b[:, 1] * c[:, 2] - b[:, 2] * c[:, 1]
    det[np.abs(det) < 1e-9] = np.nan
    vertices = []
    faces = []
    indices = []
    for side in [-1, 1]:
        start = len(vertices)
        for row, z in enumerate(np.linspace(low + 0.005, high - 0.005, 28)):
            d = max(0, low + rad - z, z - (high - rad))
            width = np.sqrt(max(0.0001, rad**2 - d * d))
            for u, h in zip([-1, -0.81, -0.70, 0.70, 0.81, 1], [0.035, 0.18, 0.13, 0.13, 0.18, 0.035]):
                y = u * width - 0.5
                dy, dz = y - origin[:, 1], z - origin[:, 2]
                a = (dy * c[:, 2] - dz * c[:, 1]) / det
                t = (b[:, 1] * dz - b[:, 2] * dy) / det
                hits = (a >= 0) & (t >= 0) & (a + t <= 1)
                x = (origin[:, 0] + a * b[:, 0] + t * c[:, 0])[hits]
                far = max(x * side)
                vertices.append(((far + h) * side * MM, y * MM, z * MM))
            if row:
                for col in range(5):
                    a = start + (row - 1) * 6 + col
                    face = (a, a + 1, a + 7, a + 6)
                    faces.append(face if side > 0 else face[::-1])
                    indices.append(0 if col in (0, 4) else 1)
    trim = bpy.data.meshes.new("Recessed finger rails")
    trim.from_pydata(vertices, [], faces)
    trim.update()
    trim.materials.append(bright)
    trim.materials.append(dark)
    trim.polygons.foreach_set("material_index", np.asarray(indices, dtype=np.int32))
    return trim


def hand(cad, mats):
    xml = ElementTree.parse(cad / "right_hand.xml")
    axes = {
        d.get("class"): d.find("joint").get("axis", "1 0 0")
        for d in xml.findall(".//default")
        if d.find("joint") is not None
    }
    root = object_with_data("Arm trajectory", None)
    chain = []
    meshes = {}
    hubs = {}
    trims = {}

    def walk(body, parent):
        name = body.get("name")
        bone = object_with_data(name, None, root if parent is None else chain[parent][0])
        rest = local_matrix(body)
        joint = body.find("joint")
        axis = vector_arg(joint.get("axis", axes[joint.get("class")])) if joint is not None else None
        index = len(chain)
        chain.append((bone, parent, rest, joint.get("name") if joint is not None else None, axis))
        for g in body.findall("geom"):
            if g.get("class") != "plastic_visual":
                continue
            kind = g.get("mesh")
            if kind not in meshes:
                meshes[kind] = cad_mesh(cad / "assets" / (kind + ".obj"), mats[kind])
            part = object_with_data(kind, meshes[kind], bone)
            part.matrix_basis = local_matrix(g)
            features = {
                "f_proximal": [(0, 9.9, 3.6)],
                "f_middle": [(0, 9, 3.2), (25, 8.9, 2.7)],
                "th_proximal": [(0, 12.8, 4.3), (38, 10.6, 3.6)],
                "th_middle": [(32, 9, 3.2)],
            }
            if kind in features:
                if kind not in trims:
                    trims[kind] = finger_trim(meshes[kind], kind, mats["wrist"], mats["palm"])
                object_with_data("Side inlay", trims[kind], part)
            for z, wall, radius in features.get(kind, []):
                if radius not in hubs:
                    hubs[radius] = hub_mesh(radius, mats["wrist"], mats["palm"])
                for sign in [-1, 1]:
                    bolt = object_with_data("Hinge socket", hubs[radius], part)
                    bolt.location = (MM * wall * sign, 0, MM * z)
                    bolt.rotation_euler.z = pi if sign < 0 else 0
        for child in body.findall("body"):
            walk(child, index)

    walk(xml.find("./worldbody/body"), None)
    return root, chain


def make_scene(cad):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 7
    sc.render.resolution_x, sc.render.resolution_y = SIZE
    sc.render.resolution_percentage = 100
    sc.world = bpy.data.worlds.new("Daylight studio")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.68, 0.69, 0.62, 1)
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.28
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    gun = material("Graphite palm", (0.115, 0.119, 0.114), 0.73, 0.29)
    barrel = material("Satin titanium", (0.34, 0.35, 0.33), 0.80, 0.30)
    silver = material("Brushed silver", (0.62, 0.61, 0.55), 0.84, 0.26)
    pads = material("Moulded finger pads", (0.025, 0.026, 0.022), 0.04, 0.49)
    mats = {
        "forearm_0": gun,
        "forearm_1": barrel,
        "wrist": silver,
        "palm": gun,
        "f_knuckle": silver,
        "f_proximal": barrel,
        "f_middle": silver,
        "f_distal_pst": pads,
        "lf_metacarpal": barrel,
        "th_proximal": barrel,
        "th_middle": silver,
        "th_distal_pst": pads,
    }
    root, chain = hand(cad, mats)
    flange = chain[0][0]
    for name, z, radius, length, finish in [
        ("Mount flange", -0.08, 0.54, 0.16, gun),
        ("Locking collar", -0.19, 0.49, 0.085, silver),
        ("Arm extension", -0.95, 0.36, 1.65, gun),
        ("Arm extension ring", -1.57, 0.38, 0.15, barrel),
        ("Arm spar", -2.9, 0.28, 2.6, barrel),
    ]:
        cylinder(name, (0, 0, z), radius, length, finish, flange)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=RADIUS * MM)
    ball = bpy.context.object
    ball.name = "Vermilion ball"
    ball.data.materials.append(material("Moulded vermilion", (0.72, 0.048, 0.008), 0.025, 0.38, 0.07))
    for poly in ball.data.polygons:
        poly.use_smooth = True
    bpy.ops.mesh.primitive_cube_add(size=1)
    top = bpy.context.object
    top.name = "Limestone table"
    top.dimensions = (54, 42, 0.15)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    top.location = (0, 19.24, -0.075)
    bevel = top.modifiers.new("Eased slab edge", "BEVEL")
    bevel.width = 0.024
    bevel.segments = 4
    top.modifiers.new("Planar surface normals", "WEIGHTED_NORMAL")
    stone = material("Honed limestone", (0.48, 0.48, 0.408), 0.025, 0.66)
    top.data.materials.append(stone)
    bpy.ops.mesh.primitive_plane_add(size=260)
    bpy.context.object.location.z = -0.54
    bpy.context.object.data.materials.append(material("Studio floor", (0.20, 0.20, 0.17), 0.01, 0.73))
    lamp("Overhead silk", (-2.4, -2.8, 5.5), (0.3, 0, 0.65), 470, 3.4, 2.1, (1, 0.92, 0.82))
    lamp("Rear strip", (1, 2.8, 3.8), (0.4, 0, 0.7), 390, 2.8, 0.67, (1, 0.87, 0.70))
    lamp("Edge card", (3.4, -1.0, 2.4), (0.8, 0, 0.85), 135, 0.54, 3.3, (0.85, 0.92, 1.0))
    sunlight = bpy.data.lights.new("Overcast window", "SUN")
    sunlight.energy = 1.7
    sunlight.angle = radians(26)
    sunlight.color = (0.96, 0.97, 1.0)
    sky = object_with_data("Overcast window", sunlight)
    sky.rotation_euler = (radians(22), radians(-28), radians(8))
    cam = bpy.data.cameras.new("Macro camera")
    cam.shift_x = -0.065
    cam.shift_y = 0.008
    sc.camera = object_with_data("Macro camera", cam)
    use_local_device(sc)
    return sc, root, chain, ball


def pose(state, i):
    sc, root, chain, ball = state
    rotation, palm, ball_center, angles, close, lift, away = performance(i)
    matrices = []
    for bone, parent, rest, joint, axis in chain:
        local = rest @ Matrix.Rotation(angles[joint], 4, axis) if joint else rest
        bone.matrix_basis = local
        matrix = matrices[parent] @ local if parent is not None else local
        matrices.append(matrix)
        if bone.name == "rh_palm":
            palm_matrix = matrix
    world = rotation.to_4x4()
    world.translation = palm * MM
    root.matrix_basis = world @ palm_matrix.inverted()
    ball.location = ball_center * MM
    # Keep the macro lens fixed and move the camera along its viewing axis.
    dolly = 70 / (70 + 15 * close - 5 * lift)
    camera_view(
        sc,
        (0.66 - 0.37 * close + 0.12 * away, 0.0, 0.81 + 0.56 * lift),
        Vector((-5.0 + 2.15 * lift, -5.65 - 1.35 * lift, 3.08)) * dolly,
        70,
    )


def render(state, i, path, samples):
    pose(state, i)
    sc = state[0]
    sc.cycles.samples = samples
    sc.render.filepath = str(path)
    sc.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)
    with Image.open(path) as im:
        return im.convert("RGB")


def rebuild(cad, out, proof):
    state = make_scene(cad)
    with TemporaryDirectory() as directory:
        temp = Path(directory)
        path = temp / "frame.png"
        if proof:
            state[0].render.resolution_percentage = 50
            sheet = Image.new("RGB", (960, 3 * 213))
            for j, i in enumerate([0, 28, 48, 67, 85, 111, 135, 152, 174]):
                im = render(state, i, path, 4)
                sheet.paste(im.resize((320, 213), Image.Resampling.LANCZOS), ((j % 3) * 320, (j // 3) * 213))
            sheet.save(proof)
            return
        out.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=out) as staged:
            stage = Path(staged)
            args = [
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
                "-g",
                str(FPS),
                "-force_key_frames",
                ",".join(f"{k / FPS:.8f}" for k in MARKERS),
                "-movflags",
                "+faststart",
                str(stage / "grasp-cycle.mp4"),
            ]
            with Popen(args, stdin=PIPE) as process:
                for i in range(COUNT):
                    im = render(state, i, path, 28 if i in MARKERS else 14)
                    process.stdin.write(im.tobytes())
                    if i in MARKERS:
                        im.save(stage / f"grasp-{MARKERS[i]}.webp", quality=92, method=6)
                process.stdin.close()
                if process.wait():
                    raise RuntimeError("FFmpeg failed to finish the grasp film")
            for asset in stage.iterdir():
                asset.replace(out / asset.name)


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("--cad", required=True, type=Path)
    p.add_argument("--proof", type=Path)
    p.add_argument("--out", type=Path, default=OUT)
    args = p.parse_args()
    rebuild(args.cad, args.out, args.proof)
