/**
 * Décor clair commun aux affiches « FORMATION » (formateurs) et « Partenaire » : fond à
 * facettes (« low poly » de l'affiche du FODR), hexagones, texte centré qui se réduit pour tenir.
 */
import { tailleQuiTient } from "@/lib/affiche";

import { hasard, police, type Ctx, type RessourcesAffiche } from "./outils";

/** Fond gris très clair à facettes, identique à chaque rendu (graine fixe). */
export function fondFacettes(ctx: Ctx, W: number, H: number, graine = 1605) {
  const degrade = ctx.createLinearGradient(0, 0, W, H);
  degrade.addColorStop(0, "#fbfbfb");
  degrade.addColorStop(1, "#ececec");
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, W, H);

  const alea = hasard(graine);
  const n = Math.round((W * H) / 36_000);
  for (let i = 0; i < n; i++) {
    const x = alea() * W;
    const y = alea() * H;
    const t = 140 + alea() * 260;
    ctx.fillStyle = alea() > 0.5 ? `rgba(255,255,255,${0.35 + alea() * 0.4})` : `rgba(0,0,0,${0.015 + alea() * 0.03})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + t * (alea() - 0.2), y + t * (0.4 + alea() * 0.6));
    ctx.lineTo(x - t * (0.3 + alea() * 0.6), y + t * (alea() - 0.3));
    ctx.closePath();
    ctx.fill();
  }
}

export function hexagone(ctx: Ctx, cx: number, cy: number, r: number, couleur: string | CanvasGradient) {
  ctx.fillStyle = couleur;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Texte centré sur une largeur donnée, réduit pour tenir. */
export function centreQuiTient(
  ctx: Ctx,
  r: RessourcesAffiche,
  texte: string,
  x: number,
  y: number,
  largeur: number,
  graisse: number,
  max: number,
  min: number,
  espacement = 0,
) {
  const taille = tailleQuiTient((t) => (police(ctx, r, graisse, t, espacement), ctx.measureText(texte).width), largeur, max, min);
  police(ctx, r, graisse, taille, espacement);
  ctx.textAlign = "center";
  ctx.fillText(texte, x, y, largeur);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}
