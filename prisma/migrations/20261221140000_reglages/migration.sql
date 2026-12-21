-- CreateTable
CREATE TABLE "reglages" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "modeleCertificat" TEXT NOT NULL DEFAULT 'classique',
    "telechargementsOuverts" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reglages_pkey" PRIMARY KEY ("id")
);
