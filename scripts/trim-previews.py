#!/usr/bin/env python3
"""
Turns raw recordings from scripts/capture-previews.js into the hover clips the site ships:
cuts the blank start, keeps 5.5 seconds and re-encodes to VP9 under about 330 KB.

Usage: python3 scripts/trim-previews.py <folder with media-<id>.webm files>
Needs ffmpeg with libvpx-vp9.
"""
import glob
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'previews')
FPS = 25
# The 3D version of Touge loads a moment after the page does.
LATEST_START = {'neon-drift-3d': 1.3}


def blank(frame):
    mean = sum(frame) / len(frame)
    return mean > 235 or sum(abs(v - mean) for v in frame) / len(frame) < 3


def trim(path):
    game = os.path.basename(path)[len('media-'):-len('.webm')]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-t', '3', '-vf', 'scale=32:24,format=gray', '-f', 'rawvideo', '-'],
                         capture_output=True, check=True).stdout
    frames = [raw[i:i + 768] for i in range(0, len(raw) - 767, 768)]
    last_blank = max([i for i, f in enumerate(frames) if blank(f)], default=-1)
    start = max((last_blank + 4) / FPS, LATEST_START.get(game, 0))
    out = os.path.join(OUT, f'{game}.webm')
    for crf in (33, 38, 43, 48):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(start), '-i', path, '-t', '5.5', '-an', '-r', str(FPS),
                        '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', str(crf), '-row-mt', '1', '-cpu-used', '2', '-g', '50',
                        '-pix_fmt', 'yuv420p', out], check=True)
        if os.path.getsize(out) < 330000:
            break
    return game, round(start, 2), crf, os.path.getsize(out)


if __name__ == '__main__':
    with ThreadPoolExecutor(4) as pool:
        for row in pool.map(trim, sorted(glob.glob(os.path.join(sys.argv[1], 'media-*.webm')))):
            print(*row)
