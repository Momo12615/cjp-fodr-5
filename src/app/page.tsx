import Link from "next/link";
import { Suspense } from "react";

import { BoutonInscription } from "@/components/accueil/BoutonInscription";
import { CommentCaMarche } from "@/components/accueil/CommentCaMarche";
import { HeroAccueil } from "@/components/accueil/HeroAccueil";
import { LiensContact } from "@/components/accueil/LiensContact";
import { SectionAPropos } from "@/components/accueil/SectionAPropos";
import { SectionChampions } from "@/components/accueil/SectionChampions";
import { SectionCoFondateurs } from "@/components/accueil/SectionCoFondateurs";
import { SectionComite } from "@/components/accueil/SectionComite";
import { SectionEvenement } from "@/components/accueil/SectionEvenement";
import { SectionFaq } from "@/components/accueil/SectionFaq";
import { SectionGalerie } from "@/components/accueil/SectionGalerie";
import { SectionImpact } from "@/components/accueil/SectionImpact";
import { SectionPanelistes } from "@/components/accueil/SectionPanelistes";
import { SectionParcours } from "@/components/accueil/SectionParcours";
import { SectionPartenaires } from "@/components/accueil/SectionPartenaires";
import { SectionProjets } from "@/components/accueil/SectionProjets";
import { SectionVerification } from "@/components/accueil/SectionVerification";
import { Statistiques } from "@/components/accueil/Statistiques";
import { BarreNavigation } from "@/components/public/BarreNavigation";
import { PiedDePage } from "@/components/public/PiedDePage";
import { apercuActive } from "@/lib/apercu";
import { editionEnCours } from "@/lib/editions";
import { parcours } from "@/lib/parcours";

/** Accueil : recherche et téléchargement des certificats, formations, présentation du CJP. */
export default async function Accueil() {
  const [{ code, debut, fin, lieu }, etapes] = await Promise.all([editionEnCours(), parcours()]);
  return (
    <>
      <BarreNavigation />
      <main className="flex flex-1 flex-col">
        <HeroAccueil
          forum={{ code, debut, fin, lieu }}
          inscription={
            <Suspense fallback={null}>
              <BoutonInscription />
            </Suspense>
          }
          statistiques={
            <Suspense fallback={null}>
              <Statistiques />
            </Suspense>
          }
        />
        <CommentCaMarche />
        <SectionVerification />
        <Suspense fallback={null}>
          <SectionEvenement />
        </Suspense>
        <Suspense fallback={null}>
          <SectionPanelistes />
        </Suspense>
        <Suspense fallback={null}>
          <SectionAPropos />
        </Suspense>
        <SectionParcours etapes={etapes} />
        <SectionImpact />
        <SectionProjets />
        <SectionChampions />
        <Suspense fallback={null}>
          <SectionGalerie />
        </Suspense>
        <Suspense fallback={null}>
          <SectionCoFondateurs />
        </Suspense>
        <Suspense fallback={null}>
          <SectionComite />
        </Suspense>
        <Suspense fallback={null}>
          <SectionPartenaires />
        </Suspense>
        <SectionFaq contact={<LiensContact />} />
        {apercuActive() && (
          <p className="bg-white pb-10 text-center text-xs text-black/40">
            Développement :{" "}
            <Link href="/apercu" className="underline hover:text-primary">
              tester le moteur de certificats
            </Link>
          </p>
        )}
      </main>
      <PiedDePage />
    </>
  );
}
