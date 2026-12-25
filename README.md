# Certificats C.J.P

Plateforme d'inscription aux formations et de délivrance des certificats du C.J.P,
qui remplace les deux applications Flask de `GenerateurCertificats/`.

**État :**
- étape 1 terminée : moteur PDF ;
- étape 2 terminée : base de données, connexion des administrateurs, gestion des formations ;
- reprise de l'historique et accueil public : recherche, téléchargement et vérification des certificats ;
- inscriptions des candidats : formulaire public, liens à partager, onglet Candidats de l'administration.

Reste : délivrance des nouveaux certificats depuis l'administration (onglets Certificats, Flasher…).

## Démarrer

1. Créer le fichier `.env`, jamais commité :

   ```env
   # Neon, branche principale : adresse AVEC -pooler (application)
   DATABASE_URL="postgresql://…-pooler….neon.tech/neondb?sslmode=require"
   # Même base, adresse SANS -pooler (migrations Prisma)
   DIRECT_URL="postgresql://….neon.tech/neondb?sslmode=require"
   ```

2. Installer et préparer la base :

   ```bash
   npm install            # génère aussi le client Prisma
   npm run db:deploy      # applique les migrations (crée les tables)
   npm run db:seed        # importe les 19 formations actuelles (relançable sans risque)
   npm run admin:creer    # crée votre compte administrateur (mot de passe masqué)
   ```

