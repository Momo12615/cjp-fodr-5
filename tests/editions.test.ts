import { describe, expect, it } from "vitest";

import { periodeCourte } from "../src/lib/dates";
import { lireSaisieEdition, panelsRenommes, proposerSuivante, statutEdition, validerEdition, type SaisieEdition } from "../src/lib/regles-editions";
import { EVENEMENT } from "../src/lib/site";

const ok: SaisieEdition = { ...EVENEMENT, anciens: EVENEMENT.panels };

describe("éditions", () => {
  it("accepte l'édition de départ et refuse les saisies incorrectes", () => {
    expect(validerEdition(ok)).toEqual({});
    expect(validerEdition({ ...ok, panels: [], anciens: [], sousTheme: "" })).toEqual({});
    expect(validerEdition({ ...ok, code: "FODR 6" }).code).toBeDefined();
    expect(validerEdition({ ...ok, theme: "" }).theme).toBeDefined();
    expect(validerEdition({ ...ok, debut: "2027-02-31" }).debut).toBeDefined();
    expect(validerEdition({ ...ok, fin: "2027-05-06" }).fin).toBeDefined();
    expect(validerEdition({ ...ok, panels: ["Eau", "eau"] }).panels).toBeDefined();
  });

  it("lit le formulaire : code en majuscules, lignes vides ignorées sans décaler les anciens intitulés", () => {
    const f = new FormData();
    f.set("code", " fodr-6 ");
    for (const [ancien, texte] of [["Eau", " "], ["Climat", "Climat  et eau"], ["", "Nouveau"]]) {
      f.append("panelAncien", ancien);
      f.append("panel", texte);
    }
    const s = lireSaisieEdition(f);
    expect(s).toMatchObject({ code: "FODR-6", panels: ["Climat et eau", "Nouveau"], anciens: ["Climat", ""] });
    expect(panelsRenommes(s, ["Eau", "Climat"])).toEqual([{ de: "Climat", vers: "Climat et eau" }]);
    expect(panelsRenommes(s, ["Eau"])).toEqual([]);
  });

  it("propose l'édition suivante d'après le plus grand numéro", () => {
    const s = proposerSuivante([{ ...EVENEMENT, code: "FODR-9" }, { ...EVENEMENT, code: "FODR-10" }]);
    expect(s).toMatchObject({ code: "FODR-11", edition: "11ème édition", lieu: EVENEMENT.lieu, theme: "", panels: [] });
    expect(proposerSuivante([]).code).toBe("");
  });

  it("donne le statut", () => {
    expect(statutEdition({ code: "FODR-5", fin: "2027-05-08" }, "FODR-5", "2028-01-01")).toBe("en-cours");
    expect(statutEdition({ code: "FODR-6", fin: "2028-05-08" }, "FODR-5", "2028-05-08")).toBe("a-venir");
    expect(statutEdition({ code: "FODR-4", fin: "2026-05-16" }, "FODR-5", "2026-12-24")).toBe("passee");
  });

  it("écrit la période courte", () => {
    const p = (a: string, b: string) => periodeCourte(new Date(a), new Date(b));
    expect(p("2027-05-07", "2027-05-08")).toBe("7–8 mai 2027");
    expect(p("2027-05-07", "2027-05-07")).toBe("7 mai 2027");
    expect(p("2027-04-30", "2027-05-02")).toBe("30 avril – 2 mai 2027");
    expect(p("2027-12-31", "2028-01-01")).toBe("31 décembre 2027 – 1er janvier 2028");
  });
});
