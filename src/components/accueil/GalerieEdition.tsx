"use client";

import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import type { Media } from "@/lib/medias";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

const VISIBLES = 9;

/**
 * Mosaïque de photos (colonnes façon « masonry »), révélée au défilement ; les premières
 * sont visibles, le reste s'affiche avec « Voir toutes les photos ». Un clic ouvre la
 * visionneuse plein écran (flèches, Échap, glisser du doigt).
 */
export function GalerieEdition({ photos, edition }: { photos: Media[]; edition: string }) {
  const racine = useRef<HTMLDivElement>(null);
  const [toutes, setToutes] = useState(false);
  const [ouverte, setOuverte] = useState<number | null>(null);
  const affichees = toutes ? photos : photos.slice(0, VISIBLES);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const cartes = gsap.utils.toArray<HTMLElement>(".galerie-carte:not([data-vue])");
        if (!cartes.length) return;
        cartes.forEach((c) => c.setAttribute("data-vue", ""));
        gsap.set(cartes, { autoAlpha: 0, y: 60, scale: 0.94 });
        ScrollTrigger.batch(cartes, {
          start: "top 92%",
          once: true,
          onEnter: (lot) =>
            gsap.to(lot, { autoAlpha: 1, y: 0, scale: 1, duration: 1, stagger: 0.08, ease: "expo.out", overwrite: true }),
        });
        ScrollTrigger.refresh();
      });
    },
    { scope: racine, dependencies: [toutes] },
  );

  return (
    <div ref={racine}>
      <ul className="mt-14 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
        {affichees.map((p, i) => (
          <li key={p.src} className="galerie-carte break-inside-avoid">
            <button
              type="button"
              onClick={() => setOuverte(i)}
              className="group relative block w-full overflow-hidden rounded-2xl bg-black/5 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary"
            >
              <Image
                src={p.src}
                alt={`${edition}, photo ${i + 1} sur ${photos.length}`}
                width={p.largeur}
                height={p.hauteur}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="h-auto w-full transition duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 flex items-end justify-end bg-gradient-to-t from-black/60 via-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                <span className="m-4 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-black">
                  <Expand className="h-4 w-4" aria-hidden="true" />
                </span>
              </span>
              <span className="sr-only">Agrandir la photo {i + 1}</span>
            </button>
          </li>
        ))}
      </ul>

      {!toutes && photos.length > VISIBLES && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setToutes(true)}
            className="btn-primary rounded-full px-8 py-3.5 text-[12px] font-semibold uppercase tracking-[0.2em]"
          >
            Voir toutes les photos ({photos.length})
          </button>
        </div>
      )}

      {ouverte !== null && (
        <Visionneuse photos={photos} index={ouverte} edition={edition} onChanger={setOuverte} onFermer={() => setOuverte(null)} />
      )}
    </div>
  );
}

function Visionneuse({
  photos,
  index,
  edition,
  onChanger,
  onFermer,
}: {
  photos: Media[];
  index: number;
  edition: string;
  onChanger: (i: number) => void;
  onFermer: () => void;
}) {
  const fond = useRef<HTMLDivElement>(null);
  const fermer = useRef<HTMLButtonElement>(null);
  const depart = useRef<number | null>(null);
  const photo = photos[index];

  const aller = useCallback((pas: number) => onChanger((index + pas + photos.length) % photos.length), [index, onChanger, photos.length]);

  // Clavier, défilement bloqué, focus sur « Fermer » puis rendu à l'élément d'origine.
  useEffect(() => {
    const precedent = document.activeElement as HTMLElement | null;
    fermer.current?.focus();
    const debordement = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFermer();
      else if (e.key === "ArrowRight") aller(1);
      else if (e.key === "ArrowLeft") aller(-1);
      else if (e.key === "Tab") {
        // Le focus reste dans la visionneuse.
        const boutons = fond.current?.querySelectorAll<HTMLElement>("button");
        if (!boutons?.length) return;
        const premier = boutons[0];
        const dernier = boutons[boutons.length - 1];
        if (e.shiftKey && document.activeElement === premier) {
          e.preventDefault();
          dernier.focus();
        } else if (!e.shiftKey && document.activeElement === dernier) {
          e.preventDefault();
          premier.focus();
        }
      }
    };
    window.addEventListener("keydown", touche);
    return () => {
      window.removeEventListener("keydown", touche);
      document.body.style.overflow = debordement;
      precedent?.focus();
    };
  }, [aller, onFermer]);

  useGSAP(
    () => {
      gsap.fromTo(".visionneuse-image", { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: "power3.out" });
    },
    { scope: fond, dependencies: [index] },
  );

  return (
    <div
      ref={fond}
      role="dialog"
      aria-modal="true"
      aria-label={`${edition}, photo ${index + 1} sur ${photos.length}`}
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/95 p-4 backdrop-blur"
      onClick={(e) => e.target === e.currentTarget && onFermer()}
      onTouchStart={(e) => (depart.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (depart.current === null) return;
        const dx = e.changedTouches[0].clientX - depart.current;
        if (Math.abs(dx) > 50) aller(dx < 0 ? 1 : -1);
        depart.current = null;
      }}
    >
      <button
        ref={fermer}
        type="button"
        onClick={onFermer}
        className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-primary hover:text-black"
      >
        <X className="h-5 w-5" aria-hidden="true" />
        <span className="sr-only">Fermer</span>
      </button>
      <button
        type="button"
        onClick={() => aller(-1)}
        className="absolute left-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-primary hover:text-black md:left-6"
      >
        <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        <span className="sr-only">Photo précédente</span>
      </button>
      <div className="visionneuse-image relative h-[80vh] w-[min(92vw,1200px)]">
        <Image key={photo.src} src={photo.src} alt="" fill sizes="92vw" className="object-contain" priority />
      </div>
      <button
        type="button"
        onClick={() => aller(1)}
        className="absolute right-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-primary hover:text-black md:right-6"
      >
        <ChevronRight className="h-6 w-6" aria-hidden="true" />
        <span className="sr-only">Photo suivante</span>
      </button>
      <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs font-semibold uppercase tracking-[0.3em] text-white/60">
        {index + 1} / {photos.length}
      </p>
    </div>
  );
}
