import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { exigerAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Page introuvable" };
export const instant = false;

/** Toute adresse inconnue sous /admin : page 404 dans le cadre de l'administration (src/app/admin/not-found.tsx). */
export default async function AdresseInconnue() {
  await exigerAdmin();
  notFound();
}
