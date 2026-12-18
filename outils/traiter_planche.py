#!/usr/bin/env python3
"""
traiter_planche.py : transforme UNE planche ChatGPT (fond magenta) en sprites pixel-art propres.

  python3 outils/traiter_planche.py planche.png --out "pack pixel/p5_xxx" [--names noms.txt]

Ce que le script fait tout seul :
  1. retire le fond magenta, les traits de separation et les etiquettes texte de la planche
  2. trouve le perso de reference (gris, capuche) -> calcule l'echelle pour qu'il fasse 64 px de haut
  3. EFFACE le perso de reference meme s'il touche un batiment (template matching)
  4. decoupe chaque objet, le reduit a l'echelle commune, force la palette globale (palette_v2)
  5. nomme les fichiers avec ta liste (--names, un nom par ligne, ordre de lecture) sinon s001, s002...
  6. ecrit catalogue.png (numerote) + index.csv (nom, taille, position)

Options :
  --ref auto | wmin,wmax,hmin,hmax[,ymin,ymax]   perso de reference (auto par defaut)
  --keepref        garde les persos (planches de persos/animations, pas de perso de reference a effacer)
  --no-erase       ne cherche pas a effacer le perso de reference
  --fit N          reduit chaque sprite pour qu'il tienne dans N x N (icones : --fit 32)
  --palette P.png  palette a utiliser (defaut outils/palette_v2.png), 'none' pour ne pas quantifier
  --min-area N     ignore les taches plus petites que N pixels (defaut 120 ; baisse a 25 pour les planches d'effets)
  --rowgap N       ecart vertical (px) pour regrouper en lignes (defaut 45)
"""
import argparse, os, re, sys, csv
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
OUTLINE = np.array([0x18, 0x14, 0x1a], dtype="uint8")

def palette_image(path):
    pal = Image.open(path).convert("RGB")
    cols = list(dict.fromkeys(pal.convert('RGB').tobytes()[i:i+3] for i in range(0,len(pal.convert('RGB').tobytes()),3)))[:256]
    flat = [v for col in cols for v in col] + [0] * (768 - 3 * len(cols))
    p = Image.new("P", (1, 1)); p.putpalette(flat); return p

LAB = None
def components(mask, white, it=2, minpix=25):
    global LAB
    lab, _ = ndi.label(ndi.binary_dilation(mask, iterations=it)); LAB = lab
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        part = mask[sl] & (lab[sl] == i)
        if part.sum() < minpix: continue
        ys, xs = np.where(part)
        x0, y0 = xs.min() + sl[1].start, ys.min() + sl[0].start
        x1, y1 = xs.max() + sl[1].start + 1, ys.max() + sl[0].start + 1
        wf = white[y0:y1, x0:x1][part[ys.min():ys.max()+1, xs.min():xs.max()+1]].mean()
        out.append((x0, y0, x1, y1, int(part.sum()), float(wf), i))
    return out

