#!/usr/bin/env python3
"""Build FORM's exercise media from a local checkout of RepDB's free tier.

For every exercise: remove the flat studio background (kept as a soft neutral ground shadow), crop both
poses with one shared square so they stay registered, and write a full image per pose plus one thumbnail.
Output names are the source exercise ids, so an image can never be attached to a different exercise.

usage: build-media.py <repdb checkout> <output dir> <sources file> [id ...]
"""
import hashlib, json, os, sys
import cv2
import numpy as np

FULL, THUMB, PAD = 480, 144, 0.045


def background(img):
    """Fit a colour plane to the light pixels on the image border."""
    h, w = img.shape[:2]
    ring = np.zeros((h, w), bool)
    ring[:8], ring[-8:], ring[:, :8], ring[:, -8:] = True, True, True, True
    ys, xs = np.nonzero(ring)
    px = img[ys, xs].astype(np.float32)
    ref = np.median(px[px.sum(1) >= np.percentile(px.sum(1), 40)], axis=0)
    keep = np.abs(px - ref).max(1) < 14
    if keep.sum() < 200:
        keep = np.abs(px - ref).max(1) < 30
    a = np.c_[xs[keep] / w, ys[keep] / h, np.ones(keep.sum())].astype(np.float32)
    coef, *_ = np.linalg.lstsq(a, px[keep], rcond=None)
    gx, gy = np.meshgrid(np.arange(w) / w, np.arange(h) / h)
    return np.clip(gx[..., None] * coef[0] + gy[..., None] * coef[1] + coef[2], 0, 255).astype(np.float32)


def mat(mask, diff):
    """A mat is drawn with an outline and has straight sides. A shadow fades into open floor, whatever its shape."""
    ring = cv2.dilate(mask.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~mask
    if (ring & (diff < 16)).sum() > .3 * ring.sum():
        return False
    hull = cv2.convexHull(np.concatenate(cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]))
    low = min(cv2.minAreaRect(hull)[1])
    return low > 4 and len(cv2.approxPolyDP(hull, .085 * low, True)) <= 5


