"use client";

import { ArrowRight, BadgeCheck, Clock, Download, LoaderCircle, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { ResultatRecherche } from "@/app/api/recherche/route";
import { gsap, useGSAP } from "@/lib/gsap";
import { LONGUEUR_MIN, ressembleATelephone } from "@/lib/recherche";

import { signaler } from "./particules/signaux";

type Etat =
  | { type: "repos" }
  | { type: "chargement" }
  | { type: "trop-court" }
  | { type: "resultats"; resultats: ResultatRecherche[]; plus: boolean; requete: string; telechargement: boolean }
  | { type: "erreur"; message: string };

const DELAI_FRAPPE = 380;

/** Met en évidence les mots saisis dans le nom (comparaison sans accents ni casse). */
function Surligne({ texte, requete }: { texte: string; requete: string }) {
  const sansAccents = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mots = sansAccents(requete)
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length >= 2);
  if (mots.length === 0) return <>{texte}</>;
  // La normalisation NFD ne change pas la longueur des lettres de base une fois les accents retirés :
  // on travaille caractère par caractère sur la version sans accents.
  const base = [...texte].map((c) => sansAccents(c));
  const marque = new Array(base.length).fill(false);
  const plat = base.join("");
  // index plat → index caractère
  const correspondance: number[] = [];
  base.forEach((c, i) => {
    for (let k = 0; k < c.length; k++) correspondance.push(i);
  });
  for (const mot of mots) {
    let pos = plat.indexOf(mot);
    while (pos !== -1) {
      for (let k = pos; k < pos + mot.length; k++) marque[correspondance[k]] = true;
      pos = plat.indexOf(mot, pos + mot.length);
    }
  }
  const morceaux: { t: string; m: boolean }[] = [];
  [...texte].forEach((c, i) => {
    const dernier = morceaux.at(-1);
    if (dernier && dernier.m === marque[i]) dernier.t += c;
    else morceaux.push({ t: c, m: marque[i] });
  });
  return (
    <>
      {morceaux.map((m, i) =>
        m.m ? (
          <mark key={i} className="bg-transparent text-primary">
            {m.t}
          </mark>
        ) : (
          <span key={i}>{m.t}</span>
        ),
      )}
    </>
  );
}

/**
 * Barre de recherche publique : le candidat tape son nom (ou le code imprimé sous
 * le QR) et télécharge son certificat. Les garde-fous (longueur minimale, nombre de
 * résultats, limitation par IP) sont appliqués côté serveur, dans /api/recherche.
 */
