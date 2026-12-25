import { describe, expect, it } from "vitest";

import { doublonsProbables, REFUS_PUBLIC } from "../src/lib/regles-inscriptions";

const inscrit = (candidatId: string, prenom: string, nom: string) => ({
  candidatId,
  prenom,
  nom,
  telephone: null,
  formation: "Python",
});

describe("REFUS_PUBLIC", () => {
  it("ne parle jamais du numéro ni de l'e-mail", () => {
    for (const refus of Object.values(REFUS_PUBLIC)) {
      expect(Object.keys(refus)).toEqual(["general"]);
      expect(refus.general).not.toMatch(/num[ée]ro|t[ée]l[ée]phone|mail|adresse/i);
    }
  });
});

describe("doublonsProbables", () => {
  it("rapproche deux fiches au même nom malgré accents, majuscules, tirets et ordre", () => {
    const g = doublonsProbables([
      inscrit("a", "Aïssatou", "Diallo"),
      inscrit("b", "DIALLO", "aissatou"),
      inscrit("c", "Mamadou-Alpha", "Bah"),
      inscrit("d", "Mamadou Alpha", "Bah"),
      inscrit("e", "Fatou", "Camara"),
    ]);
    expect(g.map((l) => l.map((i) => i.candidatId))).toEqual([["a", "b"], ["c", "d"]]);
  });

  it("ignore une même fiche inscrite deux fois et les noms différents", () => {
    expect(doublonsProbables([inscrit("a", "Ali", "Bah"), inscrit("a", "Ali", "Bah"), inscrit("b", "Alia", "Bah")])).toEqual([]);
  });
});
