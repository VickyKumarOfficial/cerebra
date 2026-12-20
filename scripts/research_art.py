"""Render the research posters and regenerate the printed site artwork."""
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


SCENES = {
    "world-models": "world_model_scene.py",
    "manipulation": "manipulation_scene.py",
    "discovery": "crystal_study.py",
}


def render_scene(name, mode):
    script = Path(__file__).with_name(SCENES[name])
    python = [sys.executable] if find_spec("bpy") else ["uv", "run", "--script"]
    run([*python, str(script), mode, "--out", str(OUT)], check=True)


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
    for scene in SCENES:
        render_scene(scene, "poster")
        # Preserve the original grain sequence used by the printed diagrams.
        RNG.standard_normal((H, W))
    model_diagrams()
    darkroom()
    essay_print()
