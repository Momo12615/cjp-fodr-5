import { describe, expect, it } from "vitest";

import { construireParcours, titreParcours, validerBilan, type EditionBilan } from "../src/lib/regles-parcours";
import { EVENEMENT, PARCOURS } from "../src/lib/site";

const e = (o: Partial<EditionBilan>): EditionBilan => ({ ...EVENEMENT, participants: null, inscrits: 0, formations: 0, citation: "", citationAuteur: "", photos: [], ...o });

describe("notre parcours", () => {
  it("ajoute une édition le lendemain de son dernier jour", () => {
    expect(construireParcours(PARCOURS, [e({})], "2027-05-08")).toHaveLength(4);
    const p = construireParcours(PARCOURS, [e({ inscrits: 300, formations: 12 })], "2027-05-09");
    expect(p.map((x) => x.annee)).toEqual([2023, 2024, 2025, 2026, 2027]);
    expect(p[4]).toMatchObject({ code: "FODR-5", libelle: "5ème édition · 7–8 mai 2027", theme: EVENEMENT.theme, photos: [], citation: undefined });
    expect(p[4].chiffres.map((c) => `${c.valeur} ${c.libelle}`)).toEqual(["300 Participants aux formations", "12 Formations", "3 Panels"]);
  });

  it("garde l'ordre des dates, même la même année, et ne répète pas l'historique", () => {
    const p = construireParcours(PARCOURS, [e({}), e({ code: "FODR-X", debut: "2027-01-03", fin: "2027-01-08" }), e({ code: "FODR-4", debut: "2026-05-15", fin: "2026-05-16" })], "2028-01-01");
    expect(p.map((x) => x.code)).toEqual(["FODR-1", "FODR-2", "FODR-3", "FODR-4", "FODR-X", "FODR-5"]);
  });

  it("préfère le nombre saisi, masque les zéros, relie les photos", () => {
    const [p] = construireParcours([], [e({ participants: 900, inscrits: 5, panels: [], citation: "Oui.", photos: [{ id: "a", largeur: 8, hauteur: 6 }] })], "2028-01-01");
    expect(p.chiffres).toEqual([{ valeur: 900, libelle: "Participants" }]);
    expect(p.citation?.texte).toBe("Oui.");
    expect(p.photos[0].image).toBe("/api/editions/photos/a");
  });

  it("écrit le nombre d'éditions et contrôle le bilan", () => {
    expect([titreParcours(1), titreParcours(5), titreParcours(20)]).toEqual(["une édition", "cinq éditions", "20 éditions"]);
    expect(validerBilan({ participants: "", citation: "", citationAuteur: "" })).toEqual({});
    expect(validerBilan({ participants: "12a", citation: "x".repeat(251), citationAuteur: "" })).toMatchObject({ participants: expect.any(String), citation: expect.any(String) });
  });
});
