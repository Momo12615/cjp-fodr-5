import { readFile } from "node:fs/promises";

import { connection } from "next/server";

import { obtenirAdmin } from "@/lib/auth/dal";
import { estModele } from "@/lib/pdf/modeles";
import { cheminMiniature } from "@/lib/pdf/ressources";

/** Miniature d'un modèle de certificat (réservée à l'administration, comme le modèle lui-même). */
export async function GET(_: Request, ctx: RouteContext<"/admin/certificats/miniature/[modele]">) {
  await connection();
  if (!(await obtenirAdmin())) return new Response("Non autorisé", { status: 401 });
  const { modele } = await ctx.params;
  if (!estModele(modele)) return new Response("Introuvable", { status: 404 });
  const image = await readFile(cheminMiniature(modele));
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" },
  });
}
