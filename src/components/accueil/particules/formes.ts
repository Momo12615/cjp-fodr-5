import { PORTRAITS } from "@/lib/site";

/**
 * Formes dessinées par les particules. Chaque forme est échantillonnée en `nombre`
 * points (x, y, z), centrés, normalisés à une hauteur de 1 ; `largeur` est le
 * rapport largeur / hauteur, `facteur` la place qu'elle prend dans la zone.
 */
export type Forme = {
  points: Float32Array;
  largeur: number;
  facteur: number;
  /** Surface pleine, à hauteur 1 : sert à garder une luminosité égale d'une forme à l'autre. */
  surface: number;
  /** Éclat de chaque particule (0–1) ; absent = 1 partout. Sert aux photos. */
  luminances?: Float32Array;
  /** Couleur propre de chaque particule (r, v, b) ; absente = dégradé orange. Sert aux photos. */
  couleurs?: Float32Array;
};

/** Photos (détourées, fond transparent) dessinées par les particules, dans l'ordre du cycle. */
export const PHOTOS = PORTRAITS.map((p) => p.image);

export type IdForme = "cjp" | "fodr" | "logo" | "succes" | `photo-${number}`;

/** Ordre de passage dans la boucle (« succes » n'apparaît qu'après une recherche fructueuse). */
export const CYCLE: IdForme[] = ["cjp", "fodr", "logo", ...PHOTOS.map((_, i): IdForme => `photo-${i}`)];

type Pixel = [number, number];

/** Tire `nombre` points dans une liste de pixels « pleins » et les normalise. */
function normaliser(pixels: Pixel[], nombre: number, pas: number, epaisseur: number, facteur: number): Forme {
  if (pixels.length === 0) throw new Error("Forme vide");
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pixels) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const hauteur = Math.max(maxY - minY, 1);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const points = new Float32Array(nombre * 3);
  for (let i = 0; i < nombre; i++) {
    const [x, y] = pixels[Math.floor(Math.random() * pixels.length)];
    points[i * 3] = (x - cx + (Math.random() - 0.5) * pas) / hauteur;
    points[i * 3 + 1] = -(y - cy + (Math.random() - 0.5) * pas) / hauteur;
    points[i * 3 + 2] = (Math.random() - 0.5) * epaisseur;
  }
  return { points, largeur: (maxX - minX) / hauteur, facteur, surface: (pixels.length * pas * pas) / (hauteur * hauteur) };
}

/** Pixels opaques d'un canevas dessiné par `dessiner`. */
function pixelsDe(largeur: number, hauteur: number, dessiner: (ctx: CanvasRenderingContext2D) => void, pas = 2) {
  const canevas = document.createElement("canvas");
  canevas.width = largeur;
  canevas.height = hauteur;
  const ctx = canevas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canevas 2D indisponible");
  dessiner(ctx);
  const { data } = ctx.getImageData(0, 0, largeur, hauteur);
  const pixels: Pixel[] = [];
  for (let y = 0; y < hauteur; y += pas) {
    for (let x = 0; x < largeur; x += pas) {
      if (data[(y * largeur + x) * 4 + 3] > 128) pixels.push([x, y]);
    }
  }
  return pixels;
}

/** Texte en police Outfit (poids 800). Épaisseur en profondeur : les lettres ont du volume. */
export function formeTexte(texte: string, police: string, nombre: number): Forme {
  const corps = 220;
  const mesure = document.createElement("canvas").getContext("2d");
  if (!mesure) throw new Error("Canevas 2D indisponible");
  const fonte = `800 ${corps}px ${police}`;
  mesure.font = fonte;
  const largeur = Math.ceil(mesure.measureText(texte).width) + 40;
  const hauteur = Math.ceil(corps * 1.3);
  const pixels = pixelsDe(largeur, hauteur, (ctx) => {
    ctx.font = fonte;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText(texte, largeur / 2, hauteur / 2);
  });
  return normaliser(pixels, nombre, 2, 0.3, 0.92);
}

/** Logo officiel (public/logo.png), d'après sa transparence. */
export async function formeLogo(url: string, nombre: number): Promise<Forme> {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  const hauteur = 300;
  const largeur = Math.round((image.naturalWidth / image.naturalHeight) * hauteur);
  const pixels = pixelsDe(largeur, hauteur, (ctx) => ctx.drawImage(image, 0, 0, largeur, hauteur));
  return normaliser(pixels, nombre, 2, 0.12, 1.12);
}

/**
 * Portrait détouré : les particules se concentrent sur les zones claires (peau éclairée,
 * chemise) et le long de la silhouette, et chacune garde l'éclat de son pixel. Le visage
 * se lit ainsi en lumière orange sur fond noir.
 */
