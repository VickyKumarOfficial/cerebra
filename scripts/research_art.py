"""Render the three original conceptual research illustrations with Pillow and NumPy."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / "public" / "art"
W, H = 1680, 1020
RNG = np.random.default_rng(21)


def paper(base):
    noise = RNG.normal(0, 1.15, (H, W, 1))
    rgb = np.uint8(np.clip(np.array(base) + noise, 0, 255))
    return Image.fromarray(rgb)


def save(image, name):
    OUT.mkdir(exist_ok=True, parents=True)
    image.resize((840, 510), Image.Resampling.LANCZOS).save(OUT / name, quality=86, method=6)


def project(point, scale, tilt, spin, center):
    x, y, z = point
    x1 = x * np.cos(spin) - y * np.sin(spin)
    y1 = y * np.cos(spin) + x * np.sin(spin)
    vertical = z * np.cos(tilt) - y1 * np.sin(tilt)
    depth = z * np.sin(tilt) + y1 * np.cos(tilt)
    return (center[0] + scale*x1, center[1] - scale*vertical), depth


def surface(image, points, camera, shadow, light, edge, close=False):
    draw = ImageDraw.Draw(image)
    projection = [[project(point, **camera) for point in row] for row in points]
    faces = []
    rows, cols, _ = points.shape
    for i in range(rows if close else rows - 1):
        for j in range(cols if close else cols - 1):
            corners = [(i, j), ((i+1) % rows, j), ((i+1) % rows, (j+1) % cols), (i, (j+1) % cols)]
            polygon = [projection[a][b][0] for a, b in corners]
            depth = sum(projection[a][b][1] for a, b in corners)
            normal = np.cross(points[corners[1]] - points[i,j], points[corners[3]] - points[i,j])
            normal /= max(0.000001, np.linalg.norm(normal))
            shade = np.clip(.46 + normal @ np.array([-.3, -.42, .66]), 0, 1)
            color = tuple(np.uint8(np.array(shadow)*(1-shade) + np.array(light)*shade))
            faces.append((depth, polygon, color))
    for _, polygon, color in sorted(faces, key=lambda face: face[0]):
        draw.polygon(polygon, fill=color)
        draw.line([*polygon, polygon[0]], fill=edge, width=2)


def world():
    image = paper([210, 220, 239])
    u, v = np.meshgrid(np.linspace(0, 2*np.pi, 100, endpoint=False),
                       np.linspace(0, 2*np.pi, 38, endpoint=False), indexing='ij')
    rad = 1.30 + .12*np.cos(3*u) + (.41 + .13*np.cos(2*u)) * np.cos(v)
    points = np.stack([rad*np.cos(u), rad*np.sin(u), .51*np.sin(v) + .58*np.sin(2*u+.5)], axis=-1)
    surface(image, points, dict(scale=364, tilt=.52, spin=-.29, center=(850, 510)),
            (52, 73, 148), (197, 211, 247), (64, 85, 156), close=True)
    save(image, "world-models.webp")


def manipulation():
    image = paper([244, 222, 205])
    draw = ImageDraw.Draw(image)
    verts = np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
                      [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]], dtype=float)
    faces = [[0,1,2,3], [4,5,6,7], [0,1,5,4], [1,2,6,5], [2,3,7,6], [3,0,4,7]]
    for step in range(8):
        t = step/7
        center = (238+1130*t, 695-365*t-65*np.sin(t*np.pi))
        corners = [project(p, 92+51*t, .36 + .31*t, .08+1.1*t, center) for p in verts]
        for k, face in sorted(enumerate(faces), key=lambda pair: sum(corners[idx][1] for idx in pair[1])):
            polygon = [corners[idx][0] for idx in face]
            if step == 7:
                fill = ['#c05f3c','#ef9b6e','#df8153','#da7950','#b95835','#f0a078'][k]
                draw.polygon(polygon, fill=fill)
                for n in range(1, 17):
                    a, b, c, d = [np.array(p) for p in polygon]
                    f = n/17
                    draw.line([tuple(a*(1-f)+b*f), tuple(d*(1-f)+c*f)], fill='#cd7853', width=1)
            tint = tuple(np.uint8(np.array([221,179,154])*(1-t) + np.array([156,72,43])*t))
            draw.line([*polygon,polygon[0]], fill=tint, width=3 if step == 7 else 2)
    save(image, "manipulation.webp")


def discovery():
    image = paper([211, 229, 220])
    x, y = np.meshgrid(np.linspace(-2,2,73), np.linspace(-1.58,1.58,56), indexing='ij')
    z = np.zeros_like(x)
    for a,b,c,d in [(-.65,.44,1.42,.22),(.34,-.18,2.1,.18),(.87,.81,1.02,.13),(-1.32,-.55,.49,.16)]:
        z += c*np.exp(-((x-a)**2+(y-b)**2)/d)
    z += .045*np.cos(4*x+2*y)*np.sin(3*y)
    surface(image, np.stack([x,y,z], axis=-1),
            dict(scale=281,tilt=.54,spin=-.43,center=(831,679)),
            (44,102,90), (193,226,203), (76,132,113))
    save(image, "discovery.webp")


if __name__ == "__main__":
    world()
    manipulation()
    discovery()
