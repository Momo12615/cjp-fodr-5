"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentType, type ReactNode } from "react";
import { ChevronRight, ChevronsRight, GraduationCap, LayoutDashboard, LogOut, Menu, X } from "lucide-react";

import { Logo } from "@/components/Logo";

type ElementMenu = {
  libelle: string;
  chemin: string;
  Icone: ComponentType<{ size?: number; strokeWidth?: number }>;
  /** Actif uniquement sur le chemin exact (sinon : aussi sur les sous-pages) */
  exact?: boolean;
};

const MENU: ElementMenu[] = [
  { libelle: "Tableau de bord", chemin: "/admin", Icone: LayoutDashboard, exact: true },
  { libelle: "Formations", chemin: "/admin/formations", Icone: GraduationCap },
];

function estActif(e: ElementMenu, chemin: string): boolean {
  return e.exact ? chemin === e.chemin : chemin === e.chemin || chemin.startsWith(`${e.chemin}/`);
}

function titrePage(chemin: string): string {
  if (chemin === "/admin/formations/nouvelle") return "Nouvelle formation";
  if (/^\/admin\/formations\/[^/]+$/.test(chemin)) return "Modifier la formation";
  return MENU.find((e) => estActif(e, chemin))?.libelle ?? "Administration";
}

/**
 * Cadre de l'administration, reproduit d'après AdminLayout du site CJP :
 * barre latérale sombre repliable, élément actif orange, en-tête blanc flouté,
 * contenu sur fond quadrillé.
 */
export function CadreAdmin({
  admin,
  seDeconnecter,
  children,
}: {
  admin: { nom: string; email: string };
  seDeconnecter: () => Promise<void>;
  children: ReactNode;
}) {
  const chemin = usePathname();
  const [replie, setReplie] = useState(false);
  const [menuMobile, setMenuMobile] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-white font-outfit">
      {/* Voile derrière le menu mobile */}
      {menuMobile && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setMenuMobile(false)} aria-hidden />
      )}

      {/* Barre latérale */}
      <aside
        className={`admin-sidebar-dark fixed z-50 flex h-full w-72 flex-col items-stretch px-6 pb-4 pt-6 transition-all duration-500 md:relative
          ${menuMobile ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
          ${replie ? "md:w-24 md:items-center md:px-0" : "md:w-72 md:items-stretch md:px-6"}`}
      >
        <button
          className="absolute right-4 top-4 text-white/50 hover:text-white md:hidden"
          onClick={() => setMenuMobile(false)}
          aria-label="Fermer le menu"
        >
          <X size={22} />
        </button>

        <Link href="/" className="mb-6 flex w-full items-center justify-center transition-all duration-500 hover:scale-110" aria-label="Accueil">
          <Logo hauteur={replie ? 56 : 72} />
        </Link>

        <nav className={`flex flex-1 flex-col gap-3 ${replie ? "md:items-center" : ""}`} aria-label="Administration">
          {MENU.map((e) => {
            const actif = estActif(e, chemin);
            return (
              <Link
                key={e.chemin}
                href={e.chemin}
                title={replie ? e.libelle : undefined}
                onClick={() => setMenuMobile(false)}
                aria-current={actif ? "page" : undefined}
                className={`group relative flex items-center gap-4 transition-all duration-300
                  ${replie ? "md:h-[52px] md:w-[52px] md:justify-center md:rounded-2xl" : ""}
                  w-full rounded-2xl px-4 py-3
                  ${
                    actif
                      ? "bg-primary font-black text-black shadow-lg shadow-orange-500/20"
                      : "text-gray-400 hover:bg-white/5 hover:text-white"
                  }`}
              >
                <span className="transition-transform group-hover:scale-110">
                  <e.Icone size={22} strokeWidth={actif ? 2.4 : 2} />
                </span>
                <span className={`flex flex-1 items-center justify-between ${replie ? "md:hidden" : ""}`}>
                  <span className="whitespace-nowrap text-[14px] font-bold tracking-tight">{e.libelle}</span>
                  {actif && <ChevronRight size={18} />}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className={`mt-auto flex w-full flex-col gap-1 ${replie ? "md:items-center" : ""}`}>
          <form action={seDeconnecter} className="w-full">
            <button
              type="submit"
              title={replie ? "Déconnexion" : undefined}
              className={`flex w-full items-center gap-4 rounded-2xl px-4 py-3 text-gray-500 transition-all duration-300 hover:bg-red-500/10 hover:text-red-500
                ${replie ? "md:h-[52px] md:w-[52px] md:justify-center md:px-0" : ""}`}
            >
              <LogOut size={22} />
              <span className={`text-sm font-bold tracking-tight ${replie ? "md:hidden" : ""}`}>Déconnexion</span>
            </button>
          </form>

          <button
            onClick={() => setReplie(!replie)}
            className={`hidden h-[52px] w-[52px] items-center justify-center rounded-2xl bg-white/[0.02] text-white/40 transition-transform duration-500 hover:bg-white/[0.06] hover:text-primary md:flex
              ${replie ? "" : "rotate-180"}`}
            aria-label={replie ? "Déplier le menu" : "Replier le menu"}
          >
            <ChevronsRight size={22} />
          </button>
        </div>
      </aside>

      {/* Contenu */}
      <main className="admin-content-grid flex h-full flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-100 bg-white/80 px-4 backdrop-blur-md md:px-10">
          <div>
            <h1 className="flex items-center gap-3 text-xl font-bold tracking-tight text-gray-900">
              <button className="text-gray-500 hover:text-black md:hidden" onClick={() => setMenuMobile(true)} aria-label="Ouvrir le menu">
                <Menu size={24} />
              </button>
              {titrePage(chemin)}
            </h1>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Certificats de formation</p>
            </div>
          </div>

          <div className="flex items-center gap-3 pl-2">
            <div className="hidden text-right sm:block">
              <p className="text-base font-bold text-gray-900">{admin.nom}</p>
              <p className="text-xs font-medium text-gray-400">{admin.email}</p>
            </div>
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-50 shadow-sm">
              <svg className="h-8 w-8 text-slate-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto pb-20">
          <div className="px-4 pt-6 md:mx-auto md:max-w-7xl md:p-10">{children}</div>
        </div>
      </main>
    </div>
  );
}
