import "server-only";

import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { cacheLife } from "next/cache";

import { dimensions } from "@/lib/images";

export type Media = { src: string; largeur: number; hauteur: number; fichier: string };

const EXTENSIONS = /\.(jpe?g|png|webp|gif|svg|avif)$/i;

/** Liste les images d'un dossier de public/, triées par nom, sans doublons (même contenu). */
async function lister(dossierAbsolu: string, prefixeUrl: string): Promise<Media[]> {
  let fichiers: string[];
  try {
    fichiers = (await readdir(dossierAbsolu)).filter((f) => EXTENSIONS.test(f)).sort();
  } catch {
    return [];
  }
  const vus = new Set<string>();
  const medias: Media[] = [];
  for (const fichier of fichiers) {
    const octets = await readFile(path.join(dossierAbsolu, fichier));
    const empreinte = createHash("sha1").update(octets).digest("hex");
    if (vus.has(empreinte)) continue;
    vus.add(empreinte);
    const d = dimensions(octets) ?? { largeur: 400, hauteur: 200 }; // SVG : dimensions sans importance (logo)
    medias.push({ src: `${prefixeUrl}/${encodeURIComponent(fichier)}`, fichier, ...d });
  }
  return medias;
}

const DOSSIER_PHOTOS = path.join(process.cwd(), "public", "fodr-4");
const DOSSIER_LOGOS = path.join(process.cwd(), "public", "logo_partenaire");
const EN_DEV = process.env.NODE_ENV === "development";

// En production, lus au build uniquement (cacheLife « max ») : sur un hébergement serverless, public/
// n'est pas toujours accessible au serveur. Ajouter des images = redéployer. En développement, relus à
// chaque affichage pour qu'une image déposée apparaisse en rechargeant la page.

async function photosEnCache(): Promise<Media[]> {
  "use cache";
  cacheLife("max");
  return lister(DOSSIER_PHOTOS, "/fodr-4");
}

async function logosEnCache(): Promise<Media[]> {
  "use cache";
  cacheLife("max");
  return lister(DOSSIER_LOGOS, "/logo_partenaire");
}

/** Photos de l'édition précédente (public/fodr-4). */
export function photosEditionPrecedente(): Promise<Media[]> {
  return EN_DEV ? lister(DOSSIER_PHOTOS, "/fodr-4") : photosEnCache();
}

/** Logos des partenaires (public/logo_partenaire). */
export function logosPartenaires(): Promise<Media[]> {
  return EN_DEV ? lister(DOSSIER_LOGOS, "/logo_partenaire") : logosEnCache();
}