3. Lancer : `npm run dev -- -p 3100`, puis ouvrir http://localhost:3100/connexion.
   Le port 3000 est déjà pris sur cette machine par un autre projet.

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm test` | Tests unitaires (Vitest) |
| `npm run typecheck` | Vérification des types TypeScript |
| `npm run lint` | ESLint |
| `npm run exemples` | Génère des certificats d'exemple (cas limites compris) dans `exemples/` |
| `npm run build` | Génère le client Prisma puis fait le build de production |
| `npm run db:migrate -- --name xxx` | Après une modification de `prisma/schema.prisma` : crée et applique une migration |
| `npm run db:deploy` | Applique les migrations existantes (production) |
| `npm run db:seed` | Importe les formations de départ |
| `npm run db:studio` | Interface web pour consulter la base |
| `npm run admin:creer` | Crée un administrateur, ou réinitialise son mot de passe |

## Administration (`/admin`)

- **Connexion** sur `/connexion`. Les sessions sont stockées en base (8 h) ; le cookie
  `HttpOnly` ne contient qu'un jeton dont la base garde l'empreinte SHA-256. Les mots de
  passe sont hachés avec scrypt. Au-delà de 5 échecs en 15 minutes, l'adresse est bloquée.
- **Contrôle d'accès** : `src/proxy.ts` redirige vers `/connexion` en l'absence de cookie.
  La vraie vérification est faite dans chaque page et chaque action, via
  `src/lib/auth/dal.ts`.
- **Éditions** : chaque FODR a son code, son thème, ses dates, son lieu et ses panels. Une seule est « en
  cours » (réglage unique `reglages.editionId`) : accueil, compte à rebours, inscriptions, « Nos
  panélistes », comité, pied de page et textes des affiches la suivent. Les autres se préparent sans être visibles :
  leurs formations ne sont pas proposées au public, mais leurs liens d'inscription de panélistes fonctionnent
  déjà. Renommer un panel met à jour les fiches et les liens. Le code ne change plus, et l'édition ne se
  supprime plus, dès que des données la portent. Lecture : `src/lib/editions.ts` (cache `edition-en-cours`).
  **Notre parcours** : une édition s'ajoute seule à la frise de l'accueil (titre, nombre d'éditions et pied de
  page compris) le lendemain de son dernier jour, avec son thème, ses inscrits, formations et panels ; bouton
  « Bilan » : participants, citation et 3 photos (`editions/` dans B2). 2023–2026 : `PARCOURS` dans `site.ts`.
  Restent dans le code : décors « FODR-5 » des affiches et du certificat, galerie et chiffres (`site.ts`).
- **Formations** : création, modification, ouverture et fermeture des inscriptions,
  suppression (refusée s'il y a des inscrits). Un même intitulé peut resservir à une autre date
  (ex. FODR-4 puis FODR-5). Titre, dates et événement sont figés sur chaque certificat à la
  délivrance : modifier la formation ne change pas les certificats déjà délivrés, sauf si la case
  « Reporter sur les certificats déjà délivrés » est cochée.
- **Formateurs** : nom, spécialité, courte présentation et photo facultatives (initiales à la place),
  ordre d'affichage, masquage, modification et suppression. Affichés dans « Nos formateurs » sur
  l'accueil (section masquée tant qu'aucun n'est visible ; cache `formateurs-publics`). Photo traitée
  comme celle du comité : réduite dans le navigateur, revérifiée, stockée dans Backblaze B2 (dossier
  `formateurs/`) et servie par `/api/formateurs/[id]/photo`.
  Une formation peut avoir plusieurs formateurs (cases à cocher dans le formulaire de la formation).
- **Panélistes** : nom, panel (liste de l'édition), case « Modère ce panel »,
  fonction, courte présentation et photo facultatives, ordre dans le panel, masquage. Chaque fiche garde
  son édition (`EVENEMENT.code`) : seuls les panélistes de l'édition en cours sont affichés, par panel, dans
  « Nos panélistes » sur l'accueil (cache `panelistes-publics`). L'intitulé du panel est copié sur la fiche :
  s'il est retiré de l'édition, l'onglet signale les fiches à mettre à jour. Photos dans Backblaze B2 (dossier
  `panelistes/`), servies par `/api/panelistes/[id]/photo`.
  **Lien d'inscription** : `/panelistes/<code>`, pour un panel ou au choix, expiration facultative,
  désactivable, avec compteurs, message WhatsApp et QR code. La personne remplit sa fiche (téléphone
  obligatoire, une fiche par numéro et par édition) ; elle arrive masquée, « À valider », et n'est publiée
  ni proposée dans le Flasher qu'une fois validée (coche ✓). Téléphone et e-mail ne sont jamais publiés.
- **Co-fondateurs** : nom, rôle, « Aujourd'hui » (ce qu'ils font maintenant), courte présentation et
  photo facultatifs, ordre, masquage. Affichés dans « Nos co-fondateurs » sur l'accueil, juste avant
  le comité (section masquée tant qu'aucun n'est visible ; cache `cofondateurs-publics`). Photos dans
  Backblaze B2 (dossier `cofondateurs/`), servies par `/api/cofondateurs/[id]/photo`.
  Le champ facultatif « Fonction » (ex. « Co-fondatrice Fata.School ») est imprimé sur leur affiche.
- **Candidats** : liste filtrable (recherche, formation, sexe, licence, département), export CSV,
  fiche modifiable, inscription par un administrateur (même à une formation fermée au public).
- **Certificats** : choix du modèle utilisé pour tous les téléchargements (`src/lib/pdf/modeles.ts`),
  aperçu en PDF (marqué « APERÇU », code inexistant), interrupteur qui ouvre ou ferme le
  téléchargement sur l'accueil et la page de vérification (la recherche et la vérification restent
  actives). Réglages stockés dans la table `reglages` (une ligne), mis en cache côté public.
  Ajouter un modèle : PDF vierge + miniature JPEG dans `assets/modele/`, puis une entrée dans
  `modeles.ts` et dans `cheminModele` / `cheminMiniature` (`ressources.ts`).
- **Partenaires** : ajout, modification (nom, type, site web, logo), masquage, ordre d'affichage,
  suppression. Les logos (PNG, JPEG, WebP ou SVG sans script, 1 Mo au plus, format vérifié au contenu)
  sont stockés dans **Backblaze B2** (bucket privé, dossier `partenaires/`) et servis par
  `/api/partenaires/[id]/logo`. Variables : `BACKBLAZE_keyID`, `BACKBLAZE_applicationKey`,
  `BACKBLAZE_BUCKET_ID`, `BACKBLAZE_BUCKET_NAME` (clé limitée à ce bucket, lecture et écriture).
  L'accueil est mis à jour aussitôt (étiquette de cache `partenaires-publics`).
- **Comité** : un comité par édition (celui d'une autre édition peut être repris d'un clic, photos comprises) ;
  l'accueil montre celui de l'édition en cours. Membres du comité d'organisation (nom, poste, pôle, photo facultative), avec ordre
  d'affichage dans chaque pôle, masquage, modification et suppression. Sur l'accueil, la section
  « Comité d'organisation » est un **organigramme** d'après l'affiche du comité : un étage par pôle
  (Direction, Organisation et communication, Formations, Ressources humaines et trésorerie, Autres),
  5 cartes au plus par ligne, reliées par des traits. Sans photo, un pictogramme est choisi d'après le
  poste (`src/lib/organigramme.ts`). Devise et valeurs : `COMITE_DEVISE` et `COMITE_VALEURS` dans
  `src/lib/site.ts`. La photo est réduite dans le navigateur (800 px, JPEG), revérifiée sur le serveur
  (JPEG, PNG ou WebP, 1 Mo au plus), stockée dans Backblaze B2 (dossier `comite/`) et servie par
  `/api/comite/[id]/photo`. La section n'apparaît que s'il y a un membre visible (cache `comite-public`).
- **Utilisateurs** (super-admins seulement ; l'onglet est masqué pour les autres) : liste des
  comptes (dernière connexion, date de création), changement de rôle, désactivation (la personne est
  déconnectée tout de suite) et réactivation. On ne peut ni se désactiver ni changer son propre rôle,
  et il reste toujours au moins un super-admin actif.
- **Mot de passe oublié** : lien sur la page de connexion → `/mot-de-passe-oublie`. Un e-mail contient un
  lien `/reinitialisation/<jeton>`, valable **1 h** et une seule fois (empreinte seule en base). La réponse est
  la même que l'adresse ait un compte ou non. 3 e-mails par heure et par compte. Le changement déconnecte tous
  les appareils et lève le blocage de connexion. Exige `SMTP_*` et l'adresse du site (`SITE_URL`, sinon le
  domaine de production de Vercel) ; en secours, `npm run admin:creer`.
- **Suppression forcée d'une formation** (avec inscrits et certificats) : super-admins seulement.
- **Invitations par e-mail** : nom, adresse et rôle (Admin ou Super-admin). L'e-mail, aux couleurs
  CJP, contient un lien `/invitation/<jeton>` : la personne y choisit son nom affiché et son mot de
  passe, le compte est créé et elle est connectée. Le lien est personnel, sert une seule fois et
  expire après **72 h** ; la base ne garde que l'empreinte SHA-256 du jeton. « Renvoyer » crée un
  nouveau lien (l'ancien ne marche plus) ; « Annuler » le désactive. Si l'e-mail ne part pas, le lien
  est affiché une seule fois pour être transmis à la main. Limites : 20 envois par heure et par
  admin, 10 essais par 15 minutes et par adresse IP sur la page d'invitation.
  **Les liens utilisent `SITE_URL`** : sans elle, ils pointent vers l'adresse qui a servi à envoyer
  l'invitation (par exemple `localhost`, inutilisable par la personne invitée).
- **Envoi d'e-mails** (`src/lib/courriel.ts`, nodemailer) : variables `SMTP_HOST`
  (`smtp.gmail.com`), `SMTP_PORT` (465 ou 587), `SMTP_SECURE` (`true` pour 465), `SMTP_USER`,
  `SMTP_PASS`, `SMTP_FROM` (ex. `CJP <adresse@gmail.com>`). Avec Gmail, `SMTP_PASS` est un
  **mot de passe d'application** (compte avec validation en deux étapes), jamais le mot de passe du
  compte ; un compte gratuit envoie environ 500 e-mails par jour.
- **Journal** : connexions, échecs et modifications sont tracés dans la table `journal_actions`.
- Le premier compte créé avec `admin:creer` est super-administrateur.

## Inscriptions

- Champs : nom, prénom(s), sexe, téléphone (obligatoire, **unique**), e-mail (facultatif),
  licence (L1, L2 ou L3), département (liste `DEPARTEMENTS` de `src/lib/site.ts`, à compléter)
  et formation à suivre.
- **Une formation par personne** et par édition (ex. FODR-5), reconnue au numéro de téléphone.
  Les numéros sont enregistrés au format international (`+224620123456`) : « 620 12 34 56 »,
  « +224 620… » et « 00224 620… » désignent la même personne.
- **Validation automatique** : l'inscription est « validée » tout de suite, dans la limite des places
  (capacité de la formation).
- Formulaire public : `/inscription` (toutes les formations ouvertes) ; liens à partager créés dans
  Candidats → « Lien d'inscription » : `/inscription/<code>`, pour toutes les formations ou une seule,
  avec date d'expiration facultative, désactivables, avec compteur de visites et d'inscriptions,
  message WhatsApp et QR code prêts à l'emploi. **En production, définir `SITE_URL`** pour que les
  liens partagés portent le vrai nom de domaine.
- Protections du formulaire public : 30 envois par 5 minutes par adresse, champ piège contre les
  robots ; un numéro déjà connu ne permet pas de modifier le nom de la fiche existante.

## Affiches « J'y serai ! » (Flasher)

- Page publique `/affiche` : chacun ajoute sa photo (cadrage par glisser et zoom), son nom, sa
  profession et son rôle (participant·e, panéliste avec choix du panel, formateur·rice,
  organisateur·rice), puis télécharge une image **PNG 1080 × 1920** (format story) ou la partage
  directement depuis le téléphone.
- **3 modèles**, choisis par vignettes (aperçu en direct avec la photo et le nom) :
  « FODR-5 Nature » (verts, feuilles-circuits, photo ronde), « Charte CJP » (noir et orange,
  grand titre FODR-5, photo aux coins coupés) et « Magazine » (clair, photo pleine largeur).
  Un fichier par modèle dans `src/components/affiche/modeles/`, outils communs dans
  `src/components/affiche/outils.ts`. Tous portent la police Outfit, les logos du CJP et de
  l'Université de Labé, dates et lieu de l'édition en cours, logos des **partenaires
  visibles** (onglet Partenaires) ; la section est omise s'il n'y en a aucun.
- Au-delà de 16 partenaires visibles (`SEUIL_COMPACT`), mise en page **compacte** automatique :
  photo et titres réduits, grille des logos resserrée (40 logos et plus restent lisibles).
- Zoom de la photo de 0,4 à 3 : en dessous de 1, toute la photo est visible, sur un fond flouté.
- **La photo ne quitte pas l'appareil** : l'image est dessinée dans le navigateur
  (`src/components/affiche/dessinerAffiche.ts`), rien n'est envoyé ni enregistré.
- Admin → Flasher : liens `/affiche/<code>` à partager (rôle et modèle au choix ou imposés,
  expiration facultative, désactivables), avec compteurs de visites et de téléchargements, message WhatsApp et
  QR code ; l'éditeur y est aussi disponible pour préparer les affiches des intervenants.


### Affiches des formateurs

Dans **Flasher → Affiches des formateurs** : une affiche « FORMATION » (PNG) par formateur affecté à une
formation, avec les mêmes informations que l'affiche « J'y serai ! » (édition et code, nom et thème du
forum, dates et lieu de la formation, « Labé · Guinée », partenaires, site), plus le thème de la formation
(son intitulé), le nom et la fonction. Deux modèles au choix :

- **Paysage CJP** (1200 × 1080, publication) : blanc et orange, d'après l'affiche du FODR ;
- **Story FODR-5** (1080 × 1920) : le modèle « J'y serai ! » FODR-5, avec le bandeau « FORMATION », la
  pastille « Formateur » ou « Formatrice » et « Formation : « … » » sous le nom.

Textes modifiables et photo recadrable (zoom, haut ↔ bas) avant le téléchargement ; dessinée dans le
navigateur (`src/components/affiche/formateur/`), rien n'est enregistré.

### Affiches des panélistes

Dans **Flasher → Affiches des panélistes** : les deux mêmes modèles que pour les formateurs, avec « PANEL » en
titre, l'intitulé du panel et la pastille « Panéliste », « Modérateur » ou « Modératrice ». Même éditeur
(`EditeurAfficheFormateur` avec `type="paneliste"`), textes dans `TYPES_AFFICHE` (`src/lib/afficheFormateur.ts`).

### Affiches des partenaires

Dans **Flasher → Affiches des partenaires** : une affiche « Partenaire » (PNG) pour chaque partenaire (même
masqué sur l'accueil), d'après l'affiche partenaire du FODR-4, avec les informations de l'édition en cours
(onglet Éditions) : nom du forum, « 5ème ÉDITION 2027 », thème, un jour par date, lieu,
activités (Panels, Formations, Hackathon, Présentation de projets), filigrane « #FODR-5 ». Le logo vient de
l'onglet Partenaires. Titre (« Partenaire », « Sponsor officiel »…), jours, lieu et contacts (e-mail,
téléphone, préremplis par `CONTACTS_AFFICHE` dans `src/lib/site.ts` ; vidés, l'adresse du site) sont
modifiables. Quatre modèles : **Publication** (1200 × 1012), **Story claire**
(1080 × 1920), et les deux modèles « J'y serai ! » **FODR-5 Nature** et **Charte CJP** (1080 × 1920), où
le logo prend la place de la photo, le titre s'affiche dans le bandeau, puis sous le nom les activités,
une carte « Panels » (les panels de `EVENEMENT.panels`) et la ligne des contacts (masquée si vidée). Dessinée dans le navigateur (`src/components/affiche/partenaire/`), rien n'est
enregistré.

Le logo est préparé avant le dessin (`src/lib/analyseLogo.ts`) : les bandes unies autour (noires de
miniature vidéo, marges blanches, transparentes) sont rognées, et un logo à fond transparent se pose
directement sur l'affiche ; les autres restent sur une carte blanche. Le même rognage s'applique aux logos
de la grille « Nos partenaires » des affiches « J'y serai ! ».

**Affiche de bienvenue** (Flasher → Affiche de bienvenue) : d'après l'affiche « Bienvenue » du FODR-4,
même décor et mêmes blocs que l'affiche partenaire claire (`dessinerAffichePartenaire` avec `mot`), le mot
d'accueil en grand à la place du titre et du logo, en publication (1200 × 1012) ou story (1080 × 1920). Deux
modèles « J'y serai ! » en plus, FODR-5 Nature et Charte CJP : logo du CJP dans la zone photo, mot d'accueil
dans le bandeau, ligne d'accueil (« À tous les participants »), activités, panels et contacts. Mot, ligne
d'accueil, jours, lieu et contacts modifiables (`src/components/affiche/bienvenue/`).
## Charte graphique

Reprise du site officiel du CJP (`cjp-front`) :
- orange `#ff9800` (survol `#e68a00`), noir, police **Outfit** ;
- boutons « pilule » orange à texte noir en capitales espacées ;
- barre latérale sombre (`#0c0c0c`), fond quadrillé dans l'administration ;
- fond « circuit imprimé » sur les pages publiques ;
- logo officiel dans `public/logo.png`.

