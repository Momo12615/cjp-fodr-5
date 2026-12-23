import { describe, expect, it } from "vitest";

import { LIMITES_COFONDATEUR, validerCoFondateur } from "../src/lib/regles-cofondateurs";

const ok = { nom: "Aïssatou Bah", role: "Co-fondatrice", parcours: "", bio: "", visible: true };

describe("fiches co-fondateurs", () => {
  it("accepte une fiche avec seulement le nom et le rôle", () => {
    expect(validerCoFondateur(ok)).toEqual({});
  });
  it("exige le nom et le rôle, et borne parcours et présentation", () => {
    const e = validerCoFondateur({
      ...ok,
      nom: "x",
      role: "",
      parcours: "a".repeat(LIMITES_COFONDATEUR.parcours + 1),
      bio: "a".repeat(LIMITES_COFONDATEUR.bio + 1),
    });
    expect(Object.keys(e).sort()).toEqual(["bio", "nom", "parcours", "role"]);
  });
});
