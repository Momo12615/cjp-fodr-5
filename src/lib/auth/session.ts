import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

import { prisma } from "../db";
import { NOM_COOKIE_SESSION as NOM_COOKIE } from "./constantes";

/**
 * Sessions des administrateurs, stockées en base.
 * Le cookie contient un jeton aléatoire ; la base ne garde que son empreinte
 * SHA-256 : une fuite de la base ne permet pas d'usurper une session.
 */
const DUREE_MS = 8 * 60 * 60 * 1000; // 8 heures

function empreinte(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}

export type AdminConnecte = {
  id: string;
  email: string;
  nom: string;
  role: "SUPER_ADMIN" | "ADMIN";
};

export async function ouvrirSession(adminId: string): Promise<void> {
  const jeton = randomBytes(32).toString("base64url");
  const expireLe = new Date(Date.now() + DUREE_MS);

  // Ménage des sessions expirées, au passage
  await prisma.session.deleteMany({ where: { expireLe: { lt: new Date() } } });
  await prisma.session.create({ data: { id: empreinte(jeton), adminId, expireLe } });

  (await cookies()).set(NOM_COOKIE, jeton, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expireLe,
  });
}

export async function lireSession(): Promise<AdminConnecte | null> {
  const jeton = (await cookies()).get(NOM_COOKIE)?.value;
  if (!jeton) return null;

  const session = await prisma.session.findUnique({
    where: { id: empreinte(jeton) },
    include: { admin: { select: { id: true, email: true, nom: true, role: true, actif: true } } },
  });
  if (!session || session.expireLe < new Date() || !session.admin.actif) return null;

  const { id, email, nom, role } = session.admin;
  return { id, email, nom, role };
}

export async function fermerSession(): Promise<void> {
  const magasin = await cookies();
  const jeton = magasin.get(NOM_COOKIE)?.value;
  if (jeton) await prisma.session.deleteMany({ where: { id: empreinte(jeton) } });
  magasin.delete(NOM_COOKIE);
}
