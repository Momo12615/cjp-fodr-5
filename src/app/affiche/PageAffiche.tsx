import { after, connection } from "next/server";
import { CircleX } from "lucide-react";

import { EditeurAffiche } from "@/components/affiche/EditeurAffiche";
import { estModeleAffiche, estRoleAffiche, evenementAffiche, type ModeleAffiche, type RoleAffiche } from "@/lib/affiche";
import { prisma } from "@/lib/db";
import { codeLienValide, etatLien } from "@/lib/liens";
import { partenairesPublics } from "@/lib/partenaires";
import { editionEnCours } from "@/lib/editions";

import { compterTelechargementAffiche } from "./actions";

async function heureRequete(): Promise<number> {
  await connection();
  return Date.now();
}

function Cadre({ children }: { children: React.ReactNode }) {
  return (
    <main className="circuit-bg flex min-h-dvh flex-1 flex-col justify-center px-4 py-8 md:py-14">
      <div className="relative z-[2] mx-auto w-full max-w-4xl">{children}</div>
    </main>
  );
}

/**
 * Générateur public d'affiches « J'y serai ! ». Sans `code` : accessible à tous, rôle au choix.
 * Avec `code` : lien partagé (visites et téléchargements comptés, rôle éventuellement imposé).
 */
export async function PageAffiche({ code }: { code?: string }) {
  const maintenant = await heureRequete();

  let roleImpose: RoleAffiche | null = null;
  let modeleImpose: ModeleAffiche | null = null;
  if (code !== undefined) {
    const lien = codeLienValide(code)
      ? await prisma.lienFlasher.findUnique({ where: { code }, select: { id: true, actif: true, expireLe: true, role: true, modele: true } })
      : null;
    const etat = lien ? etatLien(lien, maintenant) : null;
    if (!lien || etat !== "actif") {
      return (
        <Cadre>
          <div className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm md:p-10">
            <CircleX className="mx-auto text-black/30" size={52} strokeWidth={1.6} />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-black">{etat === "expire" ? "Lien expiré" : "Lien indisponible"}</h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-black/55">Ce lien de création d&apos;affiche n&apos;est plus valide. Demandez un nouveau lien aux organisateurs.</p>
          </div>
        </Cadre>
      );
    }
    roleImpose = lien.role && estRoleAffiche(lien.role) ? lien.role : null;
    modeleImpose = lien.modele && estModeleAffiche(lien.modele) ? lien.modele : null;
    const id = lien.id;
    after(() => prisma.lienFlasher.update({ where: { id }, data: { visites: { increment: 1 } } }).catch(() => undefined));
  }

  const forum = await editionEnCours();
  const partenaires = (await partenairesPublics()).map((p) => ({ nom: p.nom, logo: p.logo, largeur: p.largeur, hauteur: p.hauteur }));

  return (
    <Cadre>
      <section className="relative overflow-hidden rounded-t-2xl bg-[#0b3d2b] px-6 py-8 text-white md:px-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.3),transparent)]"
        />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.4em] text-primary">
            {forum.code} · {forum.edition}
          </p>
          <h1 className="mt-3 text-[1.9rem] font-extrabold leading-[1.1] tracking-tighter md:text-[2.4rem]">
            J&apos;Y SERAI <span className="font-light italic text-primary">!</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/65">
            Créez votre affiche pour le {forum.code} ({forum.theme}) : choisissez un modèle, ajoutez votre photo, votre nom et votre profession, puis
            téléchargez-la et partagez-la en story.
          </p>
        </div>
      </section>
      <div className="relative rounded-b-2xl border border-t-0 border-gray-200 bg-white p-5 shadow-sm md:p-10">
        <EditeurAffiche
          evenement={evenementAffiche(forum)}
          partenaires={partenaires}
          panels={forum.panels}
          roleImpose={roleImpose}
          modeleImpose={modeleImpose}
          surTelechargement={code ? compterTelechargementAffiche.bind(null, code) : undefined}
        />
      </div>
    </Cadre>
  );
}
