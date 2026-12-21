/**
 * Shaders du nuage de particules.
 *
 * Chaque particule va de sa position dans la forme de départ (aDepart) à sa position
 * dans la forme d'arrivée (aArrivee) ; uMorph avance de 0 à 1 et uTransition choisit
 * le chemin parcouru en route :
 *   0 explosion en tourbillon · 1 vortex · 2 vague · 3 gravité · 4 glitch (grille de pixels)
 *   5 pluie de code · 6 hélice d'ADN
 */

export const TRANSITIONS = 7;

export const DISTANCE_CAMERA = 10;

export const vertexParticules = /* glsl */ `
  uniform float uTemps;
  uniform float uForme;        // 0 = nuage d'ouverture, 1 = forme
  uniform float uMorph;
  uniform float uTransition;
  uniform float uEchelleDepart;
  uniform float uEchelleArrivee;
  uniform float uDensiteDepart;   // atténuation des formes compactes (logo, coche)
  uniform float uDensiteArrivee;
  uniform float uEchelle;      // taille de référence (hauteur de la zone)
  uniform float uDemiLargeur;  // demi-largeur de la zone
  uniform float uImpulsion;    // onde de choc au clic
  uniform float uDispersion;   // défilement de la page
  uniform float uOnde;         // frappe dans la recherche
  uniform float uTaille;
  uniform float uPixelRatio;
  uniform float uRayon;
  uniform float uForceSouris;
  uniform vec2 uCentre;
  uniform vec2 uSouris;
  uniform vec3 uEtendue;

  attribute vec3 aNuage;
  attribute vec3 aDepart;
  attribute vec3 aArrivee;
  attribute vec4 aHasard;
  attribute float aLumDepart;   // éclat propre à la particule (photos), 1 sinon
  attribute float aLumArrivee;
  attribute vec4 aCouleurDepart;   // rgb + poids (1 = couleur de la photo, 0 = dégradé)
  attribute vec4 aCouleurArrivee;

  varying vec4 vPhoto;
  varying float vAlpha;
  varying float vTeinte;
  varying float vChaleur;
  varying float vBalayage;

  mat2 rotation(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  float hasard(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    float R = uEchelle;
    vec3 depart = aDepart * uEchelleDepart;
    vec3 arrivee = aArrivee * uEchelleArrivee;

    // Chaque particule part avec un léger décalage, qui dépend du type de transition.
    float retard = aHasard.w;
    if (abs(uTransition - 2.0) < 0.5) retard = clamp(depart.x / (2.0 * uDemiLargeur) + 0.5, 0.0, 1.0);
    if (abs(uTransition - 3.0) < 0.5) retard = clamp(0.5 - depart.y / R, 0.0, 1.0) * 0.6 + aHasard.w * 0.4;
    float t = clamp((uMorph - retard * 0.4) / 0.6, 0.0, 1.0);
    float e = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
    float b = sin(3.14159265 * t); // 0 au départ et à l'arrivée, 1 à mi-chemin

    vec3 p = mix(depart, arrivee, e);
    vec3 direction = normalize(aHasard.xyz - 0.5 + 0.0001);

    if (uTransition < 0.5) {
      // Explosion en tourbillon
      p += direction * b * (0.4 + aHasard.w) * R * 2.2;
      p.xy = rotation(b * (aHasard.w - 0.5) * 4.0) * p.xy;
    } else if (uTransition < 1.5) {
      // Vortex : aspiré vers le centre comme par un trou noir, puis rejailli
      p.xy *= 1.0 - 0.88 * b;
      p.xy = rotation(b * (5.0 + aHasard.w * 7.0)) * p.xy;
      p.z += b * R * (0.6 + (aHasard.x - 0.5) * 2.5);
    } else if (uTransition < 2.5) {
      // Vague balayant de gauche à droite
      p.y += b * sin(depart.x / R * 3.0 + uTemps * 5.0) * R * 0.4;
      p.x += b * R * 0.5;
      p.z += b * R * (aHasard.y - 0.2);
    } else if (uTransition < 3.5) {
      // Gravité : tout s'effondre puis remonte
      p.y -= b * R * (1.1 + aHasard.y * 1.6);
      p.x += b * (aHasard.x - 0.5) * R * 0.9;
    } else if (uTransition < 4.5) {
      // Glitch : alignement sur une grille de pixels, sauts horizontaux
      float cellule = R * 0.07 + 0.0001;
      vec2 grille = floor(p.xy / cellule + 0.5) * cellule;
      p.xy = mix(p.xy, grille, step(0.08, b));
      float saut = step(0.82, hasard(floor(uTemps * 16.0) + aHasard.x * 91.0));
      p.x += saut * b * (aHasard.y - 0.5) * R * 1.2;
      p.z *= 1.0 - b;
    } else if (uTransition < 5.5) {
      // Pluie de code : colonnes qui ruissellent
      float colonne = R * 0.055;
      p.x = mix(p.x, floor(p.x / colonne + 0.5) * colonne, smoothstep(0.0, 0.3, b));
      float chute = fract(aHasard.y + uTemps * (0.4 + aHasard.x * 0.6));
      p.y = mix(p.y, R * (0.9 - chute * 1.8), smoothstep(0.1, 0.6, b));
      p.z *= 1.0 - b;
    } else {
      // Hélice d'ADN qui tourne
      float h = (aHasard.x - 0.5) * uDemiLargeur * 1.8;
      float brin = step(0.5, aHasard.y) * 3.14159265;
      float a = h / R * 2.6 + uTemps * 3.0 + brin;
      vec3 helice = vec3(h, cos(a) * R * 0.38, sin(a) * R * 0.38);
      p = mix(p, helice, smoothstep(0.0, 0.65, b));
    }

    p.xy += uCentre;

    // Ouverture : nuage → forme
    p = mix(aNuage * uEtendue, p, uForme);

    // Onde de choc (clic) et dispersion au défilement
    float souffle = uImpulsion + uDispersion * 1.6;
    p += direction * souffle * (0.4 + aHasard.w) * R * 2.2;

    // Onde circulaire à chaque frappe dans la recherche
    vec2 rel = p.xy - uCentre;
    float dist = length(rel);
    float onde = 0.0;
    if (uOnde > 0.001) {
      float rayonOnde = uOnde * uDemiLargeur * 1.4;
      onde = exp(-pow((dist - rayonOnde) / (R * 0.12), 2.0)) * (1.0 - uOnde);
      p.z += onde * R * 0.7;
      p.xy += rel / (dist + 0.0001) * onde * R * 0.08;
    }

    // Respiration permanente
    p.x += sin(uTemps * 1.3 + aHasard.x * 30.0) * 0.012 * R;
    p.y += cos(uTemps * 1.1 + aHasard.y * 30.0) * 0.012 * R;
    p.z += sin(uTemps * 0.9 + aHasard.z * 20.0) * 0.05 * R;

    // Pointeur : anneau aimanté qui tourne autour du curseur
    vec2 ecart = p.xy - uSouris;
    float d = length(ecart);
    float f = smoothstep(uRayon, 0.0, d) * uForceSouris;
    vec2 n = ecart / (d + 0.0001);
    float rayonAnneau = uRayon * (0.42 + 0.06 * sin(uTemps * 4.0 + aHasard.x * 6.28));
    p.xy = uSouris + rotation(f * 1.4) * n * mix(d, rayonAnneau + d * 0.2, f);
    p.z += f * uRayon * 0.3;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float eclat = mix(aLumDepart, aLumArrivee, e);
    vPhoto = mix(aCouleurDepart, aCouleurArrivee, e);
    gl_PointSize = uTaille * (0.45 + aHasard.w) * (0.6 + 0.4 * eclat) * uPixelRatio * (${DISTANCE_CAMERA.toFixed(1)} / -mv.z);

    vAlpha = (0.55 + 0.45 * sin(uTemps * 2.0 + aHasard.x * 40.0)) * mix(uDensiteDepart, uDensiteArrivee, e) * eclat;
    vTeinte = aHasard.y;
    vChaleur = clamp(f * 0.9 + b * 0.5 + souffle * 0.6 + onde * 1.5, 0.0, 1.0);
    vBalayage = 0.5 + 0.5 * sin((p.x - uCentre.x) / R * 1.3 - uTemps * 1.8);
  }
`;

