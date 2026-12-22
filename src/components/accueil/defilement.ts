"use client";

import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Apparition et disparition au défilement, partagées par toutes les sections de l'accueil :
 * un bloc s'anime quand il entre à l'écran (par le bas ou par le haut) et son animation
 * est rejouée à l'envers, en accéléré, quand il en sort.
 */

let surveillance = false;
/**
 * L'accueil arrive en plusieurs morceaux (sections en streaming, images) : la page grandit
 * après le calcul des positions de défilement. On les recalcule quand sa hauteur change,
 * sinon des éléments ne disparaîtraient pas (ou n'apparaîtraient pas) au bon moment.
 */
function surveillerHauteur(): void {
  if (surveillance || typeof ResizeObserver === "undefined") return;
  surveillance = true;
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  let hauteur = document.documentElement.scrollHeight;
  new ResizeObserver(() => {
    const h = document.documentElement.scrollHeight;
    if (h === hauteur) return;
    hauteur = h;
    clearTimeout(minuteur);
    minuteur = setTimeout(() => ScrollTrigger.refresh(), 150);
  }).observe(document.body);
}

/** Vitesse de la disparition (l'apparition rejouée à l'envers). */
export const VITESSE_DISPARITION = 2.2;

/** Pour les tweens à `scrollTrigger` : joue à l'entrée, rembobine à la sortie, dans les deux sens. */
export const BASCULE = "play reverse play reverse";

/** À appeler par les composants qui utilisent BASCULE directement (tweens à scrollTrigger). */
export function suivreHauteurPage(): void {
  surveillerHauteur();
}

/** Joue `tl` (créée en pause) à l'entrée de `declencheur` à l'écran, la rembobine à sa sortie. */
export function apparitionEtDisparition(
  tl: gsap.core.Timeline | gsap.core.Tween,
  declencheur: Element | null | undefined,
  debut = "top 85%",
  fin = "bottom 12%",
): void {
  if (!declencheur) return;
  surveillerHauteur();
  // onToggle suit l'état réel (dans la zone ou non), même après un grand saut de défilement.
  ScrollTrigger.create({
    trigger: declencheur,
    start: debut,
    end: fin,
    onToggle: (t) => (t.isActive ? tl.timeScale(1).play() : tl.timeScale(VITESSE_DISPARITION).reverse()),
  });
}

/**
 * Révélation par petits groupes (ScrollTrigger.batch) : les éléments montent en fondu à
 * l'entrée ; à la sortie, ils s'effacent du côté par où ils partent (vers le haut s'ils
 * sortent par le haut, vers le bas sinon).
 */
export function revelerParLots(
  elements: HTMLElement[],
  { depart = { autoAlpha: 0, y: 48 } as gsap.TweenVars, debut = "top 88%", fin = "bottom 8%", decalage = 0.1 } = {},
): () => void {
  if (!elements.length) return () => undefined;
  surveillerHauteur();
  const y = typeof depart.y === "number" ? depart.y : 48;
  gsap.set(elements, depart);
  const montrer = (lot: Element[]) =>
    gsap.to(lot, { autoAlpha: 1, y: 0, scale: 1, duration: 1, stagger: decalage, ease: "expo.out", overwrite: true });
  const cacher = (lot: Element[], sens: 1 | -1) =>
    gsap.to(lot, { ...depart, y: sens * y, duration: 0.45, stagger: decalage / 2, ease: "power2.in", overwrite: true });
  // Un saut de défilement peut faire entrer puis sortir un élément dans le même lot :
  // on décide d'après sa position réelle (dans la zone, au-dessus, en dessous), pas d'après l'événement.
  const appliquer = (lot: Element[], declencheurs: ScrollTrigger[]) => {
    const dedans: Element[] = [];
    const auDessus: Element[] = [];
    const enDessous: Element[] = [];
    lot.forEach((e, i) => {
      const t = declencheurs[i];
      if (!t || t.isActive) dedans.push(e);
      else if (t.progress >= 1) auDessus.push(e);
      else enDessous.push(e);
    });
    if (dedans.length) montrer(dedans);
    if (auDessus.length) cacher(auDessus, -1);
    if (enDessous.length) cacher(enDessous, 1);
  };
  const declencheurs = ScrollTrigger.batch(elements, {
    start: debut,
    end: fin,
    onEnter: appliquer,
    onEnterBack: appliquer,
    onLeave: appliquer,
    onLeaveBack: appliquer,
  });

  // Filet de sécurité à la fin de chaque défilement : un élément resté dans le mauvais état
  // (visible hors de l'écran, ou caché à l'écran) après un très grand saut est remis d'aplomb.
  const verifier = () => {
    const aCorriger: Element[] = [];
    const leurs: ScrollTrigger[] = [];
    elements.forEach((e, i) => {
      const t = declencheurs[i];
      if (!t || gsap.isTweening(e)) return;
      const visible = Number(gsap.getProperty(e, "opacity")) > 0.5;
      if (visible !== t.isActive) {
        aCorriger.push(e);
        leurs.push(t);
      }
    });
    if (aCorriger.length) appliquer(aCorriger, leurs);
  };
  ScrollTrigger.addEventListener("scrollEnd", verifier);
  // À rendre depuis le contexte GSAP : retire l'écouteur quand la section est démontée.
  return () => ScrollTrigger.removeEventListener("scrollEnd", verifier);
}
