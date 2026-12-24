-- AlterTable
ALTER TABLE "editions" ADD COLUMN     "citation" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "citationAuteur" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "participants" INTEGER;

-- CreateTable
CREATE TABLE "photos_editions" (
    "id" TEXT NOT NULL,
    "editionId" TEXT NOT NULL,
    "photoCle" TEXT NOT NULL,
    "photoFichierId" TEXT NOT NULL,
    "photoType" TEXT NOT NULL,
    "photoLargeur" INTEGER NOT NULL,
    "photoHauteur" INTEGER NOT NULL,
    "photoTaille" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photos_editions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "photos_editions_editionId_createdAt_idx" ON "photos_editions"("editionId", "createdAt");

-- AddForeignKey
ALTER TABLE "photos_editions" ADD CONSTRAINT "photos_editions_editionId_fkey" FOREIGN KEY ("editionId") REFERENCES "editions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

