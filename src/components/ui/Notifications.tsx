"use client";

/**
 * Notifications « toast » de l'administration, sans dépendance.
 *
 *   notifier.succes("Formation créée")             // disparaît seule
 *   notifier.erreur("Impossible…", "détail")
 *   if (await confirmer({ titre: "Supprimer ?", danger: true })) …   // remplace window.confirm
 *
 * <ZoneNotifications /> (monté une fois, dans CadreAdmin) affiche la pile.
 */
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

type Ton = "succes" | "erreur" | "info";

type Toast =
  | { id: number; genre: "message"; ton: Ton; titre: string; message?: string; duree: number }
  | {
      id: number;
      genre: "confirmation";
      titre: string;
      message?: string;
      libelleConfirmer: string;
      danger: boolean;
      resoudre: (ok: boolean) => void;
    };

/* ---------- Store ---------- */

let toasts: Toast[] = [];
let suivant = 1;
const abonnes = new Set<() => void>();

function publier(liste: Toast[]) {
  toasts = liste;
  for (const f of abonnes) f();
}

function ajouter(t: Toast) {
  // Au plus 5 à la fois : les plus anciens messages partent d'abord.
  const liste = [...toasts, t];
  while (liste.length > 5) {
    const i = liste.findIndex((x) => x.genre === "message");
    if (i === -1) break;
    liste.splice(i, 1);
  }
  publier(liste);
}

function retirer(id: number) {
  publier(toasts.filter((t) => t.id !== id));
}

function message(ton: Ton, titre: string, texte?: string, duree = 4500) {
  ajouter({ id: suivant++, genre: "message", ton, titre, message: texte, duree });
}

export const notifier = {
  succes: (titre: string, texte?: string) => message("succes", titre, texte),
  erreur: (titre: string, texte?: string) => message("erreur", titre, texte, 7000),
  info: (titre: string, texte?: string) => message("info", titre, texte),
};

/** Demande de confirmation, affichée comme un toast avec deux boutons. Remplace window.confirm. */
export function confirmer(options: {
  titre: string;
  message?: string;
  libelleConfirmer?: string;
  danger?: boolean;
}): Promise<boolean> {
  return new Promise((resoudre) => {
    // Une seule demande à la fois : une demande précédente restée ouverte est annulée.
    for (const t of toasts) if (t.genre === "confirmation") t.resoudre(false);
    const id = suivant++;
    publier([
      ...toasts.filter((t) => t.genre !== "confirmation"),
      {
        id,
        genre: "confirmation",
        titre: options.titre,
        message: options.message,
        libelleConfirmer: options.libelleConfirmer ?? "Confirmer",
        danger: options.danger ?? false,
        resoudre: (ok) => {
          retirer(id);
          resoudre(ok);
        },
      },
    ]);
  });
}

/** Pile vide du rendu serveur : toujours le même tableau, sinon React signale une boucle. */
const AUCUN: Toast[] = [];

function useToasts(): Toast[] {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => toasts,
    () => AUCUN,
  );
}

/* ---------- Affichage ---------- */

const TONS: Record<Ton, { Icone: typeof Info; icone: string; barre: string }> = {
  succes: { Icone: CheckCircle2, icone: "text-green-400", barre: "bg-green-400" },
  erreur: { Icone: XCircle, icone: "text-red-400", barre: "bg-red-400" },
  info: { Icone: Info, icone: "text-primary", barre: "bg-primary" },
};

