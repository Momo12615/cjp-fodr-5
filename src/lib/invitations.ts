/**
 * Invitations à créer un compte d'administration (fonctions pures, testées,
 * utilisables côté client ; les jetons sont dans src/lib/auth/jetons.ts).
 *
 * Le lien envoyé par e-mail contient un jeton aléatoire de 32 octets ; la base n'en
 * garde que l'empreinte SHA-256. Un lien sert une seule fois et expire après 72 h.
 */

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

function echapper(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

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
  const nom = echapper(c.nom);
  const invitant = echapper(c.invitant);
  const role = echapper(ROLES_ADMIN[c.role].nom);
  const lien = echapper(c.lien);
  const logo = c.cidLogo
    ? `<img src="cid:${c.cidLogo}" width="56" height="64" alt="CJP" style="display:block;margin:0 auto 14px;border:0">`
    : "";
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${echapper(sujetInvitation())}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#111111;padding:28px 32px;text-align:center">
${logo}
<p style="margin:0;color:#ff9800;font-size:11px;font-weight:bold;letter-spacing:3px;text-transform:uppercase">Administration</p>
<p style="margin:6px 0 0;color:#ffffff;font-size:22px;font-weight:bold">Vous êtes invité·e</p>
</td></tr>
<tr><td style="height:4px;background:#ff9800;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:32px">
<p style="margin:0 0 16px;font-size:16px">Bonjour <strong>${nom}</strong>,</p>
<p style="margin:0 0 16px;font-size:15px;line-height:1.6"><strong>${invitant}</strong> vous invite à rejoindre l'administration de la plateforme des certificats du Club des Jeunes Programmeurs (CJP), avec le rôle <strong style="color:#e07b00">${role}</strong>.</p>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6">Cliquez sur le bouton pour créer votre compte et choisir votre mot de passe.</p>
<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td style="background:#ff9800;border-radius:999px">
<a href="${lien}" style="display:inline-block;padding:14px 30px;color:#111111;font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;text-decoration:none">Créer mon compte</a>
</td></tr></table>
<p style="margin:24px 0 6px;font-size:12px;color:#6b7280">Le bouton ne fonctionne pas ? Copiez ce lien dans votre navigateur :</p>
<p style="margin:0 0 24px;font-size:12px;word-break:break-all"><a href="${lien}" style="color:#e07b00">${lien}</a></p>
<p style="margin:0;padding-top:18px;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#6b7280">Le lien est personnel, sert une seule fois et expire dans ${DUREE_INVITATION_TEXTE}. Si vous n'attendiez pas cette invitation, ignorez simplement cet e-mail.</p>
</td></tr>
<tr><td style="background:#111111;padding:16px 32px;text-align:center;color:#9ca3af;font-size:11px">CJP · Club des Jeunes Programmeurs</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
