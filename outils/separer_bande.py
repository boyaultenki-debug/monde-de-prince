#!/usr/bin/env python3
"""
separer_bande.py : coupe une image qui contient N objets cote a cote (ex : une bande de tuiles
qui se touchaient sur la planche) en N fichiers.

  python3 outils/separer_bande.py "pack pixel/p6_sols_eau_livraison/s001.png" 13

Ecrit s001_01.png ... s001_13.png a cote du fichier d'origine (qui est garde).
Les coupes sont placees aux colonnes les plus "creuses" (le moins de pixels opaques),
pres des positions regulieres k * largeur / N. Chaque morceau est recadre sur ses pixels.
"""
import os, sys
import numpy as np
from PIL import Image


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    path, n = sys.argv[1], int(sys.argv[2])
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im)[..., 3] > 20
    w = a.shape[1]
    col = a.sum(0).astype(float)
    cuts = [0]
    step = w / n
    for k in range(1, n):
        c = int(round(k * step))
        lo, hi = max(cuts[-1] + 1, int(c - step * 0.3)), min(w - 1, int(c + step * 0.3))
        # colonne la plus creuse ; a egalite, la plus proche de la position reguliere
        best = min(range(lo, hi + 1), key=lambda x: (col[x], abs(x - c)))
        cuts.append(best)
    cuts.append(w)
    base = os.path.splitext(path)[0]
    for k in range(n):
        x0, x1 = cuts[k], cuts[k + 1]
        part = np.asarray(im)[:, x0:x1].copy()
        m = part[..., 3] > 20
        if not m.any():
            print("morceau %d vide" % (k + 1))
            continue
        ys, xs = np.where(m)
        part = part[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        out = "%s_%02d.png" % (base, k + 1)
        Image.fromarray(part).save(out)
        print("%s  %dx%d" % (os.path.basename(out), part.shape[1], part.shape[0]))


if __name__ == "__main__":
    main()
