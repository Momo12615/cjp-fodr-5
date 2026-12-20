import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { lireSession, type AdminConnecte } from "./session";

/**
 * Couche d'accès : toute page, action ou route d'administration passe par ici.
 * Le proxy ne fait qu'une redirection rapide ; la vraie vérification est faite
 * à chaque accès aux données, côté serveur.
 */

/** Administrateur connecté, ou null. Une seule lecture de session par requête. */
export const obtenirAdmin = cache(lireSession);

export async function exigerAdmin(): Promise<AdminConnecte> {
  const admin = await obtenirAdmin();
  if (!admin) redirect("/connexion");
  return admin;
}

export async function exigerSuperAdmin(): Promise<AdminConnecte> {
  const admin = await exigerAdmin();
  if (admin.role !== "SUPER_ADMIN") redirect("/admin");
  return admin;
}
