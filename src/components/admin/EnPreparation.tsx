import Link from "next/link";
import { ArrowLeft, Check, Hammer, type LucideIcon } from "lucide-react";

/** Page d'un onglet pas encore construit : ce qu'il contiendra, et un retour au dashboard. */
export function EnPreparation({
  Icone,
  titre,
  description,
  fonctions,
}: {
  Icone: LucideIcon;
  titre: string;
  description: string;
  fonctions: string[];
}) {
  return (
    <section className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-black/5 bg-white shadow-sm">
      <div className="relative overflow-hidden bg-black px-8 py-10 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-[radial-gradient(closest-side,rgba(255,152,0,0.35),transparent)]"
        />
        <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-black">
          <Icone size={26} />
        </span>
        <p className="relative mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
          <Hammer size={12} /> En préparation
        </p>
        <h2 className="relative mt-3 text-3xl font-extrabold tracking-tight">{titre}</h2>
        <p className="relative mt-2 max-w-lg text-sm leading-relaxed text-white/60">{description}</p>
      </div>
      <div className="px-8 py-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-black/40">Ce que contiendra cet onglet</p>
        <ul className="mt-4 flex flex-col gap-3">
          {fonctions.map((f) => (
            <li key={f} className="flex gap-3 text-sm text-black/75">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Check size={12} strokeWidth={3} />
              </span>
              {f}
            </li>
          ))}
        </ul>
        <Link href="/admin" className="mt-8 inline-flex items-center gap-2 text-[13px] font-bold text-primary hover:underline">
          <ArrowLeft size={15} /> Retour au dashboard
        </Link>
      </div>
    </section>
  );
}
