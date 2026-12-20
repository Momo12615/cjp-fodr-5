/**
 * Calculs de mise en page du certificat, indépendants de pdf-lib
 * (la mesure du texte est fournie par l'appelant), donc testables seuls.
 *
 * Reprend la logique de `wrap_segments` de l'ancien generate.py, avec en plus :
 *  - pas de coupure entre un guillemet et le mot qui le suit ;
 *  - centrage sans l'espace de fin de ligne ;
 *  - réduction automatique de la taille quand le texte ne tient pas.
 */

/** Morceau de texte avec son style. */
export type Segment = { texte: string; italique: boolean };
export type Ligne = Segment[];

/** Largeur en points d'un texte dans le style et la taille donnés. */
export type Mesureur = (texte: string, italique: boolean, taille: number) => number;

/** Suite de morceaux sans coupure possible ; l'espace qui suit est inclus. */
type Mot = Segment[];

function ajouterMorceau(cible: Segment[], texte: string, italique: boolean): void {
  const dernier = cible[cible.length - 1];
  if (dernier && dernier.italique === italique) dernier.texte += texte;
  else cible.push({ texte, italique });
}

function enMots(segments: Segment[]): Mot[] {
  const mots: Mot[] = [];
  let courant: Mot = [];
  let finiParEspace = false;

  for (const seg of segments) {
    // Seules les espaces ordinaires permettent une coupure (pas l'espace insécable).
    for (const morceau of seg.texte.match(/[ \t\n]+|[^ \t\n]+/g) ?? []) {
      const estEspace = /^[ \t\n]+$/.test(morceau);
      if (!estEspace && finiParEspace) {
        mots.push(courant);
        courant = [];
        finiParEspace = false;
      }
      if (estEspace) {
        if (courant.length === 0) continue; // espace en tout début de texte
        ajouterMorceau(courant, " ", seg.italique);
        finiParEspace = true;
      } else {
        ajouterMorceau(courant, morceau, seg.italique);
      }
    }
  }
  if (courant.length) mots.push(courant);
  return mots;
}

/** Retire les espaces en fin de ligne (ils fausseraient le centrage). */
function sansEspaceFinal(ligne: Ligne): Ligne {
  const copie = ligne.map((s) => ({ ...s }));
  while (copie.length) {
    const dernier = copie[copie.length - 1];
    dernier.texte = dernier.texte.replace(/[ \t\n]+$/, "");
    if (dernier.texte) break;
    copie.pop();
  }
  return copie;
}

export function largeurLigne(ligne: Ligne, mesurer: Mesureur, taille: number): number {
  return ligne.reduce((total, s) => total + mesurer(s.texte, s.italique, taille), 0);
}

/** Découpe le paragraphe en lignes d'au plus `largeurMax` points. */
export function decouperEnLignes(
  segments: Segment[],
  mesurer: Mesureur,
  taille: number,
  largeurMax: number,
): Ligne[] {
  const lignes: Ligne[] = [];
  let courante: Ligne = [];

  for (const mot of enMots(segments)) {
    const candidate: Ligne = courante.map((s) => ({ ...s }));
    for (const s of mot) ajouterMorceau(candidate, s.texte, s.italique);

    const trop = largeurLigne(sansEspaceFinal(candidate), mesurer, taille) > largeurMax;
    if (trop && courante.length) {
      lignes.push(sansEspaceFinal(courante));
      courante = mot.map((s) => ({ ...s }));
    } else {
      courante = candidate;
    }
  }
  if (courante.length) lignes.push(sansEspaceFinal(courante));
  return lignes;
}

export type OptionsParagraphe = {
  tailleMax: number;
  tailleMin: number;
  largeurMax: number;
  lignesMax: number;
  pas?: number;
};

export type ResultatParagraphe = { taille: number; lignes: Ligne[]; deborde: boolean };

/** Plus grande taille (≤ tailleMax) pour laquelle le paragraphe tient en `lignesMax` lignes. */
export function ajusterParagraphe(
  segments: Segment[],
  mesurer: Mesureur,
  o: OptionsParagraphe,
): ResultatParagraphe {
  const pas = o.pas ?? 0.25;
  for (let taille = o.tailleMax; taille >= o.tailleMin - 1e-9; taille -= pas) {
    const lignes = decouperEnLignes(segments, mesurer, taille, o.largeurMax);
    if (lignes.length <= o.lignesMax) return { taille, lignes, deborde: false };
  }
  const lignes = decouperEnLignes(segments, mesurer, o.tailleMin, o.largeurMax);
  return { taille: o.tailleMin, lignes, deborde: true };
}

export type OptionsNom = {
  tailleMax: number;
  tailleMin: number;
  /** Taille maximale quand le nom est sur deux lignes. */
  tailleMaxDeuxLignes: number;
  tailleMinDeuxLignes: number;
  largeurMax: number;
  pas?: number;
};

export type ResultatNom = { taille: number; lignes: string[]; deborde: boolean };

/** Coupure en deux lignes la plus équilibrée possible. */
function couperEnDeux(nom: string, mesure: (t: string) => number): [string, string] | null {
  const mots = nom.split(" ");
  if (mots.length < 2) return null;
  let meilleure: [string, string] = [mots[0], mots.slice(1).join(" ")];
  let meilleurMax = Infinity;
  for (let i = 1; i < mots.length; i++) {
    const a = mots.slice(0, i).join(" ");
    const b = mots.slice(i).join(" ");
    const max = Math.max(mesure(a), mesure(b));
    if (max < meilleurMax) {
      meilleurMax = max;
      meilleure = [a, b];
    }
  }
  return meilleure;
}

/**
 * Taille du nom : on réduit de tailleMax à tailleMin sur une ligne ; si le nom
 * ne tient toujours pas, on le passe sur deux lignes.
 * (Ancien comportement : 55 pt fixe, les noms longs sortaient de la page.)
 */
export function ajusterNom(
  nom: string,
  mesurer: (texte: string, taille: number) => number,
  o: OptionsNom,
): ResultatNom {
  const pas = o.pas ?? 0.5;
  for (let taille = o.tailleMax; taille >= o.tailleMin - 1e-9; taille -= pas) {
    if (mesurer(nom, taille) <= o.largeurMax) return { taille, lignes: [nom], deborde: false };
  }

  const coupe = couperEnDeux(nom, (t) => mesurer(t, 1));
  if (!coupe) {
    return { taille: o.tailleMin, lignes: [nom], deborde: true };
  }
  for (let taille = o.tailleMaxDeuxLignes; taille >= o.tailleMinDeuxLignes - 1e-9; taille -= pas) {
    if (coupe.every((l) => mesurer(l, taille) <= o.largeurMax)) {
      return { taille, lignes: coupe, deborde: false };
    }
  }
  return { taille: o.tailleMinDeuxLignes, lignes: coupe, deborde: true };
}
