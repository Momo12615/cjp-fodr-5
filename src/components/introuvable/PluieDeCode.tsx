"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * Animation de la page 404. Une pluie de code construit les deux « 4 », puis la pièce CJP tombe :
 * l'onde de choc disperse les caractères, qui reviennent à leur place. Le pointeur les repousse,
 * un clic déclenche une onde.
 *
 * Repères lus dans la page (Scene404.tsx) : `data-scene`, `data-quatre`, `data-piece`.
 * Rien ne démarre si l'appareil demande moins d'animations : la page fixe reste affichée.
 */

const SIGNES = ["{", "}", "<", ">", "/", ";", "0", "1", "=", "(", ")", "#", "+", "*", "C", "J", "P"];
const TEINTES = ["#ff9800", "#ffc56b", "#ffffff"];
/** Instant où la pièce touche le sol, en secondes. */
const IMPACT = 1.9;
const VITESSE_ONDE = 900;
const PAS = 1 / 120;

type Particule = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Place dans le « 4 » */
  px: number;
  py: number;
  depart: number;
  signe: number;
};
type Onde = { x: number; y: number; age: number; force: number };
type Colonne = { x: number; y: number; vitesse: number; longueur: number; graine: number };

export default function PluieDeCode() {
  const toile = useRef<HTMLCanvasElement>(null);
  const enPause = useRef(false);
  const [pause, setPause] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const canvas = toile.current;
    const page = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    const scene = page?.querySelector<HTMLElement>("[data-scene]");
    const piece = page?.querySelector<HTMLElement>("[data-piece]");
    const quatre = [...(page?.querySelectorAll<HTMLElement>("[data-quatre]") ?? [])];
    if (!canvas || !page || !ctx || !scene || !piece || quatre.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let largeur = 0;
    let hauteur = 0;
    let taille = 10;
    let particules: Particule[] = [];
    let colonnes: Colonne[] = [];
    let ondes: Onde[] = [];
    let lettres: HTMLCanvasElement[][] = [];
    let centre = { x: 0, y: 0 };
    let image = 0;
    let avant = 0;
    let temps = 0;
    let impact = false;
    let secousse = 0;
    let angle = 0;
    let elan = 0;
    let prochaineOnde = IMPACT + 5;
    let termine = false;
    const pointeur = { x: -9999, y: -9999 };

    /** Un petit dessin par caractère et par teinte : bien plus rapide que d'écrire du texte à chaque image. */
    function preparerLettres(dpr: number) {
      lettres = TEINTES.map((teinte) =>
        SIGNES.map((signe) => {
          const c = document.createElement("canvas");
          c.width = c.height = Math.ceil(taille * 1.6 * dpr);
          const x = c.getContext("2d")!;
          x.font = `700 ${taille * 1.25 * dpr}px ui-monospace, Menlo, Consolas, monospace`;
          x.textAlign = "center";
          x.textBaseline = "middle";
          x.fillStyle = teinte;
          x.fillText(signe, c.width / 2, c.height / 2);
          return c;
        }),
      );
    }

    /** Points à l'intérieur des « 4 » de la page, relevés sur un dessin caché de la même police. */
    function placesDesQuatre(cadre: DOMRect): { x: number; y: number }[] {
      const places: { x: number; y: number }[] = [];
      for (const q of quatre) {
        const r = q.getBoundingClientRect();
        const style = getComputedStyle(q);
        const c = document.createElement("canvas");
        c.width = Math.ceil(r.width + 20);
        c.height = Math.ceil(r.height * 1.3);
        const x = c.getContext("2d", { willReadFrequently: true })!;
        x.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const m = x.measureText("4");
        const base = (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
        x.fillText("4", 0, base);
        const pixels = x.getImageData(0, 0, c.width, c.height).data;
        const pas = taille * 0.62;
        for (let py = pas / 2; py < c.height; py += pas) {
          for (let px = pas / 2; px < c.width; px += pas) {
            if (pixels[(Math.floor(py) * c.width + Math.floor(px)) * 4 + 3] > 120) {
              places.push({ x: r.left - cadre.left + px, y: r.top - cadre.top + py });
            }
          }
        }
      }
      return places;
    }

    function mesurer() {
      const cadre = page!.getBoundingClientRect();
      // Page quittée mais gardée cachée par Next : rien à mesurer
      if (cadre.width === 0 || cadre.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largeur = cadre.width;
      hauteur = cadre.height;
      canvas!.width = Math.round(largeur * dpr);
      canvas!.height = Math.round(hauteur * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      taille = largeur < 640 ? 7 : 11;
      preparerLettres(dpr);

      // La pièce est animée par `transform` : on lit la place de son support, qui ne bouge pas.
      const p = piece!.parentElement!.getBoundingClientRect();
      centre = { x: p.left - cadre.left + p.width / 2, y: p.top - cadre.top + p.height / 2 };

      const places = placesDesQuatre(cadre);
      particules = places.map((place, i) => {
        const ancienne = particules[i];
        if (ancienne) return { ...ancienne, px: place.x, py: place.y };
        return {
          x: place.x + (Math.random() - 0.5) * 260,
          y: -Math.random() * hauteur * 0.9 - 20,
          vx: 0,
          vy: 500 + Math.random() * 500,
          px: place.x,
          py: place.y,
          // Le bas des chiffres se construit en premier
          depart: 0.25 + Math.random() * 0.45 + (1 - place.y / hauteur) * 0.6,
          signe: Math.floor(Math.random() * SIGNES.length),
        };
      });
      const pasColonne = largeur < 640 ? 26 : 34;
      colonnes = Array.from({ length: Math.ceil(largeur / pasColonne) }, (_, i) => ({
        x: i * pasColonne + pasColonne / 2,
        y: -Math.random() * hauteur * 1.4,
        vitesse: 90 + Math.random() * 190,
        longueur: 7 + Math.floor(Math.random() * 12),
        graine: Math.floor(Math.random() * 1000),
      }));
    }

    function frapper(x: number, y: number, force: number) {
      ondes.push({ x, y, age: 0, force });
      if (ondes.length > 5) ondes.shift();
    }

    function avancer(dt: number) {
      temps += dt;

      if (!impact && temps >= IMPACT) {
        impact = true;
        secousse = 1;
        elan = 14;
        frapper(centre.x, centre.y, 1300);
      }
      // Sans intervention, une petite onde part de la pièce de temps en temps.
      if (temps > prochaineOnde) {
        prochaineOnde = temps + 6;
        elan += 9;
        frapper(centre.x, centre.y, 650);
      }

      const rayon = largeur < 640 ? 60 : 105;
      for (const p of particules) {
        if (temps < p.depart) {
          p.y += p.vy * dt;
          continue;
        }
        p.vx += ((p.px - p.x) * 70 - p.vx * 9) * dt;
        p.vy += ((p.py - p.y) * 70 - p.vy * 9) * dt;

        const dx = p.x - pointeur.x;
        const dy = p.y - pointeur.y;
        const d = Math.hypot(dx, dy);
        if (d < rayon && d > 0.1) {
          const f = (1 - d / rayon) * 9000 * dt;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (const o of ondes) {
        const rAvant = o.age * VITESSE_ONDE;
        o.age += dt;
        const rApres = o.age * VITESSE_ONDE;
        for (const p of particules) {
          const dx = p.x - o.x;
          const dy = p.y - o.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d >= rAvant && d < rApres) {
            const f = o.force * Math.max(0.15, 1 - d / 900) * (0.6 + Math.random() * 0.8);
            p.vx += (dx / d) * f + (Math.random() - 0.5) * f * 0.5;
            p.vy += (dy / d) * f + (Math.random() - 0.5) * f * 0.5;
          }
        }
      }
      ondes = ondes.filter((o) => o.age < 1.6);

      for (const c of colonnes) {
        c.y += c.vitesse * dt;
        if (c.y - c.longueur * taille * 1.5 > hauteur) c.y = -Math.random() * 200;
      }
      secousse = Math.max(0, secousse - dt * 2.6);
      elan += (0.9 - elan) * dt * 1.1;
      angle += elan * dt;
    }

    function dessiner() {
      ctx!.clearRect(0, 0, largeur, hauteur);
      const cote = taille * 1.6;

      // Pluie de fond, discrète pour laisser le texte lisible
      const hautLigne = taille * 1.5;
      for (const c of colonnes) {
        for (let i = 0; i < c.longueur; i++) {
          const y = c.y - i * hautLigne;
          if (y < -20 || y > hauteur + 20) continue;
          ctx!.globalAlpha = 0.2 * (1 - i / c.longueur);
          const signe = (c.graine + i * 7 + Math.floor(temps * 3 + i)) % SIGNES.length;
          ctx!.drawImage(lettres[0][signe], c.x - cote / 2, y - cote / 2, cote, cote);
        }
      }

      for (const o of ondes) {
        const vie = 1 - o.age / 1.6;
        const r = o.age * VITESSE_ONDE;
        ctx!.globalAlpha = vie * vie * Math.min(1, o.force / 1100) * 0.7;
        ctx!.strokeStyle = "#ff9800";
        ctx!.lineWidth = 1 + vie * 10;
        ctx!.beginPath();
        ctx!.arc(o.x, o.y, r, 0, Math.PI * 2);
        ctx!.stroke();
      }

      ctx!.globalAlpha = 1;
      for (const p of particules) {
        if (p.y < -20) continue;
        const vitesse = Math.hypot(p.vx, p.vy);
        // Au repos orange ; plus un caractère va vite, plus il blanchit
        const teinte = temps < p.depart || vitesse > 420 ? 2 : vitesse > 130 ? 1 : 0;
        const l = lettres[teinte][p.signe];
        const ecart = (p.x - p.px) * 0.012;
        if (Math.abs(ecart) < 0.02) ctx!.drawImage(l, p.x - cote / 2, p.y - cote / 2, cote, cote);
        else {
          ctx!.save();
          ctx!.translate(p.x, p.y);
          ctx!.rotate(ecart);
          ctx!.drawImage(l, -cote / 2, -cote / 2, cote, cote);
          ctx!.restore();
        }
      }
      // Quelques caractères changent à chaque image : les chiffres « vivent »
      for (let i = 0; i < 4 && particules.length; i++) {
        particules[Math.floor(Math.random() * particules.length)].signe = Math.floor(Math.random() * SIGNES.length);
      }

      const chute = Math.min(1, Math.max(0, (temps - (IMPACT - 0.65)) / 0.65));
      const hautChute = -(1 - chute * chute) * (centre.y + 300);
      const rebond = impact ? -Math.abs(Math.sin((temps - IMPACT) * 7)) * 46 * Math.exp(-(temps - IMPACT) * 3.2) : 0;
      const tour = impact ? angle : (temps - IMPACT) * 11;
      piece!.style.transform = `translateY(${hautChute + rebond}px) rotateX(${Math.sin(temps * 0.9) * 7}deg) rotateY(${tour}rad)`;
      const s = secousse * secousse * 9;
      scene!.style.transform = s > 0.05 ? `translate(${Math.sin(temps * 71) * s}px, ${Math.cos(temps * 83) * s}px)` : "";
    }

    let reste = 0;
    function boucle(t: number) {
      image = requestAnimationFrame(boucle);
      const ecoule = Math.min(0.05, (t - avant) / 1000);
      avant = t;
      if (enPause.current || particules.length === 0) return;
      reste += ecoule;
      while (reste >= PAS) {
        avancer(PAS);
        reste -= PAS;
      }
      dessiner();
    }

    const position = (e: PointerEvent) => {
      const cadre = page.getBoundingClientRect();
      return { x: e.clientX - cadre.left, y: e.clientY - cadre.top };
    };
    const bouger = (e: PointerEvent) => Object.assign(pointeur, position(e));
    const quitter = () => Object.assign(pointeur, { x: -9999, y: -9999 });
    const appuyer = (e: PointerEvent) => {
      if (enPause.current || !impact || (e.target as Element).closest("a, button")) return;
      const p = position(e);
      const surPiece = Math.hypot(p.x - centre.x, p.y - centre.y) < piece.offsetWidth * 0.42;
      if (surPiece) {
        elan = Math.min(elan + 26, 60);
        secousse = 0.8;
      }
      frapper(p.x, p.y, surPiece ? 1500 : 1000);
      prochaineOnde = temps + 6;
    };
    // Au doigt, les lettres reviennent dès qu'on le lève.
    const lever = (e: PointerEvent) => e.pointerType !== "mouse" && quitter();

    const observateur = new ResizeObserver(mesurer);
    const police = getComputedStyle(quatre[0]);
    void document.fonts
      .load(`${police.fontWeight} 100px ${police.fontFamily}`, "4")
      .catch(() => undefined)
      .then(() => {
        if (termine) return;
        mesurer();
        if (particules.length) dessiner(); // la pièce est déjà hors champ quand la page se découvre
        page.dataset.anime = "";
        setActive(true);
        observateur.observe(page);
        page.addEventListener("pointermove", bouger);
        page.addEventListener("pointerleave", quitter);
        page.addEventListener("pointerdown", appuyer);
        page.addEventListener("pointerup", lever);
        page.addEventListener("pointercancel", quitter);
        avant = performance.now();
        image = requestAnimationFrame(boucle);
      });

    return () => {
      termine = true;
      cancelAnimationFrame(image);
      observateur.disconnect();
      page.removeEventListener("pointermove", bouger);
      page.removeEventListener("pointerleave", quitter);
      page.removeEventListener("pointerdown", appuyer);
      page.removeEventListener("pointerup", lever);
      page.removeEventListener("pointercancel", quitter);
      delete page.dataset.anime;
      piece.style.transform = scene.style.transform = "";
    };
  }, []);

  return (
    <>
      <canvas ref={toile} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      {active && (
        <button
          type="button"
          onClick={() => {
            enPause.current = !pause;
            setPause(!pause);
          }}
          aria-label={pause ? "Relancer l'animation" : "Mettre l'animation en pause"}
          className="absolute bottom-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/60 hover:border-primary hover:text-primary"
        >
          {pause ? <Play size={16} /> : <Pause size={16} />}
        </button>
      )}
    </>
  );
}
