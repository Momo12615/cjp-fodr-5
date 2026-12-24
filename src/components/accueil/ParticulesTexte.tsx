"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { AfterimagePass } from "three/addons/postprocessing/AfterimagePass.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

import { gsap, ScrollTrigger } from "@/lib/gsap";

import {
  CYCLE,
  formeLogo,
  formePhoto,
  formeSucces,
  formeTexte,
  nuage,
  PHOTOS,
  type Forme,
  type IdForme,
} from "./particules/formes";
import {
  DISTANCE_CAMERA,
  fragmentEtincelles,
  fragmentParticules,
  TRANSITIONS,
  vertexEtincelles,
  vertexParticules,
} from "./particules/shaders";
import { ecouterSignaux } from "./particules/signaux";

export type { IdForme };

type Props = {
  /** Élément dont le rectangle définit où s'affichent les formes. */
  zone: RefObject<HTMLElement | null>;
  /** Texte de la forme « fodr », ex. « FODR-5 ». */
  codeEdition: string;
  /** Appelé quand les particules commencent à former une nouvelle forme. */
  onEtat?: (forme: IdForme) => void;
  /** Appelé si WebGL est indisponible (le parent affiche alors un texte de secours). */
  onEchec?: () => void;
  /** Les particules restent en nuage tant que c'est faux (ex. pendant l'écran d'ouverture). */
  actif?: boolean;
  /** Fige l'animation (bouton pause de l'accueil). */
  enPause?: boolean;
  /** Appelé après la première image affichée (le parent retire alors son texte d'attente). */
  onPret?: () => void;
};

const CHAMP_VISION = 45;

/** Poussière lumineuse de fond (disque flou généré à la volée). */
function creerPoussiere(nombre: number) {
  const tex = document.createElement("canvas");
  tex.width = tex.height = 64;
  const ctx = tex.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.3, "rgba(255,200,120,0.5)");
    g.addColorStop(1, "rgba(255,152,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(tex);
  const positions = new Float32Array(nombre * 3);
  for (let i = 0; i < nombre; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 2] = -Math.random() * 14 - 1;
  }
  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const materiau = new THREE.PointsMaterial({
    size: 0.07,
    map: texture,
    color: "#ff9800",
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometrie, materiau);
  return {
    points,
    liberer: () => {
      geometrie.dispose();
      materiau.dispose();
      texture.dispose();
    },
  };
}
const DUREE_MORPH = 2.4;
const DUREE_POSE = 3.2;
const DUREE_SUCCES = 2.8;

/**
 * Nuage de particules Three.js : CJP → code de l'édition → logo → photos → …, avec une
 * transition différente à chaque fois (explosion, vortex, vague, gravité, glitch,
 * pluie de code, hélice). Halo lumineux (bloom) et traînées sur les écrans capables,
 * étincelles, anneau aimanté autour du pointeur, onde à chaque frappe dans la
 * recherche, coche quand un certificat est trouvé, dispersion au défilement,
 * inclinaison du téléphone. Pause hors écran ; version fixe si l'utilisateur a
 * demandé moins d'animations.
 */
