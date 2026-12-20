"""Render the three research index clips offline.

Run `python3 scripts/research_motion.py` with NumPy, Pillow, and FFmpeg
(libx264) installed. The cup scene uses the environment in world_model_scene.py.
Pass a plate name to regenerate just that clip.
"""
from argparse import ArgumentParser
from pathlib import Path
from subprocess import PIPE, Popen
from tempfile import NamedTemporaryFile

import numpy as np
from PIL import Image, ImageDraw

import research_art as art


SIZE = (840, 510)
FPS = 30
FRAMES = 108


def ease(a, b, value):
    t = np.clip((value - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, amount):
    return np.asarray(a) * (1 - amount) + np.asarray(b) * amount


def projected(points, camera):
    xy, depth = art.project(points.T, **camera)
    return np.column_stack(xy), depth


def surface(image, points, camera, shadow, light, ink, *, closed=False, survey=None):
    """Shade and depth-sort the same engraved quadrilateral grid as the posters."""
    rows, cols = points.shape[:2]
    i, j = np.indices((rows if closed else rows - 1, cols if closed else cols - 1))
    i, j = i.ravel(), j.ravel()
    ni, nj = (i + 1) % rows, (j + 1) % cols
    faces = np.stack((i * cols + j, ni * cols + j, ni * cols + nj, i * cols + nj), axis=1)
    vertices = points.reshape(-1, 3)
    corners = vertices[faces]
    normal = np.cross(corners[:, 1] - corners[:, 0], corners[:, 3] - corners[:, 0])
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-6)
    shade = np.clip(.46 + normal @ [-.3, -.42, .66], 0, 1)
    colors = mix(shadow, light, shade[:, None])
    edges = np.tile(ink, (len(faces), 1))
    section = {}
    if survey is not None:
        revealed, front, summit = (field.reshape(-1)[faces].mean(axis=1) for field in survey[:3])
        scan_x = survey[3]
        crossing = np.flatnonzero((corners[:,0,0] <= scan_x) & (corners[:,1,0] > scan_x))
        if len(crossing):
            sample = corners[crossing]
            f = ((scan_x - sample[:,0,0]) / (sample[:,1,0] - sample[:,0,0]))[:,None]
            a, _ = projected(mix(sample[:,0], sample[:,1], f), camera)
            b, _ = projected(mix(sample[:,3], sample[:,2], f), camera)
            section = {k: (tuple(p), tuple(q)) for k, p, q in zip(crossing, a, b)}
        colors = mix([38, 55, 48], colors, revealed[:, None])
        edges = mix([65, 85, 69], edges, revealed[:, None])
        colors = mix(colors, [220, 238, 170], (.42 * front + .26 * summit)[:, None])
        edges = mix(edges, [202, 223, 157], (.67 * front)[:, None])

    xy, depth = projected(vertices, camera)
    coords = xy.astype(int)[faces].reshape(-1, 8).tolist()
    colors = np.uint8(colors).tolist()
    edges = np.uint8(edges).tolist()
    draw = ImageDraw.Draw(image)
    for k in np.argsort(depth[faces].sum(axis=1), kind='stable'):
        poly = coords[k]
        draw.polygon(poly, fill=tuple(colors[k]))
        draw.line(poly + poly[:2], fill=tuple(edges[k]), width=2)
        if k in section:
            draw.line(section[k], fill=(83,117,78), width=10)
            draw.line(section[k], fill=(232,242,185), width=6)
            if j[k] % 8 == 0:
                x, y = section[k][0]
                draw.ellipse((x-6,y-6,x+6,y+6), fill=(245,248,209))


CUBE = np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
                 [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]], dtype=float)
