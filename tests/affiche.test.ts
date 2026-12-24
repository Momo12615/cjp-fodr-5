import { describe, expect, it } from "vitest";

import {
  couperLignes,
  dansZonePhoto,
  datesAffiche,
  estModeleAffiche,
  estRoleAffiche,
  evenementAffiche,
  grillePartenaires,
  libellesRole,
  messageAffiche,
  nomFichierAffiche,
  placerPhoto,
  tailleQuiTient,
  zonePhoto,
  estCompact,
  MODELES_AFFICHE,
  type ModeleAffiche,
} from "../src/lib/affiche";
import { EVENEMENT } from "../src/lib/site";

// Mesure simple : 10 px par caractère
const mesurer = (t: string) => t.length * 10;

describe("rôles", () => {
  it("reconnaît les rôles, sans se laisser piéger par le prototype", () => {
    expect(estRoleAffiche("PANELISTE")).toBe(true);
    expect(estRoleAffiche("toString")).toBe(false);
    expect(estRoleAffiche("")).toBe(false);
  });

  it("propose tous les libellés, ou seulement ceux du rôle imposé", () => {
    expect(libellesRole(null).map((c) => c.libelle)).toContain("Formatrice");
    expect(libellesRole("FORMATEUR")).toEqual([
      { role: "FORMATEUR", libelle: "Formateur" },
      { role: "FORMATEUR", libelle: "Formatrice" },
    ]);
  });
});

describe("couperLignes", () => {
  it("coupe aux espaces", () => {
    expect(couperLignes("un deux trois quatre", mesurer, 100, 3)).toEqual(["un deux", "trois", "quatre"]);
  });

  it("termine par … quand le texte dépasse le nombre de lignes", () => {
    const lignes = couperLignes("un deux trois quatre cinq six", mesurer, 100, 2);
    expect(lignes).toHaveLength(2);
    expect(lignes[1].endsWith("…")).toBe(true);
    expect(mesurer(lignes[1])).toBeLessThanOrEqual(100);
  });

  it("garde un mot trop long seul sur sa ligne", () => {
    expect(couperLignes("anticonstitutionnellement", mesurer, 50, 1)).toHaveLength(1);
  });
});

it("tailleQuiTient choisit la plus grande taille qui tient", () => {
  expect(tailleQuiTient((t) => t * 10, 500, 72, 40)).toBe(50);
  expect(tailleQuiTient((t) => t * 100, 500, 72, 40)).toBe(40);
});

describe("grillePartenaires", () => {
  const zone = { x: 0, y: 0, l: 900, h: 300 };

  it("aucune case sans partenaire", () => {
    expect(grillePartenaires(0, zone)).toEqual([]);
  });

  it("des cases dans la zone, sans chevauchement", () => {
    for (const n of [1, 2, 5, 12, 22]) {
      const cases = grillePartenaires(n, zone);
      expect(cases).toHaveLength(n);
      for (const c of cases) {
        expect(c.x).toBeGreaterThanOrEqual(-0.001);
        expect(c.y).toBeGreaterThanOrEqual(-0.001);
        expect(c.x + c.l).toBeLessThanOrEqual(900.001);
        expect(c.y + c.h).toBeLessThanOrEqual(300.001);
      }
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const a = cases[i];
          const b = cases[j];
          const separees = a.x + a.l <= b.x + 0.001 || b.x + b.l <= a.x + 0.001 || a.y + a.h <= b.y + 0.001 || b.y + b.h <= a.y + 0.001;
          expect(separees).toBe(true);
        }
    }
  });

  it("un seul logo reste de taille raisonnable et centré", () => {
    const [c] = grillePartenaires(1, zone);
    expect(c.l).toBe(240);
    expect(c.x + c.l / 2).toBeCloseTo(450);
  });
});

