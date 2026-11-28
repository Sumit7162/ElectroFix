-- AlterTable
ALTER TABLE "PartType" ADD COLUMN     "explainer" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "symptoms" TEXT[];
