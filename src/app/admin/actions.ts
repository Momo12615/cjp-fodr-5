"use server";

import { redirect } from "next/navigation";

import { obtenirAdmin } from "@/lib/auth/dal";
import { fermerSession } from "@/lib/auth/session";
import { journaliser } from "@/lib/journal";

export async function seDeconnecter(): Promise<void> {
  const admin = await obtenirAdmin();
  await fermerSession();
  if (admin) await journaliser(admin.id, "DECONNEXION");
  redirect("/connexion");
}
