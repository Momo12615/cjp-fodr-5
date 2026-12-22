import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import nodemailer, { type Transporter } from "nodemailer";

/**
 * Envoi d'e-mails par SMTP (Gmail : smtp.gmail.com, port 465 ou 587, avec un
 * « mot de passe d'application » Google, jamais le mot de passe du compte).
 *
 * Variables : SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM.
 */

export class ErreurCourriel extends Error {}

let transport: Transporter | null = null;

function config() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  const port = Number(SMTP_PORT) || 465;
  return {
    host: SMTP_HOST,
    port,
    secure: SMTP_SECURE ? SMTP_SECURE === "true" : port === 465,
    // Google affiche le mot de passe d'application par groupes de 4 : on retire les espaces.
    auth: { user: SMTP_USER, pass: SMTP_PASS.replace(/\s+/g, "") },
    expediteur: SMTP_FROM || `CJP <${SMTP_USER}>`,
  };
}

export function courrielConfigure(): boolean {
  return config() !== null;
}

function obtenirTransport() {
  const c = config();
  if (!c) throw new ErreurCourriel("L'envoi d'e-mails n'est pas configuré (variables SMTP_* manquantes).");
  transport ??= nodemailer.createTransport({
    host: c.host,
    port: c.port,
    secure: c.secure,
    auth: c.auth,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return { transport, expediteur: c.expediteur };
}

let logo: Promise<Buffer | null> | null = null;
function lireLogo() {
  logo ??= readFile(path.join(process.cwd(), "assets/courriel/logo.png")).catch(() => null);
  return logo;
}

export const CID_LOGO = "logo@cjp";

export async function envoyerCourriel(message: {
  a: string;
  sujet: string;
  texte: string;
  html: (cidLogo: string | null) => string;
}): Promise<void> {
  const { transport, expediteur } = obtenirTransport();
  const image = await lireLogo();
  try {
    await transport.sendMail({
      from: expediteur,
      to: message.a,
      subject: message.sujet,
      text: message.texte,
      html: message.html(image ? CID_LOGO : null),
      attachments: image ? [{ filename: "cjp.png", content: image, cid: CID_LOGO, contentType: "image/png" }] : [],
    });
  } catch (e) {
    // Message lisible, sans détail technique (ni identifiants) vers l'interface.
    const code = (e as { code?: string; responseCode?: number }).code;
    if (code === "EAUTH") throw new ErreurCourriel("Gmail a refusé l'identification : vérifiez SMTP_USER et le mot de passe d'application.");
    if (code === "EENVELOPE") throw new ErreurCourriel("Adresse e-mail refusée par le serveur d'envoi.");
    throw new ErreurCourriel("Le serveur d'envoi ne répond pas. Réessayez dans un instant.");
  }
}
