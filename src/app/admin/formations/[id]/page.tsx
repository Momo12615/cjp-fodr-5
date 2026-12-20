import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { versIso, type SaisieFormation } from "@/lib/formations";

import { modifierFormation } from "../actions";
import { FormulaireFormation } from "../FormulaireFormation";
import { ActionsFormation } from "./ActionsFormation";

export const metadata: Metadata = { title: "Modifier la formation" };
export const instant = false;

export default async function PageFormation({ params, searchParams }: PageProps<"/admin/formations/[id]">) {
  await exigerAdmin();
  const { id } = await params;
  const { cree } = await searchParams;

  const f = await prisma.formation.findUnique({
    where: { id },
    include: { _count: { select: { inscriptions: true } } },
  });
  if (!f) notFound();

  const initiale: SaisieFormation = {
    titre: f.titre,
    description: f.description ?? "",
    dateDebut: versIso(f.dateDebut),
    dateFin: versIso(f.dateFin),
    evenement: f.evenement ?? "",
    lieu: f.lieu ?? "",
    capacite: f.capacite?.toString() ?? "",
    inscriptionsOuvertes: f.inscriptionsOuvertes,
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/admin/formations" className="inline-flex w-fit items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-black">
        <ArrowLeft size={14} /> Toutes les formations
      </Link>

      <FormulaireFormation
        // Remonte le formulaire si la formation change (ex. ouverture des inscriptions)
        key={f.updatedAt.toISOString()}
        action={modifierFormation.bind(null, f.id)}
        initiale={initiale}
        libelleBouton="Enregistrer"
        messageInitial={cree ? "Formation créée." : undefined}
      />

      <ActionsFormation id={f.id} titre={f.titre} ouvertes={f.inscriptionsOuvertes} inscrits={f._count.inscriptions} />
    </div>
  );
}