function CarteMessage({ t }: { t: Extract<Toast, { genre: "message" }> }) {
  const [pause, setPause] = useState(false);
  const reste = useRef(t.duree);
  const debut = useRef(0);

  useEffect(() => {
    if (pause) return;
    debut.current = Date.now();
    const minuterie = setTimeout(() => retirer(t.id), reste.current);
    return () => {
      clearTimeout(minuterie);
      reste.current -= Date.now() - debut.current;
    };
  }, [pause, t.id]);

  const { Icone, icone, barre } = TONS[t.ton];
  return (
    <div
      role={t.ton === "erreur" ? "alert" : "status"}
      onMouseEnter={() => setPause(true)}
      onMouseLeave={() => setPause(false)}
      className="toast-entree pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black/95 p-4 pr-11 text-white shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)] backdrop-blur"
    >
      <div className="flex gap-3">
        <Icone size={20} className={`mt-0.5 shrink-0 ${icone}`} />
        <div className="min-w-0">
          <p className="text-[14px] font-bold leading-snug">{t.titre}</p>
          {t.message && <p className="mt-0.5 text-[12.5px] leading-snug text-white/60">{t.message}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={() => retirer(t.id)}
        aria-label="Fermer la notification"
        className="absolute right-2.5 top-2.5 rounded-full p-1.5 text-white/40 hover:bg-white/10 hover:text-white"
      >
        <X size={15} />
      </button>
      <span
        aria-hidden="true"
        className={`toast-progression absolute bottom-0 left-0 h-[3px] w-full origin-left ${barre}`}
        style={{ animationDuration: `${t.duree}ms`, animationPlayState: pause ? "paused" : "running" }}
      />
    </div>
  );
}

function CarteConfirmation({ t }: { t: Extract<Toast, { genre: "confirmation" }> }) {
  const annuler = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Focus sur « Annuler » : Entrée par réflexe ne déclenche pas une action destructrice.
    annuler.current?.focus();
    const clavier = (e: KeyboardEvent) => e.key === "Escape" && t.resoudre(false);
    window.addEventListener("keydown", clavier);
    return () => window.removeEventListener("keydown", clavier);
  }, [t]);

  return (
    <div
      role="alertdialog"
      aria-modal="false"
      aria-labelledby={`toast-${t.id}-titre`}
      className="toast-entree pointer-events-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-black/95 p-4 text-white shadow-[0_18px_50px_-12px_rgba(0,0,0,0.6)] backdrop-blur"
    >
      <div className="flex gap-3">
        <AlertTriangle size={20} className={`mt-0.5 shrink-0 ${t.danger ? "text-red-400" : "text-primary"}`} />
        <div className="min-w-0">
          <p id={`toast-${t.id}-titre`} className="text-[14px] font-bold leading-snug">
            {t.titre}
          </p>
          {t.message && <p className="mt-0.5 text-[12.5px] leading-snug text-white/60">{t.message}</p>}
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button
          ref={annuler}
          type="button"
          onClick={() => t.resoudre(false)}
          className="rounded-full border border-white/15 px-4 py-2 text-[12px] font-bold text-white/80 hover:border-white/40 hover:text-white"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={() => t.resoudre(true)}
          className={`rounded-full px-4 py-2 text-[12px] font-bold ${
            t.danger ? "bg-red-500 text-white hover:bg-red-600" : "bg-primary text-black hover:brightness-110"
          }`}
        >
          {t.libelleConfirmer}
        </button>
      </div>
    </div>
  );
}

export function ZoneNotifications() {
  const liste = useToasts();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-[100] flex flex-col items-end gap-3 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[380px]"
    >
      {liste.map((t) => (t.genre === "message" ? <CarteMessage key={t.id} t={t} /> : <CarteConfirmation key={t.id} t={t} />))}
    </div>
  );
}

/**
 * Notification après une redirection (?cree=1, ?supprime=1…) : affiche le toast puis retire
 * les paramètres de l'adresse, pour qu'un rechargement ne le réaffiche pas.
 */
export function NotificationDepuisUrl({
  ton = "succes",
  titre,
  message: texte,
  parametres,
}: {
  ton?: Ton;
  titre: string;
  message?: string;
  /** Paramètres à retirer de l'adresse */
  parametres: string[];
}) {
  const router = useRouter();
  const chemin = usePathname();
  const fait = useRef(false);

  useEffect(() => {
    if (fait.current) return;
    fait.current = true;
    message(ton, titre, texte);
    const p = new URLSearchParams(window.location.search);
    for (const cle of parametres) p.delete(cle);
    const reste = p.toString();
    router.replace(reste ? `${chemin}?${reste}` : chemin, { scroll: false });
  }, [chemin, parametres, router, texte, titre, ton]);

  return null;
}
