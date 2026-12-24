import "server-only";

import { randomBytes } from "node:crypto";

import { analyserPhoto, type PhotoAnalyse } from "./photos";
import { deposer } from "./stockage";

/** Lit le fichier envoyé ; null si aucun fichier n'a été choisi. */
export async function lirePhoto(formData: FormData) {
  const f = formData.get("photo");
  if (!(f instanceof File) || f.size === 0) return null;
  const octets = new Uint8Array(await f.arrayBuffer());
  const analyse = analyserPhoto(octets);
  return { octets: analyse.ok ? octets : null, analyse };
}

/** Dépose la photo dans le bucket, sous `dossier`, et rend les champs à enregistrer. */
export async function deposerPhoto(octets: Uint8Array, a: PhotoAnalyse, dossier: "panelistes" | "editions" = "panelistes") {
  const cle = `${dossier}/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${a.extension}`;
  const fichierId = await deposer(cle, octets, a.type);
  return {
    photoCle: cle,
    photoFichierId: fichierId,
    photoType: a.type,
    photoLargeur: a.largeur,
    photoHauteur: a.hauteur,
    photoTaille: octets.length,
  };
}
