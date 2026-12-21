import { photosEditionPrecedente } from "@/lib/medias";
import { EDITION_PRECEDENTE } from "@/lib/site";

import { GalerieEdition } from "./GalerieEdition";

/** Galerie de l'édition précédente : toutes les photos de public/fodr-4. */
export async function SectionGalerie() {
  const photos = await photosEditionPrecedente();
  if (photos.length === 0) return null;
  return (
    <section id="galerie" className="scroll-mt-20 overflow-hidden bg-white px-4 pt-16 pb-10 md:pt-20 md:pb-12">
      <div className="mx-auto max-w-6xl">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
          Retour sur l&apos;édition précédente
        </p>
        <h2 className="mt-3 text-center text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[3.2rem]">
          {EDITION_PRECEDENTE.code} <span className="font-light italic text-primary">EN IMAGES</span>
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-black/60">{EDITION_PRECEDENTE.nom}, Université de Labé.</p>
        <GalerieEdition photos={photos} edition={EDITION_PRECEDENTE.code} />
      </div>
    </section>
  );
}
