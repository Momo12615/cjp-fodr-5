/**
 * Mise en forme des noms de participants.
 *
 * Remplace `str.title()` de l'ancien générateur Python, qui :
 *  - transformait « McDonald » en « Mcdonald » ;
 *  - mettait une majuscule aux particules (« De », « Dit ») ;
 *  - gardait les chiffres parasites des listes Excel (« Ibrahima 1 Bah »).
 */

/** Particules laissées en minuscules quand elles sont au milieu du nom. */
const PARTICULES = new Set(["de", "du", "des", "dit", "dite"]);

/** Majuscule à la première lettre et après un tiret ou une apostrophe. */
function capitaliser(mot: string): string {
  return mot
    .toLocaleLowerCase("fr")
    .replace(/(^|[-'’])(\p{L})/gu, (_, separateur: string, lettre: string) =>
      separateur + lettre.toLocaleUpperCase("fr"),
    )
    .replace(/^Mc(\p{L})/u, (_, lettre: string) => "Mc" + lettre.toLocaleUpperCase("fr"));
}

export function formaterNom(brut: string): string {
  const mots = brut
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((mot) => mot !== "" && !/^\d+$/.test(mot));

  return mots
    .map((mot, i) => {
      const bas = mot.toLocaleLowerCase("fr");
      const auMilieu = i > 0 && i < mots.length - 1;
      return auMilieu && PARTICULES.has(bas) ? bas : capitaliser(mot);
    })
    .join(" ");
}
