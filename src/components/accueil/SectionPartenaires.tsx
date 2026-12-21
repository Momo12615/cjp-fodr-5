import Image from "next/image";

import { logosPartenaires } from "@/lib/medias";
import { FORMATEURS, PARTENAIRES_INFOS, PARTENAIRES_TEXTE } from "@/lib/site";

import { BandeauPartenaires, type Partenaire } from "./BandeauPartenaires";
import { Revelation } from "./Revelation";

/** « orange-guinee_2.png » → « Orange Guinee 2 » */
function nomDepuisFichier(fichier: string): string {
  return fichier
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());
}

/**
 * Partenaires (logos de public/logo_partenaire, en bandeau qui défile et en grille)
 * et formateurs (src/lib/site.ts). Chaque partie n'apparaît que si elle a du contenu.
 */
export async function SectionPartenaires() {
  const logos = await logosPartenaires();
  const partenaires: Partenaire[] = logos.map((l) => ({
    logo: l.src,
    nom: PARTENAIRES_INFOS[l.fichier]?.nom ?? nomDepuisFichier(l.fichier),
    url: PARTENAIRES_INFOS[l.fichier]?.url,
    largeur: l.largeur,
    hauteur: l.hauteur,
  }));

  if (partenaires.length === 0 && FORMATEURS.length === 0) return null;

  return (
    <section id="partenaires" className="scroll-mt-20 overflow-hidden bg-[#fcfcfc] px-4 pt-10 pb-10 md:pt-12 md:pb-12">
      {partenaires.length > 0 && (
        <Revelation className="mx-auto max-w-6xl">
          <p data-revele className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            Ils nous soutiennent
          </p>
          <h2
            data-revele
            className="mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]"
          >
            NOS <span className="font-light italic text-primary">PARTENAIRES</span>
          </h2>
          {PARTENAIRES_TEXTE && (
            <p data-revele className="mx-auto mt-4 max-w-2xl text-center text-black/60">
              {PARTENAIRES_TEXTE}
            </p>
          )}
          <div data-revele>
            <BandeauPartenaires partenaires={partenaires} />
          </div>
        </Revelation>
      )}

      {FORMATEURS.length > 0 && (
        <Revelation className={`mx-auto max-w-6xl ${partenaires.length > 0 ? "mt-28" : ""}`}>
          <p data-revele className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            Ils transmettent
          </p>
          <h2
            data-revele
            className="mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]"
          >
            NOS <span className="font-light italic text-primary">FORMATEURS</span>
          </h2>
          <ul className="mt-14 grid grid-cols-2 gap-6 md:grid-cols-4">
            {FORMATEURS.map((f) => (
              <li key={f.nom} data-revele className="group text-center">
                <div className="relative mx-auto aspect-square w-full max-w-[220px] overflow-hidden rounded-2xl bg-black">
                  <Image
                    src={f.photo}
                    alt={f.nom}
                    fill
                    sizes="220px"
                    className="object-cover grayscale transition duration-700 group-hover:scale-105 group-hover:grayscale-0"
                  />
                </div>
                <p className="mt-4 font-bold text-black">{f.nom}</p>
                <p className="text-xs uppercase tracking-wider text-primary">{f.specialite}</p>
              </li>
            ))}
          </ul>
        </Revelation>
      )}
    </section>
  );
}
