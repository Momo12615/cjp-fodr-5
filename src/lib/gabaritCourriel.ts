/** Mise en page commune des e-mails d'administration, aux couleurs CJP (fonctions pures, testées). */

export function echapper(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export type GabaritCourriel = {
  sujet: string;
  titre: string;
  /** Paragraphes en HTML : tout texte variable doit déjà être passé par `echapper`. */
  paragraphes: string[];
  bouton: string;
  lien: string;
  /** Petite note de bas de message (texte simple). */
  note: string;
  /** Identifiant (cid) du logo joint, ou null pour un e-mail sans image. */
  cidLogo: string | null;
};

export function htmlCourriel(c: GabaritCourriel): string {
  const lien = echapper(c.lien);
  const logo = c.cidLogo
    ? `<img src="cid:${c.cidLogo}" width="56" height="64" alt="CJP" style="display:block;margin:0 auto 14px;border:0">`
    : "";
  const paragraphes = c.paragraphes.map((p) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${p}</p>`).join("\n");
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${echapper(c.sujet)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#111111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#111111;padding:28px 32px;text-align:center">
${logo}
<p style="margin:0;color:#ff9800;font-size:11px;font-weight:bold;letter-spacing:3px;text-transform:uppercase">Administration</p>
<p style="margin:6px 0 0;color:#ffffff;font-size:22px;font-weight:bold">${echapper(c.titre)}</p>
</td></tr>
<tr><td style="height:4px;background:#ff9800;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:32px">
${paragraphes}
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin-top:8px"><tr><td style="background:#ff9800;border-radius:999px">
<a href="${lien}" style="display:inline-block;padding:14px 30px;color:#111111;font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;text-decoration:none">${echapper(c.bouton)}</a>
</td></tr></table>
<p style="margin:24px 0 6px;font-size:12px;color:#6b7280">Le bouton ne fonctionne pas ? Copiez ce lien dans votre navigateur :</p>
<p style="margin:0 0 24px;font-size:12px;word-break:break-all"><a href="${lien}" style="color:#e07b00">${lien}</a></p>
<p style="margin:0;padding-top:18px;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#6b7280">${echapper(c.note)}</p>
</td></tr>
<tr><td style="background:#111111;padding:16px 32px;text-align:center;color:#9ca3af;font-size:11px">CJP · Club des Jeunes Programmeurs</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
