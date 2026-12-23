/**
 * Analyse des pixels d'un logo pour les affiches : bandes unies à rogner autour (noires,
 * blanches, de couleur ou transparentes : miniatures de vidéo, captures, marges) et fond transparent.
 * Fonctions pures sur des pixels RGBA, sans canevas (testables).
 */

export type AnalyseLogo = {
  /** Zone utile, en pixels de l'image analysée */
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  /** Fond transparent : le logo peut se poser directement sur l'affiche, sans carte blanche */
  transparent: boolean;
};

/** Écart maximal (par canal) entre deux pixels de « même couleur » (bruit JPEG, lissage). */
const TOLERANCE = 28;
/** Part des pixels qui doivent avoir la couleur de la bande (le reste : bruit, poussières). */
const PART_UNIE = 0.985;

function memeCouleur(p: Uint8ClampedArray, i: number, j: number): boolean {
  const ti = p[i + 3] < 24;
  const tj = p[j + 3] < 24;
  if (ti || tj) return ti && tj;
  return Math.abs(p[i] - p[j]) <= TOLERANCE && Math.abs(p[i + 1] - p[j + 1]) <= TOLERANCE && Math.abs(p[i + 2] - p[j + 2]) <= TOLERANCE;
}

/**
 * Couleurs du cadre de l'image (pixels des quatre bords), sans doublons : les couleurs de fond
 * possibles. Noir de miniature, blanc, gris de transition et transparent touchent les bords ;
 * le dessin du logo, presque jamais.
 */
function couleursDuCadre(p: Uint8ClampedArray, largeur: number, hauteur: number): number[] {
  const bords: number[] = [];
  for (let x = 0; x < largeur; x++) bords.push(x * 4, ((hauteur - 1) * largeur + x) * 4);
  for (let y = 0; y < hauteur; y++) bords.push(y * largeur * 4, (y * largeur + largeur - 1) * 4);
  const couleurs: number[] = [];
  for (const i of bords) if (!couleurs.some((c) => memeCouleur(p, c, i))) couleurs.push(i);
  return couleurs;
}

/**
 * Une suite de pixels (ligne ou colonne, indices RGBA dans `indices`) est une bande de fond si
 * presque tous ont une même couleur unie, et que cette couleur est une couleur du cadre (`fonds`) :
 * ainsi un aplat du logo lui-même n'est jamais pris pour du fond. La couleur de référence est
 * prise à plusieurs endroits, au cas où l'un tomberait sur une poussière.
 */
function bandeUnie(p: Uint8ClampedArray, indices: number[], fonds: number[]): boolean {
  const n = indices.length;
  if (n === 0) return true;
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    const ref = indices[Math.min(n - 1, Math.floor(f * (n - 1)))];
    let ok = 0;
    for (const i of indices) if (memeCouleur(p, i, ref)) ok++;
    if (ok >= n * PART_UNIE) return fonds.some((c) => memeCouleur(p, c, ref));
  }
  return false;
}

export function analyserLogo(pixels: Uint8ClampedArray, largeur: number, hauteur: number): AnalyseLogo {
  const transparent = transparence(pixels);
  let [haut, bas, gauche, droite] = [0, hauteur - 1, 0, largeur - 1];
  const i = (x: number, y: number) => (y * largeur + x) * 4;
  const fonds = couleursDuCadre(pixels, largeur, hauteur);

  // Ligne y entre les colonnes gardées, colonne x entre les lignes gardées
  const ligneUnie = (y: number) => bandeUnie(pixels, Array.from({ length: droite - gauche + 1 }, (_, k) => i(gauche + k, y)), fonds);
  const colonneUnie = (x: number) => bandeUnie(pixels, Array.from({ length: bas - haut + 1 }, (_, k) => i(x, haut + k)), fonds);

  // Rogner les lignes change les colonnes à tester (et inversement) : on recommence jusqu'à stabilité.
  for (let passe = 0; passe < 4; passe++) {
    const avant = [haut, bas, gauche, droite].join();
    while (haut < bas && ligneUnie(haut)) haut++;
    while (bas > haut && ligneUnie(bas)) bas--;
    while (gauche < droite && colonneUnie(gauche)) gauche++;
    while (droite > gauche && colonneUnie(droite)) droite--;
    if ([haut, bas, gauche, droite].join() === avant) break;
  }
  // Image entièrement unie : rien à rogner
  if (haut >= bas || gauche >= droite) return { x: 0, y: 0, largeur, hauteur, transparent };

  // Petite marge autour du dessin, pour ne pas le couper au ras
  const marge = Math.round(Math.max(droite - gauche, bas - haut) * 0.03);
  const x = Math.max(0, gauche - marge);
  const y = Math.max(0, haut - marge);
  return {
    x,
    y,
    largeur: Math.min(largeur - 1, droite + marge) - x + 1,
    hauteur: Math.min(hauteur - 1, bas + marge) - y + 1,
    transparent,
  };
}

/** Au moins 3 % de pixels (presque) transparents : on considère le fond comme transparent. */
function transparence(p: Uint8ClampedArray): boolean {
  let n = 0;
  for (let i = 3; i < p.length; i += 4) if (p[i] < 200) n++;
  return n >= (p.length / 4) * 0.03;
}
