import type { Metadata } from "next";

import { LiensContact } from "@/components/accueil/LiensContact";
import { BarreNavigation } from "@/components/public/BarreNavigation";
import { PiedDePage } from "@/components/public/PiedDePage";
import { HEBERGEUR } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mentions et confidentialité",
  description: "Éditeur de la plateforme des certificats du CJP et traitement des données personnelles.",
};

/** Mentions et confidentialité : décrit ce que fait réellement la plateforme des données. */
export default function Confidentialite() {
  return (
    <>
      <BarreNavigation />
      <main className="circuit-bg flex-1 px-4 pb-24 pt-[130px]">
        <article className="relative z-[2] mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-8 shadow-sm md:p-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">Informations</p>
          <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.1] tracking-tighter text-black md:text-[2.6rem]">
            MENTIONS ET <span className="font-light italic text-primary">CONFIDENTIALITÉ</span>
          </h1>

          <div className="mt-10 flex flex-col gap-10 text-[15px] leading-relaxed text-black/70 [&_h2]:mb-3 [&_h2]:text-sm [&_h2]:font-bold [&_h2]:uppercase [&_h2]:tracking-[0.2em] [&_h2]:text-black [&_li]:ml-5 [&_li]:list-disc">
            <section>
              <h2>Éditeur</h2>
              <p>
                Cette plateforme est éditée par le Club des Jeunes Programmeurs (CJP), Université de Labé. Elle sert
                à délivrer et à vérifier les certificats des formations organisées par le CJP.
              </p>
              {HEBERGEUR && <p className="mt-2">Hébergement : {HEBERGEUR}.</p>}
            </section>

            <section>
              <h2>Données conservées</h2>
              <ul className="flex flex-col gap-1">
                <li>pour chaque participant : nom et prénom, formations suivies ;</li>
                <li>
                  lors de l&apos;inscription à une formation : sexe, numéro de téléphone, adresse e-mail (facultative),
                  niveau de licence et département. Ces informations servent uniquement à organiser les formations
                  (contacter les inscrits, gérer les places) et à établir des statistiques globales ; elles ne sont
                  jamais affichées publiquement. Le numéro de téléphone sert aussi à éviter les doubles inscriptions ;
                </li>
                <li>
                  pour chaque certificat : le nom imprimé, la formation, la date de délivrance, un code unique et le
                  nombre de téléchargements et de vérifications (sans autre information sur les visiteurs) ;
                </li>
                <li>
                  pour les panélistes : nom, fonction, présentation et photo, publiés sur le site et les affiches après
                  validation ; numéro de téléphone et adresse e-mail, réservés aux organisateurs ;
                </li>
                <li>pour les administrateurs : nom, adresse e-mail, mot de passe chiffré et journal des actions.</li>
              </ul>
            </section>

            <section>
              <h2>Recherche publique</h2>
              <p>
                La recherche d&apos;un certificat exige au moins 3 lettres d&apos;un nom ; elle n&apos;affiche que 8
                résultats au plus, et le nombre de recherches est limité par adresse : il n&apos;est pas possible de
                parcourir la liste des participants. Seuls le nom, la formation et ses dates sont affichés.
              </p>
            </section>

            <section>
              <h2>Vérification</h2>
              <p>
                Toute personne qui dispose du code d&apos;un certificat (imprimé sous son QR code) peut vérifier son
                authenticité : la page indique le nom, la formation et ses dates.
              </p>
            </section>

            <section>
              <h2>Cookies et mesure d&apos;audience</h2>
              <p>
                Aucun cookie publicitaire ni outil de mesure d&apos;audience. Un cookie de session est déposé
                uniquement pour les administrateurs connectés. Le navigateur garde aussi deux préférences locales :
                l&apos;écran d&apos;ouverture déjà vu et l&apos;animation mise en pause.
              </p>
            </section>

            <section>
              <h2>Vos droits</h2>
              <p>
                Pour faire corriger ou supprimer vos informations, ou pour toute question, contactez le CJP :
              </p>
              <div className="mt-4">
                <LiensContact />
              </div>
            </section>
          </div>
        </article>
      </main>
      <PiedDePage />
    </>
  );
}
