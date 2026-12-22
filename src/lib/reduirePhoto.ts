import { COTE_PHOTO } from "./photos";

/**
 * Réduit la photo dans le navigateur (côté le plus long : 800 px, JPEG) : une photo de
 * téléphone de plusieurs Mo devient un fichier d'environ 100 Ko, envoyé rapidement.
 */
export async function reduirePhoto(f: File): Promise<File> {
  const image = await createImageBitmap(f, { imageOrientation: "from-image" });
  const echelle = Math.min(1, COTE_PHOTO / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * echelle);
  canvas.height = Math.round(image.height * echelle);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff"; // fond blanc pour les PNG transparents
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86));
  if (!blob) throw new Error("toBlob");
  return new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}
