import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { exigerAdmin } from "@/lib/auth/dal";

import { creerFormation } from "../actions";
import { FormulaireFormation } from "../FormulaireFormation";

export const metadata: Metadata = { title: "Nouvelle formation" };
export const instant = false;

export default async function NouvelleFormation() {
  await exigerAdmin();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/admin/formations" className="inline-flex w-fit items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-black">
        <ArrowLeft size={14} /> Toutes les formations
      </Link>
      <FormulaireFormation action={creerFormation} libelleBouton="Créer la formation" />
    </div>
  );
}
