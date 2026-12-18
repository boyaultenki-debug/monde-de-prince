// Chargement des images du dossier "pack pixel" et choix de la bonne frame.
import { ANIMS, ASSETS, type AnimName, type AssetName, type SpriteRef } from '../assets';

// Vite liste tous les PNG du pack (sauf les catalogues) et donne leur adresse finale.
// Les fichiers ne sont téléchargés que quand on crée une Image avec cette adresse.
const URLS = import.meta.glob<string>(['../../pack pixel/*/*.png', '!**/catalogue.png'], {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Images chargées, rangées par nom lisible. */
const IMG: Partial<Record<AssetName, HTMLImageElement>> = {};

/** Adresse du fichier PNG d'un sprite (utile aussi pour les <img> du panneau). */
export function spriteUrl(name: AssetName): string | undefined {
  return URLS[`../../pack pixel/${ASSETS[name]}.png`];
}

/** Charge tous les sprites nommés dans assets.ts. Renvoie la liste des noms introuvables. */
export async function loadSprites(): Promise<string[]> {
  const missing: string[] = [];
  const names = Object.keys(ASSETS) as AssetName[];
  await Promise.all(
    names.map(
      (name) =>
        new Promise<void>((resolve) => {
          const url = spriteUrl(name);
          if (!url) {
            missing.push(`${name} → ${ASSETS[name]}.png`);
            resolve();
            return;
          }
          const img = new Image();
          img.onload = () => {
            IMG[name] = img;
            resolve();
          };
          img.onerror = () => {
            missing.push(`${name} → ${ASSETS[name]}.png`);
            resolve();
          };
          img.src = url;
        }),
    ),
  );
  return missing;
}

export function isAnim(ref: SpriteRef): ref is AnimName {
  return ref in ANIMS;
}

/** Vrai si toutes les frames de cette animation (ou cette image) sont chargées. */
export function hasSprite(ref: SpriteRef): boolean {
  if (isAnim(ref)) return ANIMS[ref].frames.every((f) => IMG[f]);
  return !!IMG[ref];
}

/**
 * Image à afficher pour un sprite à l'instant `timeMs`.
 * `t0` permet de démarrer une animation au début (ex : une action qui commence).
 */
export function frameOf(ref: SpriteRef, timeMs: number, t0 = 0): HTMLImageElement | undefined {
  if (!isAnim(ref)) return IMG[ref];
  const anim = ANIMS[ref];
  const frames = anim.frames as readonly AssetName[];
  const i = Math.floor((timeMs - t0) / anim.ms) % frames.length;
  return IMG[frames[Math.max(0, i)]];
}
