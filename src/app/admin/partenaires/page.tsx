import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Handshake, Plus } from "lucide-react";

import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { TYPES_PARTENAIRE, type TypePartenaire } from "@/lib/logos";
import { urlLogo } from "@/lib/partenaires";

import { ActionsPartenaire, FenetrePartenaire, type PartenaireAdmin } from "./Composants";

export const metadata: Metadata = { title: "Partenaires" };
export const instant = false;

const MESSAGES: Record<string, string> = { ajoute: "Partenaire ajouté", modifie: "Modifications enregistrées" };

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function PagePartenaires({ searchParams }: PageProps<"/admin/partenaires">) {
  await exigerAdmin();
  const p = await searchParams;

  const liste = await prisma.partenaire.findMany({
    orderBy: [{ ordre: "asc" }, { createdAt: "asc" }],
    select: { id: true, nom: true, siteWeb: true, type: true, visible: true, updatedAt: true },
  });
  const partenaires: PartenaireAdmin[] = liste.map((x) => ({
    id: x.id,
    nom: x.nom,
    siteWeb: x.siteWeb,
    type: x.type,
    visible: x.visible,
    logo: urlLogo(x),
  }));
  const visibles = partenaires.filter((x) => x.visible).length;

  const nouveau = un(p.nouveau) === "1";
  const aModifier = partenaires.find((x) => x.id === un(p.modifier));
  const message = Object.keys(MESSAGES).find((k) => un(p[k]) === "1");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-black/55">
            <span className="font-bold text-black">{partenaires.length}</span> partenaire{partenaires.length > 1 ? "s" : ""} ·{" "}
            <span className="font-bold text-black">{visibles}</span> visible{visibles > 1 ? "s" : ""} sur l&apos;accueil
          </p>
          <p className="text-[12px] text-black/40">L&apos;ordre ci-dessous est celui de l&apos;accueil.</p>
        </div>
        <Link href="/admin/partenaires?nouveau=1" scroll={false} className={styles.boutonPrincipal}>
          <Plus size={16} /> Ajouter un partenaire
        </Link>
      </div>

      {message && <NotificationDepuisUrl titre={MESSAGES[message]} parametres={Object.keys(MESSAGES)} />}

      {partenaires.length === 0 ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/10 bg-white px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-primary">
            <Handshake size={24} />
          </span>
          <p className="font-extrabold text-black">Aucun partenaire</p>
          <p className="max-w-sm text-sm text-black/50">
            Ajoutez le logo de chaque partenaire : la section « Nos partenaires » de l&apos;accueil s&apos;affiche dès
            qu&apos;il y en a un de visible.
          </p>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {partenaires.map((x, i) => (
            <li
              key={x.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-opacity ${
                x.visible ? "border-black/5" : "border-dashed border-black/15 opacity-60"
              }`}
            >
              <div className="relative flex h-36 items-center justify-center border-b border-black/5 bg-[#fcfcfc] px-8">
                <span className="absolute left-3 top-3 rounded-full bg-black px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-primary">
                  {i + 1}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element -- logo servi par /api/partenaires/[id]/logo */}
                <img src={x.logo} alt={x.nom} loading="lazy" className="max-h-24 max-w-full object-contain" />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-extrabold text-black">{x.nom}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className={`${styles.pastille} ${x.visible ? styles.pastilleSucces : styles.pastilleNeutre}`}>
                      {x.visible ? "Visible" : "Masqué"}
                    </span>
                    {x.type && (
                      <span className={`${styles.pastille} ${styles.pastilleOrange}`}>{TYPES_PARTENAIRE[x.type as TypePartenaire]}</span>
                    )}
                  </div>
                  {x.siteWeb && (
                    <a
                      href={x.siteWeb}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex max-w-full items-center gap-1 truncate text-[12px] font-semibold text-black/45 hover:text-primary"
                    >
                      <ExternalLink size={12} className="shrink-0" /> {x.siteWeb.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                </div>
                <div className="mt-auto flex justify-end border-t border-black/5 pt-2">
                  <ActionsPartenaire p={x} premier={i === 0} dernier={i === partenaires.length - 1} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {nouveau && <FenetrePartenaire />}
      {aModifier && <FenetrePartenaire key={aModifier.id} partenaire={aModifier} />}
    </div>
  );
}
