/**
 * Liens d'inscription partageables : code court, validité, message de partage.
 */
import { randomInt } from "node:crypto";

/** Sans 0/o, 1/l/i : un code se recopie sans erreur. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function genererCodeLien(longueur = 8): string {
  let code = "";
  for (let i = 0; i < longueur; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

export function codeLienValide(code: string): boolean {
  return new RegExp(`^[${ALPHABET}]{6,16}$`).test(code);
}

export type EtatLien = "actif" | "desactive" | "expire";

export function etatLien(lien: { actif: boolean; expireLe: Date | null }, maintenant: number): EtatLien {
  if (!lien.actif) return "desactive";
  if (lien.expireLe && lien.expireLe.getTime() <= maintenant) return "expire";
  return "actif";
}

/** Champ date facultatif → fin de cette journée (heure de Guinée = UTC) ; « invalide » si illisible. */
export function lireExpiration(saisie: string): Date | null | "invalide" {
  const v = saisie.trim();
  if (!v) return null;
  const d = new Date(`${v}T23:59:59Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(d.getTime()) ? d : "invalide";
}

/** Message à envoyer aux personnes invitées comme panélistes. */
export function messagePaneliste(url: string, evenement: { code: string; periode: string; lieu: string }, panel?: string | null): string {
  const quoi = panel ? `au panel « ${panel} »` : "comme panéliste";
  return `Le CJP vous invite ${quoi} du ${evenement.code} (${evenement.periode}, ${evenement.lieu}).\nMerci de remplir votre fiche de panéliste (nom, fonction, photo) :\n${url}`;
}

/** Message prêt à coller dans un groupe WhatsApp. */
export function messagePartage(url: string, evenement: { code: string; periode: string; lieu: string }, formation?: string): string {
  const quoi = formation ? `à la formation « ${formation} »` : `aux formations du ${evenement.code}`;
  return `Inscrivez-vous ${quoi} (${evenement.periode}, ${evenement.lieu}).\nUne formation par personne. Formulaire d'inscription :\n${url}`;
}
