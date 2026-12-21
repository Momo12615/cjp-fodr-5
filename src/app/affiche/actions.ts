"use server";

import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import { codeLienValide, etatLien } from "@/lib/liens";
import { adresseClient, autoriser } from "@/lib/limiteur";

/** Compte un téléchargement d'affiche arrivé par un lien (sans rien enregistrer de la personne). */
export async function compterTelechargementAffiche(code: string): Promise<void> {
  if (!codeLienValide(code)) return;
  if (!autoriser(`affiche:${adresseClient(await headers())}`, 20, 60_000).ok) return;
  const lien = await prisma.lienFlasher.findUnique({ where: { code }, select: { id: true, actif: true, expireLe: true } });
  if (!lien || etatLien(lien, Date.now()) !== "actif") return;
  await prisma.lienFlasher.update({ where: { id: lien.id }, data: { telechargements: { increment: 1 } } }).catch(() => undefined);
}
