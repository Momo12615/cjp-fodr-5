# Certificats C.J.P

Plateforme d'inscription aux formations et de délivrance des certificats du C.J.P,
qui remplace les deux applications Flask de `GenerateurCertificats/`.

**État :**
- étape 1 terminée : moteur PDF ;
- étape 2 terminée : base de données, connexion des administrateurs, gestion des formations.

Restent : inscriptions des candidats, délivrance des certificats, reprise de l'historique.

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
- **Formations** : création, modification, ouverture et fermeture des inscriptions,
  suppression (refusée s'il y a des inscrits).
- **Journal** : connexions, échecs et modifications sont tracés dans la table `journal_actions`.
- Le premier compte créé avec `admin:creer` est super-administrateur.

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

## Page d'aperçu

`/apercu` et `/api/apercu` génèrent un certificat avec n'importe quel nom : c'est
justement la faille de l'ancienne application. Ces routes sont donc **coupées en
production** (404). Pour un test ponctuel en production, définir `APERCU_ACTIVE=1` :
au build pour la page, à l'exécution pour l'API.

## Ressources

`assets/` (et non `public/`) contient le modèle et les polices, pour que le modèle ne
soit pas téléchargeable directement. `next.config.ts` les inclut dans le déploiement.
Polices : Playfair Display et Liberation Sans, sous licence libre (SIL OFL).
