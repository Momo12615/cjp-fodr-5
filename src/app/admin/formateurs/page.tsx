import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Presentation } from "lucide-react";

import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { urlPhotoFormateur } from "@/lib/formateurs";

import { ActionsFormateur, AvatarInitiales, FenetreFormateur, type FormateurAdmin } from "./Composants";

export const metadata: Metadata = { title: "Formateurs" };
export const instant = false;

const MESSAGES: Record<string, string> = { ajoute: "Formateur ajouté", modifie: "Modifications enregistrées" };

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function PageFormateurs({ searchParams }: PageProps<"/admin/formateurs">) {
  await exigerAdmin();
  const p = await searchParams;

  const liste = await prisma.formateur.findMany({
    orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
    select: { id: true, nom: true, specialite: true, fonction: true, bio: true, visible: true, photoCle: true, updatedAt: true, _count: { select: { formations: true } } },
  });
  const formateurs: FormateurAdmin[] = liste.map((f) => ({
    id: f.id,
    nom: f.nom,
    specialite: f.specialite,
    fonction: f.fonction,
    bio: f.bio,
    visible: f.visible,
    photo: urlPhotoFormateur(f),
  }));
  const formations = new Map(liste.map((f) => [f.id, f._count.formations]));
  const visibles = formateurs.filter((f) => f.visible).length;

  const nouveau = un(p.nouveau) === "1";
  const aModifier = formateurs.find((f) => f.id === un(p.modifier));
  const message = Object.keys(MESSAGES).find((k) => un(p[k]) === "1");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-black/55">
            <span className="font-bold text-black">{formateurs.length}</span> formateur{formateurs.length > 1 ? "s" : ""} ·{" "}
            <span className="font-bold text-black">{visibles}</span> visible{visibles > 1 ? "s" : ""} sur l&apos;accueil
          </p>
          <p className="text-[12px] text-black/40">
            Affichés dans « Nos formateurs » sur l&apos;accueil, dans cet ordre ; les flèches règlent l&apos;ordre.
          </p>
        </div>
        <Link href="/admin/formateurs?nouveau=1" scroll={false} className={styles.boutonPrincipal}>
          <Plus size={16} /> Ajouter un formateur
        </Link>
      </div>

      {message && <NotificationDepuisUrl titre={MESSAGES[message]} parametres={Object.keys(MESSAGES)} />}

      {formateurs.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/10 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-primary">
            <Presentation size={24} />
          </span>
          <p className="font-extrabold text-black">Aucun formateur</p>
          <p className="max-w-sm text-sm text-black/50">
            Ajoutez le nom et la spécialité de chaque formateur (photo et présentation facultatives) : la section
            « Nos formateurs » s&apos;affiche sur l&apos;accueil dès qu&apos;il y en a un visible.
          </p>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {formateurs.map((f, i) => (
            <li
              key={f.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-opacity ${
                f.visible ? "border-black/5" : "border-dashed border-black/15 opacity-60"
              }`}
            >
              <div className="relative flex aspect-[4/3] items-center justify-center bg-black">
                <span className="absolute left-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-extrabold text-black">
                  {i + 1}
                </span>
                {f.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- photo servie par /api/formateurs/[id]/photo
                  <img src={f.photo} alt={f.nom} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <AvatarInitiales nom={f.nom} className="h-24 w-24 text-3xl" />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-extrabold text-black">{f.nom}</p>
                  <p className="truncate text-[12px] font-bold uppercase tracking-wider text-primary">{f.specialite}</p>
                  {f.fonction && <p className="truncate text-[12px] text-black/60">{f.fonction}</p>}
                  {f.bio && <p className="mt-1.5 line-clamp-2 text-[12px] text-black/50">{f.bio}</p>}
                  <p className="mt-1.5 text-[11px] text-black/40">
                    {formations.get(f.id) ? `${formations.get(f.id)} formation${formations.get(f.id)! > 1 ? "s" : ""}` : "Aucune formation affectée"}
                  </p>
                  <span className={`${styles.pastille} ${f.visible ? styles.pastilleSucces : styles.pastilleNeutre} mt-2`}>
                    {f.visible ? "Visible" : "Masqué"}
                  </span>
                </div>
                <div className="mt-auto flex justify-end border-t border-black/5 pt-2">
                  <ActionsFormateur f={f} premier={i === 0} dernier={i === formateurs.length - 1} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {nouveau && <FenetreFormateur />}
      {aModifier && <FenetreFormateur key={aModifier.id} formateur={aModifier} />}
    </div>
  );
}
