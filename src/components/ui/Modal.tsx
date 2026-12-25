"use client";

import { createContext, startTransition, use, useEffect, useOptimistic, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

import { styles } from "./styles";

const FOCALISABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type Props = {
  titre: string;
  sousTitre?: string;
  onFermer: () => void;
  children: ReactNode;
  largeur?: string;
};

/**
 * Fenêtre modale : fond flouté, Échap ou clic sur le fond pour fermer, focus gardé
 * à l'intérieur puis rendu à l'élément d'origine, défilement de la page bloqué.
 */
export function Modal(props: Props) {
  // Masquée dès le clic : `onFermer` change souvent l'adresse, et la réponse du serveur peut tarder.
  // Si ce changement est abandonné (fenêtre rouverte entre-temps), elle réapparaît.
  const [fermee, marquerFermee] = useOptimistic(false);
  const fermer = () =>
    startTransition(() => {
      marquerFermee(true);
      props.onFermer();
    });
  return fermee ? null : (
    <Fermeture value={fermer}>
      <Boite {...props} onFermer={fermer} />
    </Fermeture>
  );
}

const Fermeture = createContext<() => void>(() => undefined);

/** Bouton « Annuler » ou « Fermer » à placer dans une Modal : la ferme comme la croix. */
export function BoutonFermer({ children = "Annuler" }: { children?: ReactNode }) {
  return (
    <button type="button" onClick={use(Fermeture)} className={styles.boutonSecondaire}>
      {children}
    </button>
  );
}

function Boite({ titre, sousTitre, onFermer, children, largeur = "max-w-3xl" }: Props) {
  const boite = useRef<HTMLDivElement>(null);
  const fermer = useRef(onFermer);
  useEffect(() => {
    fermer.current = onFermer;
  }, [onFermer]);

  useEffect(() => {
    const precedent = document.activeElement as HTMLElement | null;
    const premier = boite.current?.querySelector<HTMLElement>("input, select, textarea") ?? boite.current;
    premier?.focus();
    const debordement = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fermer.current();
      } else if (e.key === "Tab" && boite.current) {
        const elements = [...boite.current.querySelectorAll<HTMLElement>(FOCALISABLES)];
        if (elements.length === 0) return;
        const debut = elements[0];
        const fin = elements[elements.length - 1];
        if (e.shiftKey && document.activeElement === debut) {
          e.preventDefault();
          fin.focus();
        } else if (!e.shiftKey && document.activeElement === fin) {
          e.preventDefault();
          debut.focus();
        }
      }
    };
    window.addEventListener("keydown", touche);
    return () => {
      window.removeEventListener("keydown", touche);
      document.body.style.overflow = debordement;
      precedent?.focus?.();
    };
  }, []);

  return (
    <div
      className="modal-fond fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 px-4 py-8 backdrop-blur-sm md:py-14"
      onMouseDown={(e) => e.target === e.currentTarget && onFermer()}
    >
      <div
        ref={boite}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titre"
        tabIndex={-1}
        className={`modal-boite relative w-full ${largeur} overflow-hidden rounded-3xl bg-white shadow-2xl outline-none`}
      >
        <div className="relative overflow-hidden bg-black px-6 py-5 text-white md:px-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.35),transparent)]"
          />
          <h2 id="modal-titre" className="relative pr-10 text-xl font-extrabold tracking-tight">
            {titre}
          </h2>
          {sousTitre && <p className="relative mt-0.5 truncate pr-10 text-[13px] text-white/50">{sousTitre}</p>}
          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-6 md:px-8 md:py-7">{children}</div>
      </div>
    </div>
  );
}
