"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { Logo } from "@/components/Logo";

const PAGE_CONNEXION = "/connexion";
/** Durée de l'appui long sur le logo avant d'ouvrir la connexion. */
const DUREE_APPUI_MS = 900;
/** Au-delà de ce déplacement (px), on considère que le doigt fait défiler la page. */
const TOLERANCE_PX = 12;

function estChampSaisie(cible: EventTarget | null) {
  if (!(cible instanceof HTMLElement)) return false;
  return cible.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(cible.tagName);
}

/**
 * Logo de la barre de navigation, avec deux accès discrets à l'espace admin :
 * - Ctrl + Alt + A au clavier (hors champs de saisie) ;
 * - appui long sur le logo (mobile, ou clic maintenu à la souris).
 * Un clic ou un appui court ramène à l'accueil, comme avant.
 * Ce n'est qu'un raccourci : la connexion reste protégée par mot de passe.
 */
export function LogoAccesAdmin() {
  const router = useRouter();
  const minuteur = useRef<number | null>(null);
  const depart = useRef<{ x: number; y: number } | null>(null);
  const declenche = useRef(false);

  useEffect(() => {
    function auClavier(e: KeyboardEvent) {
      if (!e.ctrlKey || !e.altKey || e.shiftKey || e.metaKey || e.repeat) return;
      // « a » en QWERTY comme en AZERTY ; « æ » si Ctrl + Alt agit comme AltGr.
      const touche = e.key.toLowerCase();
      if (touche !== "a" && touche !== "æ" && e.code !== "KeyA") return;
      if (estChampSaisie(e.target)) return;
      e.preventDefault();
      router.push(PAGE_CONNEXION);
    }
    window.addEventListener("keydown", auClavier);
    return () => window.removeEventListener("keydown", auClavier);
  }, [router]);

  useEffect(() => () => {
    if (minuteur.current !== null) window.clearTimeout(minuteur.current);
  }, []);

  function annuler() {
    if (minuteur.current !== null) window.clearTimeout(minuteur.current);
    minuteur.current = null;
    depart.current = null;
  }

  function debutAppui(e: React.PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    annuler();
    declenche.current = false;
    depart.current = { x: e.clientX, y: e.clientY };
    router.prefetch(PAGE_CONNEXION);
    minuteur.current = window.setTimeout(() => {
      minuteur.current = null;
      declenche.current = true;
      navigator.vibrate?.(30);
      router.push(PAGE_CONNEXION);
    }, DUREE_APPUI_MS);
  }

  function deplacement(e: React.PointerEvent) {
    const d = depart.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > TOLERANCE_PX) annuler();
  }

  return (
    <Link
      href="/"
      aria-label="Accueil"
      draggable={false}
      onPointerDown={debutAppui}
      onPointerMove={deplacement}
      onPointerUp={annuler}
      onPointerCancel={annuler}
      onPointerLeave={annuler}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // L'appui long a déjà ouvert la connexion : on n'enchaîne pas sur l'accueil.
        if (declenche.current) {
          e.preventDefault();
          declenche.current = false;
        }
      }}
      className="select-none [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent] [&_img]:pointer-events-none"
    >
      <Logo hauteur={45} prioritaire />
    </Link>
  );
}