export const fragmentParticules = /* glsl */ `
  uniform vec3 uCouleurA;   // orange CJP
  uniform vec3 uCouleurB;   // or
  uniform vec3 uCouleurC;   // blanc chaud
  uniform float uIntensite;
  varying vec4 vPhoto;
  varying float vAlpha;
  varying float vTeinte;
  varying float vChaleur;
  varying float vBalayage;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float halo = pow(smoothstep(0.5, 0.0, d), 1.6);
    // Dégradé qui balaie la forme : orange → or → reflet blanc
    vec3 couleur = mix(uCouleurA, uCouleurB, smoothstep(0.35, 1.0, vBalayage) * 0.85 + vTeinte * 0.15);
    couleur = mix(couleur, vPhoto.rgb, vPhoto.a * (1.0 - vChaleur * 0.6));
    couleur = mix(couleur, uCouleurC, clamp(vChaleur * 0.7 + pow(vBalayage, 10.0) * 0.6 * (1.0 - vPhoto.a), 0.0, 1.0));
    gl_FragColor = vec4(couleur, halo * vAlpha * uIntensite);
  }
`;

/** Étincelles qui se détachent de la forme et retombent. */
export const vertexEtincelles = /* glsl */ `
  uniform float uTemps;
  uniform float uEchelle;
  uniform float uActif;
  uniform float uPixelRatio;
  uniform vec2 uCentre;
  attribute vec3 aOrigine;
  attribute vec4 aGraine;
  varying float vAlpha;

  void main() {
    float vie = fract(uTemps * (0.22 + aGraine.x * 0.35) + aGraine.y);
    vec3 o = aOrigine * uEchelle + vec3(uCentre, 0.0);
    vec3 vitesse = vec3((aGraine.z - 0.5) * 1.4, 0.5 + aGraine.w * 1.3, (aGraine.x - 0.5) * 0.8) * uEchelle * 0.4;
    vec3 p = o + vitesse * vie + vec3(0.0, -1.6, 0.0) * uEchelle * 0.4 * vie * vie;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.5 + aGraine.w * 2.5) * (1.0 - vie * 0.6) * uPixelRatio * (${DISTANCE_CAMERA.toFixed(1)} / -mv.z);
    vAlpha = uActif * 0.8 * (1.0 - vie) * smoothstep(0.0, 0.06, vie);
  }
`;

export const fragmentEtincelles = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.6, 0.1), vec3(1.0, 0.95, 0.8), smoothstep(0.5, 0.0, d)), smoothstep(0.5, 0.0, d) * vAlpha);
  }
`;