FACES = np.array([[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
FILLS = ['#c05f3c','#ef9b6e','#df8153','#da7950','#b95835','#f0a078']


def cube(draw, position, solid, strength=1.0):
    p = position
    center = (238+1130*p, 695-365*p-65*np.sin(p*np.pi))
    xy, depth = projected(CUBE, dict(scale=92+51*p, tilt=.36+.31*p, spin=.08+1.1*p, center=center))
    ink = mix([221,179,154], [156,72,43], p)
    tint = tuple(np.uint8(mix([238,224,197], ink, strength)))
    for k in np.argsort(depth[FACES].sum(axis=1), kind='stable'):
        quad = xy[FACES[k]]
        poly = [tuple(q) for q in quad]
        if solid:
            draw.polygon(poly, fill=FILLS[k])
            a, b, c, d = quad
            for f in np.arange(1, 17) / 17:
                draw.line([tuple(mix(a,b,f)), tuple(mix(d,c,f))], fill='#cd7853', width=1)
        draw.line(poly + [poly[0]], fill=tint, width=3 if solid else 2)


def manipulation(background, t):
    image = background.copy()
    draw = ImageDraw.Draw(image)
    # Upcoming outlines are faint. Each crossed pose leaves its printed impression.
    p = ease(.045, .90, t)
    for stop in np.linspace(0, 1, 8):
        strength = .30 + .70*ease(-.035, .025, p-stop)
        cube(draw, stop, False, strength)
    cube(draw, p, True)
    return image


def field(x, y):
    z = .045 * np.cos(4*x+2*y) * np.sin(3*y)
    for a,b,c,d in [(-.65,.44,1.42,.22),(.34,-.18,2.1,.18),(.87,.81,1.02,.13),(-1.32,-.55,.49,.16)]:
        z += c*np.exp(-((x-a)**2+(y-b)**2)/d)
    return z


def discovery(background, t):
    camera = dict(scale=281, tilt=.54, spin=-.43, center=(831,679))
    x, y = np.meshgrid(np.linspace(-2,2,73), np.linspace(-1.58,1.58,56), indexing='ij')
    z = field(x,y)
    scan = mix(-2.38, 2.64, ease(.025, .90, t))
    distance = scan - x
    revealed = ease(-.17, .25, distance)
    front = np.exp(-((distance-.05)/.15)**2)
    summit = (ease(1.2, 1.9, z) + .6*np.exp(-((z-1.63)/.07)**2)) * revealed * (1-ease(.75,.94,t))
    height = z * revealed
    image = background.copy()
    surface(image, np.stack((x,y,height), axis=-1), camera,
            (42,70,58), (216,229,177), (100,131,96), survey=(revealed,front,summit,scan-.05))
    return image


PLATES = {
    'manipulation': (manipulation, [238,224,197]),
    'discovery': (discovery, [31,45,41]),
}


PLATE_NAMES = ('world-models', *PLATES)


def encode(name):
    if name == 'world-models':
        art.render_world_model('clip')
        return
    render, base = PLATES[name]
    art.RNG = np.random.default_rng(21 + PLATE_NAMES.index(name))
    background = art.paper(base)
    poster = Image.open(art.OUT / f'{name}.webp').convert('RGB')
    with NamedTemporaryFile(dir=art.OUT, suffix='.mp4', delete=False) as tmp:
        target = Path(tmp.name)
    try:
        command = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                   '-s', '840x510', '-r', str(FPS), '-i', '-', '-an', '-c:v', 'libx264',
                   '-preset', 'slow', '-tune', 'animation', '-crf', '20',
                   '-vf', 'scale=out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709',
                   '-color_primaries', 'bt709', '-color_trc', 'iec61966-2-1',
                   '-movflags', '+faststart', str(target)]
        with Popen(command, stdin=PIPE) as encoder:
            for index in range(FRAMES):
                t = index / (FRAMES-1)
                settle = ease(.90, .965, t)
                frame = poster
                if settle < 1:
                    frame = render(background, t).resize(SIZE, Image.Resampling.LANCZOS)
                    if settle > 0:
                        frame = Image.blend(frame, poster, settle)
                encoder.stdin.write(frame.tobytes())
            encoder.stdin.close()
            if encoder.wait() != 0:
                raise RuntimeError(f'FFmpeg failed while encoding {name}')
        target.chmod(0o644)
        target.replace(art.OUT / f'{name}.mp4')
    finally:
        target.unlink(missing_ok=True)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('plate', nargs='?', choices=PLATE_NAMES)
    args = parser.parse_args()
    for name in [args.plate] if args.plate else PLATE_NAMES:
        encode(name)
