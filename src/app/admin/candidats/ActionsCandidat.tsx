"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";

import { BoutonSupprimerLigne } from "@/components/admin/BoutonSupprimerLigne";

import { supprimerCandidat, supprimerCandidatForce } from "./actions";

const bouton = "flex h-9 w-9 items-center justify-center rounded-full text-black/45 hover:bg-black/5 hover:text-black";

/**
 * Actions d'une ligne de la liste des candidats : modifier (fenêtre de la fiche) et supprimer.
 * Un candidat qui a des certificats (même révoqués) passe par la suppression forcée :
 * il faut retaper son nom.
 */
export function ActionsCandidat({
  id,
  nom,
  certificats,
  inscriptions,
}: {
  id: string;
  nom: string;
  certificats: number;
  inscriptions: number;
}) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link href={`/admin/candidats/${id}?modifier=1`} className={bouton} aria-label={`Modifier ${nom}`} title="Modifier">
        <Pencil size={15} />
      </Link>
      <BoutonSupprimerLigne
        nom={nom}
        messageSimple={`${nom} et ses inscriptions seront supprimés définitivement.`}
        supprimer={supprimerCandidat.bind(null, id)}
        forcee={
          certificats > 0
            ? {
                attendu: nom,
                consequences: [
                  `${nom}, ${inscriptions > 1 ? `ses ${inscriptions} inscriptions` : "son inscription"} et ${certificats > 1 ? `ses ${certificats} certificats` : "son certificat"} (même révoqué${certificats > 1 ? "s" : ""}) seront effacés.`,
                  "Les QR codes des PDF déjà téléchargés afficheront « Certificat introuvable ».",
                  "Pour un certificat délivré par erreur, préférez « Révoquer » depuis sa fiche (réversible).",
                ],
                action: supprimerCandidatForce.bind(null, id),
              }
            : undefined
        }
      />
    </div>
  );
}
