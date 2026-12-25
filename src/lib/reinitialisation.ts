/**
 * « Mot de passe oublié » (fonctions pures, testées). Même principe que les invitations : jeton
 * aléatoire dans l'e-mail, empreinte seule en base, une seule utilisation, valable 1 h.
 */
import { echapper, htmlCourriel } from "./gabaritCourriel";

export const DUREE_REINITIALISATION_MS = 60 * 60 * 1000;
export const DUREE_REINITIALISATION_TEXTE = "1 heure";
/** E-mails envoyés au plus, par compte et par heure. */
export const DEMANDES_MAX_PAR_HEURE = 3;

export function lienUtilisable(r: { expireLe: Date; utiliseLe: Date | null }, maintenant: Date): boolean {
  return !r.utiliseLe && r.expireLe > maintenant;
}

export const SUJET_REINITIALISATION = "Votre mot de passe : administration CJP";
const NOTE = `Le lien est personnel, sert une seule fois et expire dans ${DUREE_REINITIALISATION_TEXTE}. Si vous n'avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.`;

export function texteReinitialisation(c: { nom: string; lien: string }): string {
  return [
    `Bonjour ${c.nom},`,
    "",
    "Vous avez demandé un nouveau mot de passe pour l'administration de la plateforme des certificats du CJP.",
    "Pour le choisir, ouvrez ce lien :",
    c.lien,
    "",
    NOTE,
    "",
    "— CJP, Club des Jeunes Programmeurs",
  ].join("\n");
}

export function htmlReinitialisation(c: { nom: string; lien: string; cidLogo: string | null }): string {
  return htmlCourriel({
    sujet: SUJET_REINITIALISATION,
    titre: "Nouveau mot de passe",
    paragraphes: [
      `Bonjour <strong>${echapper(c.nom)}</strong>,`,
      "Vous avez demandé un nouveau mot de passe pour l'administration de la plateforme des certificats du CJP.",
      "Cliquez sur le bouton pour le choisir.",
    ],
    bouton: "Choisir mon mot de passe",
    lien: c.lien,
    note: NOTE,
    cidLogo: c.cidLogo,
  });
}