Les classes communes sont dans `src/components/ui/styles.ts` et `src/app/globals.css`.
Différence volontaire : le site CJP désactive la sélection de texte et masque les barres
de défilement. Ces réglages n'ont pas été repris, car ils gênent l'accessibilité.

## Accueil public et recherche de certificats

L'accueil (`/`) affiche un nuage de particules Three.js (`src/components/accueil/ParticulesTexte.tsx`,
avec `particules/formes.ts`, `particules/shaders.ts`, `particules/signaux.ts`), animé avec GSAP :
- **Formes, en boucle** : CJP → code de l'édition → logo officiel → les deux portraits → CJP… La légende du haut change
  avec chaque forme (texte brouillé avec ScrambleText).
- **Portraits** :
  - les particules se placent selon le contraste local de la photo (traits du visage, silhouette) et prennent
    la couleur réelle du pixel, réchauffée vers l'orange ;
  - les originaux sont dans `assets/images/` et ne sont pas servis au navigateur ;
  - le site utilise des versions détourées et réduites à 360 px : `public/images/*.webp`, listées dans
    `PHOTOS` (`particules/formes.ts`) ;
  - pour changer une photo, il faut la détourer (fond transparent) et la remplacer dans `public/images/`.
- **Une transition différente à chaque changement** : explosion en tourbillon, vortex, vague, gravité,
  glitch (grille de pixels), pluie de code, hélice d'ADN.