export async function formePhoto(url: string, nombre: number): Promise<Forme> {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  const cote = 360;
  const largeur = Math.round((image.naturalWidth / image.naturalHeight) * cote);
  const canevas = document.createElement("canvas");
  canevas.width = largeur;
  canevas.height = cote;
  const ctx = canevas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canevas 2D indisponible");
  ctx.drawImage(image, 0, 0, largeur, cote);
  const { data } = ctx.getImageData(0, 0, largeur, cote);

  const opaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < largeur && y < cote && data[(y * largeur + x) * 4 + 3] > 128;

  // Luminance de chaque pixel, et images intégrales (somme, somme des carrés, nombre de
  // pixels opaques) pour calculer vite la moyenne et l'écart type autour de chaque point.
  const W = largeur + 1;
  const somme = new Float64Array(W * (cote + 1));
  const carres = new Float64Array(W * (cote + 1));
  const compte = new Float64Array(W * (cote + 1));
  const luminance = new Float32Array(largeur * cote);
  for (let y = 0; y < cote; y++) {
    for (let x = 0; x < largeur; x++) {
      const i = (y * largeur + x) * 4;
      const o = opaque(x, y) ? 1 : 0;
      const l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      luminance[y * largeur + x] = l;
      const k = (y + 1) * W + (x + 1);
      somme[k] = l * o + somme[k - 1] + somme[k - W] - somme[k - W - 1];
      carres[k] = l * l * o + carres[k - 1] + carres[k - W] - carres[k - W - 1];
      compte[k] = o + compte[k - 1] + compte[k - W] - compte[k - W - 1];
    }
  }
  const boite = (t: Float64Array, x0: number, y0: number, x1: number, y1: number) =>
    t[y1 * W + x1] - t[y0 * W + x1] - t[y1 * W + x0] + t[y0 * W + x0];

  // Contraste local : chaque pixel comparé à son voisinage. Fait ressortir les traits du
  // visage quelle que soit la luminosité générale (peau foncée, chemise blanche…).
  const RAYON = 9;
  const xs: number[] = [];
  const ys: number[] = [];
  const clair: number[] = [];
  const bord: boolean[] = [];
  for (let y = 0; y < cote; y++) {
    for (let x = 0; x < largeur; x++) {
      if (!opaque(x, y)) continue;
      const x0 = Math.max(0, x - RAYON), y0 = Math.max(0, y - RAYON);
      const x1 = Math.min(largeur, x + RAYON + 1), y1 = Math.min(cote, y + RAYON + 1);
      const n = Math.max(boite(compte, x0, y0, x1, y1), 1);
      const moyenne = boite(somme, x0, y0, x1, y1) / n;
      const ecart = Math.sqrt(Math.max(boite(carres, x0, y0, x1, y1) / n - moyenne * moyenne, 0));
      const l = luminance[y * largeur + x];
      const local = 1 / (1 + Math.exp((-2.4 * (l - moyenne)) / (ecart + 0.035)));
      xs.push(x);
      ys.push(y);
      clair.push(0.8 * local + 0.2 * l);
      bord.push(!opaque(x - 2, y) || !opaque(x + 2, y) || !opaque(x, y - 2) || !opaque(x, y + 2));
    }
  }
  if (xs.length === 0) throw new Error("Photo vide");

  // Tirage pondéré : zones claires et bords favorisés, un peu de tout le reste.
  const cumul = new Float64Array(xs.length);
  let total = 0;
  for (let k = 0; k < xs.length; k++) {
    total += 0.04 + Math.pow(clair[k], 2.2) + (bord[k] ? 0.5 : 0);
    cumul[k] = total;
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let k = 0; k < xs.length; k++) {
    if (xs[k] < minX) minX = xs[k];
    if (xs[k] > maxX) maxX = xs[k];
    if (ys[k] < minY) minY = ys[k];
    if (ys[k] > maxY) maxY = ys[k];
  }
  const hauteur = Math.max(maxY - minY, 1);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const points = new Float32Array(nombre * 3);
  const luminances = new Float32Array(nombre);
  const couleurs = new Float32Array(nombre * 3);
  // Couleur réelle du pixel, éclaircie et réchauffée vers l'orange CJP (25 %).
  const teinte = (v: number, orange: number) => 0.75 * Math.pow(v / 255, 0.7) + 0.25 * orange;
  for (let i = 0; i < nombre; i++) {
    const r = Math.random() * total;
    let a = 0, b = xs.length - 1;
    while (a < b) {
      const m = (a + b) >> 1;
      if (cumul[m] < r) a = m + 1;
      else b = m;
    }
    points[i * 3] = (xs[a] - cx + Math.random() - 0.5) / hauteur;
    points[i * 3 + 1] = -(ys[a] - cy + Math.random() - 0.5) / hauteur;
    points[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    luminances[i] = bord[a] ? Math.max(0.8, clair[a]) : 0.3 + 0.7 * clair[a];
    const p = (ys[a] * largeur + xs[a]) * 4;
    couleurs[i * 3] = teinte(data[p], 1);
    couleurs[i * 3 + 1] = teinte(data[p + 1], 0.6);
    couleurs[i * 3 + 2] = teinte(data[p + 2], 0.1);
  }
  return {
    points,
    largeur: (maxX - minX) / hauteur,
    facteur: 1.0,
    surface: xs.length / (hauteur * hauteur),
    luminances,
    couleurs,
  };
}

/** Coche dans un cercle : récompense quand un certificat est trouvé. */
export function formeSucces(nombre: number): Forme {
  const pixels = pixelsDe(300, 300, (ctx) => {
    ctx.strokeStyle = "#fff";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(150, 150, 135, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.moveTo(85, 158);
    ctx.lineTo(132, 205);
    ctx.lineTo(218, 104);
    ctx.stroke();
  });
  return normaliser(pixels, nombre, 2, 0.15, 1.05);
}

/** Nuage de départ, dans un cube unité (mis à l'échelle de l'écran par le shader). */
export function nuage(nombre: number): Float32Array {
  const points = new Float32Array(nombre * 3);
  for (let i = 0; i < points.length; i++) points[i] = Math.random() - 0.5;
  return points;
}
