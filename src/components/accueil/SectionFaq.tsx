"use client";

import { Minus, Plus } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";

import { gsap, useGSAP } from "@/lib/gsap";

import { Revelation } from "./Revelation";

const QUESTIONS: { q: string; r: ReactNode }[] = [
  {
    q: "Je ne trouve pas mon certificat",
    r: (
      <>
        Essayez avec votre seul nom de famille, puis avec votre prénom : il faut au moins 3 lettres, accents et
        majuscules n&apos;ont pas d&apos;importance. Votre nom doit être écrit comme sur la liste de présence de la
        formation. Si rien ne s&apos;affiche, contactez le CJP (ci-dessous) en précisant la formation suivie.
      </>
    ),
  },
  {
    q: "Mon nom est mal écrit sur le certificat",
    r: (
      <>
        Contactez le CJP en indiquant le code imprimé sous le QR code (par exemple CJP-26-7K3Q9X) et
        l&apos;orthographe correcte. Le certificat corrigé sera téléchargeable ici.
      </>
    ),
  },
  {
    q: "J'ai suivi plusieurs formations",
    r: (
      <>
        Vous avez un certificat par formation. Ils apparaissent tous dans les résultats de la recherche : chacun se
        télécharge séparément.
      </>
    ),
  },
  {
    q: "Comment un recruteur vérifie-t-il mon certificat ?",
    r: (
      <>
        En scannant le QR code du certificat, ou en saisissant son code dans le bandeau « Vérifiez un certificat »
        de cette page. La page de vérification indique si le certificat est authentique, à quel nom et pour quelle
        formation.
      </>
    ),
  },
  {
    q: "Pourquoi mon certificat FODR-4 a-t-il un code ?",
    r: (
      <>
        Les certificats des éditions précédentes ont été repris sur cette plateforme. La version téléchargée ici
        porte un code et un QR code uniques, qui permettent de vérifier son authenticité en ligne.
      </>
    ),
  },
  {
    q: "Mes données sont-elles publiques ?",
    r: (
      <>
        La recherche ne montre que quelques résultats à la fois et exige une partie de votre nom : on ne peut pas
        parcourir la liste des participants. Détails dans la page « Mentions et confidentialité ».
      </>
    ),
  },
];

function Question({ q, r }: { q: string; r: ReactNode }) {
  const [ouverte, setOuverte] = useState(false);
  const corps = useRef<HTMLDivElement>(null);
  const id = useId();

  useGSAP(
    () => {
      const el = corps.current;
      if (!el) return;
      const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(el, {
        height: ouverte ? "auto" : 0,
        autoAlpha: ouverte ? 1 : 0,
        duration: reduit ? 0 : 0.5,
        ease: "power3.inOut",
      });
    },
    { dependencies: [ouverte] },
  );

  return (
    <li data-revele className="border-b border-black/10">
      <h3>
        <button
          type="button"
          aria-expanded={ouverte}
          aria-controls={id}
          onClick={() => setOuverte((o) => !o)}
          className="group flex w-full items-center justify-between gap-6 py-6 text-left"
        >
          <span className="text-base font-bold text-black transition-colors group-hover:text-primary md:text-lg">{q}</span>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
              ouverte ? "bg-primary text-black" : "bg-black text-primary"
            }`}
          >
            {ouverte ? <Minus className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          </span>
        </button>
      </h3>
      <div id={id} ref={corps} className="invisible h-0 overflow-hidden opacity-0" role="region">
        <p className="pb-6 pr-12 text-sm leading-relaxed text-black/60 md:text-base">{r}</p>
      </div>
    </li>
  );
}

/** Questions fréquentes (certificat introuvable, nom mal écrit…) et contacts du CJP. */
export function SectionFaq({ contact }: { contact?: ReactNode }) {
  return (
    <section id="aide" className="scroll-mt-20 bg-[#fcfcfc] px-4 pt-10 pb-16 md:pt-12 md:pb-20">
      <Revelation className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.6fr]">
        <div>
          <p data-revele className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            Aide
          </p>
          <h2
            data-revele
            className="mt-3 text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3rem]"
          >
            CERTIFICAT <span className="font-light italic text-primary">INTROUVABLE ?</span>
          </h2>
          <p data-revele className="mt-4 text-black/60">
            Les réponses aux questions les plus fréquentes. Toujours bloqué ? Écrivez au CJP.
          </p>
          {contact && (
            <div data-revele className="mt-6">
              {contact}
            </div>
          )}
        </div>
        <ul>
          {QUESTIONS.map((x) => (
            <Question key={x.q} {...x} />
          ))}
        </ul>
      </Revelation>
    </section>
  );
}
