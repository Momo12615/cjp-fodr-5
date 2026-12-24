import "server-only";

import { prisma } from "./db";
import { genererCertificat } from "./pdf/genererCertificat";
import { modelePour, type IdModele } from "./pdf/modeles";

/** Certificat avec tout ce qu'il faut pour l'afficher ou le générer. */
export async function trouverCertificat(code: string) {
  return prisma.certificat.findUnique({
    where: { code },
    select: {
      code: true,
      nomAffiche: true,
      delivreLe: true,
      revoque: true,
      historique: true,
      // Formation figée à la délivrance (pas celle de l'inscription, qui a pu être modifiée depuis)
      formationTitre: true,
      dateDebut: true,
      dateFin: true,
      evenement: true,
    },
  });
}

export type CertificatTrouve = NonNullable<Awaited<ReturnType<typeof trouverCertificat>>>;

/** `modeleChoisi` : réglage de l'administration ; un modèle d'édition ne s'applique qu'à son édition. */
export async function produirePdf(c: CertificatTrouve, origine: string, modeleChoisi: IdModele): Promise<Uint8Array> {
  const { pdf } = await genererCertificat({
    nom: c.nomAffiche,
    formation: c.formationTitre,
    dateDebut: c.dateDebut,
    dateFin: c.dateFin,
    evenement: c.evenement,
    code: c.code,
    urlVerification: new URL(`/verifier/${c.code}`, origine).toString(),
    delivreLe: c.delivreLe,
    modele: modelePour(modeleChoisi, c.evenement),
  });
  return pdf;
}

/** En-tête Content-Disposition avec un nom de fichier lisible, accents compris. */
export function nomDeFichier(nom: string): string {
  const lisible = `Certificat CJP - ${nom}.pdf`.replace(/["\\/:*?<>|]+/g, "-");
  const ascii = lisible.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(lisible)}`;
}
