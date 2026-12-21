"use client";

import { ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { lireCode } from "@/lib/recherche";

import { Revelation } from "./Revelation";

/** Bandeau « Vous êtes recruteur ? » : vérifier un certificat à partir de son code. */
export function SectionVerification() {
  const router = useRouter();
  const [saisie, setSaisie] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);

  const verifier = (e: FormEvent) => {
    e.preventDefault();
    const code = lireCode(saisie);
    if (!code) {
      setErreur("Format attendu : CJP-26-XXXXXX (le code imprimé sous le QR code).");
      return;
    }
    setErreur(null);
    router.push(`/verifier/${code}`);
  };

  return (
    <section className="relative overflow-hidden bg-primary px-4 py-16 text-black md:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border-[40px] border-black/5"
      />
      <Revelation className="relative mx-auto flex max-w-5xl flex-col items-center gap-8 md:flex-row md:justify-between">
        <div data-revele className="max-w-md text-center md:text-left">
          <p className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.35em] md:justify-start">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Recruteurs
          </p>
          <h2 className="mt-2 text-[1.8rem] font-extrabold leading-[1.1] tracking-tighter md:text-[2.4rem]">
            VÉRIFIEZ UN <span className="font-light italic">CERTIFICAT</span>
          </h2>
          <p className="mt-2 text-sm text-black/70">
            Scannez le QR code du certificat, ou saisissez le code imprimé juste en dessous.
          </p>
        </div>
        <form data-revele onSubmit={verifier} className="w-full max-w-md" noValidate>
          <label htmlFor="code-verification" className="sr-only">
            Code du certificat
          </label>
          <div className="flex h-[60px] items-center rounded-full bg-black pl-6 pr-[5px] shadow-[0_20px_50px_rgba(0,0,0,0.25)]">
            <input
              id="code-verification"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              placeholder="CJP-26-XXXXXX"
              autoComplete="off"
              spellCheck={false}
              maxLength={20}
              aria-invalid={erreur ? true : undefined}
              aria-describedby={erreur ? "code-verification-erreur" : undefined}
              className="h-full min-w-0 flex-1 bg-transparent font-mono text-base uppercase tracking-widest text-white placeholder:text-white/30 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-[50px] items-center gap-3 rounded-full bg-primary pl-5 pr-[5px] text-[12px] font-semibold uppercase tracking-[0.15em] text-black hover:brightness-110"
            >
              Vérifier
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-primary">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </div>
          {erreur && (
            <p id="code-verification-erreur" className="mt-2 text-center text-sm font-semibold text-black/80">
              {erreur}
            </p>
          )}
        </form>
      </Revelation>
    </section>
  );
}