export function ParticulesTexte({ zone, codeEdition, onEtat, onEchec, onPret, actif = true, enPause = false }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const rappels = useRef({ onEtat, onEchec, onPret });
  useEffect(() => {
    rappels.current = { onEtat, onEchec, onPret };
  });
  const pause = useRef({ enPause, appliquer: null as ((p: boolean) => void) | null });
  useEffect(() => {
    pause.current.enPause = enPause;
    pause.current.appliquer?.(enPause);
  }, [enPause]);
  const lancement = useRef({ actif, lancer: null as (() => void) | null });
  useEffect(() => {
    lancement.current.actif = actif;
    if (actif) lancement.current.lancer?.();
  }, [actif]);

  useEffect(() => {
    const hote = conteneur.current;
    if (!hote) return;
    let annule = false;
    let nettoyer: (() => void) | undefined;

    const demarrer = async () => {
      const police = getComputedStyle(document.body).fontFamily || "sans-serif";
      try {
        await document.fonts.load(`800 100px ${police}`);
      } catch {
        /* police de secours */
      }
      if (annule) return;

      const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const petitEcran = window.innerWidth < 768;
      const hauteQualite = !petitEcran && (navigator.hardwareConcurrency ?? 4) >= 4;
      const nombre = petitEcran ? 4200 : 10000;

      // Formes. Les images (logo, photos) se chargent en parallèle ; celle qui échoue est retirée du cycle.
      const formes = new Map<IdForme, Forme>();
      formes.set("cjp", formeTexte("CJP", police, nombre));
      formes.set("fodr", formeTexte(codeEdition, police, nombre));
      formes.set("succes", formeSucces(nombre));
      const images: [IdForme, Promise<Forme>][] = [
        ["logo", formeLogo("/logo.png", nombre)],
        ...PHOTOS.map((url, i): [IdForme, Promise<Forme>] => [`photo-${i}`, formePhoto(url, nombre)]),
      ];
      const chargees = await Promise.allSettled(images.map(([, p]) => p));
      chargees.forEach((r, i) => {
        if (r.status === "fulfilled") formes.set(images[i][0], r.value);
      });
      if (annule) return;
      const cycle = CYCLE.filter((id) => formes.has(id));

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
      } catch {
        rappels.current.onEchec?.();
        return;
      }

      const hasard = new Float32Array(nombre * 4);
      for (let i = 0; i < hasard.length; i++) hasard[i] = Math.random();
      const premiere = formes.get("cjp")!;
      const attDepart = new THREE.BufferAttribute(premiere.points.slice(), 3);
      const attArrivee = new THREE.BufferAttribute(premiere.points.slice(), 3);
      const lumDepart = new THREE.BufferAttribute(new Float32Array(nombre).fill(1), 1);
      const lumArrivee = new THREE.BufferAttribute(new Float32Array(nombre).fill(1), 1);
      const couleurDepart = new THREE.BufferAttribute(new Float32Array(nombre * 4), 4);
      const couleurArrivee = new THREE.BufferAttribute(new Float32Array(nombre * 4), 4);

      const geometrie = new THREE.BufferGeometry();
      geometrie.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nombre * 3), 3));
      geometrie.setAttribute("aNuage", new THREE.BufferAttribute(nuage(nombre), 3));
      geometrie.setAttribute("aDepart", attDepart);
      geometrie.setAttribute("aArrivee", attArrivee);
      geometrie.setAttribute("aLumDepart", lumDepart);
      geometrie.setAttribute("aLumArrivee", lumArrivee);
      geometrie.setAttribute("aCouleurDepart", couleurDepart);
      geometrie.setAttribute("aCouleurArrivee", couleurArrivee);
      geometrie.setAttribute("aHasard", new THREE.BufferAttribute(hasard, 4));
      geometrie.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);

      const u = {
        uTemps: { value: 0 },
        uForme: { value: reduit ? 1 : 0 },
        uMorph: { value: 1 },
        uTransition: { value: 0 },
        uEchelleDepart: { value: 1 },
        uEchelleArrivee: { value: 1 },
        uDensiteDepart: { value: 1 },
        uDensiteArrivee: { value: 1 },
        uEchelle: { value: 1 },
        uDemiLargeur: { value: 4 },
        uImpulsion: { value: 0 },
        uDispersion: { value: 0 },
        uOnde: { value: 0 },
        uTaille: { value: petitEcran ? 3.2 : 3.6 },
        uPixelRatio: { value: 1 },
        uRayon: { value: 1 },
        uForceSouris: { value: 0 },
        uCentre: { value: new THREE.Vector2() },
        uSouris: { value: new THREE.Vector2(999, 999) },
        uEtendue: { value: new THREE.Vector3(16, 9, 6) },
        uCouleurA: { value: new THREE.Color("#ff9800") },
        uCouleurB: { value: new THREE.Color("#ffc94d") },
        uCouleurC: { value: new THREE.Color("#fff4e0") },
        uIntensite: { value: hauteQualite ? 0.6 : 1 },
      };
      const materiau = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: vertexParticules,
        fragmentShader: fragmentParticules,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      // Étincelles
      const nbEtincelles = petitEcran ? 90 : 240;
      const origines = new THREE.BufferAttribute(new Float32Array(nbEtincelles * 3), 3);
      const graines = new Float32Array(nbEtincelles * 4);
      for (let i = 0; i < graines.length; i++) graines[i] = Math.random();
      const geoEtincelles = new THREE.BufferGeometry();
      geoEtincelles.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nbEtincelles * 3), 3));
      geoEtincelles.setAttribute("aOrigine", origines);
      geoEtincelles.setAttribute("aGraine", new THREE.BufferAttribute(graines, 4));
      geoEtincelles.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      const uEtincelles = {
        uTemps: u.uTemps,
        uEchelle: u.uEchelleArrivee,
        uCentre: u.uCentre,
        uPixelRatio: u.uPixelRatio,
        uActif: { value: 0 },
      };
      const matEtincelles = new THREE.ShaderMaterial({
        uniforms: uEtincelles,
        vertexShader: vertexEtincelles,
        fragmentShader: fragmentEtincelles,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const placerEtincelles = (forme: Forme) => {
        const a = origines.array as Float32Array;
        for (let i = 0; i < nbEtincelles; i++) {
          const k = Math.floor(Math.random() * nombre) * 3;
          a[i * 3] = forme.points[k];
          a[i * 3 + 1] = forme.points[k + 1];
          a[i * 3 + 2] = forme.points[k + 2];
        }
        origines.needsUpdate = true;
      };
      placerEtincelles(premiere);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x000000);
      const parallaxe = new THREE.Group(); // pointeur / inclinaison
      const balancement = new THREE.Group(); // lente oscillation : montre le volume
      balancement.add(new THREE.Points(geometrie, materiau));
      balancement.add(new THREE.Points(geoEtincelles, matEtincelles));
      parallaxe.add(balancement);
      scene.add(parallaxe);
      const poussiere = creerPoussiere(petitEcran ? 250 : 600);
      scene.add(poussiere.points);

      const camera = new THREE.PerspectiveCamera(CHAMP_VISION, 1, 0.1, 100);
      camera.position.z = DISTANCE_CAMERA;

      // Post-traitement : traînées puis halo lumineux.
      let composer: EffectComposer | null = null;
      let traineesPass: AfterimagePass | null = null;
      if (hauteQualite) {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        traineesPass = new AfterimagePass(0.55);
        composer.addPass(traineesPass);
        composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.4, 0.22));
        composer.addPass(new OutputPass());
      }

      // Le canevas est opaque (fond noir) : le mode de fusion « screen » rend le noir transparent
      // et laisse voir le décor du héros en dessous.
      const canevas = renderer.domElement;
      canevas.setAttribute("aria-hidden", "true");
      canevas.style.cssText =
        "position:absolute;inset:0;width:100%;height:100%;display:block;mix-blend-mode:screen";
      hote.appendChild(canevas);

      let pxVersMonde = 0.01;
      let demiLargeur = 8;
      let demiHauteur = 4.5;
      let zoneL = 400;
      let zoneH = 200;
      let idDepart: IdForme = "cjp";
      let idArrivee: IdForme = "cjp";

      const echelleDe = (id: IdForme) => {
        const f = formes.get(id)!;
        return Math.min((zoneL * 0.94) / f.largeur, zoneH * f.facteur) * pxVersMonde;
      };

      // Même nombre de particules sur une surface plus petite = plus lumineux : on compense.
      const densiteDe = (id: IdForme) => {
        const f = formes.get(id)!;
        const ref = formes.get("cjp")!;
        const rapport = (f.surface * echelleDe(id) ** 2) / (ref.surface * echelleDe("cjp") ** 2);
        // Le halo (bloom) accentue la saturation : compensation plus forte quand il est actif.
        return THREE.MathUtils.clamp(Math.pow(rapport, hauteQualite ? 0.7 : 0.3), hauteQualite ? 0.3 : 0.5, 1);
      };
      const majEchelles = () => {
        u.uEchelleDepart.value = echelleDe(idDepart);
        u.uEchelleArrivee.value = echelleDe(idArrivee);
        u.uDensiteDepart.value = densiteDe(idDepart);
        u.uDensiteArrivee.value = densiteDe(idArrivee);
      };

      const dimensionner = () => {
        const w = Math.max(1, hote.clientWidth);
        const h = Math.max(1, hote.clientHeight);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        composer?.setPixelRatio(dpr);
        composer?.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        const hauteurVisible = 2 * DISTANCE_CAMERA * Math.tan(THREE.MathUtils.degToRad(CHAMP_VISION / 2));
        pxVersMonde = hauteurVisible / h;
        demiHauteur = hauteurVisible / 2;
        demiLargeur = demiHauteur * camera.aspect;

        const rHote = hote.getBoundingClientRect();
        const rZone = zone.current?.getBoundingClientRect() ?? rHote;
        zoneL = rZone.width;
        zoneH = rZone.height;
        u.uCentre.value.set(
          (rZone.left + rZone.width / 2 - rHote.left - w / 2) * pxVersMonde,
          (h / 2 - (rZone.top + rZone.height / 2 - rHote.top)) * pxVersMonde,
        );
        u.uEchelle.value = zoneH * pxVersMonde * 0.9;
        u.uDemiLargeur.value = (zoneL / 2) * pxVersMonde;
        majEchelles();
        u.uRayon.value = Math.max(u.uEchelle.value * 0.5, 0.6);
        u.uPixelRatio.value = dpr;
        u.uEtendue.value.set(demiLargeur * 2.4, demiHauteur * 2.4, 8);
        if (reduit) rendre();
      };

      const horloge = new THREE.Timer();
      const rendre = () => {
        horloge.update();
        const t = horloge.getElapsed();
        u.uTemps.value = t;
        poussiere.points.rotation.y = t * 0.02;
        if (!reduit) {
          balancement.rotation.y = Math.sin(t * 0.35) * 0.22;
          balancement.rotation.x = Math.sin(t * 0.27) * 0.06;
        }
        if (composer) composer.render();
        else renderer.render(scene, camera);
      };

      const observateurTaille = new ResizeObserver(dimensionner);
      observateurTaille.observe(hote);
      if (zone.current) observateurTaille.observe(zone.current);
      dimensionner();

      const annulations: (() => void)[] = [];

      if (reduit) {
        rappels.current.onEtat?.("cjp");
        rendre();
        rappels.current.onPret?.();
      } else {
        // Toutes les animations du séquenceur passent par suivre() : le bouton pause peut
        // ainsi les figer puis les reprendre exactement où elles en étaient.
        let figee = pause.current.enPause;
        const suivis = new Set<gsap.core.Animation>();
        const suivre = <T extends gsap.core.Animation>(a: T): T => {
          for (const x of suivis) if (x.progress() === 1) suivis.delete(x);
          suivis.add(a);
          if (figee) a.pause();
          return a;
        };

        // ── Séquenceur des formes ────────────────────────────────────────────
        let indexCycle = 0;
        let indexTransition = 0;
        let morphEnCours: gsap.core.Tween | null = null;
        let pose: gsap.core.Tween | null = null;
        let succesDemande = false;

        const morphVers = (id: IdForme, transition: number, apres: () => void) => {
          const forme = formes.get(id)!;
          (attDepart.array as Float32Array).set(attArrivee.array as Float32Array);
          attDepart.needsUpdate = true;
          (attArrivee.array as Float32Array).set(forme.points);
          attArrivee.needsUpdate = true;
          (lumDepart.array as Float32Array).set(lumArrivee.array as Float32Array);
          lumDepart.needsUpdate = true;
          if (forme.luminances) (lumArrivee.array as Float32Array).set(forme.luminances);
          else (lumArrivee.array as Float32Array).fill(1);
          lumArrivee.needsUpdate = true;
          const cd = couleurDepart.array as Float32Array;
          const ca = couleurArrivee.array as Float32Array;
          cd.set(ca);
          couleurDepart.needsUpdate = true;
          if (forme.couleurs) {
            for (let i = 0; i < nombre; i++) {
              ca[i * 4] = forme.couleurs[i * 3];
              ca[i * 4 + 1] = forme.couleurs[i * 3 + 1];
              ca[i * 4 + 2] = forme.couleurs[i * 3 + 2];
              ca[i * 4 + 3] = 1;
            }
          } else ca.fill(0);
          couleurArrivee.needsUpdate = true;
          idDepart = idArrivee;
          idArrivee = id;
          majEchelles();
          u.uTransition.value = transition;
          u.uMorph.value = 0;

          suivre(gsap.to(uEtincelles.uActif, { value: 0, duration: 0.3, overwrite: true }));
          if (traineesPass) suivre(gsap.to(traineesPass.uniforms.damp, { value: 0.86, duration: 0.4, overwrite: true }));
          suivre(
            gsap
              .timeline()
              .to(camera.position, { z: DISTANCE_CAMERA + 1.2, duration: DUREE_MORPH / 2, ease: "power2.in" })
              .to(camera.position, { z: DISTANCE_CAMERA, duration: DUREE_MORPH / 2, ease: "power2.out" }),
          );
          suivre(gsap.delayedCall(DUREE_MORPH * 0.4, () => rappels.current.onEtat?.(id)));

          morphEnCours = suivre(gsap.to(u.uMorph, {
            value: 1,
            duration: DUREE_MORPH,
            ease: "none",
            onComplete: () => {
              morphEnCours = null;
              placerEtincelles(forme);
              suivre(gsap.to(uEtincelles.uActif, { value: 1, duration: 0.8 }));
              if (traineesPass) suivre(gsap.to(traineesPass.uniforms.damp, { value: 0.55, duration: 1 }));
              apres();
            },
          }));
        };

        const suivant = () => {
          pose = null;
          const transition = indexTransition++ % TRANSITIONS;
          if (succesDemande) {
            succesDemande = false;
            morphVers("succes", 1, () => {
              pose = suivre(gsap.delayedCall(DUREE_SUCCES, suivant));
            });
            return;
          }
          indexCycle = (indexCycle + 1) % cycle.length;
          morphVers(cycle[indexCycle], transition, () => {
            pose = suivre(gsap.delayedCall(succesDemande ? 0.2 : DUREE_POSE, suivant));
          });
        };

        const demanderSucces = () => {
          if (idArrivee === "succes" && !morphEnCours) {
            pose?.kill();
            pose = suivre(gsap.delayedCall(DUREE_SUCCES, suivant));
            return;
          }
          if (idArrivee === "succes") return;
          succesDemande = true;
          if (!morphEnCours && pose) {
            pose.kill();
            suivant();
          }
        };

        // Ouverture : nuage → CJP, puis la boucle démarre.
        let lance = false;
        const lancer = () => {
          if (lance) return;
          lance = true;
          suivre(gsap.to(u.uForme, { value: 1, duration: 2.6, ease: "expo.inOut" }));
          suivre(
            gsap.fromTo(camera.position, { z: DISTANCE_CAMERA + 6 }, { z: DISTANCE_CAMERA, duration: 3, ease: "expo.out" }),
          );
          suivre(
            gsap.delayedCall(1.2, () => {
              rappels.current.onEtat?.("cjp");
              suivre(gsap.to(uEtincelles.uActif, { value: 1, duration: 1 }));
            }),
          );
          pose = suivre(gsap.delayedCall(2.6 + DUREE_POSE, suivant));
        };
        lancement.current.lancer = lancer;
        if (lancement.current.actif) lancer();

        // Signaux de la barre de recherche.
        const arreterSignaux = ecouterSignaux((signal) => {
          if (!lance) return;
          if (signal === "frappe") {
            if (!figee) gsap.fromTo(u.uOnde, { value: 0.001 }, { value: 1, duration: 1.3, ease: "power2.out", overwrite: true });
          } else {
            demanderSucces();
          }
        });

        // Défilement : les particules se dispersent quand le héros quitte l'écran.
        const defilement = ScrollTrigger.create({
          trigger: hote,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
          onUpdate: (st) => {
            u.uDispersion.value = st.progress;
          },
        });

        annulations.push(() => {
          lancement.current.lancer = null;
          arreterSignaux();
          defilement.kill();
          pose?.kill();
          morphEnCours?.kill();
          gsap.killTweensOf([u.uForme, u.uMorph, u.uOnde, u.uImpulsion, u.uForceSouris, uEtincelles.uActif, camera.position]);
          if (traineesPass) gsap.killTweensOf(traineesPass.uniforms.damp);
          gsap.killTweensOf(suivant);
        });

        // ── Pointeur : anneau aimanté + parallaxe ───────────────────────────
        const sourisX = gsap.quickTo(u.uSouris.value, "x", { duration: 0.45, ease: "power3.out" });
        const sourisY = gsap.quickTo(u.uSouris.value, "y", { duration: 0.45, ease: "power3.out" });
        const rotX = gsap.quickTo(parallaxe.rotation, "x", { duration: 1.2, ease: "power3.out" });
        const rotY = gsap.quickTo(parallaxe.rotation, "y", { duration: 1.2, ease: "power3.out" });
        const bouger = (ev: PointerEvent) => {
          const r = hote.getBoundingClientRect();
          if (ev.clientY < r.top || ev.clientY > r.bottom) return;
          const nx = ((ev.clientX - r.left) / r.width) * 2 - 1;
          const ny = -(((ev.clientY - r.top) / r.height) * 2 - 1);
          if (u.uSouris.value.x > 900) u.uSouris.value.set(nx * demiLargeur, ny * demiHauteur);
          sourisX(nx * demiLargeur);
          sourisY(ny * demiHauteur);
          if (ev.pointerType === "mouse") {
            rotY(nx * 0.12);
            rotX(-ny * 0.08);
          }
          gsap.to(u.uForceSouris, { value: ev.pointerType === "mouse" ? 1 : 0.7, duration: 0.4, overwrite: true });
        };
        const quitter = () => {
          gsap.to(u.uForceSouris, { value: 0, duration: 0.8, overwrite: true });
          rotX(0);
          rotY(0);
        };
        const cliquer = (ev: PointerEvent) => {
          const cible = ev.target as HTMLElement | null;
          if (cible?.closest("input, button, a, [data-sans-onde]")) return;
          if (!hote.parentElement?.contains(cible)) return;
          gsap
            .timeline()
            .to(u.uImpulsion, { value: 0.9, duration: 0.25, ease: "power2.out", overwrite: true })
            .to(u.uImpulsion, { value: 0, duration: 1.6, ease: "elastic.out(1, 0.35)" });
        };
        window.addEventListener("pointermove", bouger, { passive: true });
        document.documentElement.addEventListener("pointerleave", quitter);
        window.addEventListener("pointerdown", cliquer);
        annulations.push(() => {
          window.removeEventListener("pointermove", bouger);
          document.documentElement.removeEventListener("pointerleave", quitter);
          window.removeEventListener("pointerdown", cliquer);
        });

        // ── Inclinaison du téléphone (Android ; sur iPhone il faudrait une
        //    autorisation explicite, on s'en passe). ───────────────────────────
        const sansAutorisation =
          typeof DeviceOrientationEvent !== "undefined" &&
          typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission !==
            "function";
        if (sansAutorisation && window.matchMedia("(pointer: coarse)").matches) {
          const incliner = (ev: DeviceOrientationEvent) => {
            if (ev.gamma == null || ev.beta == null) return;
            rotY(THREE.MathUtils.clamp(ev.gamma / 45, -1, 1) * 0.3);
            rotX(THREE.MathUtils.clamp((ev.beta - 45) / 45, -1, 1) * 0.18);
          };
          window.addEventListener("deviceorientation", incliner);
          annulations.push(() => window.removeEventListener("deviceorientation", incliner));
        }

        // ── Ne calcule que lorsque c'est visible ────────────────────────────
        let visible = true;
        const actualiser = () => renderer.setAnimationLoop(visible && !document.hidden && !figee ? rendre : null);
        pause.current.appliquer = (p: boolean) => {
          if (p === figee) return;
          figee = p;
          suivis.forEach((a) => (p ? a.pause() : a.resume()));
          if (!p) horloge.reset(); // pas de saut de temps à la reprise
          actualiser();
        };
        annulations.push(() => {
          pause.current.appliquer = null;
        });
        const observateurVue = new IntersectionObserver(([entree]) => {
          visible = entree.isIntersecting;
          actualiser();
        });
        observateurVue.observe(hote);
        document.addEventListener("visibilitychange", actualiser);
        if (figee) rendre(); // une image fixe si la pause était déjà demandée
        requestAnimationFrame(() => rappels.current.onPret?.());
        annulations.push(() => {
          observateurVue.disconnect();
          document.removeEventListener("visibilitychange", actualiser);
        });
        actualiser();
      }

      nettoyer = () => {
        annulations.forEach((f) => f());
        observateurTaille.disconnect();
        renderer.setAnimationLoop(null);
        geometrie.dispose();
        materiau.dispose();
        geoEtincelles.dispose();
        matEtincelles.dispose();
        poussiere.liberer();
        composer?.dispose();
        renderer.dispose();
        canevas.remove();
      };
    };

    void demarrer();
    return () => {
      annule = true;
      nettoyer?.();
    };
  }, [zone, codeEdition]);

  return <div ref={conteneur} className="pointer-events-none absolute inset-0" aria-hidden="true" />;
}