- **Rendu** :
  - halo lumineux (bloom) et traînées pendant les transitions, seulement sur les écrans larges ;
  - dégradé orange → or → reflet blanc qui balaie la forme ;
  - lettres en volume qui oscillent lentement ;
  - étincelles qui se détachent et retombent ;
  - même luminosité d'une forme à l'autre, quelle que soit sa surface.
- **Interactions** :
  - anneau aimanté qui tourne autour du pointeur, avec une parallaxe ;
  - onde de choc au clic ;
  - onde circulaire à chaque frappe dans la recherche ;
  - **coche ✓** quand un certificat est trouvé, puis reprise de la boucle ;
  - dispersion des particules au défilement ;
  - inclinaison du téléphone sur Android. Sur iPhone, il faudrait une autorisation explicite : ce n'est pas
    activé.
- Écran d'ouverture repris du site CJP (une fois par session), titres révélés lettre à lettre (SplitText),
  section « Comment ça marche » révélée au défilement (ScrollTrigger).

L'animation s'arrête quand le héros sort de l'écran ou que l'onglet est caché. Sur mobile : 4 200 particules
(10 000 sur un écran large), sans bloom ni traînées. Avec « réduire les animations », CJP reste fixe. Sans
WebGL, un texte « CJP » ordinaire est affiché.