def cutout(path):
    img = cv2.imread(path, cv2.IMREAD_COLOR)
    h, w = img.shape[:2]
    f = img.astype(np.float32)
    bg = background(img)
    diff = np.abs(f - bg).max(2)

    # Ground shadow: a bluish, slightly darker version of the background, never the neutral grey equipment.
    ratio = f / np.maximum(bg, 1)
    b, g, r = ratio[..., 0], ratio[..., 1], ratio[..., 2]
    mean = ratio.mean(2)
    tinted = ((mean > .735) & (b - r > .02)) | ((b - r > .1) & (mean > .5))
    shadow = (tinted & (r > .4) & (r < .965) & (b < 1.02) & (b - r < .44) & (diff >= 7)).astype(np.uint8)
    shadow[: int(h * .45)] = 0
    shadow = cv2.morphologyEx(shadow, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, stat, _ = cv2.connectedComponentsWithStats(shadow, connectivity=4)
    big = stat[:, cv2.CC_STAT_AREA] >= 260
    big[0] = False
    # Grow each confident region through pixels on the line between the background and that region's own colour.
    # Neutral grey equipment sits well off the line, so benches and frames are never swallowed.
    drop, grown = bg - f, np.zeros((h, w), bool)
    for i in np.flatnonzero(big):
        region = lab == i
        axis = np.median(drop[region], axis=0)
        size = float(np.linalg.norm(axis)) or 1.0
        along = (drop * (axis / size)).sum(2)
        off = np.linalg.norm(drop - along[..., None] * (axis / size), axis=2)
        weak = ((along > 3) & (along < size * 1.3) & (off < 9) & (mean > min(.72, float(np.median(mean[region])) - .06))).astype(np.uint8)
        weak[: int(h * .45)] = 0
        m, wl, ws, _ = cv2.connectedComponentsWithStats(weak, connectivity=4)
        sure = np.bincount(wl[region & (off < 12)], minlength=m)
        ok = (sure > 120) & (sure > .3 * ws[:, cv2.CC_STAT_AREA])
        ok[0] = False
        grown |= ok[wl] | (region & (off < 12))
    # Anything that runs up to the cut-off line is a mat or wall, not a shadow on the floor.
    n, lab, stat, _ = cv2.connectedComponentsWithStats(grown.astype(np.uint8), connectivity=4)
    tall = np.isin(np.arange(n), np.unique(lab[int(h * .45)]))
    tall[0] = False
    for i in range(1, n):
        if not tall[i] and stat[i, cv2.CC_STAT_AREA] > 6000:
            tall[i] = mat(lab == i, diff)
    shadow = grown & ~tall[lab]

    # Background: light pixels connected to the border, plus enclosed gaps (between arms, frames and cables).
    cand = ((diff < 9) & ~shadow).astype(np.uint8)
    n, lab, stat, _ = cv2.connectedComponentsWithStats(cand, connectivity=4)
    keep = np.zeros(n, bool)
    edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    keep[edge] = True
    keep[stat[:, cv2.CC_STAT_AREA] >= 24] = True
    keep[0] = False
    empty = keep[lab]

    alpha = np.ones((h, w), np.float32)
    alpha[empty] = 0
    # Anti-aliased rim: recover coverage and true colour of pixels that mix line art with background.
    near = cv2.dilate((empty | shadow).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1).astype(bool)
    rim = near & ~empty & ~shadow
    reach = cv2.dilate(np.where(shadow, 0, diff).astype(np.float32), np.ones((5, 5), np.uint8))
    cover = np.clip(diff / np.maximum(np.minimum(reach, 190), 40), 0, 1)
    alpha[rim] = cover[rim]
    # Pixels between shadow and background belong to the shadow's soft edge, not to the figure.
    by_shadow = cv2.dilate(shadow.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    soft = by_shadow & ~empty & ~shadow & (diff < 34) & (b - r > -.02)
    out = f.copy()
    a = np.maximum(alpha, .05)[..., None]
    out[rim] = np.clip((f - (1 - a) * bg) / a, 0, 255)[rim]
    # Shadow becomes translucent ink so it works on any surface colour.
    # Residue almost as light as the background and tinted like it is the faint outer part of a shadow.
    pale = (diff < 34) & (b - r > .012) & ~empty
    pale[: int(h * .45)] = False
    ground = shadow | soft | pale
    alpha[ground] = np.clip((1 - ratio.mean(2)) * .85, 0, .4)[ground]
    out[ground] = (34, 26, 22)
    # Shadow the colour test missed: a light, plain patch on the floor that borders open ground instead of line art.
    # White shoes are lighter than the background and mats have straight corners, so neither qualifies.
    hsv = cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV)
    light = (alpha > .55) & ~ground & (hsv[..., 2] > 140) & (hsv[..., 1] < 62) & (mean > .6) & (mean < .95) & (b - r > -.04)
    light[: int(h * .45)] = False
    n, lab, stat, _ = cv2.connectedComponentsWithStats(light.astype(np.uint8), connectivity=4)
    if n > 1:
        four = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], np.uint8)
        rimmed = light & cv2.dilate((~light).astype(np.uint8), four).astype(bool)
        open_side = light & cv2.dilate((ground | (empty & (alpha == 0))).astype(np.uint8), four).astype(bool)
        edge, free = np.bincount(lab[rimmed], minlength=n), np.bincount(lab[open_side], minlength=n)
        tint = np.bincount(lab[light], (b - r)[light], minlength=n) / np.maximum(stat[:, cv2.CC_STAT_AREA], 1)
        # Mostly open ground around it, or clearly the blue of a floor shadow. Shoe soles and bench legs are neither.
        stray = (stat[:, cv2.CC_STAT_AREA] >= 12) & ((free > .62 * np.maximum(edge, 1)) | ((free > .34 * np.maximum(edge, 1)) & (tint > .05)))
        stray[0] = False
        for i in np.flatnonzero(stray & (stat[:, cv2.CC_STAT_AREA] > 2500)):
            stray[i] = not mat(lab == i, diff)
        patch = stray[lab]
        ground = ground | patch
        alpha[patch] = np.clip((1 - ratio.mean(2)) * .85, .06, .4)[patch]
        out[patch] = (34, 26, 22)
    # Drop isolated specks left by compression noise; real line art is always part of something larger.
    n, lab, stat, _ = cv2.connectedComponentsWithStats(((alpha > .2) & ~ground).astype(np.uint8), connectivity=8)
    small = stat[:, cv2.CC_STAT_AREA] < 36
    # A few sources carry a small sparkle in the empty lower right corner. It belongs to the background.
    small |= (stat[:, cv2.CC_STAT_AREA] < 900) & (stat[:, cv2.CC_STAT_LEFT] > .8 * w) & (stat[:, cv2.CC_STAT_TOP] > .86 * h) & (stat[:, cv2.CC_STAT_WIDTH] < 48)
    small[0] = False
    alpha[small[lab]] = 0
    rgba = np.dstack([out, alpha * 255]).round().astype(np.uint8)
    rgba[rgba[..., 3] == 0] = 0
    return rgba


