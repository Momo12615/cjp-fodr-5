# Certificats C.J.P

Plateforme d'inscription aux formations et de délivrance des certificats du C.J.P,
qui remplace les deux applications Flask de `GenerateurCertificats/`.

**État : étape 1 terminée, moteur PDF.** Les étapes suivantes (base de données,
administration, inscriptions, délivrance, reprise de l'historique) restent à faire.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:3000, puis « Tester le moteur de certificats »
```

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm test` | Tests unitaires (Vitest) |
| `npm run typecheck` | Vérification des types TypeScript |
| `npm run lint` | ESLint |
| `npm run exemples` | Génère des certificats d'exemple (cas limites compris) dans `exemples/` |
| `npm run build` | Build de production |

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
