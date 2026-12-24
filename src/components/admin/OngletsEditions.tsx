import Link from "next/link";

/** Choix de l'édition en haut d'un onglet (Panélistes, Comité). Rien s'il n'y en a qu'une. */
export function OngletsEditions({
  chemin,
  editions,
  choisie,
  enCours,
  nombres,
}: {
  chemin: string;
  editions: { code: string }[];
  choisie: string;
  enCours: string;
  /** Nombre de fiches par édition */
  nombres: Map<string, number>;
}) {
  if (editions.length < 2) return null;
  return (
    <nav aria-label="Éditions" className="flex flex-wrap gap-2">
      {editions.map(({ code }) => (
        <Link
          key={code}
          href={`${chemin}?edition=${encodeURIComponent(code)}`}
          scroll={false}
          aria-current={code === choisie ? "page" : undefined}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12px] font-bold ${
            code === choisie ? "border-black bg-black text-primary" : "border-black/10 bg-white text-black/60 hover:border-primary hover:text-black"
          }`}
        >
          {code}
          {code === enCours && <span className="font-semibold opacity-70">en cours</span>}
          <span className="tabular-nums opacity-70">{nombres.get(code) ?? 0}</span>
        </Link>
      ))}
    </nav>
  );
}
