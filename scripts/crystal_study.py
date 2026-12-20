# /// script
# requires-python = "==3.11.*"
# dependencies = ["bpy==4.5.4", "numpy==1.26.4", "pillow==13.0.0"]
# ///
"""Render the illustrated diffraction experiment with Blender and FFmpeg."""

from argparse import ArgumentParser
from itertools import product
from math import radians
from pathlib import Path
from subprocess import PIPE, Popen
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "public" / "art"
SIZE = (840, 510)
FPS = 24
COUNT = 126


def material(name, color, roughness=0.35, metal=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return mat


def finish(name, mat):
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def box(name, at, dimensions, mat, bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = finish(name, mat)
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    edges = obj.modifiers.new("Edge radius", "BEVEL")
    edges.width = bevel
    edges.segments = 3
    obj.modifiers.new("Face normals", "WEIGHTED_NORMAL")
    return obj


def rod(name, start, end, radius, mat):
    a, b = Vector(start), Vector(end)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=40, radius=radius, depth=(b - a).length, location=(a + b) / 2
    )
    obj = finish(name, mat)
    obj.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj


def ball(name, center, radius, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=radius, location=center)
    obj = finish(name, mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def cleaved_crystal(center, mat):
    # Fluorite cleaves along eight triangular faces.
    mesh = bpy.data.meshes.new("Crystal faces")
    ring = [(-0.71, 0, 0.04), (0, -0.67, -0.03), (0.69, 0, 0.06), (0, 0.64, 0)]
    vertices = [*ring, (0.05, -0.04, 0.72), (-0.02, 0.04, -0.63)]
    faces = [(i, (i + 1) % 4, 4) for i in range(4)]
    faces += [((i + 1) % 4, i, 5) for i in range(4)]
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("Cleaved crystal", mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = center
    obj.rotation_euler.z = radians(-13)
    obj.data.materials.append(mat)
    chips = obj.modifiers.new("Clipped tips", "BEVEL")
    chips.width = 0.047
    chips.segments = 1
    return obj


def light(name, at, aim, power, size, color):
    source = bpy.data.lights.new(name, "AREA")
    source.energy = power
    source.shape = "DISK"
    source.size = size
    source.color = color
    obj = bpy.data.objects.new(name, source)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = (Vector(aim) - obj.location).to_track_quat("-Z", "Y").to_euler()


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 28
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 4
    scene.render.resolution_x, scene.render.resolution_y = SIZE
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Instrument room")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.30, 0.39, 0.34, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.27

    charcoal = material("Charcoal enamel", (0.032, 0.05, 0.044), 0.33, 0.46)
    nickel = material("Brushed nickel", (0.45, 0.49, 0.44), 0.28, 0.83)
    brass = material("Brass", (0.41, 0.24, 0.095), 0.28, 0.7)
    glass = material("Fluorite", (0.09, 0.42, 0.30), 0.17, 0.19)
    shader = glass.node_tree.nodes["Principled BSDF"]
    shader.inputs["Transmission Weight"].default_value = 0.48
    shader.inputs["IOR"].default_value = 1.43
    pale = material("Light atoms", (0.69, 0.88, 0.70), 0.25, 0.23)
    dark = material("Green atoms", (0.025, 0.31, 0.21), 0.23, 0.27)
    bond = material("Lattice bonds", (0.24, 0.47, 0.34), 0.3, 0.35)
    sensor = material("Detector face", (0.028, 0.059, 0.047), 0.41, 0.28)
    ray = material("Illustrated incident beam", (0.64, 0.98, 0.70), 0.28, 0, 2.4)
    scatter = material("Illustrated scattered rays", (0.46, 0.88, 0.61), 0.3, 0, 0.83)
    phosphor = material("Diffraction spots", (0.82, 0.99, 0.78), 0.4, 0, 2.7)
    bench = material("Optical bench", (0.044, 0.063, 0.054), 0.55, 0.12)
    bpy.ops.mesh.primitive_plane_add(size=200)
    finish("Bench surface", bench)

    center = Vector((-0.17, 0, 1.45))
    source_x = -2.02
    base = (-2.65, 0, 0.10)
    box("Emitter foot", base, (1.12, 0.90, 0.16), charcoal)
    box("Emitter pedestal", (-2.65, 0, 0.58), (0.55, 0.56, 0.96), nickel)

    def barrel(name, a, b, r, mat):
        return rod(name, (a, 0, center.z), (b, 0, center.z), r, mat)

    barrel("X-ray source housing", -3.40, -2.46, 0.51, charcoal)
    for x in [-3.31, -3.19, -3.07, -2.95]:
        barrel("Cooling fin", x, x + 0.045, 0.54, nickel)
    barrel("Port collar", -2.47, -2.31, 0.40, nickel)
    barrel("Collimator", -2.32, -2.09, 0.275, brass)
    barrel("Exit aperture", -2.09, source_x, 0.17, charcoal)
    barrel("Aperture insert", source_x, source_x + 0.012, 0.058, ray)
    rod("Sample stage", (-0.17, 0, 0.03), (-0.17, 0, 0.25), 0.58, charcoal)
    rod("Rotation dial", (-0.17, 0, 0.25), (-0.17, 0, 0.34), 0.47, nickel)
    rod("Specimen holder", (-0.17, 0, 0.34), (-0.17, 0, 0.61), 0.19, brass)
    rod("Specimen pin", (-0.17, 0, 0.61), (-0.17, 0, 0.97), 0.075, nickel)
    specimen = cleaved_crystal(center, glass)
    # Local and reciprocal-space views are illustrative. The dots show one
    # symmetric detector pattern, rather than an indexing of measured data.
    atoms = []
    positions = {}
    for i, j, k in product(range(3), repeat=3):
        point = center + specimen.rotation_euler.to_matrix() @ Vector(
            ((i - 1) * 0.40, (j - 1) * 0.40, (k - 1) * 0.40)
        )
        positions[i, j, k] = point
        atoms.append(
            ball(
                "Atom",
                point,
                0.114 if (i + j + k) % 2 else 0.132,
                dark if (i + j + k) % 2 else pale,
            )
        )
    for index, point in positions.items():
        for axis in range(3):
            target = list(index)
            target[axis] += 1
            neighbour = positions.get(tuple(target))
            if neighbour is not None:
                atoms.append(rod("Neighbour bond", point, neighbour, 0.029, bond))

    panel_x = 2.44
    box("Detector plinth", (panel_x, 0, 0.09), (0.87, 1.08, 0.16), charcoal)
    box("Panel mounting post", (panel_x, 0, 0.42), (0.29, 0.33, 0.68), nickel)
    box("Detector housing", (panel_x + 0.12, 0, 1.51), (0.20, 2.66, 2.52), nickel, 0.08)
    box("Detector mask", (panel_x - 0.01, 0, 1.51), (0.07, 2.55, 2.40), charcoal)
    box("Sensitive plate", (panel_x - 0.056, 0, 1.51), (0.025, 2.34, 2.18), sensor, 0.012)
    for y, z in product([-0.97, 0.97], [0.54, 2.48]):
        rod("Panel fastener", (panel_x - 0.060, y, z), (panel_x - 0.085, y, z), 0.033, nickel)
    incoming = [rod("Incident pencil beam", (source_x, 0, center.z), center, 0.020, ray)]
    outgoing, spots = [], []
    for h, k in product(range(-2, 3), repeat=2):
        if h * h + k * k > 5:
            continue
        point = Vector((panel_x - 0.081, h * 0.44, center.z + k * 0.395))
        radius = 0.051 if h == k == 0 else 0.040 if (h + k) % 2 == 0 else 0.029
        spots.append(rod("Exposed spot", point, point - Vector((0.012, 0, 0)), radius, phosphor))
        if (h, k) in [(-2, -1), (-1, 2), (0, 0), (1, -2), (2, 1)]:
            outgoing.append(rod("Scattered beam", center, point, 0.011, scatter))

    camera = bpy.data.cameras.new("Experiment camera")
    eye = bpy.data.objects.new("Experiment camera", camera)
    bpy.context.collection.objects.link(eye)
    look = Vector((-0.24, 0, 1.36))
    eye.location = look + Vector((-6.1, -10.4, 4.05))
    eye.rotation_euler = (look - eye.location).to_track_quat("-Z", "Y").to_euler()
    camera.type = "ORTHO"
    camera.ortho_scale = 6.85
    scene.camera = eye
    light("Softbox", (-2.7, -4.6, 6.4), center, 560, 4.4, (0.86, 0.96, 0.93))
    light("Warm edge", (2.8, 2.2, 4.8), center, 790, 3.6, (1, 0.87, 0.65))
    light("Specimen edge", (-0.4, 2.3, 2.8), center, 145, 1.6, (0.65, 1, 0.82))
    scene.use_nodes = True
    nodes = scene.node_tree.nodes
    glow = nodes.new("CompositorNodeGlare")
    glow.glare_type = "FOG_GLOW"
    glow.inputs["Threshold"].default_value = 1.9
    glow.inputs["Strength"].default_value = 0.32
    scene.node_tree.links.new(nodes.get("Render Layers").outputs["Image"], glow.inputs["Image"])
    scene.node_tree.links.new(glow.outputs["Image"], nodes.get("Composite").inputs["Image"])
    return scene, specimen, atoms, incoming, outgoing, spots


def ease(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def reveal(before, after, progress, left, right):
    if progress <= 0:
        return before
    if progress >= 1:
        return after
    edge = left + (right - left) * ease(progress)
    mask = np.clip((edge - np.arange(SIZE[0])) / 14, 0, 1)[None, :, None]
    return before + (after - before) * mask


def render(mode, out):
    scene, crystal, atoms, incident, scattered, spots = setup()
    with TemporaryDirectory(dir=out, prefix=".diffraction-") as scratch:
        work = Path(scratch)

        def shot(name, objects):
            for item in [crystal, *atoms, *incident, *scattered, *spots]:
                item.hide_render = item not in objects
            scene.render.filepath = str(work / (name + ".png"))
            bpy.ops.render.render(write_still=True)
            with Image.open(scene.render.filepath) as image:
                return np.asarray(image.convert("RGB"), dtype=np.float32)

        final = shot("structure", atoms + incident + scattered + spots)
        if mode in ("poster", "both"):
            poster = work / "discovery.webp"
            Image.fromarray(final.astype("uint8")).save(poster, quality=91, method=6)
        if mode == "poster":
            poster.replace(out / poster.name)
            return
        base = shot("sample", [crystal])
        beam = shot("beam", [crystal, *incident])
        fan = shot("fan", [crystal, *incident, *scattered])
        exposed = shot("pattern", [crystal, *incident, *scattered, *spots])
        output = work / "discovery.mp4"
        cmd = [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            "840x510",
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
            str(output),
        ]
        with Popen(cmd, stdin=PIPE) as encoder:
            for index in range(COUNT):
                t = index / FPS
                if t < 1.2:
                    frame = reveal(base, beam, (t - 0.17) / 0.91, 150, 435)
                elif t < 2.16:
                    frame = reveal(beam, fan, (t - 1.2) / 0.92, 345, 840)
                elif t < 3.12:
                    frame = fan + (exposed - fan) * ease((t - 2.16) / 0.68)
                else:
                    frame = exposed + (final - exposed) * ease((t - 3.12) / 1.20)
                encoder.stdin.write(np.uint8(np.clip(frame, 0, 255)).tobytes())
            encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError("FFmpeg failed to encode the diffraction study")
        output.replace(out / output.name)
        if mode == "both":
            poster.replace(out / poster.name)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["poster", "clip", "both"], default="both", nargs="?")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    render(args.mode, args.out)
