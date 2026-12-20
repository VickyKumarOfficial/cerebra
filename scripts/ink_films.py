# /// script
# requires-python = ">=3.10"
# dependencies = ["opencv-python-headless==5.1.0.95", "numpy==2.5.5"]
# ///
"""Print the original 24 fps studio films as moving two-color engravings."""

import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

ART = Path(__file__).resolve().parents[1] / "public" / "art"
OUT = ART / "ink"
OUT.mkdir(exist_ok=True)
cv2.setNumThreads(2)


def engrave(frame, scene, lines):
    grey = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).astype("float32")
    blue, green, red = cv2.split(frame.astype("float32"))
    detail = cv2.GaussianBlur(grey, (0, 0), 1)
    # Fine contours with a second, coarser pass for reflected light.
    ink = np.maximum(cv2.GaussianBlur(grey, (0, 0), 4) - grey, 0) * 4
    ink += (
        cv2.magnitude(cv2.Sobel(detail, -1, 1, 0), cv2.Sobel(detail, -1, 0, 1)) * 0.72
    )
    tone = np.maximum(cv2.blur(grey, (63, 63)) - grey - 6, 0)
    if scene == "grasp-cycle":
        tone = np.maximum(tone, (146 - grey) * 0.6)
    ink += tone * lines
    if scene == "discovery":
        accent = (green - red - 29) * 9
    elif scene == "world-models":
        accent = (red - blue - 69) * 8
    else:
        accent = (red - green - 36) * 5
    tint = np.clip(accent, 0, 255)
    return (
        np.stack([255 - tint * 0.95 - ink, 255 - tint * 0.71 - ink, 255 - ink], axis=2)
        .clip(0, 255)
        .astype("uint8")
    )


def draw(scene):
    capture = cv2.VideoCapture(str(ART / (scene + ".mp4")))
    w, h = (
        int(capture.get(n))
        for n in [cv2.CAP_PROP_FRAME_WIDTH, cv2.CAP_PROP_FRAME_HEIGHT]
    )
    y, x = np.indices((h, w))
    lines = (1.1 + 1.8 * ((x + y) % 5 == 0) + 0.7 * ((x - y) % 7 == 0)).astype(
        "float32"
    )
    if "--preview" in sys.argv:
        Path(".qa").mkdir(exist_ok=True)
        for n in [0, 62, 104]:
            capture.set(cv2.CAP_PROP_POS_FRAMES, n)
            cv2.imwrite(
                f".qa/{scene}-{n:03}.jpg", engrave(capture.read()[1], scene, lines)
            )
        capture.release()
        return
    writer = subprocess.Popen(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "bgr24",
            "-s",
            f"{w}x{h}",
            "-r",
            "24",
            "-i",
            "-",
            "-an",
            "-c:v",
            "libx264",
            "-threads",
            "4",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            "25",
            "-preset",
            "medium",
            "-movflags",
            "+faststart",
            str(OUT / (scene + ".mp4")),
        ],
        stdin=subprocess.PIPE,
    )
    for n in range(int(capture.get(cv2.CAP_PROP_FRAME_COUNT))):
        ok, frame = capture.read()
        if not ok:
            raise RuntimeError(f"Cannot decode {scene} frame {n}")
        image = engrave(frame, scene, lines)
        if scene == "grasp-cycle" and n in (0, 67, 111):
            pose = {0: "reach", 67: "contact", 111: "action"}[n]
            for width, suffix in [(864, ""), (540, "-540")]:
                cv2.imwrite(
                    str(OUT / f"grasp-{pose}{suffix}.webp"),
                    cv2.resize(
                        image, (width, width * 2 // 3), interpolation=cv2.INTER_AREA
                    ),
                    [cv2.IMWRITE_WEBP_QUALITY, 86],
                )
        writer.stdin.write(image.tobytes())
    writer.stdin.close()
    if writer.wait():
        raise RuntimeError(scene)
    capture.release()


for name in ("grasp-cycle", "discovery", "manipulation", "world-models"):
    draw(name)
