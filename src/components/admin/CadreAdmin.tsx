"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

import { ZoneNotifications } from "@/components/ui/Notifications";
import { useState, type ComponentType, type ReactNode } from "react";
import {
  Award,
  CalendarRange,
  ChevronsLeft,
  GraduationCap,
  Handshake,
  Home,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Mic,
  Presentation,
  ScanLine,
  ShieldCheck,
  Sprout,
  Users,
  UsersRound,
  X,
} from "lucide-react";

import { Logo } from "@/components/Logo";

type ElementMenu = {
  libelle: string;
  chemin: string;
  Icone: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  /** Actif uniquement sur le chemin exact (sinon : aussi sur les sous-pages) */
  exact?: boolean;
  /** Page pas encore construite : pastille « Bientôt » */
  bientot?: boolean;
  /** Réservé aux super-admins : masqué pour les autres */
  superAdmin?: boolean;
};

const GROUPES: { titre: string; elements: ElementMenu[] }[] = [
  {
    titre: "Général",
    elements: [
      { libelle: "Accueil", chemin: "/", Icone: Home, exact: true },
      { libelle: "Dashboard", chemin: "/admin", Icone: LayoutDashboard, exact: true },
    ],
  },
  {
    titre: "Gestion",
    elements: [
      { libelle: "Éditions", chemin: "/admin/editions", Icone: CalendarRange },
      { libelle: "Formations", chemin: "/admin/formations", Icone: GraduationCap },
      { libelle: "Formateurs", chemin: "/admin/formateurs", Icone: Presentation },
      { libelle: "Panélistes", chemin: "/admin/panelistes", Icone: Mic },
      { libelle: "Candidats", chemin: "/admin/candidats", Icone: Users },
      { libelle: "Certificats", chemin: "/admin/certificats", Icone: Award },
      { libelle: "Partenaires", chemin: "/admin/partenaires", Icone: Handshake },
      { libelle: "Comité", chemin: "/admin/comite", Icone: UsersRound },
      { libelle: "Co-fondateurs", chemin: "/admin/cofondateurs", Icone: Sprout },
    ],
  },
  {
    titre: "Outils",
    elements: [{ libelle: "Flasher", chemin: "/admin/flasher", Icone: ScanLine }],
  },
  {
    titre: "Administration",
    elements: [{ libelle: "Utilisateurs", chemin: "/admin/utilisateurs", Icone: ShieldCheck, superAdmin: true }],
  },
];

const TOUS = GROUPES.flatMap((g) => g.elements);

function estActif(e: ElementMenu, chemin: string): boolean {
  return e.exact ? chemin === e.chemin : chemin === e.chemin || chemin.startsWith(`${e.chemin}/`);
}

function titrePage(chemin: string): { section: string; titre: string } {
  if (chemin === "/admin/formations/nouvelle") return { section: "Formations", titre: "Nouvelle formation" };
  if (/^\/admin\/formations\/[^/]+$/.test(chemin)) return { section: "Formations", titre: "Modifier la formation" };
  if (/^\/admin\/candidats\/[^/]+$/.test(chemin)) return { section: "Candidats", titre: "Fiche candidat" };
  const e = TOUS.find((x) => x.chemin !== "/" && estActif(x, chemin));
  return { section: "Administration", titre: e?.libelle ?? "Administration" };
}

function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0]?.toUpperCase())
    .join("");
}

/** Icône d'un onglet ; elle tourne tant que la page demandée n'est pas affichée. */
function IconeOnglet({ Icone, actif }: { Icone: ElementMenu["Icone"]; actif: boolean }) {
  const { pending } = useLinkStatus();
  if (pending) return <LoaderCircle size={19} className="shrink-0 animate-spin text-primary" />;
  return (
    <Icone
      size={19}
      strokeWidth={actif ? 2.3 : 1.9}
      className={`shrink-0 transition-colors ${actif ? "text-primary" : "group-hover:text-primary"}`}
    />
  );
}

/**
 * Cadre de l'administration : barre latérale noire (logo, onglets groupés, profil),
 * en-tête fin, contenu sur le fond « circuit » de l'accueil.
 */
