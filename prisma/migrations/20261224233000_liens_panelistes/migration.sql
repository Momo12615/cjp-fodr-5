-- AlterTable
ALTER TABLE "panelistes" ADD COLUMN     "aValider" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "email" TEXT,
ADD COLUMN     "lienId" TEXT,
ADD COLUMN     "telephone" TEXT;

-- CreateTable
CREATE TABLE "liens_panelistes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "panel" TEXT,
    "evenement" TEXT NOT NULL,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "expireLe" TIMESTAMP(3),
    "visites" INTEGER NOT NULL DEFAULT 0,
    "creeParId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "liens_panelistes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "liens_panelistes_code_key" ON "liens_panelistes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "panelistes_evenement_telephone_key" ON "panelistes"("evenement", "telephone");

-- AddForeignKey
ALTER TABLE "panelistes" ADD CONSTRAINT "panelistes_lienId_fkey" FOREIGN KEY ("lienId") REFERENCES "liens_panelistes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "liens_panelistes" ADD CONSTRAINT "liens_panelistes_creeParId_fkey" FOREIGN KEY ("creeParId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

