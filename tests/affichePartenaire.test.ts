import { describe, expect, it } from "vitest";

import { joursEvenement, nomFichierAfficheBienvenue, nomFichierAffichePartenaire, titreEdition } from "../src/lib/affichePartenaire";

describe("affiches des partenaires", () => {
  it("donne un jour par date, mois en capitale", () => {
    expect(joursEvenement("2027-05-07", "2027-05-08")).toEqual(["7 Mai", "8 Mai"]);
    expect(joursEvenement("2026-05-31", "2026-06-01")).toEqual(["31 Mai", "1 Juin"]);
    expect(joursEvenement("2027-05-07", "2027-05-07")).toEqual(["7 Mai"]);
  });
  it("compose le titre de l'édition avec l'année", () => {
    expect(titreEdition("5ème édition", "2027-05-07")).toBe("5ème ÉDITION 2027");
  });
  it("nomme le fichier d'après le partenaire et le format", () => {
    expect(nomFichierAffichePartenaire("Booster Nova®")).toBe("affiche-partenaire-booster-nova.png");
    expect(nomFichierAffichePartenaire("Éduc'Tech", "story")).toBe("affiche-partenaire-educ-tech-story.png");
    expect(nomFichierAffichePartenaire("Ansuten", "fodr5")).toBe("affiche-partenaire-ansuten-fodr5.png");
  });

  it("nomme le fichier de l'affiche de bienvenue", () => {
    expect(nomFichierAfficheBienvenue("FODR-5")).toBe("affiche-bienvenue-fodr-5.png");
    expect(nomFichierAfficheBienvenue("FODR-5", "story")).toBe("affiche-bienvenue-fodr-5-story.png");
    expect(nomFichierAfficheBienvenue("FODR-5", "cjp")).toBe("affiche-bienvenue-fodr-5-cjp.png");
  });
});
