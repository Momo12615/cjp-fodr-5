import { describe, expect, it } from "vitest";

import { initiales, LIMITES_FORMATEUR, validerFormateur } from "../src/lib/regles-formateurs";

const ok = { nom: "Mamadou Diallo", specialite: "Développement mobile", fonction: "", bio: "", visible: true };

describe("fiches formateurs", () => {
  it("accepte une fiche complète, présentation facultative", () => {
    expect(validerFormateur(ok)).toEqual({});
  });
  it("exige le nom et la spécialité, et borne la présentation", () => {
    const e = validerFormateur({ ...ok, nom: "", specialite: "x", bio: "a".repeat(LIMITES_FORMATEUR.bio + 1) });
    expect(Object.keys(e).sort()).toEqual(["bio", "nom", "specialite"]);
  });
  it("donne les initiales (première et dernière)", () => {
    expect(initiales("Mamadou Alpha Diallo")).toBe("MD");
    expect(initiales("  élodie ")).toBe("É");
    expect(initiales("")).toBe("?");
  });
});