def square(images):
    """One square crop shared by every pose of an exercise."""
    boxes = []
    for im in images:
        ys, xs = np.nonzero(im[..., 3] > 26)
        boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    b = np.array(boxes)
    x0, y0, x1, y1 = b[:, 0].min(), b[:, 1].min(), b[:, 2].max(), b[:, 3].max()
    side = int(max(x1 - x0, y1 - y0) * (1 + 2 * PAD))
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return int(round(cx - side / 2)), int(round(cy - side / 2)), side


def crop(im, box, size):
    x, y, side = box
    h, w = im.shape[:2]
    canvas = np.zeros((side, side, 4), np.uint8)
    sx0, sy0, sx1, sy1 = max(0, x), max(0, y), min(w, x + side), min(h, y + side)
    canvas[sy0 - y:sy1 - y, sx0 - x:sx1 - x] = im[sy0:sy1, sx0:sx1]
    pre = canvas.astype(np.float32)
    pre[..., :3] *= pre[..., 3:] / 255
    pre = cv2.resize(pre, (size, size), interpolation=cv2.INTER_AREA if side >= size else cv2.INTER_CUBIC)
    al = np.clip(pre[..., 3:], 0, 255)
    rgb = np.where(al > 0, pre[..., :3] * 255 / np.maximum(al, 1), 0)
    return np.dstack([np.clip(rgb, 0, 255), al]).round().astype(np.uint8)


def main():
    src, out, record, only = sys.argv[1], sys.argv[2], sys.argv[3], set(sys.argv[4:])
    data = json.load(open(os.path.join(src, 'exercises.json')))['exercises']
    withheld = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'withheld.json')))
    os.makedirs(os.path.join(out, 'full'), exist_ok=True)
    os.makedirs(os.path.join(out, 'thumb'), exist_ok=True)
    manifest = {}
    for e in data:
        if e['id'] in withheld or (only and e['id'] not in only):
            continue
        flat = e['images']['flat']
        poses = [flat[k] for k in (('start', 'peak') if 'start' in flat else ('main',)) if k in flat]
        cuts = [cutout(os.path.join(src, p)) for p in poses]
        box = square(cuts)
        files = []
        for suffix, im in zip('ab', cuts):
            name = f"full/{e['id']}-{suffix}.webp"
            cv2.imwrite(os.path.join(out, name), crop(im, box, FULL), [int(cv2.IMWRITE_WEBP_QUALITY), 76])
            files.append(name)
        key = cuts[-1]
        cv2.imwrite(os.path.join(out, f"thumb/{e['id']}.webp"), crop(key, square([key]), THUMB), [cv2.IMWRITE_WEBP_QUALITY, 80])
        manifest[e['id']] = {'source': poses, 'sourceSha': [hashlib.sha256(open(os.path.join(src, p), 'rb').read()).hexdigest()[:16] for p in poses], 'files': files}
    if not only:
        json.dump(manifest, open(record, 'w'), indent=0, sort_keys=True)
    print(len(manifest), 'exercises written to', out)


if __name__ == '__main__':
    main()
