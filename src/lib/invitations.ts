/**
 * Invitations à créer un compte d'administration (fonctions pures, testées,
 * utilisables côté client ; les jetons sont dans src/lib/auth/jetons.ts).
 *
 * Le lien envoyé par e-mail contient un jeton aléatoire de 32 octets ; la base n'en
 * garde que l'empreinte SHA-256. Un lien sert une seule fois et expire après 72 h.
 */

import { echapper, htmlCourriel } from "./gabaritCourriel";

export const DUREE_INVITATION_MS = 72 * 60 * 60 * 1000;
export const DUREE_INVITATION_TEXTE = "72 heures";

export const ROLES_ADMIN = {
  SUPER_ADMIN: { nom: "Super-admin", detail: "Tout, y compris les comptes et les invitations" },
  ADMIN: { nom: "Admin", detail: "Formations, candidats, certificats, partenaires, Flasher" },
} as const;
export type RoleAdmin = keyof typeof ROLES_ADMIN;

export function estRoleAdmin(v: unknown): v is RoleAdmin {
  return typeof v === "string" && Object.hasOwn(ROLES_ADMIN, v);
}

/** Forme d'un jeton (43 caractères base64url) : on écarte le reste sans interroger la base. */
export function jetonPlausible(jeton: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(jeton);
}

export type StatutInvitation = "en_attente" | "expiree" | "acceptee" | "annulee";

export function statutInvitation(
  i: { expireLe: Date; accepteeLe: Date | null; annuleeLe: Date | null },
  maintenant: Date,
): StatutInvitation {
  if (i.accepteeLe) return "acceptee";
  if (i.annuleeLe) return "annulee";
  return i.expireLe <= maintenant ? "expiree" : "en_attente";
}

/* ---------- Contenu de l'e-mail ---------- */

export type ContenuInvitation = {
  nom: string;
  invitant: string;
  role: RoleAdmin;
  lien: string;
  /** Identifiant (cid) du logo joint, ou null pour un e-mail sans image. */
  cidLogo: string | null;
};

export function sujetInvitation(): string {
  return "Invitation : votre accès à l'administration CJP";
}

export function texteInvitation(c: ContenuInvitation): string {
  return [
    `Bonjour ${c.nom},`,
    "",
    `${c.invitant} vous invite à rejoindre l'administration de la plateforme des certificats du Club des Jeunes Programmeurs (CJP), avec le rôle « ${ROLES_ADMIN[c.role].nom} ».`,
    "",
    "Pour créer votre compte et choisir votre mot de passe, ouvrez ce lien :",
    c.lien,
    "",
    `Le lien est personnel, sert une seule fois et expire dans ${DUREE_INVITATION_TEXTE}.`,
    "Si vous n'attendiez pas cette invitation, ignorez simplement cet e-mail.",
    "",
    "— CJP, Club des Jeunes Programmeurs",
  ].join("\n");
}

export function htmlInvitation(c: ContenuInvitation): string {
  return htmlCourriel({
    sujet: sujetInvitation(),
    titre: "Vous êtes invité·e",
    paragraphes: [
      `Bonjour <strong>${echapper(c.nom)}</strong>,`,
      `<strong>${echapper(c.invitant)}</strong> vous invite à rejoindre l'administration de la plateforme des certificats du Club des Jeunes Programmeurs (CJP), avec le rôle <strong style="color:#e07b00">${echapper(ROLES_ADMIN[c.role].nom)}</strong>.`,
      "Cliquez sur le bouton pour créer votre compte et choisir votre mot de passe.",
    ],
    bouton: "Créer mon compte",
    lien: c.lien,
    note: `Le lien est personnel, sert une seule fois et expire dans ${DUREE_INVITATION_TEXTE}. Si vous n'attendiez pas cette invitation, ignorez simplement cet e-mail.`,
    cidLogo: c.cidLogo,
  });
}
