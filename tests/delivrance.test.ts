import { describe, expect, it } from "vitest";

import { estEligible, formationEnCours, STATUTS_ELIGIBLES } from "../src/lib/regles-delivrance";

describe("délivrance des certificats", () => {
  it("délivre aux inscriptions validées ou présentes sans certificat", () => {
    expect(estEligible("VALIDEE", false)).toBe(true);
    expect(estEligible("PRESENT", false)).toBe(true);
    expect(STATUTS_ELIGIBLES).toEqual(["VALIDEE", "PRESENT"]);
  });

  it("exclut en attente, refusée, absent et ceux qui ont déjà un certificat", () => {
    expect(estEligible("EN_ATTENTE", false)).toBe(false);
    expect(estEligible("REFUSEE", false)).toBe(false);
    expect(estEligible("ABSENT", false)).toBe(false);
    expect(estEligible("VALIDEE", true)).toBe(false);
  });

  it("considère la formation en cours jusqu'à la fin de son dernier jour", () => {
    const fin = new Date("2026-12-20T00:00:00Z");
    expect(formationEnCours(fin, new Date("2026-12-20T22:00:00Z"))).toBe(true);
    expect(formationEnCours(fin, new Date("2026-12-21T00:00:00Z"))).toBe(false);
    expect(formationEnCours(fin, new Date("2026-12-01T10:00:00Z"))).toBe(true);
  });
});