### Sections de l'accueil et contenu éditable

Dans l'ordre :
- héros : particules, recherche, bouton « S'inscrire » quand une formation est ouverte, chiffres clés, bouton
  pause de l'animation ;
- « Comment ça marche » ;
- bandeau « Vérifiez un certificat » (recruteurs) ;
- édition en cours (`#evenement`) : FODR-5, du 7 au 8 mai 2027 à l'Université de Labé, avec compte à
  rebours, puis les formations au programme (cartes lues dans la base, ou « programme annoncé ici ») ; une
  puce « J-n » rappelle l'événement sous la recherche ;
- « Nos panélistes » (`#panelistes`) : intervenants de l'édition, groupés par panel ;
- « À propos du CJP » : mission, slogan et objectifs (site officiel), ambition, activités et chiffres clés
  (CJP Magazine), puis bilan des éditions calculé dans la base ;
- « Notre parcours » (`#parcours`) : frise 2023 → 2026, un onglet par édition (thème, chiffres, citation,
  photos dans `public/images/editions`) ;
- impact sur l'emploi (`#impact`) : stages 15 → 108 et anneau « Que deviennent nos anciens ? » ;
- projets étudiants 2026 et témoignage d'un ancien (`#projets`) ;
- « FODR-4 en images » (`#galerie`) : 9 photos, puis « Voir toutes les photos », visionneuse plein écran
  (flèches du clavier, balayage, Échap) ;
