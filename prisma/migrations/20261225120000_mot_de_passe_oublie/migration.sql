-- CreateTable
CREATE TABLE "reinitialisations" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "jetonHash" TEXT NOT NULL,
    "expireLe" TIMESTAMP(3) NOT NULL,
    "utiliseLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reinitialisations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "reinitialisations_jetonHash_key" ON "reinitialisations"("jetonHash");

-- CreateIndex
CREATE INDEX "reinitialisations_adminId_createdAt_idx" ON "reinitialisations"("adminId", "createdAt");

-- AddForeignKey
ALTER TABLE "reinitialisations" ADD CONSTRAINT "reinitialisations_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

