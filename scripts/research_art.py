"""Render the original research plates, model diagrams, and studio backplate with Pillow and NumPy."""
from importlib.util import find_spec
from pathlib import Path
from subprocess import run
import sys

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


def render_world_model(mode):
    """Use the local Blender Python, or the helper's offline uv environment."""
    script = Path(__file__).with_name("world_model_scene.py")
    python = [sys.executable] if find_spec("bpy") else ["uv", "run", "--offline", "--script"]
    run([*python, str(script), mode, "--out", str(OUT)], check=True)


def world():
    render_world_model("poster")
    # Later printed plates rely on the original seed sequence for their paper grain.
    RNG.standard_normal((H, W))


def manipulation():
    image = paper([238, 224, 197])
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
    image = paper([31, 45, 41])
    x, y = np.meshgrid(np.linspace(-2,2,73), np.linspace(-1.58,1.58,56), indexing='ij')
    z = np.zeros_like(x)
    for a,b,c,d in [(-.65,.44,1.42,.22),(.34,-.18,2.1,.18),(.87,.81,1.02,.13),(-1.32,-.55,.49,.16)]:
        z += c*np.exp(-((x-a)**2+(y-b)**2)/d)
    z += .045*np.cos(4*x+2*y)*np.sin(3*y)
    surface(image, np.stack([x,y,z], axis=-1),
            dict(scale=281,tilt=.54,spin=-.43,center=(831,679)),
            (42, 70, 58), (216, 229, 177), (100, 131, 96))
    save(image, "discovery.webp")


def model_diagrams():
    """Conceptual signal paths, a shared state space, and a motor trajectory."""
    for name in ["perception", "reasoning", "action"]:
        image = paper([32, 31, 28])
        draw = ImageDraw.Draw(image)
        for x in range(0, W, 55):
            for y in range(0, H, 55):
                draw.ellipse((x, y, x+3, y+3), fill="#444139")
        if name == "perception":
            for channel in range(5):
                x = np.linspace(80, 1580, 650)
                t = (x-80)/1500
                gain = np.cos(t*np.pi/2)**2
                wave = np.sin(2*np.pi*t*(5+channel)+channel)*np.cos(16*t)
                center = 490+(channel-2)*125*gain
                y = center+wave*(37+channel*5)*gain
                draw.line(list(zip(x,y)), fill=["#ff9a75","#d7b27f","#f1dbb7","#acb6a6","#ecceab"][channel], width=5)
                draw.ellipse((x[0]-7,y[0]-7,x[0]+7,y[0]+7), fill="#eff6ff")
            draw.ellipse((1559,469,1601,511), outline="#f4c5af", width=5)
        elif name == "reasoning":
            centers = np.array([[190,510],[455,355],[455,650],[750,200],[750,495],[750,765],
                                [1015,335],[1015,640],[1270,435],[1270,710],[1495,515]])
            edges = [(0,1),(0,2),(1,3),(1,4),(2,4),(2,5),(3,6),(4,6),(4,7),(5,7),(6,8),(7,8),(7,9),(8,10),(9,10)]
            path = [(0,2),(2,4),(4,6),(6,8),(8,10)]
            for edge in edges:
                a,b = centers[list(edge)]
                draw.line([tuple(a),tuple(b)], fill="#ff9870" if edge in path else "#736c5c", width=5 if edge in path else 3)
            for idx,(x,y) in enumerate(centers):
                draw.ellipse((x-19,y-19,x+19,y+19), fill="#292823", outline="#d9e4f5",width=4)
                if idx in (0,2,4,6,8,10): draw.ellipse((x-7,y-7,x+7,y+7),fill="#ffac88")
        else:
            for i in range(11):
                t = np.linspace(0, 1, 300)
                x = 120 + 1420*t
                y = 690 - 390*t + np.sin(t*np.pi*2.4)*100 + (i-5)*(15+np.sin(t*np.pi)*9)
                draw.line(list(zip(x,y)), fill="#ffa580" if i == 5 else "#a39e8a", width=6 if i == 5 else 2)
                if i == 5:
                    for idx in [0,60,125,205,299]:
                        px,py=x[idx],y[idx]
                        draw.ellipse((px-10,py-10,px+10,py+10),fill="#f5d0b4")
        save(image, name+".webp")


def darkroom():
    """A grainy studio sweep. The directional light stays behind the hand."""
    w, h = 1760, 960
    y, x = np.mgrid[0:h, 0:w]
    x, y = x / w, y / h
    # Light reflected from a narrow softbox behind the subject.
    diagonal = y - (1.20 - 1.04*x)
    softbox = np.exp(-((x-.76)/.32)**2 - (diagonal/.32)**2)
    floor = np.exp(-((x-.81)/.35)**2 - ((y-.65)/.34)**2)
    edge = np.exp(-((x-.85)/.47)**2 - ((diagonal+.16)/.10)**2)
    values = np.array([17,17,16]) + softbox[:,:,None]*[26,24,20]
    values += floor[:,:,None]*[39,19,8] + edge[:,:,None]*[6,5,4]
    values += RNG.normal(0,2.3,(h,w,1))
    frame = Image.fromarray(np.uint8(np.clip(values,0,255)))
    frame.save(OUT / "darkroom.webp", quality=84, method=6)


def essay_print():
    """Ink arcs and ripples for the founder's essay on scientific leaps."""
    image = paper([217, 102, 64])
    draw = ImageDraw.Draw(image)
    for i in range(57):
        t = np.linspace(-.09, 1.11, 400)
        x = W*(t+.065*np.sin(6*t+i*.008)) + i*1.2
        y = H*(.88-2.23*(t-.09)*(1.02-t)) + i*2.1*np.sin(5*t+.31)
        draw.line(list(zip(x,y)),fill=(77+i//3, 44+i//4, 30+i//5),width=2)
    for i in range(11):
        draw.ellipse((365-24*i,817-5*i,365+24*i,817+5*i),outline="#854f37",width=2)
    save(image, "essay-print.webp")


if __name__ == "__main__":
    world()
    manipulation()
    discovery()
    model_diagrams()
    darkroom()
    essay_print()