- partenaires (logos qui défilent à partir de 4, grille en dessous) et formateurs ;
- questions fréquentes et contact ;
- pied de page.

Les textes et chiffres des sections parcours, impact et projets viennent de la vidéo « CJP Magazine
2023–2026 » (`assets/`) ; ils se modifient dans `site.ts` (`PARCOURS`, `IMPACT`, `PROJETS_ETUDIANTS`,
`TEMOIGNAGE_ALUMNI`, `CHIFFRES_CLES`).

Le contenu éditable est réuni dans **`src/lib/site.ts`** : édition de secours (`EVENEMENT`, voir l'onglet Éditions),
édition précédente, contacts (e-mail, téléphone, WhatsApp), réseaux, site officiel, hébergeur, noms et rôles
des portraits, photos du CJP, noms et liens des partenaires. **Un champ vide n'est pas affiché** :
les sections partenaires et formateurs restent masquées tant qu'elles sont vides.

Photos : déposez les images (JPG, PNG ou WebP) dans **`public/fodr-4/`** pour la galerie. Elles sont
triées par nom de fichier ; les doublons exacts sont ignorés. **Le dossier est lu au `build`** : après un
ajout, relancez `npm run build` (ou redéployez).

Partenaires : gérés dans **Administration → Partenaires** (voir plus bas), sans redéploiement.

Les formations de l'accueil sont lues dans la base et mises en cache (étiquette `formations-publiques`). Les
actions de l'administration (créer, modifier, ouvrir ou fermer les inscriptions, supprimer) invalident ce
cache : l'accueil se met à jour aussitôt.

Les compteurs de téléchargements et de vérifications par certificat s'affichent dans le tableau de bord. Une
vérification est comptée à chaque ouverture de `/verifier/{code}` ; les liens de la recherche ne préchargent
pas cette page.

Aperçu de partage : l'image est générée par `src/app/opengraph-image.tsx`. **Au déploiement, définissez
`SITE_URL`** (par exemple `https://certificats.exemple.org`), sinon les liens de l'aperçu pointent vers
localhost. Le **QR code des certificats** utilise aussi cette adresse (à défaut, l'hôte de la requête) : un PDF
déjà téléchargé garde celle qu'il contient.

Recherche (`/api/recherche?q=`) : par nom (tous les mots doivent figurer, sans accents ni casse) ou par code
`CJP-26-XXXXXX`. Pour qu'on ne puisse pas aspirer la liste des participants : au moins 3 caractères, au plus
8 résultats et 30 recherches par minute et par adresse IP. Téléchargement : `/api/certificats/{code}`
(20 par minute et par IP), le PDF est régénéré à chaque fois. Vérification : `/verifier/{code}`, la page vers
laquelle pointe le QR code.

La limitation est gardée en mémoire : elle vaut par instance du serveur. Sur un hébergement à plusieurs
instances (serverless), il faudra un stockage partagé (Redis / Upstash, par exemple).

Les chiffres de l'accueil sont mis en cache une heure. Ils sont calculés au `build`, qui doit donc pouvoir
joindre la base (sinon ils sont simplement masqués).

### Reprise de l'historique

```bash
npm run historique -- ../GenerateurCertificats/certificat_telecharger/cache.json --essai   # simulation
npm run historique -- ../GenerateurCertificats/certificat_telecharger/cache.json
```

Le script crée les candidats, les inscriptions (statut PRESENT) et les certificats (`historique = true`), avec de
nouveaux codes vérifiables. Les doublons (même nom, même formation) sont ignorés. Le script refuse de tourner une
seconde fois. Résultat de la reprise de FODR-4 : 1 430 certificats (59 doublons et 1 nom non détecté ignorés).

## Réseau local : IPv6 et délais

Sur cette machine, l'IPv6 n'est pas routé et la connexion vers Neon (Francfort) prend
environ 700 ms. Deux réglages en tiennent compte :
- `src/lib/db.ts` allonge le délai par tentative de Node (250 ms par défaut, sinon
  ETIMEDOUT) ;
- `prisma.config.ts` ajoute `connect_timeout=30` pour le moteur de migration.

Ils sont sans effet ailleurs.

## Moteur PDF

`genererCertificat()` dans [src/lib/pdf/genererCertificat.ts](src/lib/pdf/genererCertificat.ts)
reconstruit chaque certificat à partir des données : le PDF n'est jamais stocké.

```ts
const { pdf, rapport } = await genererCertificat({
  nom: formaterNom("baba traoré"),          // « Baba Traoré »
  formation: "Initiation à la Cybersécurité",
  dateDebut: new Date("2026-05-15"),
  dateFin: new Date("2026-05-16"),
  evenement: "FODR-4",
  code: "CJP-26-7K3Q9X",
  urlVerification: "https://…/verifier/CJP-26-7K3Q9X",
});
// rapport.deborde === true → texte trop long malgré la réduction : à signaler
```

| Fichier | Contenu |
|---|---|
| `src/lib/pdf/genererCertificat.ts` | Assemblage du PDF, positions sur le modèle (`GABARIT`), texte du certificat |
| `src/lib/pdf/miseEnPage.ts` | Retour à la ligne, centrage, réduction automatique (sans pdf-lib, testable seul) |
| `src/lib/pdf/qr.ts` | QR code vectoriel de vérification |
| `src/lib/pdf/ressources.ts` | Chargement du modèle et des polices (une seule fois) |
| `src/lib/noms.ts` | Mise en forme des noms |
| `src/lib/dates.ts` | Période en toutes lettres (« du 15 au 16 mai 2026 ») |

### Différences avec l'ancien `generate.py`

- **Modèle vierge** : les textes provisoires sont réellement supprimés au lieu d'être
  cachés sous des rectangles blancs. Ils ne réapparaissent plus au copier-coller, et le
  filigrane « C.J.P » n'est plus masqué.
- **Noms longs** : la taille passe de 55 pt jusqu'à 34 pt, puis le nom passe sur deux
  lignes. Avant, un nom long sortait de la page.
- **Paragraphe** : 4 lignes au plus ; au-delà, la taille du texte diminue (minimum 12 pt).
- **QR code unique** par certificat, avec le code lisible en dessous, à la place du QR code fixe.
- **Texte** : date et événement calculés (plus de date en dur), guillemets français,
  « qu’Abdoulaye » devant une voyelle, pas de coupure au milieu d'une date.
- **Noms** : « McDonald », particules en minuscules (« dit », « de »), chiffres parasites retirés.

### Régénérer le modèle vierge

Si le modèle d'origine change (nécessite Python et PyMuPDF) :

```bash
python scripts/preparer-modele.py "chemin/vers/templete de formation.pdf"
```

Les positions des zones effacées (texte, QR code) sont en tête du script ; celles du
texte écrit sont dans `GABARIT`. Si la mise en page du modèle change, il faut adapter les deux.

### Modèle « Charte CJP »

Deuxième modèle (noir, orange `#ff9800`, police Outfit, motif circuit du site), choisi dans
Administration → Certificats. Il est construit à partir du modèle classique, dont il reprend
en vectoriel les logos, signatures et tampon :

```bash
npm run modele:cjp   # écrit assets/modele/certificat-cjp.pdf
```

Polices Outfit (licence OFL, `scripts/polices/OFL.txt`) dans `scripts/polices/`. Ce modèle
décale l'axe du texte et du QR code de 25 pt (`decalageX` dans `src/lib/pdf/modeles.ts`) pour
centrer le texte dans son cadre. Après modification, régénérer aussi la miniature
`assets/modele/certificat-cjp-miniature.jpg` (aperçu avec « Prénom Nom », 960 px de large).

### Modèle « FODR-5 · IA & Développement durable »

Troisième modèle, aux couleurs du thème de l'édition (lu dans `EVENEMENT`, `src/lib/site.ts`) :
feuille dont les nervures sont des pistes de circuit, réseau de neurones pâle, vagues, sceau
FODR-5 ; orange dominant et noir (charte CJP), vert réservé aux feuilles, police Outfit.

```bash
npm run modele:fodr5   # écrit assets/modele/certificat-fodr5.pdf
```

C'est un **modèle d'édition** (`edition: "FODR-5"` dans `modeles.ts`) : même choisi dans
l'administration, il ne s'applique qu'aux certificats des formations du FODR-5. Les autres
éditions reçoivent le modèle classique (`modelePour`). Les outils communs aux scripts de
modèles sont dans `scripts/outils-modele.ts`, les polices Outfit dans `scripts/polices/`.

## Page d'aperçu

`/apercu` et `/api/apercu` génèrent un certificat avec n'importe quel nom : c'est
justement la faille de l'ancienne application. Ces routes sont donc **coupées en
production** (404). Pour un test ponctuel en production, définir `APERCU_ACTIVE=1` :
au build pour la page, à l'exécution pour l'API.

## Ressources

`assets/` (et non `public/`) contient le modèle et les polices, pour que le modèle ne
soit pas téléchargeable directement. `next.config.ts` les inclut dans le déploiement.
Polices : Playfair Display et Liberation Sans pour le modèle classique ; Outfit (ExtraBold,
Regular, SemiBold) pour les modèles « Charte CJP » et « FODR-5 », dont le nom et la phrase
suivent la charte (nom et formation en couleur : orange pour la charte CJP, vert pour
FODR-5). Toutes sous licence libre (SIL OFL, `assets/fonts/OFL-Outfit.txt`).
