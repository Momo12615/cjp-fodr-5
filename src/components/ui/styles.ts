/**
 * Classes Tailwind de la charte CJP, reprises du site officiel (pages Login,
 * Dashboard, Members) pour que toute la plateforme ait le même aspect.
 */
export const styles = {
  /** Libellé de champ : petites capitales espacées */
  libelle: "ml-1 text-[10px] font-bold uppercase tracking-[0.2em] text-black/80",
  champ:
    "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition-all placeholder:text-black/20 focus:border-primary/50 focus:ring-4 focus:ring-primary/5 aria-[invalid=true]:border-red-300",
  champAvecIcone: "pl-12",
  erreurChamp: "ml-1 text-xs font-bold text-red-500",

  /** Bouton principal : pilule orange, texte noir en capitales */
  boutonPrincipal:
    "btn-primary inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 text-[12px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
  boutonSecondaire:
    "inline-flex items-center justify-center gap-2 rounded-full border border-gray-200 bg-white px-6 py-3 text-[12px] font-bold uppercase tracking-[0.15em] text-gray-700 hover:bg-gray-50",
  boutonDanger:
    "inline-flex items-center justify-center gap-2 rounded-full border border-red-200 bg-white px-6 py-3 text-[12px] font-bold uppercase tracking-[0.15em] text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50",

  /** Carte blanche du tableau de bord */
  carte: "rounded-2xl border border-slate-100 bg-white p-5 shadow-sm",
  titreCarte: "text-[15px] font-extrabold text-slate-900",
  sousTitreCarte: "mt-0.5 text-[10px] font-semibold text-slate-400",

  /** Tableaux (page Membres du site CJP) */
  enteteTableau: "border-b border-gray-200 bg-gray-50/50",
  celluleEntete: "px-6 py-3.5 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-500",
  cellule: "px-6 py-4 text-sm text-gray-700",

  /** Pastilles de statut */
  pastille: "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-extrabold",
  pastilleSucces: "bg-green-50 text-green-700",
  pastilleNeutre: "bg-slate-100 text-slate-500",
  pastilleOrange: "bg-orange-50 text-orange-700",

  alerteErreur: "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700",
  alerteSucces: "rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700",
} as const;
