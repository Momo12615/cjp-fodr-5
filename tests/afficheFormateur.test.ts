import { describe, expect, it } from "vitest";

import { datesAffiche } from "../src/lib/affiche";
import { isoJour, nomFichierAfficheFormateur } from "../src/lib/afficheFormateur";

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe("affiche formateur", () => {
  it("écrit les dates de la formation comme l'affiche « J'y serai ! »", () => {
    expect(datesAffiche(isoJour(d("2027-05-07")), isoJour(d("2027-05-08")))).toEqual({ jours: "Vendredi 7 – samedi 8", mois: "mai 2027" });
    expect(datesAffiche(isoJour(d("2027-05-16")), isoJour(d("2027-05-16"))).jours).toBe("Dimanche 16");
  });
  it("donne un nom de fichier propre, par modèle", () => {
    expect(nomFichierAfficheFormateur("Oumie YANSANE")).toBe("affiche-formation-oumie-yansane.png");
    expect(nomFichierAfficheFormateur("Oumie YANSANE", "story")).toBe("affiche-formation-oumie-yansane-story.png");
    expect(nomFichierAfficheFormateur("  ")).toBe("affiche-formation-formateur.png");
  });
});
