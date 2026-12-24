-- AlterTable
ALTER TABLE "reglages" ADD COLUMN     "editionId" TEXT;

-- CreateTable
CREATE TABLE "editions" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "edition" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "sousTheme" TEXT NOT NULL DEFAULT '',
    "panels" TEXT[],
    "debut" DATE NOT NULL,
    "fin" DATE NOT NULL,
    "lieu" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "editions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "editions_code_key" ON "editions"("code");

-- AddForeignKey
ALTER TABLE "reglages" ADD CONSTRAINT "reglages_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "editions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Édition affichée jusqu'ici (src/lib/site.ts), recopiée et mise en cours : le site ne change pas.
INSERT INTO "editions" ("id", "code", "edition", "nom", "theme", "sousTheme", "panels", "debut", "fin", "lieu", "updatedAt")
VALUES (
  'edition-fodr-5',
  'FODR-5',
  '5ème édition',
  'Forum du Développement Web et Réseaux',
  'IA – Développement durable',
  'Protection de l''environnement et développement socio-économique en Afrique à l''ère de l''IA et du changement climatique',
  ARRAY[
    'L''IA, les ressources en eau et le changement climatique',
    'De l''IA à l''impact : transformer l''agriculture, le commerce et l''environnement en Guinée',
    'Connecter sans épuiser : télécommunications, IA et empreinte environnementale en Guinée'
  ],
  '2027-05-07',
  '2027-05-08',
  'Université de Labé',
  CURRENT_TIMESTAMP
);

INSERT INTO "reglages" ("id", "editionId", "updatedAt")
VALUES ('global', 'edition-fodr-5', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO UPDATE SET "editionId" = EXCLUDED."editionId";
