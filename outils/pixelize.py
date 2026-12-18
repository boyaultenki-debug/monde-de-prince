#!/usr/bin/env python3
"""
pixelize.py - transforme une planche d'images IA (fond uni) en vrais sprites pixel art.

Etape 1 : decouper la planche, enlever le fond, ramener a l'echelle native.
    python3 pixelize.py sheet sheet.png --out dossier --names a,b,c --ref width --size 64 --bg "#FF00FF"
      --ref width  : la taille de reference est la largeur mediane des sprites (ex: tuiles = 64)
      --ref height : la taille de reference est la hauteur mediane (ex: perso = 64)
      --size N     : taille native voulue pour cette reference
      --palette p.png : force les couleurs sur une palette (optionnel)

Etape 2 : construire une palette commune a partir de dossiers de sprites.
    python3 pixelize.py palette dossier1 dossier2 --colors 48 --out palette.png

Tous les sprites d'une meme planche gardent leurs tailles relatives (un seul facteur d'echelle).
"""
import argparse
import glob
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def auto_bg(rgb):
    corners = np.concatenate([rgb[:30, :30].reshape(-1, 3), rgb[:30, -30:].reshape(-1, 3)])
    return tuple(int(v) for v in np.median(corners, axis=0))


def find_sprites(rgb, bg, thr, gap):
    diff = np.abs(rgb.astype(int) - np.array(bg)).sum(axis=2)
    mask = diff > thr
    lab, _ = ndi.label(ndi.binary_dilation(mask, iterations=gap))
    boxes = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        part = mask[sl] & (lab[sl] == i)
        if part.sum() < 400:
            continue
        ys, xs = np.where(part)
        boxes.append((xs.min() + sl[1].start, ys.min() + sl[0].start,
                      xs.max() + sl[1].start + 1, ys.max() + sl[0].start + 1))
    if not boxes:
        return mask, []
    med_h = float(np.median([b[3] - b[1] for b in boxes]))
    boxes.sort(key=lambda b: (b[1] + b[3]) / 2)
    rows, cur = [], [boxes[0]]
    for b in boxes[1:]:
        if abs((b[1] + b[3]) / 2 - np.mean([(c[1] + c[3]) / 2 for c in cur])) < med_h * 0.5:
            cur.append(b)
        else:
            rows.append(cur)
            cur = [b]
    rows.append(cur)
    ordered = []
    for r in rows:
        ordered.extend(sorted(r, key=lambda b: b[0]))
    return mask, ordered


def palette_image(path):
    pal = Image.open(path).convert("RGB")
    cols = list(dict.fromkeys(list(pal.getdata())))[:256]
    flat = [c for col in cols for c in col]
    flat += [0] * (768 - len(flat))
    p = Image.new("P", (1, 1))
    p.putpalette(flat)
    return p


def cmd_sheet(a):
    img = np.asarray(Image.open(a.sheet).convert("RGB"))
    bg = hex2rgb(a.bg) if a.bg else auto_bg(img)
    mask, boxes = find_sprites(img, bg, a.thr, a.gap)
    if not boxes:
        sys.exit("Aucun sprite trouve : verifie la couleur de fond (--bg).")
    dims = [(b[2] - b[0]) if a.ref == "width" else (b[3] - b[1]) for b in boxes]
    scale = a.size / float(np.median(dims))
    names = a.names.split(",") if a.names else []
    pal = palette_image(a.palette) if a.palette else None
    outline = np.array(hex2rgb(a.outline), dtype="uint8")
    os.makedirs(a.out, exist_ok=True)
    print("%d sprites, facteur d'echelle %.4f (1 pixel natif = %.2f px de la planche)" % (len(boxes), scale, 1 / scale))
    for i, (x0, y0, x1, y1) in enumerate(boxes):
        m = ndi.binary_fill_holes(mask[y0:y1, x0:x1])
        crop = img[y0:y1, x0:x1].copy()
        crop[~m] = outline
        w = max(1, round((x1 - x0) * scale))
        h = max(1, round((y1 - y0) * scale))
        sm = Image.fromarray(crop).resize((w, h), Image.BOX)
        al = Image.fromarray((m * 255).astype("uint8")).resize((w, h), Image.BOX).point(lambda v: 255 if v > 140 else 0)
        if pal is not None:
            sm = sm.quantize(palette=pal, dither=Image.NONE).convert("RGB")
        out = sm.convert("RGBA")
        out.putalpha(al)
        name = names[i] if i < len(names) else "%s_%02d" % (os.path.splitext(os.path.basename(a.sheet))[0], i + 1)
        out.save(os.path.join(a.out, name + ".png"))
        print(" ", name, out.size)


def cmd_palette(a):
    px = []
    for d in a.dirs:
        for f in glob.glob(os.path.join(d, "*.png")):
            arr = np.asarray(Image.open(f).convert("RGBA"))
            px.append(arr[arr[:, :, 3] > 0][:, :3])
    px = np.concatenate(px)
    q = Image.fromarray(px.reshape(-1, 1, 3).astype("uint8")).quantize(colors=a.colors, method=Image.MEDIANCUT, dither=Image.NONE)
    cols = q.getpalette()[:a.colors * 3]
    cols = [tuple(cols[i:i + 3]) for i in range(0, len(cols), 3)]
    sw = Image.new("RGB", (len(cols), 1))
    sw.putdata(cols)
    sw.save(a.out)
    with open(os.path.splitext(a.out)[0] + ".txt", "w") as f:
        f.write("\n".join("#%02x%02x%02x" % c for c in cols) + "\n")
    print(len(cols), "couleurs ->", a.out)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = p.add_subparsers(dest="cmd", required=True)
    s = sp.add_parser("sheet")
    s.add_argument("sheet")
    s.add_argument("--out", required=True)
    s.add_argument("--names")
    s.add_argument("--ref", choices=["width", "height"], required=True)
    s.add_argument("--size", type=float, required=True)
    s.add_argument("--bg")
    s.add_argument("--palette")
    s.add_argument("--thr", type=int, default=70)
    s.add_argument("--gap", type=int, default=5)
    s.add_argument("--outline", default="#18141a")
    s.set_defaults(fn=cmd_sheet)
    q = sp.add_parser("palette")
    q.add_argument("dirs", nargs="+")
    q.add_argument("--colors", type=int, default=48)
    q.add_argument("--out", default="palette.png")
    q.set_defaults(fn=cmd_palette)
    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
