import { describe, expect, it } from "vitest";

import { nomFichierAfficheFormateur } from "../src/lib/afficheFormateur";
import { lireExpiration, messagePaneliste } from "../src/lib/liens";
import { donneesPaneliste, grouperParPanel, LIMITES_PANELISTE, lireSaisiePaneliste, validerPaneliste } from "../src/lib/regles-panelistes";

const panels = ["Eau", "Agriculture"];
const ok = { nom: "Aïssatou Barry", panel: "Eau", fonction: "", bio: "", telephone: "", email: "", moderateur: false, visible: true };

describe("fiches panélistes", () => {
  it("accepte une fiche sans fonction ni présentation", () => {
    expect(validerPaneliste(ok, panels)).toEqual({});
  });
  it("exige le nom et un panel connu, et borne les textes", () => {
    const e = validerPaneliste({ ...ok, nom: "", panel: "Inconnu", bio: "a".repeat(LIMITES_PANELISTE.bio + 1) }, panels);
    expect(Object.keys(e).sort()).toEqual(["bio", "nom", "panel"]);
    expect(validerPaneliste({ ...ok, panel: "" }, panels).panel).toBeDefined();
  });
  it("exige un téléphone valide dans le formulaire public seulement", () => {
    expect(validerPaneliste(ok, panels, true).telephone).toBeDefined();
    expect(validerPaneliste({ ...ok, telephone: "123" }, panels).telephone).toBeDefined();
    expect(validerPaneliste({ ...ok, telephone: "620 12 34 56", email: "a@b.gn" }, panels, true)).toEqual({});
    expect(validerPaneliste({ ...ok, email: "a@b" }, panels).email).toBeDefined();
  });
  it("lit le formulaire et normalise le numéro", () => {
    const f = new FormData();
    for (const [c, v] of [["nom", " Aïssatou  Barry "], ["panel", "Eau"], ["telephone", "620 12 34 56"], ["email", "A@B.gn"]]) f.set(c, v);
    expect(donneesPaneliste(lireSaisiePaneliste(f))).toMatchObject({ nom: "Aïssatou Barry", telephone: "+224620123456", email: "a@b.gn", fonction: null, visible: false });
  });
  it("lit l'expiration d'un lien et rédige l'invitation", () => {
    expect(lireExpiration("")).toBeNull();
    expect(lireExpiration("2027-13-45")).toBe("invalide");
    expect((lireExpiration("2027-05-01") as Date).toISOString()).toBe("2027-05-01T23:59:59.000Z");
    const e = { code: "FODR-5", periode: "du 7 au 8 mai 2027", lieu: "Labé" };
    expect(messagePaneliste("https://x/panelistes/abc", e, "Eau")).toContain("au panel « Eau »");
  });
  it("groupe par panel : édition en cours d'abord, panels dans l'ordre, membres inchangés", () => {
    const p = (id: string, panel: string, evenement = "FODR-5") => ({ id, panel, evenement });
    const liste = [p("a", "Eau", "FODR-4"), p("b", "Retiré"), p("c", "Agriculture"), p("d", "Eau"), p("e", "Agriculture")];
    const g = grouperParPanel(liste, { code: "FODR-5", panels });
    expect(g.map((x) => `${x.evenement} ${x.panel} ${x.membres.map((m) => m.id).join("")}`)).toEqual([
      "FODR-5 Eau d",
      "FODR-5 Agriculture ce",
      "FODR-5 Retiré b",
      "FODR-4 Eau a",
    ]);
  });
  it("nomme le fichier de l'affiche", () => {
    expect(nomFichierAfficheFormateur("Aïssatou Barry", "story", "paneliste")).toBe("affiche-panel-aissatou-barry-story.png");
    expect(nomFichierAfficheFormateur("", "paysage", "paneliste")).toBe("affiche-panel-paneliste.png");
  });
});