def auto_ref(boxes):
    c = [(b[2]-b[0]+4, b[3]-b[1]+4, b) for b in boxes if 40 <= b[3]-b[1]+4 <= 115 and 1.6 <= (b[3]-b[1]+4)/(b[2]-b[0]+4) <= 2.7]
    best = []
    for w, h, _ in c:
        grp = [x for x in c if abs(x[0]-w) <= 3 and abs(x[1]-h) <= 3]
        if len(grp) > len(best): best = grp
    return [g[2] for g in best] if len(best) >= 3 else []

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src"); ap.add_argument("--out", required=True)
    ap.add_argument("--ref", default="auto"); ap.add_argument("--keepref", action="store_true")
    ap.add_argument("--no-erase", action="store_true"); ap.add_argument("--names")
    ap.add_argument("--fit", type=int, default=0); ap.add_argument("--min-area", type=int, default=120); ap.add_argument("--rowgap", type=int, default=45)
    ap.add_argument("--palette", default=os.path.join(HERE, "palette_v2.png"))
    a = ap.parse_args()

    img = np.asarray(Image.open(a.src).convert("RGB")); ii = img.astype(int)
    magm = (ii[..., 0] > 200) & (ii[..., 2] > 200) & (ii[..., 1] < 40)
    if magm.sum() < 1000: sys.exit("Fond magenta (#FF00FF) introuvable : la planche doit avoir ce fond.")
    bg = np.median(ii[magm], axis=0)
    mask = np.abs(ii - bg).sum(2) > 110
    white = ((ii.min(2) > 205) & ((ii.max(2) - ii.min(2)) < 45)) | ((ii[..., 0] > 215) & (ii[..., 2] > 215) & (ii[..., 1] > 40))
    # traits de separation (lignes claires longues)
    div = ndi.binary_dilation(ndi.binary_opening(white, structure=np.ones((1, 70))) | ndi.binary_opening(white, structure=np.ones((70, 1))), iterations=2)
    mask &= ~div

    boxes = components(mask, white)
    boxes = [b for b in boxes if not ((b[3]-b[1]) <= 18 and b[5] > 0.35) and not (b[4] < 70 and (b[3]-b[1]) < 16)]

    # perso de reference
    if a.ref == "auto": refs = auto_ref(boxes)
    else:
        r = [float(v) for v in a.ref.split(",")]
        refs = [b for b in boxes if r[0] <= b[2]-b[0]+4 <= r[1] and r[2] <= b[3]-b[1]+4 <= r[3] and (len(r) < 6 or r[4] <= b[1] <= r[5])]
    if not refs: sys.exit("Perso de reference introuvable : ajoute-le dans la planche ou donne --ref wmin,wmax,hmin,hmax")
    hh = float(np.median([b[3]-b[1] for b in refs])); scale = 64.0 / hh
    print("perso de reference: %d trouves, hauteur %.0f px -> echelle %.3f" % (len(refs), hh, scale))

    # effacer le perso de reference (meme colle a un batiment)
    n_erased = 0
    if not a.keepref and not a.no_erase:
        iso = sorted(refs, key=lambda b: abs((b[3]-b[1]) - hh))[0]
        x0, y0, x1, y1 = iso[:4]
        T = img[y0:y1, x0:x1]; Tm = (mask[y0:y1, x0:x1]).astype("uint8") * 255
        Tm3 = cv2.merge([Tm, Tm, Tm])
        res = cv2.matchTemplate(img, T, cv2.TM_SQDIFF_NORMED, mask=Tm3)
        res = np.nan_to_num(res, nan=1.0, posinf=1.0)
        found = []
        for y, x in zip(*np.where(res < 0.27)):
            if all(abs(x-fx) > 10 or abs(y-fy) > 10 for fx, fy, _ in found): found.append((x, y, res[y, x]))
            else:
                for k, (fx, fy, s) in enumerate(found):
                    if abs(x-fx) <= 10 and abs(y-fy) <= 10 and res[y, x] < s: found[k] = (x, y, res[y, x])
        th, tw = T.shape[:2]
        for fx, fy, _ in found:
            reg = img[fy:fy+th, fx:fx+tw].astype(int); tt = T.astype(int)
            same = (np.abs(reg - tt).sum(2) < 230) & (ndi.binary_dilation(Tm > 0, iterations=1))
            mask[fy:fy+th, fx:fx+tw] &= ~same; n_erased += 1
        print("perso de reference efface: %d fois" % n_erased)
        boxes = components(mask, white)
        boxes = [b for b in boxes if not ((b[3]-b[1]) <= 18 and b[5] > 0.35) and not (b[4] < 70 and (b[3]-b[1]) < 16)]
    boxes = [b for b in boxes if b[4] >= a.min_area]
    sp = boxes if (a.keepref or n_erased) else [b for b in boxes if b not in refs]
    if not sp: sys.exit("Aucun sprite.")
    sp = sorted(sp, key=lambda b: (b[1]+b[3])/2)
    rows, cur = [], [sp[0]]
    for b in sp[1:]:
        if (b[1]+b[3])/2 - np.mean([(c[1]+c[3])/2 for c in cur]) < a.rowgap: cur.append(b)
        else: rows.append(cur); cur = [b]
    rows.append(cur)
    ordered = [b for r in rows for b in sorted(r, key=lambda b: b[0])]

    names = []
    if a.names:
        for l in open(a.names, encoding="utf-8"):
            l = re.sub(r"^\s*\d+\s*[\.\)\-:]\s*", "", l.strip())
            l = re.sub(r"[^\w\-\.]+", "_", l, flags=re.U).strip("_")
            if l: names.append(l)
        if len(names) != len(ordered):
            print("ATTENTION: %d noms pour %d sprites -> numerotation s001... (regarde catalogue.png et ajuste ta liste)" % (len(names), len(ordered)))
            names = []
    pal = None if a.palette == "none" else palette_image(a.palette)
    os.makedirs(a.out, exist_ok=True)
    ims, rowsout = [], []
    for k, (x0, y0, x1, y1, *_rest) in enumerate(ordered):
        crop = img[y0:y1, x0:x1].copy(); ci = crop.astype(int)
        mag = (ci[..., 0] > 140) & (ci[..., 2] > 130) & (ci[..., 1] < 130) & (ci[..., 0]-ci[..., 1] > 90) & (ci[..., 2]-ci[..., 1] > 90)
        own = (LAB[y0:y1, x0:x1] == _rest[-1])  # seulement les pixels de CE sprite (pas ceux du voisin)
        m = ndi.binary_fill_holes(mask[y0:y1, x0:x1] & own) & ~mag & own
        m = ndi.binary_opening(m, iterations=1) | (m & ndi.binary_erosion(m, iterations=2))
        crop[~m] = OUTLINE
        s = scale
        if a.fit: s = min(scale, a.fit / float(max(x1-x0, y1-y0)))
        w, h = max(1, round((x1-x0)*s)), max(1, round((y1-y0)*s))
        sm = Image.fromarray(crop).resize((w, h), Image.BOX)
        al = Image.fromarray((m*255).astype("uint8")).resize((w, h), Image.BOX).point(lambda v: 255 if v > 140 else 0)
        if pal is not None: sm = sm.quantize(palette=pal, dither=Image.NONE).convert("RGB")
        o = sm.convert("RGBA"); o.putalpha(al)
        name = names[k] if names else "s%03d" % (k+1)
        o.save(os.path.join(a.out, name + ".png")); ims.append((name, o))
        rowsout.append((name, w, h, x0, y0))
    with open(os.path.join(a.out, "index.csv"), "w", newline="") as f:
        wr = csv.writer(f); wr.writerow(["nom", "largeur", "hauteur", "x_planche", "y_planche"]); wr.writerows(rowsout)
    # catalogue numerote
    z = 2 if max(i.height for _, i in ims) < 120 else 1; W = 1700; pos = []; x = y = rh = 0
    for _, i in ims:
        w_, h_ = i.width*z+10, i.height*z+16
        if x + w_ > W: x = 0; y += rh; rh = 0
        pos.append((x, y)); x += w_; rh = max(rh, h_)
    P = Image.new("RGBA", (W, y+rh), (60, 60, 70, 255)); dr = ImageDraw.Draw(P)
    for k, ((nm, i), (x, y)) in enumerate(zip(ims, pos)):
        P.alpha_composite(i.resize((i.width*z, i.height*z), Image.NEAREST), (x+5, y+14)); dr.text((x+2, y+1), str(k+1), fill=(255, 255, 0, 255))
    P.save(os.path.join(a.out, "catalogue.png"))
    print("%d sprites ecrits dans %s (+ catalogue.png, index.csv)" % (len(ims), a.out))

if __name__ == "__main__": main()
