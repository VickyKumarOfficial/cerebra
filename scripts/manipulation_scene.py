# /// script
# requires-python = "==3.11.*"
# dependencies = ["bpy==4.5.4", "numpy==1.26.4", "pillow==13.0.0"]
# ///
"""Render the displaced-cube study. Run `uv run --offline --script scripts/manipulation_scene.py both`."""

from argparse import ArgumentParser
from math import pi, radians
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from world_model_scene import (
    OUT,
    between,
    block,
    camera_view,
    encode_video,
    material,
    origin,
    setup,
    shot,
    use_local_device,
)

START = np.array([-1.40, 0.25])
PICKUP = np.array([-0.30, -0.43])
LAND = np.array([1.40, 0.24])
SIDE = 1.06
REST = SIDE / 2 + 0.006
TOOL_SCALE = 0.89
PICKUP_YAW = radians(28)
LAND_YAW = radians(-12)


def specimen():
    root = origin("Specimen", (0, 0, 0))
    finish = material("Vermilion aluminium", (0.64, 0.105, 0.042), 0.30, 0.32, 0.10)
    cube = block("Bored cube", (0, 0, 0), (SIDE,) * 3, finish, root, 0.055)
    # The machined bore makes a change of heading readable from across the table.
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.145, depth=SIDE * 1.6)
    cutter = bpy.context.object
    cutter.rotation_euler.x = pi / 2
    cutter.location = (0.12, 0, 0.10)
    hole = cube.modifiers.new("Cross bore", "BOOLEAN")
    hole.operation = "DIFFERENCE"
    hole.object = cutter
    bpy.context.view_layer.objects.active = cube
    bpy.ops.object.modifier_apply(modifier=hole.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    lip = cube.modifiers.new("Bore chamfer", "BEVEL")
    lip.width = 0.009
    lip.segments = 3
    cube.modifiers.new("Machined normals", "WEIGHTED_NORMAL")
    return root


def destination():
    pad = origin("Landing mark", (*LAND, 0))
    pad.rotation_euler.z = LAND_YAW
    dark = material("Graphite screen print", (0.037, 0.043, 0.041), 0, 0.75)
    center = 0.71
    for sx in (-1, 1):
        for sy in (-1, 1):
            block(
                "Corner paint",
                (sx * (center - 0.125), sy * center, 0.002),
                (0.32, 0.052, 0.003),
                dark,
                pad,
                0.001,
            )
            block(
                "Corner paint",
                (sx * center, sy * (center - 0.125), 0.002),
                (0.052, 0.32, 0.003),
                dark,
                pad,
                0.001,
            )
    # A fine physical registration ring is visible until the cube is set down.
    bpy.ops.mesh.primitive_torus_add(
        major_segments=80, minor_segments=6, major_radius=0.27, minor_radius=0.012
    )
    ring = bpy.context.object
    ring.name = "Registration circle"
    ring.parent = pad
    ring.scale.z = 0.22
    ring.location.z = 0.005
    ring.data.materials.append(dark)


def stage():
    sc, cup, head, jaws, floor = setup()
    use_local_device(sc)
    for obj in list(cup.children_recursive) + [cup]:
        bpy.data.objects.remove(obj, do_unlink=True)
    floor.data.materials[0] = material("Warm putty worktop", (0.39, 0.31, 0.224), 0.02, 0.68)
    head.scale = (TOOL_SCALE,) * 3
    destination()
    return sc, specimen(), head, jaws


def position(sc, root, head, jaws, i):
    shift = between(i, 3, 28)
    pursuit = between(i, 30, 53)
    close = between(i, 54, 67)
    rise = between(i, 67, 81)
    travel = between(i, 81, 113)
    lower = between(i, 113, 125)
    release = between(i, 129, 139)
    cube_xy = START + (PICKUP - START) * shift + (LAND - PICKUP) * travel
    cube_z = REST + 0.56 * rise * (1 - lower)
    yaw = radians(-23) + (PICKUP_YAW - radians(-23)) * shift + (LAND_YAW - PICKUP_YAW) * travel
    root.location = (*cube_xy, cube_z)
    root.rotation_euler.z = yaw
    tool_xy = START + (PICKUP - START) * pursuit + (LAND - PICKUP) * travel
    tool_xy = tool_xy + np.array([-0.17, 0.05]) * between(i, 138, 143)
    tool_yaw = radians(-23) + (PICKUP_YAW - radians(-23)) * pursuit + (LAND_YAW - PICKUP_YAW) * travel
    # The pads descend after lateral alignment. While carrying, their centers and the cube share translation.
    approach = between(i, 39, 55)
    tool_z = cube_z + 0.08 - 0.91 * TOOL_SCALE + 0.94 * (1 - approach) + 0.66 * release
    head.location = (*tool_xy, tool_z)
    head.rotation_euler.z = tool_yaw
    gap = 0.255 * (1 - close) + 0.21 * between(i, 125, 131)
    for sign, jaw in zip((-1, 1), jaws):
        jaw.location.x = sign * (SIDE / (2 * TOOL_SCALE) - 0.6715 + gap)
    cam_track = between(i, 86, 138)
    camera_view(
        sc,
        (0.01 + 1.05 * cam_track, -0.02, 1.23 + 0.08 * rise * (1 - lower)),
        (2.0, -9.3, 4.2),
        60 + 15 * cam_track,
    )


def produce(mode, target_dir):
    sc, cube, head, jaws = stage()
    with TemporaryDirectory(dir=target_dir, prefix=".cube-study-") as directory:
        temp = Path(directory)
        pass_path = temp / "pass.png"
        position(sc, cube, head, jaws, 143)
        still = shot(sc, pass_path, 48).convert("RGB")
        if mode in ("poster", "both"):
            still.save(temp / "manipulation.webp", quality=91, method=6)
        if mode in ("clip", "both"):

            def frames():
                for i in range(144):
                    if i == 143:
                        yield still
                    else:
                        position(sc, cube, head, jaws, i)
                        yield shot(sc, pass_path, 14)

            encode_video(temp / "manipulation.mp4", frames())
            (temp / "manipulation.mp4").replace(target_dir / "manipulation.mp4")
        if mode in ("poster", "both"):
            (temp / "manipulation.webp").replace(target_dir / "manipulation.webp")


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    p.add_argument("mode", choices=("poster", "clip", "both"))
    p.add_argument("--out", type=Path, default=OUT)
    args = p.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    produce(args.mode, args.out)
