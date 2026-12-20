"""Draw the original leaping fish for the founder's digital essay cover."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SIZE = (880, 500)
SCALE = 2
image = Image.new("RGBA", (SIZE[0] * SCALE, SIZE[1] * SCALE))
draw = ImageDraw.Draw(image)
ink = (58, 35, 29, 255)


def line(points, width=1.2):
    draw.line([tuple(np.rint(np.asarray(p) * SCALE).astype(int)) for p in points],
              fill=ink, width=max(1, round(width * SCALE)), joint="curve")


def curve(a, b, c, d):
    t = np.linspace(0, 1, 54)[:, None]
    a, b, c, d = map(np.asarray, (a, b, c, d))
    return (1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t*t*c + t**3*d


def center(t):
    return np.array([190 + 563*t, 360 - 232*t - 37*np.sin(t*np.pi)])


def flank(t, height):
    t = np.clip(t, 0, 1)
    slope = (-232 - 37*np.pi*np.cos(t*np.pi)) / 563
    normal = np.array([-slope, 1]) / np.hypot(slope, 1)
    thickness = 30*(1-t)**2 + 88*np.sin(np.pi*t)**.78 * (.42 + .84*t)
    return center(t) + height * thickness * normal


def fin(start, end, tips, rays):
    upper = curve(*tips)
    line(upper, 2.2)
    a, b = np.array(start), np.array(end)
    for f in np.linspace(0, 1, rays):
        root = (1-f)*a + f*b
        tip = upper[round(f*(len(upper)-1))]
        v = tip-root
        line(curve(root, root+.36*v+[-5, 8], tip-.2*v+[-2, 5], tip), 1.6)
        if .12 < f < .92:
            line(curve(root+.45*v, root+.68*v, tip-.14*v+[1.8, 1.4], tip+[2, 0]), .7)


# Forked tail and translucent ray fins. Draw these behind the body.
fin(flank(.015, -.78), center(0), [(72, 268), (87, 283), (81, 322), (102, 365)], 18)
fin(center(0), flank(.016, .8), [(102, 365), (79, 403), (62, 431), (42, 448)], 18)
line(curve(flank(.015, -.78), (142, 341), (101, 304), (72, 268)), 2)
line(curve(flank(.016, .8), (124, 387), (73, 443), (42, 448)), 2)
fin(flank(.31, -.9), flank(.63, -.9), [(335, 225), (379, 221), (399, 162), (440, 148)], 27)
fin(flank(.31, .91), flank(.46, .91), [(329, 385), (353, 380), (383, 346), (398, 333)], 18)
fin(flank(.53, .90), flank(.65, .90), [(461, 331), (476, 322), (495, 290), (522, 275)], 16)

ts = np.linspace(0, 1, 160)
outline = [flank(t, -1) for t in ts] + [flank(t, 1) for t in ts[::-1]]
# A knockout mask keeps fin rays from crossing into the flank.
draw.polygon([tuple(p*SCALE) for p in outline], fill=(0, 0, 0, 0))
line(outline + [outline[0]], 2.7)
for t in np.linspace(.008, .77, 64):
    for j, h in enumerate(np.linspace(-.92, .91, 19)):
        x = t + .0065*(j%2)
        a, b = flank(x, h-.044), flank(x, h+.044)
        bulge = flank(x - .011, h)
        line(curve(a, bulge + [0, -1.5], bulge + [0, 1.5], b),
             1.6 if h < -.25 else 1)
for h in [-.96, -.91, -.84, -.73, -.62, .86, .93, .98]:
    line([flank(t, h+.01*np.sin(30*t)) for t in np.linspace(.012, .9, 100)], .8)
line([flank(t, -.10+.11*np.sin(8*t)) for t in np.linspace(.015, .77, 125)], 2)

# Gill plate, jaw, and iris give the silhouette a specific head.
for shift in [0, .011, .024]:
    line(curve(flank(.82+shift, -.86), flank(.74+shift, -.46),
               flank(.74+shift, .52), flank(.84+shift, .78)), 1.5)
eye = flank(.903, -.36)
for r in [10.5, 8, 4.6]:
    x, y = eye*SCALE
    draw.ellipse([x-r*SCALE, y-r*SCALE, x+r*SCALE, y+r*SCALE],
                 fill=ink if r < 5 else None, outline=ink, width=3)
line(curve(flank(.906,.40), flank(.94,.44), flank(.966,.29), center(1)), 2)
for j in range(8):
    t = .81+j*.008
    line(curve(flank(t,.2), flank(t-.006,.40), flank(t+.018,.58), flank(t+.03,.62)), .85)
fin(flank(.735, .23), flank(.79, .47), [(516, 285), (542, 285), (566, 261), (601, 245)], 18)

# Fragments of the waterline connect the fish to its leap.
for i, (x, y, r) in enumerate([(113,462,54), (112,467,86), (118,474,112)]):
    points = [(x+r*np.cos(a), y+4.1*np.sin(a)) for a in np.linspace(-2.65, 1.8, 78)]
    line(points, 1.5 if i==1 else 1)
for x, y, r in [(79, 404, 2), (122, 418, 2.3), (61, 424, 1.4), (150, 400, 1.6)]:
    draw.ellipse(tuple(v*SCALE for v in (x-r, y-2*r, x+r, y+2*r)), fill=ink)

out = Path(__file__).resolve().parents[1] / 'public/art/leaping-fish.webp'
image.resize(SIZE, Image.Resampling.LANCZOS).save(out, lossless=True, method=6)

# Tileable neutral paper grain for the light table, tabletop and book jacket.
rng = np.random.default_rng(47)
grain = rng.normal(221, 10, (384, 384))
warp = np.sin(np.arange(384)*np.pi/2)[:, None]*3.4
weft = np.cos(np.arange(384)*np.pi)[None, :]*3.6
stock = np.clip(grain + warp + weft, 0, 255).astype('uint8')
Image.fromarray(stock).save(out.with_name('print-stock.webp'), quality=78, method=6)
