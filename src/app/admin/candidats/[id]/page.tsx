import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, CalendarDays, Download, ExternalLink, GraduationCap, Mail, Pencil, Phone, ShieldCheck } from "lucide-react";

import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { nomComplet, type SaisieCandidat } from "@/lib/candidats";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";

import { FenetreCandidat, SuppressionCandidat } from "./FicheCandidat";

export const metadata: Metadata = { title: "Fiche candidat" };
export const instant = false;

const STATUTS: Record<string, { texte: string; classe: string }> = {
  EN_ATTENTE: { texte: "En attente", classe: styles.pastilleOrange },
  VALIDEE: { texte: "Validée", classe: styles.pastilleSucces },
  REFUSEE: { texte: "Refusée", classe: "bg-red-50 text-red-700" },
  PRESENT: { texte: "Présent", classe: styles.pastilleSucces },
  ABSENT: { texte: "Absent", classe: styles.pastilleNeutre },
};

function un(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function PageCandidat({ params, searchParams }: PageProps<"/admin/candidats/[id]">) {
  await exigerAdmin();
  const { id } = await params;
  const p = await searchParams;
  const enModification = un(p.modifier) === "1";
  const enregistre = un(p.enregistre) === "1";
  const certificatsMaj = Number.parseInt(un(p.certificats), 10) || 0;

  const c = await prisma.candidat.findUnique({
    where: { id },
    select: {
      id: true,
      prenom: true,
      nom: true,
      email: true,
      telephone: true,
      createdAt: true,
      inscriptions: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          statut: true,
          formation: { select: { id: true, titre: true, dateDebut: true, dateFin: true, evenement: true } },
          certificat: {
            select: { code: true, nomAffiche: true, delivreLe: true, telechargements: true, verifications: true, revoque: true, historique: true },
          },
        },
      },
    },
  });
  if (!c) notFound();

  const nom = nomComplet(c.prenom, c.nom);
  const certificats = c.inscriptions.filter((i) => i.certificat).length;
  const initiale: SaisieCandidat = {
    prenom: c.prenom,
    nom: c.nom,
    email: c.email ?? "",
    telephone: c.telephone ?? "",
    majCertificats: true,
  };
  const initiales = nom
    .split(" ")
    .slice(0, 2)
    .map((m) => m[0])
    .join("");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/candidats" className="inline-flex w-fit items-center gap-2 text-[13px] font-bold text-black/50 hover:text-primary">
          <ArrowLeft size={15} /> Tous les candidats
        </Link>
        <Link href={`/admin/candidats/${c.id}?modifier=1`} scroll={false} className={styles.boutonPrincipal}>
          <Pencil size={15} /> Modifier la fiche
        </Link>
      </div>

      {enregistre && (
        <p role="status" className={styles.alerteSucces}>
          Fiche enregistrée.
          {certificatsMaj > 0 &&
            ` Nom mis à jour sur ${certificatsMaj} certificat${certificatsMaj > 1 ? "s" : ""}.`}
        </p>
      )}

      {/* En-tête */}
      <section className="relative overflow-hidden rounded-3xl bg-black px-6 py-7 text-white md:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.3),transparent)]"
        />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-black">
            {initiales}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-extrabold tracking-tight md:text-3xl">{nom}</h2>
            <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-white/55">
              {c.email && (
                <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Mail size={14} /> {c.email}
                </a>
              )}
              {c.telephone && (
                <a href={`tel:${c.telephone.replace(/\s+/g, "")}`} className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Phone size={14} /> {c.telephone}
                </a>
              )}
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} /> Ajouté le {c.createdAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
              </span>
            </p>
          </div>
          <div className="flex gap-6 text-center">
            <div>
              <p className="text-2xl font-extrabold tabular-nums">{c.inscriptions.length}</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Formations</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold tabular-nums text-primary">{certificats}</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Certificats</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Parcours */}
        <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
          <h2 className="text-[15px] font-extrabold text-black">Formations et certificats</h2>
          {c.inscriptions.length === 0 ? (
            <p className="mt-4 text-sm text-black/45">Aucune inscription.</p>
          ) : (
            <ul className="mt-5 flex flex-col gap-3">
              {c.inscriptions.map((i) => {
                const s = STATUTS[i.statut] ?? { texte: i.statut, classe: styles.pastilleNeutre };
                const cert = i.certificat;
                return (
                  <li key={i.id} className="rounded-xl border border-black/5 bg-black/[0.015] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black text-primary">
                          <GraduationCap size={17} />
                        </span>
                        <div className="min-w-0">
                          <Link href={`/admin/formations?modifier=${i.formation.id}`} className="font-semibold text-black hover:text-primary">
                            {i.formation.titre}
                          </Link>
                          <p className="text-[12px] text-black/45">
                            {formaterPeriode(i.formation.dateDebut, i.formation.dateFin)}
                            {i.formation.evenement && ` · ${i.formation.evenement}`}
                          </p>
                        </div>
                      </div>
                      <span className={`${styles.pastille} ${s.classe}`}>{s.texte}</span>
                    </div>

                    {cert && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-3">
                        <div className="flex items-center gap-2 text-[13px]">
                          <Award size={16} className={cert.revoque ? "text-red-500" : "text-primary"} />
                          <code className="rounded bg-black/[0.05] px-1.5 py-0.5 font-mono text-[12px] font-bold text-black">{cert.code}</code>
                          {cert.revoque && <span className={`${styles.pastille} bg-red-50 text-red-700`}>Révoqué</span>}
                          {cert.historique && <span className={`${styles.pastille} ${styles.pastilleNeutre}`}>Importé</span>}
                        </div>
                        <div className="flex items-center gap-4 text-[12px] text-black/45">
                          <span className="inline-flex items-center gap-1" title="Téléchargements">
                            <Download size={13} /> {cert.telechargements}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Vérifications">
                            <ShieldCheck size={13} /> {cert.verifications}
                          </span>
                          <a
                            href={`/verifier/${cert.code}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                          >
                            Vérification <ExternalLink size={12} />
                          </a>
                        </div>
                        {cert.nomAffiche !== nom && (
                          <p className="w-full text-[12px] text-orange-700">
                            Nom imprimé sur ce certificat : « {cert.nomAffiche} »
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Fiche */}
        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
            <h2 className="text-[15px] font-extrabold text-black">Identité et contact</h2>
            <dl className="mt-4 flex flex-col gap-3 text-sm">
              {[
                ["Prénom(s)", c.prenom],
                ["Nom", c.nom],
                ["E-mail", c.email],
                ["Téléphone", c.telephone],
              ].map(([libelle, valeur]) => (
                <div key={libelle} className="flex justify-between gap-4 border-b border-black/5 pb-3 last:border-0 last:pb-0">
                  <dt className="text-black/45">{libelle}</dt>
                  <dd className="truncate text-right font-semibold text-black">{valeur || <span className="text-black/25">—</span>}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-[15px] font-extrabold text-black">Zone sensible</h2>
            <SuppressionCandidat id={c.id} nom={nom} certificats={certificats} />
          </section>
        </div>
      </div>

      {enModification && <FenetreCandidat id={c.id} nom={nom} initiale={initiale} certificats={certificats} />}
    </div>
  );
}
