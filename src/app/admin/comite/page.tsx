import type { Metadata } from "next";
import Link from "next/link";
import { Plus, UsersRound } from "lucide-react";

import { OngletsEditions } from "@/components/admin/OngletsEditions";
import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { urlPhoto } from "@/lib/comite";
import { PictoComite } from "@/components/comite/PictoComite";
import { prisma } from "@/lib/db";
import { choisirEdition } from "@/lib/editions";
import { iconePoste, ORDRE_POLES, POLES_COMITE } from "@/lib/organigramme";

import { ActionsMembre, BoutonReprendreComite, FenetreMembre, type MembreAdmin } from "./Composants";

export const metadata: Metadata = { title: "Comité" };
export const instant = false;

const MESSAGES: Record<string, string> = { ajoute: "Membre ajouté", modifie: "Modifications enregistrées" };

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function PageComite({ searchParams }: PageProps<"/admin/comite">) {
  await exigerAdmin();
  const p = await searchParams;

  const [{ enCours, editions, forum }, parEdition] = await Promise.all([
    choisirEdition(un(p.edition)),
    prisma.membreComite.groupBy({ by: ["evenement"], _count: { _all: true } }),
  ]);
  const nombreDe = new Map(parEdition.map((g) => [g.evenement, g._count._all]));
  const autres = editions.filter((e) => e.code !== forum.code && nombreDe.has(e.code));

  const liste = await prisma.membreComite.findMany({
    where: { evenement: forum.code },
    orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
    select: { id: true, nom: true, poste: true, pole: true, visible: true, photoCle: true, updatedAt: true },
  });
  const membres: MembreAdmin[] = liste.map((m) => ({
    id: m.id,
    nom: m.nom,
    poste: m.poste,
    pole: m.pole,
    evenement: forum.code,
    visible: m.visible,
    photo: urlPhoto(m),
  }));
  const poles = ORDRE_POLES.map((pole) => ({ pole, membres: membres.filter((m) => m.pole === pole) })).filter((g) => g.membres.length > 0);
  const visibles = membres.filter((m) => m.visible).length;

  const nouveau = un(p.nouveau) === "1";
  const aModifier = membres.find((m) => m.id === un(p.modifier));
  const message = Object.keys(MESSAGES).find((k) => un(p[k]) === "1");

  return (
    <div className="flex flex-col gap-6">
      <OngletsEditions chemin="/admin/comite" editions={editions} choisie={forum.code} enCours={enCours.code} nombres={nombreDe} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-black/55">
            <span className="font-bold text-black">{membres.length}</span> membre{membres.length > 1 ? "s" : ""} ·{" "}
            <span className="font-bold text-black">{visibles}</span> visible{visibles > 1 ? "s" : ""} {forum.code === enCours.code ? "sur l'accueil" : `(affichés quand ${forum.code} sera en cours)`}
          </p>
          <p className="text-[12px] text-black/40">
            Un pôle = un étage de l&apos;organigramme de l&apos;accueil, de haut en bas ; les flèches règlent l&apos;ordre dans le pôle.
          </p>
        </div>
        <Link href={`/admin/comite?edition=${encodeURIComponent(forum.code)}&nouveau=1`} scroll={false} className={styles.boutonPrincipal}>
          <Plus size={16} /> Ajouter un membre
        </Link>
      </div>

      {message && <NotificationDepuisUrl titre={MESSAGES[message]} parametres={Object.keys(MESSAGES)} />}

      {membres.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/10 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-primary">
            <UsersRound size={24} />
          </span>
          <p className="font-extrabold text-black">Aucun membre au comité du {forum.code}</p>
          <p className="max-w-sm text-sm text-black/50">
            Ajoutez le nom, le poste et le pôle de chaque membre (photo facultative) : l&apos;organigramme du comité
            s&apos;affiche sur l&apos;accueil dès qu&apos;il y a un membre visible.
          </p>
          {autres.map((e) => (
            <BoutonReprendreComite key={e.code} depuis={e.code} vers={forum.code} nombre={nombreDe.get(e.code) ?? 0} />
          ))}
        </section>
      ) : (
        <div className="flex flex-col gap-8">
          {poles.map(({ pole, membres: duPole }, n) => (
            <section key={pole} className="flex flex-col gap-3">
              <h2 className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-[0.15em] text-black">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black text-[11px] text-primary">{n + 1}</span>
                {POLES_COMITE[pole]}
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {duPole.map((m, i) => (
                  <li
                    key={m.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-opacity ${
                      m.visible ? "border-black/5" : "border-dashed border-black/15 opacity-60"
                    }`}
                  >
                    <div className="relative flex aspect-[4/3] items-center justify-center bg-black">
                      {m.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- photo servie par /api/comite/[id]/photo
                        <img src={m.photo} alt={m.nom} loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-primary">
                          <PictoComite icone={iconePoste(m.poste, m.pole)} className="h-11 w-11 text-primary" />
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-3 p-4">
                      <div className="min-w-0">
                        <p className="truncate font-extrabold text-black">{m.nom}</p>
                        <p className="truncate text-[12px] font-bold uppercase tracking-wider text-primary">{m.poste}</p>
                        <span className={`${styles.pastille} ${m.visible ? styles.pastilleSucces : styles.pastilleNeutre} mt-2`}>
                          {m.visible ? "Visible" : "Masqué"}
                        </span>
                      </div>
                      <div className="mt-auto flex justify-end border-t border-black/5 pt-2">
                        <ActionsMembre m={m} premier={i === 0} dernier={i === duPole.length - 1} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {nouveau && <FenetreMembre evenement={forum.code} />}
      {aModifier && <FenetreMembre key={aModifier.id} membre={aModifier} evenement={forum.code} />}
    </div>
  );
}
