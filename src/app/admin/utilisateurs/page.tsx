import type { Metadata } from "next";
import { connection } from "next/server";
import { MailWarning } from "lucide-react";

import { exigerSuperAdmin } from "@/lib/auth/dal";
import { courrielConfigure } from "@/lib/courriel";
import { prisma } from "@/lib/db";
import { ROLES_ADMIN, statutInvitation } from "@/lib/invitations";

import { CarteCompte, CarteInvitation, FormulaireInvitation, type CompteAdmin, type InvitationAdmin } from "./Composants";

export const metadata: Metadata = { title: "Utilisateurs" };
export const instant = false;

const FORMAT_DATE: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Conakry",
};

function date(d: Date | null): string | null {
  return d ? d.toLocaleString("fr-FR", FORMAT_DATE) : null;
}

export default async function PageUtilisateurs() {
  const moi = await exigerSuperAdmin();
  await connection();
  const maintenant = new Date();

  const [admins, invitations] = await Promise.all([
    prisma.admin.findMany({
      orderBy: [{ actif: "desc" }, { createdAt: "asc" }],
      select: { id: true, nom: true, email: true, role: true, actif: true, derniereConnexion: true, createdAt: true },
    }),
    prisma.invitation.findMany({
      where: { accepteeLe: null, annuleeLe: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        nom: true,
        email: true,
        role: true,
        expireLe: true,
        accepteeLe: true,
        annuleeLe: true,
        envois: true,
        dernierEnvoi: true,
        invitePar: { select: { nom: true } },
      },
    }),
  ]);

  const comptes: CompteAdmin[] = admins.map((a) => ({
    id: a.id,
    nom: a.nom,
    email: a.email,
    role: a.role,
    actif: a.actif,
    moi: a.id === moi.id,
    derniereConnexion: date(a.derniereConnexion),
    creeLe: date(a.createdAt)!,
  }));
  const enCours: InvitationAdmin[] = invitations.map((i) => ({
    id: i.id,
    nom: i.nom,
    email: i.email,
    role: ROLES_ADMIN[i.role].nom,
    statut: statutInvitation(i, maintenant) === "expiree" ? "expiree" : "en_attente",
    expire: date(i.expireLe)!,
    envois: i.envois,
    dernierEnvoi: date(i.dernierEnvoi)!,
    invitePar: i.invitePar?.nom ?? null,
  }));
  const actifs = comptes.filter((c) => c.actif).length;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-black/55">
        <span className="font-bold text-black">{comptes.length}</span> compte{comptes.length > 1 ? "s" : ""} ·{" "}
        <span className="font-bold text-black">{actifs}</span> actif{actifs > 1 ? "s" : ""} ·{" "}
        <span className="font-bold text-black">{enCours.length}</span> invitation{enCours.length > 1 ? "s" : ""} en cours
      </p>

      {!courrielConfigure() && (
        <p className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
          <MailWarning size={18} className="mt-0.5 shrink-0" />
          <span>
            L&apos;envoi d&apos;e-mails n&apos;est pas configuré (variables <code>SMTP_*</code>). Les invitations sont créées, mais il
            faudra transmettre le lien vous-même.
          </span>
        </p>
      )}

      <FormulaireInvitation />

      {enCours.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-extrabold text-black">Invitations en cours</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {enCours.map((i) => (
              <CarteInvitation key={i.id} i={i} />
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-extrabold text-black">Comptes</h2>
        <ul className="flex flex-col gap-3">
          {comptes.map((c) => (
            <CarteCompte key={c.id} c={c} />
          ))}
        </ul>
      </section>
    </div>
  );
}
