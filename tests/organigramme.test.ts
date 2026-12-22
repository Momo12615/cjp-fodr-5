import { describe, expect, it } from "vitest";

import { estPoleComite, etagesOrganigramme, iconePoste } from "../src/lib/organigramme";

describe("iconePoste", () => {
  it("reconnaît les postes de l'affiche du comité", () => {
    expect(iconePoste("Président", "DIRECTION")).toBe("couronne");
    expect(iconePoste("Coordinateur", "DIRECTION")).toBe("equipe");
    expect(iconePoste("1er chargé à l'organisation", "ORGANISATION")).toBe("organisation");
    expect(iconePoste("Chargée à l'information et la communication", "ORGANISATION")).toBe("communication");
    expect(iconePoste("2ème chargé aux formations", "FORMATIONS")).toBe("formation");
    expect(iconePoste("1ère chargée aux ressources humaines", "RESSOURCES")).toBe("ressources");
    expect(iconePoste("Trésorière", "RESSOURCES")).toBe("tresor");
  });

  it("se rabat sur le pôle pour un poste inconnu", () => {
    expect(iconePoste("Membre", "FORMATIONS")).toBe("formation");
    expect(iconePoste("Membre", "AUTRE")).toBe("membre");
  });
});

describe("etagesOrganigramme", () => {
  const m = (pole: "DIRECTION" | "ORGANISATION" | "FORMATIONS" | "RESSOURCES" | "AUTRE", n: string) => ({ pole, n });

  it("range les pôles de haut en bas, en gardant l'ordre dans chaque pôle", () => {
    const etages = etagesOrganigramme([m("FORMATIONS", "f1"), m("DIRECTION", "p"), m("FORMATIONS", "f2"), m("RESSOURCES", "t")]);
    expect(etages.map((e) => [e.pole, e.membres.map((x) => x.n)])).toEqual([
      ["DIRECTION", ["p"]],
      ["FORMATIONS", ["f1", "f2"]],
      ["RESSOURCES", ["t"]],
    ]);
  });

  it("coupe un pôle trop long en plusieurs lignes", () => {
    const etages = etagesOrganigramme(Array.from({ length: 7 }, (_, i) => m("ORGANISATION", `o${i}`)), 5);
    expect(etages.map((e) => e.membres.length)).toEqual([5, 2]);
  });

  it("valide les pôles", () => {
    expect(estPoleComite("DIRECTION")).toBe(true);
    expect(estPoleComite("toString")).toBe(false);
  });
});