describe("placerPhoto", () => {
  const image = { largeur: 800, hauteur: 1200 };

  it("couvre le cercle au zoom 1", () => {
    const p = placerPhoto(image, { zoom: 1, dx: 0, dy: 0 }, { l: 500, h: 500 });
    expect(p.l).toBe(500);
    expect(p.h).toBe(750);
  });

  it("borne le décalage pour ne jamais laisser de vide", () => {
    const p = placerPhoto(image, { zoom: 1, dx: 400, dy: -999 }, { l: 500, h: 500 });
    expect(p.dx).toBe(0);
    expect(p.dy).toBe(-125);
  });

  it("borne le zoom entre 0,4 et 4", () => {
    expect(placerPhoto(image, { zoom: 0.2, dx: 0, dy: 0 }, { l: 500, h: 500 }).zoom).toBe(0.4);
    expect(placerPhoto(image, { zoom: 9, dx: 0, dy: 0 }, { l: 500, h: 500 }).zoom).toBe(4);
  });
});

it("photo dézoomée : plus petite que la zone, elle ne peut pas en sortir", () => {
  const p = placerPhoto({ largeur: 800, hauteur: 1200 }, { zoom: 0.5, dx: 999, dy: 0 }, { l: 500, h: 500 });
  expect(p.l).toBe(250);
  expect(p.h).toBe(375);
  expect(p.dx).toBe(125);
});

describe("modèles", () => {
  it("reconnaît les modèles", () => {
    expect(estModeleAffiche("magazine")).toBe(true);
    expect(estModeleAffiche("constructor")).toBe(false);
  });

  it("zones de photo dans l'affiche", () => {
    for (const m of Object.keys(MODELES_AFFICHE) as ModeleAffiche[]) {
      for (const n of [0, 40]) {
        const z = zonePhoto(m, n);
        expect(z.x).toBeGreaterThanOrEqual(0);
        expect(z.x + z.l).toBeLessThanOrEqual(1080);
        expect(z.y + z.h).toBeLessThanOrEqual(1920);
      }
      // Avec beaucoup de partenaires, la photo laisse de la place aux logos
      expect(zonePhoto(m, 40).h).toBeLessThan(zonePhoto(m, 0).h);
    }
  });

  it("le disque de la photo ronde exclut les coins", () => {
    const z = zonePhoto("fodr5", 0);
    expect(dansZonePhoto(z, z.x + z.l / 2, z.y + z.h / 2)).toBe(true);
    expect(dansZonePhoto(z, z.x + 5, z.y + 5)).toBe(false);
    const c = zonePhoto("cjp", 0);
    expect(dansZonePhoto(c, c.x + 5, c.y + 5)).toBe(true);
  });

  it("mise en page compacte au-delà de 16 partenaires", () => {
    expect(estCompact(16)).toBe(false);
    expect(estCompact(17)).toBe(true);
  });

  it("photo dans une zone rectangulaire", () => {
    const p = placerPhoto({ largeur: 1000, hauteur: 1000 }, { zoom: 1, dx: 50, dy: 0 }, { l: 1080, h: 1000 });
    expect(p.l).toBe(1080);
    expect(p.dx).toBe(0);
  });
});

describe("dates et textes", () => {
  it("dates du FODR-5", () => {
    expect(datesAffiche("2027-05-07", "2027-05-08")).toEqual({ jours: "Vendredi 7 – samedi 8", mois: "mai 2027" });
  });

  it("un seul jour", () => {
    expect(datesAffiche("2027-05-07", "2027-05-07").jours).toBe("Vendredi 7");
  });

  it("sur deux mois", () => {
    expect(datesAffiche("2027-04-30", "2027-05-01").jours).toBe("Vendredi 30 avril – samedi 1");
  });

  it("site sans protocole", () => {
    expect(evenementAffiche(EVENEMENT).site).toBe("www.club-jp.com");
  });

  it("nom de fichier lisible", () => {
    expect(nomFichierAffiche("FODR-5", "Fodé Momo Soumah")).toBe("affiche-fodr-5-fode-momo-soumah.png");
    expect(nomFichierAffiche("FODR-5", "../../etc")).toBe("affiche-fodr-5-etc.png");
  });

  it("message de partage avec l'adresse", () => {
    const m = messageAffiche("https://exemple.org/affiche/abc", { code: "FODR-5", periode: "7–8 mai 2027", lieu: "Labé" });
    expect(m).toContain("https://exemple.org/affiche/abc");
    expect(m).toContain("FODR-5");
  });
});
