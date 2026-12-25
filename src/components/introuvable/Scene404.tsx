import Image from "next/image";

import { Animation } from "./Animation";

/** Tranche de la pièce : anneaux empilés entre les deux faces. */
const TRANCHE = [-3, -2, -1, 0, 1, 2, 3];

/**
 * Le « 404 » animé, partagé par la page publique et l'administration. Son parent doit porter les
 * classes `page-404 relative overflow-hidden` : l'animation en occupe toute la surface.
 */
export function Scene404({ taille }: { taille: string }) {
  return (
    <>
      <div aria-hidden="true" className="hero-grille pointer-events-none absolute inset-0" />
      <Animation />

      {/* « 404 », avec le logo du club pour zéro */}
      <div
        data-scene
        aria-hidden="true"
        className={`relative flex select-none items-center justify-center font-extrabold leading-none tracking-tighter text-primary ${taille}`}
      >
        <span data-quatre className="intro-404">
          4
        </span>
        {/* Taille liée à celle des chiffres ; léger décalage pour compenser le blanc à gauche du « 4 » */}
        <div className="intro-404 relative -mx-[0.02em] h-[0.93em] w-[0.93em] translate-x-[0.03em] [perspective:4em]">
          <div data-piece className="absolute inset-0 cursor-pointer [transform-style:preserve-3d]">
            {TRANCHE.map((z) => (
              <span
                key={z}
                className="absolute inset-[11%] rounded-full border-[0.012em] border-[#a86400] bg-[#0d0800]"
                style={{ transform: `translateZ(${z * 0.008}em)` }}
              />
            ))}
            {[0, 180].map((tour) => (
              <Image
                key={tour}
                src="/logo.png"
                alt=""
                width={467}
                height={534}
                sizes="(min-width: 768px) 254px, (min-width: 640px) 194px, 120px"
                draggable={false}
                className="absolute inset-0 h-full w-full object-contain [backface-visibility:hidden]"
                style={{ transform: `rotateY(${tour}deg) translateZ(0.027em)` }}
              />
            ))}
          </div>
        </div>
        <span data-quatre className="intro-404">
          4
        </span>
      </div>
    </>
  );
}
