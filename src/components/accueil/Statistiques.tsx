import { cacheLife } from "next/cache";

import { prisma } from "@/lib/db";

import { Compteur } from "./Compteur";

async function compter() {
  "use cache";
  cacheLife("hours");
  try {
    const [certificats, formations, telechargements] = await Promise.all([
      prisma.certificat.count({ where: { revoque: false } }),
      prisma.formation.count(),
      prisma.certificat.aggregate({ _sum: { telechargements: true } }),
    ]);
    return { certificats, formations, telechargements: telechargements._sum.telechargements ?? 0 };
  } catch {
    return null; // base injoignable : on n'affiche simplement pas les chiffres
  }
}

/** Chiffres clés de l'accueil (agrégats seulement, rafraîchis toutes les heures). */
export async function Statistiques() {
  const chiffres = await compter();
  if (!chiffres || chiffres.certificats === 0) return null;
  return (
    <>
      <Compteur valeur={chiffres.certificats} libelle="Certificats délivrés" />
      <Compteur valeur={chiffres.formations} libelle="Formations" />
      <Compteur valeur={100} suffixe=" %" libelle="Vérifiables par QR" />
    </>
  );
}
