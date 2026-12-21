-- CreateEnum
CREATE TYPE "RoleAffiche" AS ENUM ('PARTICIPANT', 'PANELISTE', 'FORMATEUR', 'ORGANISATEUR');

-- CreateTable
CREATE TABLE "liens_flasher" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "libelle" TEXT NOT NULL,
    "role" "RoleAffiche",
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "expireLe" TIMESTAMP(3),
    "visites" INTEGER NOT NULL DEFAULT 0,
    "telechargements" INTEGER NOT NULL DEFAULT 0,
    "creeParId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "liens_flasher_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "liens_flasher_code_key" ON "liens_flasher"("code");

-- AddForeignKey
ALTER TABLE "liens_flasher" ADD CONSTRAINT "liens_flasher_creeParId_fkey" FOREIGN KEY ("creeParId") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