export function CadreAdmin({
  admin,
  seDeconnecter,
  children,
}: {
  admin: { nom: string; email: string; role: "SUPER_ADMIN" | "ADMIN" };
  seDeconnecter: () => Promise<void>;
  children: ReactNode;
}) {
  const chemin = usePathname();
  const [replie, setReplie] = useState(false);
  const [menuMobile, setMenuMobile] = useState(false);
  const { section, titre } = titrePage(chemin);
  const groupes = GROUPES.map((g) => ({ ...g, elements: g.elements.filter((e) => !e.superAdmin || admin.role === "SUPER_ADMIN") })).filter(
    (g) => g.elements.length > 0,
  );

  return (
    <div className="flex h-screen overflow-hidden bg-white font-outfit">
      {menuMobile && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setMenuMobile(false)} aria-hidden />
      )}

      {/* Barre latérale */}
      <aside
        className={`fixed z-50 flex h-full w-64 flex-col bg-black text-white transition-all duration-300 md:relative
          ${menuMobile ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          ${replie ? "md:w-[76px]" : "md:w-64"}`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-primary/40 via-white/5 to-transparent" />

        <div className={`flex h-20 shrink-0 items-center gap-3 px-5 ${replie ? "md:justify-center md:px-0" : ""}`}>
          <Logo hauteur={40} />
          <div className={`leading-tight ${replie ? "md:hidden" : ""}`}>
            <p className="text-sm font-extrabold tracking-tight">CJP Admin</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40">Certificats</p>
          </div>
          <button
            className="ml-auto text-white/50 hover:text-white md:hidden"
            onClick={() => setMenuMobile(false)}
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Administration">
          {groupes.map((g) => (
            <div key={g.titre} className="mt-5 first:mt-2">
              <p
                className={`mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.25em] text-white/30 ${replie ? "md:hidden" : ""}`}
              >
                {g.titre}
              </p>
              {replie && <div aria-hidden="true" className="mx-auto mb-2 hidden h-px w-6 bg-white/10 md:block" />}
              <ul className="flex flex-col gap-0.5">
                {g.elements.map((e) => {
                  const actif = estActif(e, chemin);
                  return (
                    <li key={e.chemin}>
                      <Link
                        href={e.chemin}
                        title={replie ? e.libelle : undefined}
                        onClick={() => setMenuMobile(false)}
                        aria-current={actif ? "page" : undefined}
                        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-colors
                          ${replie ? "md:justify-center md:px-0" : ""}
                          ${actif ? "bg-white/[0.07] text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white"}`}
                      >
                        {actif && (
                          <span aria-hidden="true" className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />
                        )}
                        <IconeOnglet Icone={e.Icone} actif={actif} />
                        <span className={`flex-1 truncate ${replie ? "md:hidden" : ""}`}>{e.libelle}</span>
                        {e.bientot && (
                          <span
                            className={`rounded-full border border-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white/35 ${replie ? "md:hidden" : ""}`}
                          >
                            Bientôt
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/5 p-3">
          <div className={`flex items-center gap-3 rounded-xl px-2 py-2 ${replie ? "md:justify-center md:px-0" : ""}`}>
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-extrabold text-black"
              title={replie ? `${admin.nom} · ${admin.email}` : undefined}
            >
              {initiales(admin.nom) || "A"}
            </span>
            <div className={`min-w-0 flex-1 leading-tight ${replie ? "md:hidden" : ""}`}>
              <p className="truncate text-[13px] font-bold">{admin.nom}</p>
              <p className="truncate text-[11px] text-white/40">{admin.email}</p>
            </div>
            <form action={seDeconnecter} className={replie ? "md:hidden" : ""}>
              <button
                type="submit"
                title="Déconnexion"
                aria-label="Déconnexion"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-white/40 transition-colors hover:bg-red-500/10 hover:text-red-400"
              >
                <LogOut size={18} />
              </button>
            </form>
          </div>
          <button
            onClick={() => setReplie(!replie)}
            className="mt-1 hidden w-full items-center justify-center gap-2 rounded-xl py-2 text-[11px] font-semibold text-white/30 transition-colors hover:bg-white/[0.04] hover:text-primary md:flex"
            aria-label={replie ? "Déplier le menu" : "Replier le menu"}
          >
            <ChevronsLeft size={16} className={`transition-transform duration-300 ${replie ? "rotate-180" : ""}`} />
            <span className={replie ? "hidden" : ""}>Replier</span>
          </button>
        </div>
      </aside>

      {/* Contenu, sur le fond circuit de l'accueil */}
      <main className="circuit-bg flex h-full min-w-0 flex-1 flex-col">
        <header className="relative z-10 flex h-16 shrink-0 items-center gap-3 border-b border-black/5 bg-white/75 px-4 backdrop-blur-md md:px-8">
          <button className="text-gray-500 hover:text-black md:hidden" onClick={() => setMenuMobile(true)} aria-label="Ouvrir le menu">
            <Menu size={22} />
          </button>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-primary">{section}</p>
            <h1 className="truncate text-lg font-extrabold tracking-tight text-black">{titre}</h1>
          </div>
          <span className="ml-auto hidden items-center gap-2 rounded-full border border-black/5 bg-white px-3 py-1.5 text-[11px] font-semibold text-black/50 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
            En ligne
          </span>
        </header>

        <div className="relative z-10 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 md:px-8 md:pt-8">{children}</div>
        </div>
      </main>
      <ZoneNotifications />
    </div>
  );
}
