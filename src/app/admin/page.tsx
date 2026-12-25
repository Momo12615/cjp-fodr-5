import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Award,
  CalendarDays,
  Download,
  ExternalLink,
  GraduationCap,
  Handshake,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Mic,
  Pencil,
  Plus,
  Presentation,
  ScanLine,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Trash2,
  Unlock,
  UserPen,
  UserPlus,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import { NotificationDepuisUrl } from "@/components/ui/Notifications";
import { styles } from "@/components/ui/styles";
import { exigerAdmin } from "@/lib/auth/dal";
import { formaterPeriode } from "@/lib/dates";
import { prisma } from "@/lib/db";

import { AnimationTableauDeBord } from "./AnimationTableauDeBord";

export const metadata: Metadata = { title: "Dashboard" };
export const instant = false;

const nombre = new Intl.NumberFormat("fr-FR");

/** Libellé et icône de chaque action du journal. */
const ACTIONS: Record<string, { texte: string; Icone: LucideIcon; ton: string }> = {
  CONNEXION: { texte: "Connexion", Icone: LogIn, ton: "bg-green-50 text-green-600" },
  CONNEXION_ECHEC: { texte: "Échec de connexion", Icone: ShieldAlert, ton: "bg-red-50 text-red-600" },
  DECONNEXION: { texte: "Déconnexion", Icone: LogOut, ton: "bg-slate-100 text-slate-500" },
  FORMATION_CREEE: { texte: "Formation créée", Icone: Plus, ton: "bg-orange-50 text-orange-600" },
  FORMATION_MODIFIEE: { texte: "Formation modifiée", Icone: Pencil, ton: "bg-orange-50 text-orange-600" },
  FORMATION_INSCRIPTIONS_OUVERTES: { texte: "Inscriptions ouvertes", Icone: Unlock, ton: "bg-green-50 text-green-600" },
  FORMATION_INSCRIPTIONS_FERMEES: { texte: "Inscriptions fermées", Icone: Lock, ton: "bg-slate-100 text-slate-500" },
  FORMATION_SUPPRIMEE: { texte: "Formation supprimée", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  CANDIDAT_MODIFIE: { texte: "Candidat modifié", Icone: UserPen, ton: "bg-orange-50 text-orange-600" },
  CANDIDAT_SUPPRIME: { texte: "Candidat supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  CANDIDAT_INSCRIT: { texte: "Candidat inscrit", Icone: UserPlus, ton: "bg-green-50 text-green-600" },
  LIEN_CREE: { texte: "Lien d'inscription créé", Icone: Link2, ton: "bg-orange-50 text-orange-600" },
  LIEN_ACTIVE: { texte: "Lien réactivé", Icone: Link2, ton: "bg-green-50 text-green-600" },
  LIEN_DESACTIVE: { texte: "Lien désactivé", Icone: Link2, ton: "bg-slate-100 text-slate-500" },
  LIEN_SUPPRIME: { texte: "Lien supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  MODELE_CERTIFICAT_CHOISI: { texte: "Modèle de certificat choisi", Icone: Award, ton: "bg-orange-50 text-orange-600" },
  TELECHARGEMENTS_OUVERTS: { texte: "Téléchargements ouverts", Icone: Unlock, ton: "bg-green-50 text-green-600" },
  CERTIFICATS_DELIVRES: { texte: "Certificats délivrés", Icone: Award, ton: "bg-green-50 text-green-600" },
  CERTIFICAT_REVOQUE: { texte: "Certificat révoqué", Icone: Award, ton: "bg-red-50 text-red-600" },
  CERTIFICAT_RETABLI: { texte: "Certificat rétabli", Icone: Award, ton: "bg-green-50 text-green-600" },
  CANDIDAT_SUPPRIME_FORCE: { texte: "Candidat supprimé (forcé)", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  FORMATION_SUPPRIMEE_FORCE: { texte: "Formation supprimée (forcé)", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  TELECHARGEMENTS_FERMES: { texte: "Téléchargements fermés", Icone: Lock, ton: "bg-slate-100 text-slate-500" },
  PARTENAIRE_AJOUTE: { texte: "Partenaire ajouté", Icone: Handshake, ton: "bg-green-50 text-green-600" },
  PARTENAIRE_MODIFIE: { texte: "Partenaire modifié", Icone: Handshake, ton: "bg-orange-50 text-orange-600" },
  PARTENAIRE_SUPPRIME: { texte: "Partenaire supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  PARTENAIRE_AFFICHE: { texte: "Partenaire affiché", Icone: Handshake, ton: "bg-green-50 text-green-600" },
  PARTENAIRE_MASQUE: { texte: "Partenaire masqué", Icone: Handshake, ton: "bg-slate-100 text-slate-500" },
  FLASHER_LIEN_CREE: { texte: "Lien d'affiche créé", Icone: ScanLine, ton: "bg-orange-50 text-orange-600" },
  FLASHER_LIEN_ACTIVE: { texte: "Lien d'affiche réactivé", Icone: ScanLine, ton: "bg-green-50 text-green-600" },
  FLASHER_LIEN_DESACTIVE: { texte: "Lien d'affiche désactivé", Icone: ScanLine, ton: "bg-slate-100 text-slate-500" },
  FLASHER_LIEN_SUPPRIME: { texte: "Lien d'affiche supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  INVITATION_ENVOYEE: { texte: "Invitation envoyée", Icone: Send, ton: "bg-orange-50 text-orange-600" },
  INVITATION_RENVOYEE: { texte: "Invitation renvoyée", Icone: Send, ton: "bg-orange-50 text-orange-600" },
  INVITATION_ANNULEE: { texte: "Invitation annulée", Icone: Send, ton: "bg-slate-100 text-slate-500" },
  INVITATION_ACCEPTEE: { texte: "Compte créé (invitation)", Icone: UserPlus, ton: "bg-green-50 text-green-600" },
  COMPTE_ACTIVE: { texte: "Compte réactivé", Icone: ShieldCheck, ton: "bg-green-50 text-green-600" },
  COMPTE_DESACTIVE: { texte: "Compte désactivé", Icone: ShieldAlert, ton: "bg-slate-100 text-slate-500" },
  COMPTE_ROLE_MODIFIE: { texte: "Rôle modifié", Icone: ShieldCheck, ton: "bg-orange-50 text-orange-600" },
  MOT_DE_PASSE_DEMANDE: { texte: "Mot de passe oublié", Icone: ShieldAlert, ton: "bg-orange-50 text-orange-600" },
  MOT_DE_PASSE_CHANGE: { texte: "Mot de passe changé", Icone: ShieldCheck, ton: "bg-green-50 text-green-600" },
  COMITE_MEMBRE_AJOUTE: { texte: "Membre du comité ajouté", Icone: UsersRound, ton: "bg-green-50 text-green-600" },
  COMITE_MEMBRE_MODIFIE: { texte: "Membre du comité modifié", Icone: UsersRound, ton: "bg-orange-50 text-orange-600" },
  COMITE_MEMBRE_SUPPRIME: { texte: "Membre du comité supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  COMITE_MEMBRE_AFFICHE: { texte: "Membre du comité affiché", Icone: UsersRound, ton: "bg-green-50 text-green-600" },
  COMITE_MEMBRE_MASQUE: { texte: "Membre du comité masqué", Icone: UsersRound, ton: "bg-slate-100 text-slate-500" },
  FORMATEUR_AJOUTE: { texte: "Formateur ajouté", Icone: Presentation, ton: "bg-green-50 text-green-600" },
  FORMATEUR_MODIFIE: { texte: "Formateur modifié", Icone: Presentation, ton: "bg-orange-50 text-orange-600" },
  FORMATEUR_SUPPRIME: { texte: "Formateur supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  FORMATEUR_AFFICHE: { texte: "Formateur affiché", Icone: Presentation, ton: "bg-green-50 text-green-600" },
  FORMATEUR_MASQUE: { texte: "Formateur masqué", Icone: Presentation, ton: "bg-slate-100 text-slate-500" },
  PANELISTE_AJOUTE: { texte: "Panéliste ajouté", Icone: Mic, ton: "bg-green-50 text-green-600" },
  PANELISTE_MODIFIE: { texte: "Panéliste modifié", Icone: Mic, ton: "bg-orange-50 text-orange-600" },
  PANELISTE_SUPPRIME: { texte: "Panéliste supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  PANELISTE_AFFICHE: { texte: "Panéliste affiché", Icone: Mic, ton: "bg-green-50 text-green-600" },
  PANELISTE_MASQUE: { texte: "Panéliste masqué", Icone: Mic, ton: "bg-slate-100 text-slate-500" },
  PANELISTE_INSCRIT: { texte: "Fiche panéliste reçue", Icone: Mic, ton: "bg-green-50 text-green-600" },
  PANELISTE_LIEN_CREE: { texte: "Lien panéliste créé", Icone: Link2, ton: "bg-orange-50 text-orange-600" },
  PANELISTE_LIEN_ACTIVE: { texte: "Lien panéliste réactivé", Icone: Link2, ton: "bg-green-50 text-green-600" },
  PANELISTE_LIEN_DESACTIVE: { texte: "Lien panéliste désactivé", Icone: Link2, ton: "bg-slate-100 text-slate-500" },
  PANELISTE_LIEN_SUPPRIME: { texte: "Lien panéliste supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  COMITE_REPRIS: { texte: "Comité repris d'une édition", Icone: UsersRound, ton: "bg-green-50 text-green-600" },
  EDITION_CREEE: { texte: "Édition créée", Icone: CalendarDays, ton: "bg-green-50 text-green-600" },
  EDITION_MODIFIEE: { texte: "Édition modifiée", Icone: CalendarDays, ton: "bg-orange-50 text-orange-600" },
  EDITION_SUPPRIMEE: { texte: "Édition supprimée", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  EDITION_EN_COURS: { texte: "Édition mise en cours", Icone: CalendarDays, ton: "bg-green-50 text-green-600" },
  COFONDATEUR_AJOUTE: { texte: "Co-fondateur ajouté", Icone: Sprout, ton: "bg-green-50 text-green-600" },
  COFONDATEUR_MODIFIE: { texte: "Co-fondateur modifié", Icone: Sprout, ton: "bg-orange-50 text-orange-600" },
  COFONDATEUR_SUPPRIME: { texte: "Co-fondateur supprimé", Icone: Trash2, ton: "bg-red-50 text-red-600" },
  COFONDATEUR_AFFICHE: { texte: "Co-fondateur affiché", Icone: Sprout, ton: "bg-green-50 text-green-600" },
  COFONDATEUR_MASQUE: { texte: "Co-fondateur masqué", Icone: Sprout, ton: "bg-slate-100 text-slate-500" },
};

/** Libellé lisible de l'objet d'une action (titre de formation, nom de candidat…). */
function libelleCible(details: unknown): string | null {
  if (!details || typeof details !== "object") return null;
  const d = details as Record<string, unknown>;
  const v = d.titre ?? d.nom ?? d.email;
  return typeof v === "string" ? v : null;
}

function ilYa(date: Date, maintenant: number): string {
  const s = Math.max(0, Math.round((maintenant - date.getTime()) / 1000));
  if (s < 60) return "à l'instant";
  const m = Math.round(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  if (j < 30) return `il y a ${j} j`;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

/** Heure de la requête (page rendue à la demande). */
async function heureRequete(): Promise<number> {
  await connection();
  return Date.now();
}

export default async function TableauDeBord({ searchParams }: PageProps<"/admin">) {
  const admin = await exigerAdmin();
  const bienvenue = (await searchParams).bienvenue === "1";

  const [formations, ouvertes, candidats, enAttente, certificats, usage, parFormation, journal, maintenant] = await Promise.all([
    prisma.formation.findMany({
      orderBy: [{ dateDebut: "desc" }, { titre: "asc" }],
      select: {
        id: true,
        titre: true,
        dateDebut: true,
        dateFin: true,
        evenement: true,
        inscriptionsOuvertes: true,
        _count: { select: { inscriptions: true } },
      },
    }),
    prisma.formation.count({ where: { inscriptionsOuvertes: true } }),
    prisma.candidat.count(),
    prisma.inscription.count({ where: { statut: "EN_ATTENTE" } }),
    prisma.certificat.count({ where: { revoque: false } }),
    prisma.certificat.aggregate({ _sum: { telechargements: true, verifications: true } }),
    prisma.inscription.groupBy({ by: ["formationId"], where: { certificat: { revoque: false } }, _count: true }),
    prisma.journalAction.findMany({
      orderBy: { createdAt: "desc" },
      take: 7,
      select: { id: true, action: true, cible: true, details: true, createdAt: true, admin: { select: { nom: true } } },
    }),
    heureRequete(),
  ]);

  const certifsPar = new Map(parFormation.map((g) => [g.formationId, g._count]));
  const lignes = formations.map((f) => ({ ...f, certificats: certifsPar.get(f.id) ?? 0 }));
  const classement = [...lignes]
    .filter((f) => f.certificats > 0)
    .sort((a, b) => b.certificats - a.certificats)
    .slice(0, 8);
  const maxi = classement[0]?.certificats ?? 1;

  const editions = new Map<string, { formations: number; certificats: number }>();
  for (const f of lignes) {
    const cle = f.evenement ?? "Hors édition";
    const e = editions.get(cle) ?? { formations: 0, certificats: 0 };
    e.formations += 1;
    e.certificats += f.certificats;
    editions.set(cle, e);
  }

  const telechargements = usage._sum.telechargements ?? 0;
  const verifications = usage._sum.verifications ?? 0;
  const prenom = admin.nom.split(/\s+/)[0] || admin.nom;
  const aujourdhui = new Date(maintenant).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Conakry",
  });

  const indicateurs: { libelle: string; valeur: number; detail: string; Icone: LucideIcon; lien?: string }[] = [
    { libelle: "Certificats délivrés", valeur: certificats, detail: `${nombre.format(candidats)} participants`, Icone: Award },
    {
      libelle: "Formations",
      valeur: formations.length,
      detail: ouvertes > 0 ? `${ouvertes} aux inscriptions ouvertes` : "Aucune inscription ouverte",
      Icone: GraduationCap,
      lien: "/admin/formations",
    },
    {
      libelle: "Téléchargements",
      valeur: telechargements,
      detail: certificats ? `${Math.round((telechargements / certificats) * 100)} % des certificats` : "—",
      Icone: Download,
    },
    { libelle: "Vérifications", valeur: verifications, detail: "QR codes scannés ou codes saisis", Icone: ShieldCheck },
  ];

  const carte = "rounded-2xl border border-black/5 bg-white shadow-sm";

  return (
    <AnimationTableauDeBord>
      {bienvenue && (
        <NotificationDepuisUrl titre={`Bienvenue, ${admin.nom}`} message="Votre compte est créé. Vous êtes connecté." parametres={["bienvenue"]} />
      )}
      {/* Bienvenue */}
      <section className="td-bienvenue relative overflow-hidden rounded-3xl bg-black px-6 py-7 text-white md:px-8">
        <div
          aria-hidden="true"
          className="td-halo pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.35),transparent)]"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="td-date text-[11px] font-semibold uppercase tracking-[0.3em] text-primary">{aujourdhui}</p>
            <h2 className="td-salut mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
              Bonjour, <span className="font-light italic text-primary">{prenom}</span>
            </h2>
            <p className="td-sous-titre mt-1 text-sm text-white/50">Voici l&apos;état de la plateforme des certificats du CJP.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/formations?nouvelle=1"
              className="td-raccourci btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12px] font-bold"
            >
              <Plus size={15} strokeWidth={3} /> Nouvelle formation
            </Link>
            <Link
              href="/admin/flasher"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-[12px] font-bold text-white hover:border-primary hover:text-primary"
            >
              <ScanLine size={15} /> Flasher
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-[12px] font-bold text-white hover:border-primary hover:text-primary"
            >
              <ExternalLink size={15} /> Voir le site
            </Link>
          </div>
        </div>
      </section>

      {/* Indicateurs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicateurs.map((k) => {
          const contenu = (
            <>
              <div className="flex items-start justify-between">
                <span className="td-kpi-icone flex h-11 w-11 items-center justify-center rounded-xl bg-black text-primary">
                  <k.Icone size={20} />
                </span>
                {k.lien && <ArrowUpRight size={18} className="text-black/20 transition-colors group-hover:text-primary" />}
              </div>
              <p data-valeur={k.valeur} className="td-chiffre mt-5 text-[2.2rem] font-extrabold leading-none tracking-tight text-black tabular-nums">
                {nombre.format(k.valeur)}
              </p>
              <p className="mt-2 text-[13px] font-bold text-black/80">{k.libelle}</p>
              <p className="mt-0.5 text-[12px] text-black/45">{k.detail}</p>
            </>
          );
          const classe = `td-kpi group ${carte} p-5 transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(255,152,0,0.12)]`;
          return k.lien ? (
            <Link key={k.libelle} href={k.lien} className={classe}>
              {contenu}
            </Link>
          ) : (
            <div key={k.libelle} className={classe}>
              {contenu}
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Certificats par formation */}
        <section className={`td-bloc ${carte} p-6 lg:col-span-2`}>
          <h2 className="text-[15px] font-extrabold text-black">Certificats par formation</h2>
          <p className="mt-0.5 text-[12px] text-black/45">Les {classement.length} formations qui en comptent le plus</p>
          {classement.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-black/10 px-4 py-8 text-center text-sm text-black/40">
              Aucun certificat délivré pour l&apos;instant.
            </p>
          ) : (
            <ul className="mt-6 flex flex-col gap-3.5">
              {classement.map((f) => (
                <li key={f.id} className="td-ligne">
                  <Link href={`/admin/formations?modifier=${f.id}`} className="group block">
                    <div className="flex items-baseline justify-between gap-4 text-[13px]">
                      <span className="truncate font-semibold text-black/75 group-hover:text-black">{f.titre}</span>
                      <span className="shrink-0 font-bold tabular-nums text-black">{nombre.format(f.certificats)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/[0.04]">
                      <div
                        className="td-barre h-full origin-left rounded-full bg-gradient-to-r from-primary to-[#ffb547]"
                        style={{ width: `${(f.certificats / maxi) * 100}%` }}
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6">
          {/* Par édition */}
          <section className={`td-bloc ${carte} p-6`}>
            <h2 className="text-[15px] font-extrabold text-black">Par édition</h2>
            <ul className="mt-3 flex flex-col divide-y divide-black/5">
              {[...editions].map(([nom, e]) => (
                <li key={nom} className="td-ligne flex items-center justify-between py-3">
                  <span>
                    <span className="block text-sm font-extrabold text-black">{nom}</span>
                    <span className="text-[12px] text-black/45">
                      {e.formations} formation{e.formations > 1 ? "s" : ""}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-lg font-extrabold tabular-nums text-black">{nombre.format(e.certificats)}</span>
                    <span className="text-[11px] text-black/45">certificats</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* À suivre */}
          <section className={`td-bloc ${carte} p-6`}>
            <h2 className="text-[15px] font-extrabold text-black">À suivre</h2>
            <ul className="mt-4 flex flex-col gap-3 text-sm">
              <li className="td-ligne flex items-center justify-between">
                <span className="flex items-center gap-2 text-black/65">
                  <Users size={16} className="text-primary" /> Participants
                </span>
                <strong className="tabular-nums">{nombre.format(candidats)}</strong>
              </li>
              <li className="td-ligne flex items-center justify-between">
                <span className="flex items-center gap-2 text-black/65">
                  <Unlock size={16} className="text-primary" /> Inscriptions ouvertes
                </span>
                <strong className="tabular-nums">{ouvertes}</strong>
              </li>
              <li className="td-ligne flex items-center justify-between">
                <span className="flex items-center gap-2 text-black/65">
                  <CalendarDays size={16} className="text-primary" /> Inscriptions en attente
                </span>
                {enAttente > 0 ? (
                  <span className={`${styles.pastille} ${styles.pastilleOrange}`}>{enAttente} à traiter</span>
                ) : (
                  <strong className="tabular-nums">0</strong>
                )}
              </li>
            </ul>
          </section>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Formations récentes */}
        <section className={`td-bloc ${carte} overflow-hidden lg:col-span-2`}>
          <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-6">
            <div>
              <h2 className="text-[15px] font-extrabold text-black">Formations récentes</h2>
              <p className="mt-0.5 text-[12px] text-black/45">Les six dernières par date de début</p>
            </div>
            <Link href="/admin/formations" className="text-[12px] font-bold text-primary hover:underline">
              Tout voir
            </Link>
          </div>
          {lignes.length === 0 ? (
            <p className="mx-6 mb-6 rounded-xl border border-dashed border-black/10 px-4 py-8 text-center text-sm text-black/40">
              Aucune formation pour l&apos;instant.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-y border-black/5 bg-black/[0.02] text-[10px] uppercase tracking-[0.15em] text-black/45">
                  <tr>
                    <th className="px-6 py-3 font-bold">Formation</th>
                    <th className="px-3 py-3 font-bold">Participants</th>
                    <th className="px-3 py-3 font-bold">Certificats</th>
                    <th className="px-6 py-3 text-right font-bold">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {lignes.slice(0, 6).map((f) => (
                    <tr key={f.id} className="td-ligne group hover:bg-primary/[0.03]">
                      <td className="max-w-[320px] px-6 py-3.5">
                        <Link
                          href={`/admin/formations?modifier=${f.id}`}
                          className="block truncate font-semibold text-black group-hover:text-primary"
                        >
                          {f.titre}
                        </Link>
                        <span className="text-[12px] text-black/45">
                          {formaterPeriode(f.dateDebut, f.dateFin)}
                          {f.evenement && ` · ${f.evenement}`}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 tabular-nums text-black/70">{nombre.format(f._count.inscriptions)}</td>
                      <td className="px-3 py-3.5 tabular-nums text-black/70">{nombre.format(f.certificats)}</td>
                      <td className="px-6 py-3.5 text-right">
                        <span
                          className={`${styles.pastille} ${f.inscriptionsOuvertes ? styles.pastilleSucces : styles.pastilleNeutre}`}
                        >
                          {f.inscriptionsOuvertes ? "Ouvertes" : "Fermées"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Activité récente */}
        <section className={`td-bloc ${carte} p-6`}>
          <h2 className="text-[15px] font-extrabold text-black">Activité récente</h2>
          <p className="mt-0.5 text-[12px] text-black/45">Journal des actions de l&apos;administration</p>
          {journal.length === 0 ? (
            <p className="mt-6 text-sm text-black/40">Rien pour l&apos;instant.</p>
          ) : (
            <ol className="relative mt-5 flex flex-col gap-4">
              <li aria-hidden="true" role="presentation" className="td-fil absolute bottom-2 left-[15px] top-2 w-px origin-top bg-black/5" />
              {journal.map((j) => {
                const a = ACTIONS[j.action] ?? { texte: j.action, Icone: Pencil, ton: "bg-slate-100 text-slate-500" };
                const libelle = libelleCible(j.details) ?? (j.action === "CONNEXION_ECHEC" ? j.cible : null);
                return (
                  <li key={j.id} className="td-evenement relative flex gap-3">
                    <span className={`td-evenement-icone z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${a.ton}`}>
                      <a.Icone size={15} />
                    </span>
                    <span className="min-w-0 text-[13px] leading-snug">
                      <span className="font-semibold text-black">{a.texte}</span>
                      {libelle && <span className="block truncate text-black/55">{libelle}</span>}
                      <span className="block text-[11px] text-black/35">
                        {j.admin?.nom ?? "Inconnu"} · {ilYa(j.createdAt, maintenant)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    </AnimationTableauDeBord>
  );
}