export function RechercheCertificat() {
  const [saisie, setSaisie] = useState("");
  const [etat, setEtat] = useState<Etat>({ type: "repos" });
  const liste = useRef<HTMLUListElement>(null);
  const boite = useRef<HTMLDivElement>(null);
  const requeteEnCours = useRef<AbortController | null>(null);
  const minuterie = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idStatut = useId();

  const chercher = async (texte: string) => {
    requeteEnCours.current?.abort();
    const q = texte.trim();
    if (q.length === 0) {
      setEtat({ type: "repos" });
      return;
    }
    if (q.replace(/[\s'-]/g, "").length < LONGUEUR_MIN) {
      setEtat({ type: "trop-court" });
      return;
    }
    const controleur = new AbortController();
    requeteEnCours.current = controleur;
    setEtat({ type: "chargement" });
    try {
      const reponse = await fetch(`/api/recherche?q=${encodeURIComponent(q)}`, { signal: controleur.signal });
      const corps = (await reponse.json()) as {
        resultats?: ResultatRecherche[];
        plus?: boolean;
        tropCourt?: boolean;
        telephoneInvalide?: boolean;
        telechargement?: boolean;
        erreur?: string;
      };
      if (!reponse.ok) {
        setEtat({ type: "erreur", message: corps.erreur ?? "La recherche a échoué. Réessayez." });
      } else if (corps.tropCourt) {
        setEtat({ type: "trop-court" });
      } else if (corps.telephoneInvalide) {
        setEtat({
          type: "erreur",
          message: "Ce numéro semble incomplet. Tapez-le en entier, par exemple 620 00 00 00 ou +224 620 00 00 00.",
        });
      } else {
        setEtat({
          type: "resultats",
          resultats: corps.resultats ?? [],
          plus: Boolean(corps.plus),
          requete: q,
          telechargement: corps.telechargement !== false,
        });
        if (corps.resultats?.length) signaler("trouve");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setEtat({ type: "erreur", message: "Connexion impossible. Vérifiez votre réseau et réessayez." });
      }
    }
  };

  const changer = (valeur: string) => {
    setSaisie(valeur);
    signaler("frappe");
    if (minuterie.current) clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => void chercher(valeur), DELAI_FRAPPE);
  };

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    if (minuterie.current) clearTimeout(minuterie.current);
    void chercher(saisie);
  };

  const effacer = () => {
    if (minuterie.current) clearTimeout(minuterie.current);
    requeteEnCours.current?.abort();
    setSaisie("");
    setEtat({ type: "repos" });
  };

  useEffect(
    () => () => {
      if (minuterie.current) clearTimeout(minuterie.current);
      requeteEnCours.current?.abort();
    },
    [],
  );

  // Entrée en cascade des résultats.
  useGSAP(
    () => {
      if (etat.type !== "resultats" || !liste.current) return;
      gsap.fromTo(
        liste.current.children,
        { autoAlpha: 0, y: 24, rotateX: -35, transformPerspective: 600 },
        { autoAlpha: 1, y: 0, rotateX: 0, duration: 0.7, stagger: 0.07, ease: "expo.out" },
      );
    },
    { dependencies: [etat], scope: liste },
  );

  // Halo qui suit le pointeur sur la barre.
  useGSAP(
    (_, contextSafe) => {
      const el = boite.current;
      if (!el || !contextSafe) return;
      const deplacer = contextSafe((ev: PointerEvent) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--x", `${ev.clientX - r.left}px`);
        el.style.setProperty("--y", `${ev.clientY - r.top}px`);
      });
      el.addEventListener("pointermove", deplacer);
      return () => el.removeEventListener("pointermove", deplacer);
    },
    { scope: boite },
  );

  const chargement = etat.type === "chargement";

  return (
    <div className="w-full max-w-3xl">
      <form role="search" onSubmit={soumettre} aria-describedby={idStatut}>
        <div
          ref={boite}
          className="recherche-halo group relative flex h-[64px] items-center rounded-full border border-white/15 bg-white/[0.06] pl-5 shadow-[0_0_60px_rgba(255,152,0,0.12)] backdrop-blur-md transition focus-within:border-primary/80 focus-within:bg-white/[0.09] md:h-[70px] md:pl-7"
        >
          <Search className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <label htmlFor="recherche-certificat" className="sr-only">
            Votre nom ou le code de votre certificat
          </label>
          <input
            id="recherche-certificat"
            type="search"
            value={saisie}
            onChange={(e) => changer(e.target.value)}
            placeholder="Nom, téléphone ou code CJP-26-…"
            autoComplete="off"
            spellCheck={false}
            maxLength={120}
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-base text-white placeholder:text-white/40 focus:outline-none md:px-4 md:text-lg [&::-webkit-search-cancel-button]:hidden"
          />
          {saisie && (
            <button
              type="button"
              onClick={effacer}
              className="mr-1 rounded-full p-2 text-white/50 hover:bg-white/10 hover:text-white"
              aria-label="Effacer la recherche"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            className="mr-[5px] inline-flex h-[54px] items-center rounded-full bg-primary pl-5 pr-[7px] text-[12px] font-medium uppercase tracking-[2px] text-black transition-[transform,filter] duration-300 hover:scale-[1.015] hover:brightness-110 md:h-[60px] md:pl-8"
          >
            <span className="hidden sm:inline">Rechercher</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-primary transition-transform duration-300 group-hover:translate-x-0.5 sm:ml-5">
              {chargement ? (
                <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              )}
              <span className="sr-only sm:hidden">Rechercher</span>
            </span>
          </button>
        </div>
      </form>

      <div id={idStatut} aria-live="polite" className="mt-4 min-h-6 text-center text-sm">
        {etat.type === "repos" && (
          <p className="text-white/40">Saisissez au moins {LONGUEUR_MIN} lettres de votre nom tel qu&apos;inscrit.</p>
        )}
        {etat.type === "chargement" && <p className="text-white/50">Recherche en cours…</p>}
        {etat.type === "trop-court" && (
          <p className="text-white/60">Encore un effort : au moins {LONGUEUR_MIN} lettres.</p>
        )}
        {etat.type === "erreur" && <p className="text-red-400">{etat.message}</p>}
        {etat.type === "resultats" && etat.resultats.length === 0 && (
          <p className="text-white/70">
            {ressembleATelephone(etat.requete) ? (
              <>
                Aucun certificat n&apos;est associé au numéro « {etat.requete} ». Essayez le numéro donné à
                l&apos;inscription, ou votre nom.
              </>
            ) : (
              <>
                Aucun certificat ne correspond à « {etat.requete} ». Vérifiez l&apos;orthographe ou essayez avec votre
                seul nom de famille.
              </>
            )}
          </p>
        )}
        {etat.type === "resultats" && etat.resultats.length > 0 && (
          <p className="text-white/50">
            {etat.resultats.length} certificat{etat.resultats.length > 1 ? "s" : ""} trouvé
            {etat.resultats.length > 1 ? "s" : ""}
            {etat.plus && " — d'autres correspondent : précisez prénom et nom"}
          </p>
        )}
      </div>

      {etat.type === "resultats" && etat.resultats.length > 0 && (
        <ul ref={liste} className="mt-4 flex flex-col gap-3 text-left">
          {etat.resultats.map((r) => (
            <li
              key={r.code}
              className="group/carte relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-md transition-colors hover:border-primary/60 md:p-5"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-primary transition-transform duration-500 group-hover/carte:scale-y-100"
              />
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-semibold text-white">
                    <Surligne texte={r.nom} requete={etat.requete} />
                  </p>
                  <p className="mt-0.5 text-sm text-white/70">{r.formation}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs uppercase tracking-[0.15em] text-white/40">
                    <span>{r.periode}</span>
                    {r.evenement && <span className="text-primary/80">{r.evenement}</span>}
                    <span className="font-mono normal-case tracking-normal">{r.code}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/verifier/${r.code}`}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-white/80 hover:border-white/40 hover:text-white"
                  >
                    <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    Vérifier
                  </Link>
                  {etat.telechargement ? (
                    <a
                      href={`/api/certificats/${r.code}`}
                      download
                      className="btn-primary inline-flex items-center gap-2 rounded-full py-[5px] pl-5 pr-[5px] text-[11px] font-semibold uppercase tracking-[0.15em]"
                    >
                      Télécharger
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-primary">
                        <Download className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-primary">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      Téléchargement bientôt
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
