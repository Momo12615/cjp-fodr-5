/*
  Warnings:

  - Added the required column `nomNormalise` to the `certificats` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "certificats" ADD COLUMN     "nomNormalise" TEXT NOT NULL;
